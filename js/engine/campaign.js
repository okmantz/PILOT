import { db, mutate, save, log, track, hooks } from '../core/store.js';
import { uid, DAY } from '../core/util.js';
import { merge, contactById, sendEmailJS, fullName } from './crm.js';
import { buildEmail } from './emailhtml.js';
import { hubReady, hub, hasHubKey } from '../core/hub.js';
import { emailBrand } from '../modules/emailgallery.js';

/* Email campaigns ("journeys"): an ordered chain of emails with delays, a trigger that places people in it, and exit rules.
   Delivery modes, best first:
     hub     – PILOT renders every email and hands the schedule to your Hub, which sends them 24/7 (even when PILOT is closed),
               with open / click / unsubscribe tracking.
     emailjs – PILOT sends each email through your EmailJS account while PILOT is open.
     manual  – due emails appear in a one-tap send queue (opens your mail app with the designed email ready to paste). */
export const TRIGGERS = [
  ['manual', 'I add people myself', 'Add contacts by hand or by tag from the campaign screen'], ['lead_created', 'Someone becomes a new lead', 'Any new contact from a form, import or booking'],
  ['form_submitted', 'Someone submits a form', 'Pick the form below, or leave blank for any form'], ['tag_added', 'A tag is added to a contact', 'Type the tag, e.g. “abandoned-form” or “customer”'],
  ['stage_changed', 'A deal moves to a pipeline stage', 'Pick the stage: booked, proposal, won…'],
];
export const trigLabel = t => (TRIGGERS.find(x => x[0] === t.type) || [, 'Manual'])[1] + (t.value ? ` · ${t.value}` : '');
export const journeys = () => db().journeys || (db().journeys = []);
export const journeyById = id => journeys().find(j => j.id === id);
const runs = () => db().journeyRuns || (db().journeyRuns = []);
const mlog = () => db().mailLog || (db().mailLog = []);
export const stepDelay = st => ((+st.wait?.d || 0) * 24 + (+st.wait?.h || 0)) * 3600000;
/* cumulative “Day N” label for step i */
export function dayOf(j, i) { let ms = 0; for (let k = 0; k <= i; k++) ms += stepDelay(j.steps[k]); const d = ms / DAY; return d < 1 / 24 ? 'Immediately' : d < 1 ? `After ${Math.round(d * 24)}h` : `Day ${Math.round(d * 10) / 10}`; }

export function newJourney(over = {}) {
  return { id: uid('jr'), name: 'New campaign', kind: 'drip', status: 'draft', goal: '', trigger: { type: 'manual', value: '' }, steps: [], exit: { booking: true, won: true, reply: false }, created: Date.now(), updated: Date.now(), ...over };
}
export function fromPreset(p) { return newJourney({ name: p.name, goal: p.goal, trigger: { ...p.trigger }, presetId: p.id, steps: JSON.parse(JSON.stringify(p.steps)).map(s => ({ ...s, id: uid('js') })) }); }

/* ---------- delivery mode ---------- */
export async function deliveryMode() {
  if (hubReady() && await hasHubKey()) return 'hub';
  const j = db().settings.emailjs; if (j.service && j.template && j.key) return 'emailjs';
  return 'manual';
}
export const MODE_INFO = {
  hub: ['Automatic · Hub', 'ok', 'Sends on schedule 24/7, even when PILOT is closed. Tracks opens, clicks and unsubscribes.'],
  emailjs: ['Automatic while PILOT is open', 'warn', 'Sends through EmailJS whenever PILOT is open. Connect the Hub for 24/7 sending.'],
  manual: ['One-tap queue', 'info', 'Due emails wait in your send queue; one tap opens your mail app with the designed email ready. Connect the Hub to automate fully.'],
};

/* ---------- rendering one email for one person ---------- */
const links = (html, ctx) => {
  const hu = db().settings.hub?.url, tr = ctx.track && hu;
  let out = html;
  if (tr) {
    const q = (t, extra = '') => `${hu}?t=${t}&c=${encodeURIComponent(ctx.jid)}&e=${encodeURIComponent(ctx.email)}&s=${ctx.step}${extra}`;
    out = out.replace(/href="(https?:\/\/[^"]+)"/g, (m, u) => u.startsWith(hu) ? m : `href="${q('c', '&u=' + encodeURIComponent(u.replace(/&amp;/g, '&')))}"`);
    out = out.replace('</body>', `<img src="${q('o')}" width="1" height="1" alt="" style="display:none"><p style="text-align:center;font:12px Arial;color:#9ca3af;margin:0 0 20px"><a href="${q('u')}" style="color:#9ca3af">Unsubscribe</a></p></body>`);
  }
  return out;
};
export function renderStep(j, i, contact, { track: tr = false } = {}) {
  const st = j.steps[i], m = x => merge(x || '', contact || { name: 'Alex Morgan', email: 'alex@example.com', company: 'Morgan & Co' });
  const d = { layout: st.layout || 'minimal', preheader: m(st.preheader), eyebrow: m(st.eyebrow), headline: m(st.headline), body: m(st.body), details: m(st.details), ctaLabel: m(st.ctaLabel), ctaUrl: m(st.ctaUrl), heroImage: st.heroImage, ps: m(st.ps), subject: m(st.subject) };
  const preview = !contact;
  if (!/^(https?:\/\/|mailto:|tel:)/i.test(d.ctaUrl || '')) { if (preview) d.ctaUrl = 'https://example.com/your-link'; else d.ctaLabel = ''; }
  const em = buildEmail(d, { brand: emailBrand() });
  return { subject: d.subject, html: links(em.html, { jid: j.id, email: contact?.email || '', step: i, track: tr && !preview }), text: em.text, d };
}

/* ---------- enrolment ---------- */
export function enrollContact(jid, cid, { at = Date.now(), silent = false } = {}) {
  const j = journeyById(jid), c = contactById(cid); if (!j || !c || c.dnc || !c.email || !j.steps.length) return false;
  if (runs().some(r => r.journeyId === jid && r.contactId === cid && r.status === 'active')) return false;
  const r = { id: uid('ru'), journeyId: jid, contactId: cid, started: at, idx: 0, status: 'active', nextAt: at + stepDelay(j.steps[0]), sent: [] };
  runs().push(r); if (!silent) log(cid, 'sequence', `Joined campaign “${j.name}”`); track('enroll', { journeyId: jid, contactId: cid }); save(); return r;
}
export function exitRun(rid, why = 'exited') { const r = runs().find(x => x.id === rid); if (!r || r.status !== 'active') return; r.status = why === 'done' ? 'done' : 'exited'; r.exitWhy = why; r.finished = Date.now(); save(); }
export function exitContact(cid, why) { runs().filter(r => r.contactId === cid && r.status === 'active').forEach(r => { const j = journeyById(r.journeyId); if (j && ((why === 'booking' && j.exit?.booking) || (why === 'won' && j.exit?.won) || why === 'unsub' || why === 'dnc' || why === 'reply' && j.exit?.reply)) { r.status = 'exited'; r.exitWhy = why; r.finished = Date.now(); } }); save(); }
export function enrollMany(jid, ids) { let n = 0; ids.forEach((id, i) => { if (enrollContact(jid, id, { at: Date.now(), silent: true })) n++; }); return n; }

/* Triggers: called by crm.fire() for lead_created / form_submitted / tag_added / stage_changed. */
hooks.journey = (type, p) => {
  try {
    for (const j of journeys()) {
      if (j.status !== 'live' || j.trigger.type !== type) continue; const v = j.trigger.value; if (v && String(v) !== String(p.value ?? '')) continue;
      if (enrollContact(j.id, p.contactId)) { /* enrolled */ }
    }
    if (type === 'stage_changed' && p.value === 'booked') exitContact(p.contactId, 'booking');
    if (type === 'stage_changed' && p.value === 'won') exitContact(p.contactId, 'won');
  } catch (e) { console.error(e); }
};

/* ---------- sending ---------- */
export function recordSend(r, i, via) {
  r.sent.push({ idx: i, at: Date.now(), via }); mlog().push({ ts: Date.now(), journeyId: r.journeyId, contactId: r.contactId, step: i, type: 'sent' });
  const c = contactById(r.contactId), j = journeyById(r.journeyId); if (c) { c.lastContact = Date.now(); log(c.id, 'email', `Campaign email sent: ${j?.steps[i]?.subject || ''}`.slice(0, 120)); }
  track('send', { channel: 'email', journeyId: r.journeyId });
  r.idx = i + 1; if (j && r.idx >= j.steps.length) { r.status = 'done'; r.finished = Date.now(); } else if (j) r.nextAt = Date.now() + stepDelay(j.steps[r.idx]);
  if (mlog().length > 30000) mlog().splice(0, 5000);
}
export const dueRuns = (now = Date.now()) => runs().filter(r => r.status === 'active' && r.nextAt <= now && journeyById(r.journeyId)?.status === 'live').sort((a, b) => a.nextAt - b.nextAt);
export function queueItems(now = Date.now()) {
  return dueRuns(now).map(r => { const j = journeyById(r.journeyId), c = contactById(r.contactId); return j && c ? { r, j, c, i: r.idx } : null; }).filter(Boolean);
}
/* Hub mode: push every not-yet-sent step of every active run as an absolutely-timed item (the Hub de-dupes by id). */
let pushing = false;
export async function pushToHub() {
  if (pushing || !hubReady()) return 0; pushing = true;
  try {
    const items = [], now = Date.now();
    for (const r of runs().filter(x => x.status === 'active')) {
      const j = journeyById(r.journeyId), c = contactById(r.contactId); if (!j || j.status !== 'live' || !c || !c.email) continue;
      let due = r.nextAt;
      for (let i = r.idx; i < j.steps.length; i++) {
        if (i > r.idx) due += stepDelay(j.steps[i]);
        if (due > now + 45 * DAY) break;
        const e = renderStep(j, i, c, { track: true }); items.push({ id: `${r.id}:${i}`, contact: c.id, email: c.email, subject: e.subject, html: e.html, text: e.text, due: Math.max(due, now), campaign: j.id, step: i });
      }
    }
    if (!items.length) return 0;
    const res = await hub.call('campaign.sync', { items }); return res.queued || 0;
  } finally { pushing = false; }
}
/* Hub mode: advance runs using the Hub's “sent” events, and fold opens / clicks / unsubscribes into the log. */
export function applyHubEvents(events = []) {
  let n = 0;
  for (const ev of events) {
    let d = {}; try { d = JSON.parse(ev.data || '{}'); } catch { }
    if (!['sent', 'open', 'click', 'unsub', 'error'].includes(ev.type)) continue;
    const jid = ev.ref, email = String(d.e || '').toLowerCase(), c = db().contacts.find(x => x.email === email); if (!c) continue;
    if (mlog().some(m => m.ts === ev.ts && m.type === ev.type && m.contactId === c.id)) continue;
    mlog().push({ ts: ev.ts, journeyId: jid, contactId: c.id, step: +d.s || 0, type: ev.type, url: d.u || '' }); n++;
    const r = runs().find(x => x.journeyId === jid && x.contactId === c.id && x.status === 'active');
    if (ev.type === 'sent' && r) { const j = journeyById(jid); r.sent.push({ idx: +d.s, at: ev.ts, via: 'hub' }); r.idx = Math.max(r.idx, (+d.s || 0) + 1); if (j && r.idx >= j.steps.length) { r.status = 'done'; r.finished = ev.ts; } else if (j) r.nextAt = ev.ts + stepDelay(j.steps[r.idx]); c.lastContact = ev.ts; log(c.id, 'email', `Campaign email sent: ${j?.steps[+d.s]?.subject || ''}`.slice(0, 120)); }
    if (ev.type === 'open') { c.lastOpen = ev.ts; log(c.id, 'open', 'Opened a campaign email'); }
    if (ev.type === 'click') { c.lastClick = ev.ts; log(c.id, 'click', 'Clicked a link: ' + String(d.u || '').slice(0, 80)); }
    if (ev.type === 'unsub') { c.dnc = true; log(c.id, 'unsub', 'Unsubscribed'); exitContact(c.id, 'unsub'); }
  }
  if (n) save(); return n;
}
/* EmailJS mode: send everything that is due right now. */
let busy = false;
export async function sendDueViaEmailJS(max = 10) {
  if (busy) return 0; busy = true; let n = 0;
  try { for (const { r, j, c, i } of queueItems().slice(0, max)) { const e = renderStep(j, i, c, { track: false }); try { await sendEmailJS({ to: c.email, toName: c.name || '', subject: e.subject, body: e.text, html: e.html }); mutate(() => recordSend(r, i, 'emailjs')); n++; } catch (err) { console.warn('send failed', err.message); break; } } } finally { busy = false; }
  return n;
}
export function markSentManual(rid) { const r = runs().find(x => x.id === rid); if (r) { mutate(() => recordSend(r, r.idx, 'manual')); } }

/* ---------- stats ---------- */
export function statsFor(jid) {
  const L = mlog().filter(m => m.journeyId === jid), rs = runs().filter(r => r.journeyId === jid), j = journeyById(jid);
  const by = t => new Set(L.filter(m => m.type === t).map(m => m.contactId + ':' + m.step));
  const sent = L.filter(m => m.type === 'sent').length, uo = by('open').size, uc = by('click').size, un = L.filter(m => m.type === 'unsub').length;
  const perStep = (j?.steps || []).map((s, i) => { const ss = L.filter(m => m.step === i && m.type === 'sent').length, oo = L.filter(m => m.step === i && m.type === 'open').length; return { sent: ss, open: ss ? oo / ss * 100 : 0 }; });
  return { enrolled: rs.length, active: rs.filter(r => r.status === 'active').length, done: rs.filter(r => r.status === 'done').length, exited: rs.filter(r => r.status === 'exited').length, sent, opens: uo, clicks: uc, unsubs: un, openRate: sent ? uo / sent * 100 : 0, clickRate: sent ? uc / sent * 100 : 0, perStep };
}
export const subjectScore = s => {
  const t = String(s || ''), n = t.length; let sc = 70; const tips = [];
  if (n < 20) { sc -= 12; tips.push('Short subjects can feel vague. 30–50 characters tends to work.'); } else if (n > 60) { sc -= 14; tips.push('Long subjects get cut off on phones. Aim for under 55 characters.'); }
  if (/free|act now|urgent|!!!|100%|guarantee|winner|\$\$\$/i.test(t)) { sc -= 14; tips.push('Spammy words can send you to the promotions or spam folder.'); }
  if ((t.match(/[A-Z]/g) || []).length > n * .5 && n > 8) { sc -= 12; tips.push('Avoid ALL CAPS.'); }
  if (/\{\{first_name\}\}/.test(t)) sc += 8; if (/\?/.test(t)) sc += 4; if (/\d/.test(t)) sc += 4;
  return { score: Math.max(20, Math.min(98, sc)), tips };
};

/* background tick: advance things while the app is open */
let timer = null;
export function startCampaignEngine() {
  if (timer) return; const tick = async () => {
    if (!db()) return;
    try { const m = await deliveryMode(); if (m === 'emailjs') await sendDueViaEmailJS(); else if (m === 'hub' && journeys().some(j => j.status === 'live')) { if (Date.now() - (startCampaignEngine.last || 0) > 10 * 60000) { startCampaignEngine.last = Date.now(); await pushToHub().catch(() => { }); const { pullEvents } = await import('../core/hub.js'); const ev = await pullEvents().catch(() => null); if (ev) { applyHubEvents(ev.events); const { ingest } = await import('./sync.js'); ingest(ev); } } } } catch (e) { console.warn(e); }
  };
  timer = setInterval(tick, 60000); setTimeout(tick, 4000);
}
export const dueCount = () => { try { return queueItems().length; } catch { return 0; } };
export { fullName };
