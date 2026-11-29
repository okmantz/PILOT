import { db, mutate, save, log, hooks } from '../core/store.js';
import { uid } from '../core/util.js';
import { upsertContact, handleSubmission, createDeal, moveDeal, addTask, addTag, fire, contactById } from './crm.js';

/* Folds everything that happened OUTSIDE PILOT (via the user's Hub) into this business's CRM:
   website leads, public bookings, e-signatures, client-portal messages/uploads and referral hits.
   Safe to run repeatedly: every item is de-duplicated by its own id/timestamp. */
const seen = (arr, k) => arr.some(x => x._k === k);

export function ingest(ev = {}) {
  const s = db(); let n = 0;
  /* website leads that came in while PILOT was closed */
  for (const l of ev.leads || []) {
    let d; try { d = JSON.parse(l.json); } catch { continue; }
    const key = 'lead' + l.ts + (d.map?.email || ''); if (s.mailLog.some(m => m._k === key)) continue;
    s.mailLog.push({ _k: key, type: 'lead', ts: l.ts }); try { handleSubmission(d); n++; } catch (e) { console.warn(e); }
  }
  /* public bookings → contact + appointment + deal moved to Booked + prep task */
  for (const b of ev.bookings || []) {
    const bk = s.booking.bookings.find(x => x.id === b.id);
    if (bk) { if (bk.status !== b.status || bk.start !== b.start) { bk.status = b.status; bk.start = b.start; bk.end = b.end; bk.meet = b.meet || bk.meet; const ap = s.appointments.find(a => a.bookingId === b.id); if (ap) { ap.start = b.start; ap.status = /cancel/i.test(b.status) ? 'cancelled' : ap.status; } n++; } continue; }
    const { contact, isNew } = upsertContact({ name: b.name, email: b.email, phone: b.phone, source: 'Booking page', tags: ['booked'] }, { silent: true });
    const type = (s.booking.types || []).find(t => t.id === b.type) || {};
    s.booking.bookings.unshift({ id: b.id, token: b.token, type: b.type, contactId: contact.id, start: b.start, end: b.end, status: b.status, meet: b.meet || '', answers: b.answers || '' });
    s.appointments.push({ id: uid('ap'), bookingId: b.id, contactId: contact.id, title: (type.name || 'Meeting') + ' — ' + (contact.name || contact.email), start: b.start, mins: Math.round((b.end - b.start) / 6e4) || 30, type: 'call', status: 'scheduled', meet: b.meet || '' });
    log(contact.id, 'call', `Booked "${type.name || 'a meeting'}" for ${new Date(b.start).toLocaleString()}`);
    if (isNew) fire('lead_created', { contactId: contact.id });
    fire('appointment_booked', { contactId: contact.id });
    let deal = s.deals.find(d => d.contactId === contact.id && !['won', 'lost'].includes(d.stage)) || createDeal(contact.id, { stage: 'new' });
    if (deal && ['new', 'contacted'].includes(deal.stage)) moveDeal(deal.id, 'booked');
    addTask({ title: 'Prep for ' + (type.name || 'meeting') + ' with ' + (contact.name || contact.email), due: b.start - 36e5, contactId: contact.id, type: 'todo' });
    n++;
  }
  /* e-signatures: stamp the proposal and move the deal */
  for (const g of ev.signatures || []) {
    const p = s.proposals.find(x => x.id === g.docId); if (!p) continue;
    p.signatures = p.signatures || []; if (p.signatures.some(x => x.ts === g.ts)) continue;
    p.signatures.push({ ts: g.ts, name: g.name, email: g.email, hash: g.hash, ua: g.ua, version: g.version, image: g.signature });
    if (!p.status || p.status !== 'signed') { p.status = 'signed'; p.signedAt = g.ts; }
    if (p.contactId) { log(p.contactId, 'deal', `Proposal "${p.title}" signed by ${g.name}`); const d = s.deals.find(x => x.id === p.dealId) || s.deals.find(x => x.contactId === p.contactId && !['won', 'lost'].includes(x.stage)); if (d) { if (p.total) d.value = p.total; moveDeal(d.id, 'won'); } }
    try { hooks.signed && hooks.signed(p); } catch (e) { console.error(e); }
    try { p.contactId && fire('proposal_signed', { contactId: p.contactId, value: p.type }); } catch (e) { console.error(e); }
    n++;
  }
  /* client portal: messages, uploads, requests */
  for (const m of ev.portal || []) {
    if (s.portalInbox.some(x => x.ts === m.ts && x.portal === m.portal)) continue;
    s.portalInbox.unshift({ id: uid('pi'), ts: m.ts, portal: m.portal, kind: m.kind, text: m.text, link: m.link, read: false });
    const p = s.portals.find(x => x.id === m.portal);
    if (p?.contactId) { log(p.contactId, 'note', `Client portal ${m.kind}: ${String(m.text || '').slice(0, 140)}`); addTask({ title: `Reply to portal ${m.kind} from ${p.name || 'client'}`, due: Date.now() + 864e5, contactId: p.contactId }); }
    if (m.kind === 'request' && p) { const pr = s.delivery.projects.find(x => x.contactId === p.contactId && x.status !== 'done'); if (pr) { pr.tasks.push({ id: uid('tk'), title: String(m.text || '').slice(0, 80), done: false, from: 'client' }); } }
    n++;
  }
  /* referral link hits recorded by public pages */
  for (const e of ev.events || []) if (e.type === 'ref') {
    let d = {}; try { d = JSON.parse(e.data || '{}'); } catch { }
    const pt = s.referral.partners.find(x => x.code === e.ref); if (pt && !pt.hits?.includes?.(e.ts)) { pt.clicks = (pt.clicks || 0) + 1; (pt.hits = pt.hits || []).push(e.ts); if (pt.hits.length > 200) pt.hits.shift(); n++; }
  }
  if (n) save(); return n;
}
export { addTag, contactById };

/* ───── Hub configuration + background pull ───── */
import { hubReady, hubCfg, pullEvents, hub } from '../core/hub.js';
import { vault } from '../core/vault.js';
import { applyHubEvents } from './campaign.js';
export function buildHubConfig() {
  const s = db(), b = s.booking;
  return { types: (b.types || []).map(t => ({ id: t.id, name: t.name, mins: +t.mins || 30, where: t.where || 'meet', link: t.link || '', notice: +t.notice || 4, maxDays: +t.maxDays || 60, step: +t.step || 15, buffer: +t.buffer || 0, cap: +t.cap || 0, room: (t.room || 'pilot-' + t.id).replace(/[^a-z0-9-]/gi, '') })), hours: b.hours || {}, off: b.off || [], portals: (s.portals || []).map(p => p.id) };
}
export async function syncConfig() { return hub.pushConfig(buildHubConfig()); }
let pulling = false;
export async function syncNow({ quiet = true } = {}) {
  if (pulling || !hubReady() || !vault.unlocked()) return null; pulling = true;
  try { const ev = await pullEvents(); applyHubEvents(ev.events || []); return ingest(ev); } catch (e) { if (!quiet) throw e; return null; } finally { pulling = false; }
}
export function startSync() { if (startSync.on) return; startSync.on = true; setInterval(() => syncNow(), 180000); document.addEventListener('visibilitychange', () => { if (!document.hidden) syncNow(); }); setTimeout(() => syncNow(), 6000); }
