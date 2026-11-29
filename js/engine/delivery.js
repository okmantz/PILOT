import { db, mutate, hooks, save, log } from '../core/store.js';
import { uid } from '../core/util.js';

export const AGENCY = ['Contract signed', 'Deposit paid', 'Onboarding', 'Design', 'Development', 'Review', 'Delivery', 'Final payment', 'Maintenance'];
export const SIMPLE = ['New', 'In progress', 'Review', 'Delivered'];
export const QA_DEFAULT = ['Matches what was agreed', 'Spelling and grammar checked', 'Works on phone and desktop', 'Links and forms tested', 'Client approved'];
export const addHook = (name, fn) => { const prev = hooks[name]; hooks[name] = (...a) => { if (prev) { try { prev(...a); } catch (e) { console.error(e); } } try { fn(...a); } catch (e) { console.error(e); } }; };
export function ensureWorkflows() {
  const d = db().delivery; if (d.workflows.length) return;
  d.workflows.push({ id: 'wf-agency', name: 'Agency project', stages: AGENCY.slice() }, { id: 'wf-simple', name: 'Simple service', stages: SIMPLE.slice() });
}
export function startProject(contactId, { name, workflowId = 'wf-agency', due = 0, value = 0, from = '' } = {}) {
  ensureWorkflows(); const s = db(), wf = s.delivery.workflows.find(w => w.id === workflowId) || s.delivery.workflows[0];
  if (from && s.delivery.projects.some(p => p.from === from)) return null;
  const p = { id: uid('pj'), name: name || 'New project', contactId, workflowId: wf.id, stage: wf.stages[0], status: 'active', value, due, from, created: Date.now(), tasks: [], qa: QA_DEFAULT.map(t => ({ t, done: false })), time: [], files: [] };
  wf.stages.forEach((st, i) => p.tasks.push({ id: uid('tk'), title: st, stage: st, done: i === 0 && wf.id === 'wf-agency' && from.startsWith('sign'), due: due ? Date.now() + (due - Date.now()) * (i + 1) / wf.stages.length : 0 }));
  s.delivery.projects.unshift(p); if (contactId) log(contactId, 'note', `Project started: ${p.name}`); save(); return p;
}
export const progress = p => { const t = p.tasks || []; return t.length ? Math.round(t.filter(x => x.done).length / t.length * 100) : 0; };
export const spent = p => (p.time || []).reduce((a, x) => a + (+x.mins || 0), 0) / 60;
export function slaState(r) { const sla = db().delivery.sla, h = (Date.now() - r.created) / 36e5; if (r.status === 'done') return 'ok'; return h > sla.resolve ? 'breach' : h > sla.response * (r.acknowledged ? 3 : 1) ? 'warn' : 'ok'; }
export function capacity() {
  const s = db(), team = s.delivery.team, hrs = team.reduce((a, t) => a + (+t.hours || 0), 0), wk = Date.now() - 7 * 864e5;
  const logged = s.delivery.projects.flatMap(p => p.time || []).filter(t => t.date > wk).reduce((a, t) => a + t.mins / 60, 0);
  const open = s.delivery.projects.filter(p => p.status === 'active').length; return { hrs, logged, open, pct: hrs ? Math.round(logged / hrs * 100) : 0 };
}
export function installDeliveryHooks() {
  if (installDeliveryHooks.on) return; installDeliveryHooks.on = true;
  addHook('signed', p => { const s = db(); if (s.settings.autoProject === false) return; startProject(p.contactId, { name: p.title.replace(/^Proposal for /, ''), value: p.total, from: 'sign:' + p.id }); });
  addHook('dealWon', d => { const s = db(); if (s.settings.autoProject === false) return; if (s.proposals.some(p => p.dealId === d.id && p.status === 'signed')) return; startProject(d.contactId, { name: d.title || 'New project', value: d.value, from: 'deal:' + d.id }); });
}
