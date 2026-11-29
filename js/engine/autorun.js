import { db, save } from '../core/store.js';
import { contactById, runAutomation } from './crm.js';

/* In-app scheduler for time-based automations. PILOT is a static app, so these run while it is open (checked on launch and every few minutes).
   Each item fires once per automation, and only while it is inside a 30-day window past the threshold, so turning one on never floods you with old history. */
const DAY = 864e5, HOUR = 36e5, WINDOW = 30 * DAY, CAP = 40;
export const TIMED = {
  deal_stale: { label: 'A deal has had no activity for N days', unit: 'days', def: 7 },
  lead_cold: { label: 'A new lead has not been contacted for N days', unit: 'days', def: 2 },
  invoice_overdue: { label: 'An invoice is N days overdue', unit: 'days', def: 3 },
  proposal_idle: { label: 'A proposal was sent N days ago and is not signed', unit: 'days', def: 3 },
  won_followup: { label: 'N days after a deal is won', unit: 'days', def: 30 },
  appt_ended: { label: 'A meeting ended N hours ago and is still open', unit: 'hours', def: 2 },
};
const inWin = (age, n, unit) => { const t = n * (unit === 'hours' ? HOUR : DAY); return age >= t && age < t + WINDOW; };
export function candidates(type, n, s = db()) {
  const now = Date.now(), unit = TIMED[type]?.unit, out = [];
  if (type === 'deal_stale') for (const d of s.deals) { if (['won', 'lost'].includes(d.stage)) continue; const c = contactById(d.contactId); if (c && inWin(now - Math.max(c.lastContact || 0, d.created || 0), n, unit)) out.push([d.id + ':' + Math.floor(Math.max(c.lastContact || 0, d.created || 0) / DAY), c]); }
  else if (type === 'lead_cold') for (const c of s.contacts) { if (!['lead', 'prospect'].includes(c.status || 'lead') || c.lastContact) continue; if (inWin(now - (c.created || c.createdAt || 0), n, unit)) out.push([c.id, c]); }
  else if (type === 'invoice_overdue') for (const i of s.finance?.invoices || []) { if (i.status !== 'sent' || !i.due) continue; const c = contactById(i.contactId); if (c && inWin(now - i.due, n, unit)) out.push([i.id, c]); }
  else if (type === 'proposal_idle') for (const p of s.proposals || []) { if (!['sent', 'viewed'].includes(p.status) || !p.sentAt) continue; const c = contactById(p.contactId); if (c && inWin(now - p.sentAt, n, unit)) out.push([p.id, c]); }
  else if (type === 'won_followup') for (const d of s.deals) { if (d.stage !== 'won' || !d.closed) continue; const c = contactById(d.contactId); if (c && inWin(now - d.closed, n, unit)) out.push([d.id, c]); }
  else if (type === 'appt_ended') for (const a of s.appointments || []) { if (a.status !== 'scheduled' || !a.start) continue; const c = contactById(a.contactId); if (c && inWin(now - (a.start + (a.mins || 30) * 6e4), n, unit)) out.push([a.id, c]); }
  return out;
}
export function runDue() {
  const s = db(); if (!s.automations?.length) return 0; s.autorun = s.autorun || { done: {} }; const done = s.autorun.done; let ran = 0;
  for (const a of s.automations) {
    if (!a.on || !TIMED[a.trigger.type]) continue; const n = Math.max(0, +a.trigger.value || TIMED[a.trigger.type].def);
    for (const [key, c] of candidates(a.trigger.type, n, s)) { const k = a.id + ':' + key; if (done[k]) continue; if (ran >= CAP) break; done[k] = Date.now(); try { runAutomation(a, c, a.trigger.type, {}); ran++; } catch (e) { console.error(e); } }
  }
  const cut = Date.now() - 120 * DAY; for (const k of Object.keys(done)) if (done[k] < cut) delete done[k];
  if (ran) save(); return ran;
}
let timer = 0;
export function startAutorun() { if (timer) return; setTimeout(() => { try { runDue(); } catch (e) { console.error(e); } }, 8000); timer = setInterval(() => { try { runDue(); } catch (e) { console.error(e); } }, 5 * 60 * 1000); document.addEventListener('visibilitychange', () => { if (!document.hidden) try { runDue(); } catch { } }); }
