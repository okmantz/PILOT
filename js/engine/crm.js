import { db, mutate, save, log, track, coreOffer, hooks } from '../core/store.js';
import { uid, fill, DAY, num } from '../core/util.js';

export const fullName = c => c.name || c.email || c.phone || 'Unknown';
export const firstName = c => String(c.name || 'there').trim().split(/\s+/)[0];
export const digits = p => String(p || '').replace(/\D/g, '');
export const mergeVars = c => { const s = db(); return { first_name: firstName(c), name: c.name || '', email: c.email || '', phone: c.phone || '', company: c.company || '', business: s.brand.name || 'our team', booking_link: s.settings.bookingUrl || '[your booking link]', offer: coreOffer(s)?.name || 'our offer', magnet: 'your guide', site_link: (s.pages.find(p => p.published) || {}).published?.url || s.settings.bookingUrl || '', unsubscribe: '' }; };
export const merge = (t, c) => fill(t, mergeVars(c));
export const MERGE_FIELDS = ['first_name', 'name', 'email', 'phone', 'company', 'business', 'booking_link', 'site_link', 'offer'];
export const stageOf = id => db().stages.find(s => s.id === id) || db().stages[0];
export const contactById = id => db().contacts.find(c => c.id === id);

/* ---------- contacts ---------- */
export function upsertContact(d, { silent = false } = {}) {
  const s = db(), email = String(d.email || '').trim().toLowerCase(), ph = digits(d.phone);
  let c = s.contacts.find(x => (email && x.email === email) || (ph.length >= 7 && digits(x.phone) === ph)), isNew = !c;
  if (!c) {
    c = { id: uid('c'), name: d.name || '', email, phone: d.phone || '', company: d.company || '', source: d.source || 'Manual', tags: [], status: 'lead', score: 0, notes: d.notes || '', created: Date.now(), lastContact: null, fields: {}, utm: {}, dnc: false };
    s.contacts.unshift(c);
  } else { c.name = c.name || d.name || ''; c.phone = c.phone || d.phone || ''; c.company = c.company || d.company || ''; if (email && !c.email) c.email = email; }
  (d.tags || []).forEach(t => { if (t && !c.tags.includes(t)) c.tags.push(t); });
  if (d.fields) c.fields = { ...c.fields, ...d.fields }; if (d.utm && Object.keys(d.utm).length) c.utm = { ...c.utm, ...d.utm }; if (d.score) c.score = Math.max(c.score || 0, d.score);
  if (isNew) { log(c.id, 'created', `Contact created from ${c.source}`); if (!silent) fire('lead_created', { contactId: c.id }); }
  save(); return { contact: c, isNew };
}
export function addTag(cid, tag) { const c = contactById(cid); if (c && tag && !c.tags.includes(tag)) { c.tags.push(tag); log(cid, 'tag', 'Tag added: ' + tag); fire('tag_added', { contactId: cid, value: tag }); save(); } }
export function removeContact(id) { mutate(s => { s.contacts = s.contacts.filter(c => c.id !== id); s.deals = s.deals.filter(d => d.contactId !== id); s.tasks = s.tasks.filter(t => t.contactId !== id); s.enrollments = s.enrollments.filter(e => e.contactId !== id); s.activities = s.activities.filter(a => a.contactId !== id); }); }
export function filterContacts(list, f = {}) {
  const q = (f.q || '').toLowerCase().trim(), now = Date.now();
  return list.filter(c => (!q || [c.name, c.email, c.phone, c.company, c.source, ...c.tags].join(' ').toLowerCase().includes(q)) && (!f.tag || c.tags.includes(f.tag)) && (!f.status || c.status === f.status) && (!f.source || c.source === f.source) && (!f.minScore || (c.score || 0) >= f.minScore) && (!f.hasPhone || c.phone) && (!f.hasEmail || c.email) && (!f.notContactedDays || !c.lastContact || now - c.lastContact > f.notContactedDays * DAY) && (!f.excludeTag || !c.tags.includes(f.excludeTag)));
}

/* ---------- deals / tasks ---------- */
export function createDeal(contactId, { title, value, stage = 'new' } = {}) {
  const s = db(), c = contactById(contactId); if (!c) return null;
  const d = { id: uid('d'), contactId, title: title || (c.name || 'Deal') + ' — ' + (coreOffer(s)?.name || 'Opportunity'), value: num(value) || num(coreOffer(s)?.price) || num(s.profile.price) || 0, stage, created: Date.now(), closed: null };
  s.deals.unshift(d); log(contactId, 'deal', 'Deal created: ' + d.title); save(); return d;
}
export function moveDeal(id, stage) {
  const s = db(), d = s.deals.find(x => x.id === id); if (!d || d.stage === stage) return;
  d.stage = stage; d.closed = ['won', 'lost'].includes(stage) ? Date.now() : null;
  const c = contactById(d.contactId); if (c) { if (stage === 'won') c.status = 'customer'; else if (stage === 'lost') c.status = 'lost'; else if (c.status === 'lead' && stage !== 'new') c.status = 'prospect'; }
  log(d.contactId, 'stage', `Moved to "${stageOf(stage).name}"`); fire('stage_changed', { contactId: d.contactId, value: stage, dealId: id }); if (stage === 'won') { try { hooks.dealWon && hooks.dealWon(d); } catch (e) { console.error(e); } } save();
}
export function addTask({ title, due, contactId = '', type = 'todo' }) { const t = { id: uid('t'), title, due: due || Date.now(), done: false, contactId, type, created: Date.now() }; db().tasks.unshift(t); save(); return t; }

/* ---------- sequences ---------- */
export function enroll(contactId, seqId) {
  const s = db(), c = contactById(contactId); if (!c || c.dnc) return false;
  if (s.enrollments.some(e => e.contactId === contactId && e.seqId === seqId && e.status === 'active')) return false;
  s.enrollments.push({ id: uid('en'), contactId, seqId, started: Date.now(), idx: 0, status: 'active' });
  log(contactId, 'sequence', 'Enrolled in "' + (s.sequences.find(x => x.id === seqId)?.name || 'sequence') + '"'); save(); return true;
}
export function dueSteps(now = Date.now()) {
  const s = db(), out = [];
  for (const e of s.enrollments) {
    if (e.status !== 'active') continue; const seq = s.sequences.find(x => x.id === e.seqId), c = contactById(e.contactId); if (!seq || !c) continue;
    const st = seq.steps[e.idx]; if (!st) continue; const due = e.started + (+st.day || 0) * DAY; if (due <= now) out.push({ e, seq, step: st, c, due });
  }
  return out.sort((a, b) => a.due - b.due);
}
export function completeStep(enrId, skip = false) {
  const s = db(), e = s.enrollments.find(x => x.id === enrId); if (!e) return; const seq = s.sequences.find(x => x.id === e.seqId), st = seq?.steps[e.idx];
  if (st && !skip) { const c = contactById(e.contactId); if (c) { c.lastContact = Date.now(); log(c.id, st.channel === 'sms' ? 'sms' : 'email', `${st.channel === 'sms' ? 'Text' : 'Email'} sent: ${st.subject || st.body.slice(0, 50)}`); } track('send', { channel: st.channel }); }
  e.idx++; if (!seq || e.idx >= seq.steps.length) { e.status = 'done'; e.finished = Date.now(); } save();
}

/* ---------- automations ---------- */
let depth = 0;
/* Run one automation's actions for one contact. Shared by event triggers (fire) and the time-based scheduler (autorun.js). */
export function runAutomation(a, c, type, p = {}) {
  for (const ac of a.actions) {
    if (ac.type === 'add_tag' && ac.tag && !c.tags.includes(ac.tag)) { c.tags.push(ac.tag); log(c.id, 'tag', 'Tag added: ' + ac.tag); fire('tag_added', { contactId: c.id, value: ac.tag }); }
    else if (ac.type === 'remove_tag' && ac.tag) { c.tags = c.tags.filter(t => t !== ac.tag); log(c.id, 'tag', 'Tag removed: ' + ac.tag); }
    else if (ac.type === 'create_task') addTask({ title: ac.title || 'Follow up', due: Date.now() + (+ac.mins || 0) * 6e4, contactId: c.id, type: 'call' });
    else if (ac.type === 'notify') addTask({ title: '🔔 ' + (ac.title || 'Needs your attention') + ' · ' + (c.name || c.email || ''), due: Date.now(), contactId: c.id, type: 'todo' });
    else if (ac.type === 'add_note') log(c.id, 'note', ac.title || 'Automation note');
    else if (ac.type === 'score_add') c.score = Math.max(0, (+c.score || 0) + (+ac.points || 10));
    else if (ac.type === 'create_deal' && !db().deals.some(d => d.contactId === c.id && !['won', 'lost'].includes(d.stage))) createDeal(c.id, { stage: ac.stage || 'new' });
    else if (ac.type === 'move_stage') { const d = db().deals.find(d => d.contactId === c.id && !['won', 'lost'].includes(d.stage)); if (d) moveDeal(d.id, ac.stage); }
    else if (ac.type === 'enroll' && ac.seqId) enroll(c.id, ac.seqId);
    else if (ac.type === 'set_status') c.status = ac.status;
    else if (ac.type === 'create_invoice') {
      import('./finance.js').then(FN => { const f = db().finance, amt = +ac.amount || 0; if (!f || !amt) return; const id = uid('iv'); f.invoices.push({ id, no: FN.nextInvoiceNo(), created: Date.now(), contactId: c.id, issued: Date.now(), due: Date.now() + 14 * DAY, items: [{ name: ac.title || 'Services', qty: 1, price: amt }], total: amt, status: 'draft', design: 'executive', notes: 'Thank you for your business.', terms: 'Net 14' }); log(c.id, 'deal', 'Draft invoice created by automation'); save(); }).catch(() => { });
    }
    else if (ac.type === 'webhook') sendWebhook(type, { contact: c, trigger: type, ...p });
  }
}
export function fire(type, p) {
  if (depth > 4) return; depth++;
  try { try { hooks.journey && hooks.journey(type, p); } catch (e) { console.error(e); }
    for (const a of db().automations) {
      if (!a.on || a.trigger.type !== type) continue; const v = a.trigger.value; if (v && String(v) !== String(p.value ?? '')) continue;
      const c = contactById(p.contactId); if (!c) continue;
      runAutomation(a, c, type, p);
    }
  } finally { depth--; } save();
}
hooks.fire = fire;
export function sendWebhook(event, payload) {
  const u = db().settings.webhook; if (!u) return; try { fetch(u, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ event, at: new Date().toISOString(), ...payload }) }).catch(() => { }); } catch { }
}

/* ---------- form / lead intake (live preview + endpoint sync) ---------- */
export function handleSubmission(d) {
  const s = db(), form = s.forms.find(f => f.id === d.formId), m = d.map || {}, f = d.fields || {};
  const page = s.pages.find(p => p.id === d.pageId);
  const src = d.utm?.utm_source ? d.utm.utm_source + (d.utm.utm_campaign ? ' / ' + d.utm.utm_campaign : '') : (d.page || page?.name || 'Website');
  const { contact, isNew } = upsertContact({ name: m.name || f['Full name'] || '', email: m.email || '', phone: m.phone || '', company: m.company || '', source: src, tags: [...(form?.tags || [])], fields: f, score: d.score || 0, utm: d.utm }, { silent: true });
  log(contact.id, 'form', `Submitted "${form?.name || 'form'}" on ${d.page || 'a page'}: ` + Object.entries(f).map(([k, v]) => `${k}: ${v}`).join(' · ').slice(0, 600));
  track('lead', { pageId: d.pageId, formId: d.formId, funnelId: d.funnelId, contactId: contact.id, ts: d.ts });
  if (isNew) fire('lead_created', { contactId: contact.id });
  fire('form_submitted', { contactId: contact.id, value: d.formId });
  if (form?.qualify && d.score >= form.qualify) { if (!contact.tags.includes('qualified')) contact.tags.push('qualified'); fire('qualified', { contactId: contact.id }); }
  sendWebhook('lead', { contact, fields: f });
  save(); return contact;
}

/* ---------- sending helpers ---------- */
export const mailto = (to, subject, body) => `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject || '')}&body=${encodeURIComponent(body || '')}`;
export const smsto = (phone, body) => `sms:${String(phone || '').replace(/[^\d+]/g, '')}?body=${encodeURIComponent(body || '')}`;
export const tel = p => 'tel:' + String(p || '').replace(/[^\d+]/g, '');
export async function sendEmailJS({ to, toName, subject, body, html = '' }) {
  const j = db().settings.emailjs; if (!j.service || !j.template || !j.key) throw new Error('Add your EmailJS keys in Settings → Integrations first.');
  const r = await fetch('https://api.emailjs.com/api/v1.0/email/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ service_id: j.service, template_id: j.template, user_id: j.key, template_params: { to_email: to, to_name: toName, subject, message: body, message_html: html || body.replace(/\n/g, '<br>'), from_name: db().settings.comms?.fromName || db().brand.name || 'Team', reply_to: '' } }) });
  if (!r.ok) throw new Error('EmailJS: ' + (await r.text()).slice(0, 120)); return true;
}

/* ---------- analytics helpers ---------- */
export function pageStats(pageId) {
  const ev = db().events.filter(e => e.pageId === pageId), views = ev.filter(e => e.type === 'view').length, leads = ev.filter(e => e.type === 'lead').length, clicks = ev.filter(e => e.type === 'click').length;
  return { views, leads, clicks, cr: views ? leads / views * 100 : 0 };
}
export function adTotals(entries) {
  const t = { spend: 0, impr: 0, clicks: 0, leads: 0, calls: 0, sales: 0, revenue: 0, reach: 0 };
  entries.forEach(e => { for (const k in t) t[k] += num(e[k]); });
  return { ...t, ctr: t.impr ? t.clicks / t.impr * 100 : 0, cpc: t.clicks ? t.spend / t.clicks : 0, cpm: t.impr ? t.spend / t.impr * 1000 : 0, cpl: t.leads ? t.spend / t.leads : 0, cpa: t.sales ? t.spend / t.sales : 0, cpcall: t.calls ? t.spend / t.calls : 0, roas: t.spend ? t.revenue / t.spend : 0, lpcr: t.clicks ? t.leads / t.clicks * 100 : 0, close: t.calls ? t.sales / t.calls * 100 : 0 };
}
