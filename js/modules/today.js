import { $, $$, on, ic } from '../core/dom.js';
import { db, mutate, log } from '../core/store.js';
import { pageHead, esc, toast, modal, empty, fld, inp, sel, badge, avatar } from '../core/ui.js';
import { fmt, startOfDay, DAY } from '../core/util.js';
import { openEmail, openSms, placeCall } from '../engine/comms.js';
import { nextActions } from '../engine/nextaction.js';
import { dueSteps, completeStep, addTask, contactById, fullName, merge, mailto, smsto, tel } from '../engine/crm.js';

export default function today(root, { query, go }) {
  const draw = () => {
    const s = db(), now = Date.now(), eod = startOfDay() + DAY, open = s.tasks.filter(t => !t.done).sort((a, b) => a.due - b.due);
    const over = open.filter(t => t.due < startOfDay()), tod = open.filter(t => t.due >= startOfDay() && t.due < eod), later = open.filter(t => t.due >= eod).slice(0, 15), steps = dueSteps(now);
    const appts = s.appointments.filter(a => a.status === 'scheduled' && a.start >= startOfDay() && a.start < eod).sort((a, b) => a.start - b.start);
    const na = nextActions(6);
    const hot = s.contacts.filter(c => c.status === 'lead' && !c.lastContact && !c.dnc).slice(0, 6);
    const total = over.length + tod.length + steps.length + appts.length;
    const taskRow = t => { const c = t.contactId && contactById(t.contactId); return `<div class="row li" style="padding:10px 4px"><input type="checkbox" data-done="${t.id}"><div style="flex:1;min-width:0"><div class="sm"><b>${esc(t.title)}</b></div><div class="xs mut">${c ? `<a href="#/contacts/${c.id}">${esc(fullName(c))}</a> · ` : ''}${fmt.short(t.due)}</div></div>${c?.phone ? `<a class="icb" href="${tel(c.phone)}" title="Call">${ic('phone', 16)}</a>` : ''}</div>`; };
    root.innerHTML = pageHead('Today', total ? `${total} thing${total > 1 ? 's' : ''} to do. Work top-to-bottom — the order matters.` : 'You’re all caught up.', `<button class="btn pri" id="nt">${ic('plus', 16)} Add task</button>`) +
      (!total && !later.length && !hot.length ? empty('check', 'Nothing due today', 'When leads arrive, PILOT queues the next follow-up here automatically. Use the time to launch traffic or improve a page.', `<a class="btn pri" href="#/roadmap">See your next step</a>`) : `<div class="grid g2" style="align-items:start"><div class="col">
      ${na.length ? `<div class="card"><div class="card-h"><h3>${ic('bolt', 16)} Next best actions</h3><span class="badge">${na.length}</span></div><div class="card-b" style="padding-top:4px">${na.map(({ c, a }) => `<div class="row li" style="padding:10px 4px">${avatar(fullName(c))}<div style="flex:1;min-width:0"><b class="sm"><a href="#/contacts/${c.id}">${esc(fullName(c))}</a>: ${esc(a.label)}</b><div class="xs mut">Why: ${esc(a.why)}</div></div>${a.act?.href ? `<a class="btn sm" href="${a.act.href}">Open</a>` : `<a class="btn sm" href="#/contacts/${c.id}">Go</a>`}</div>`).join('')}</div></div>` : ''}
      ${hot.length ? `<div class="card"><div class="card-h"><h3>${ic('bolt', 16)} Speed to lead</h3><span class="badge warn">${hot.length} never contacted</span></div><div class="card-b" style="padding-top:4px">${hot.map(c => `<div class="row li" style="padding:10px 4px">${avatar(fullName(c))}<div style="flex:1;min-width:0"><b class="sm ell">${esc(fullName(c))}</b><div class="xs mut">${fmt.ago(c.created)} · ${esc(c.source)}</div></div>${c.phone ? `<a class="btn sm pri" href="${tel(c.phone)}" data-called="${c.id}">${ic('phone', 14)} Call</a>` : ''}<a class="btn sm" href="#/contacts/${c.id}">Open</a></div>`).join('')}</div></div>` : ''}
      ${over.length ? `<div class="card"><div class="card-h"><h3 style="color:var(--bad)">Overdue</h3><span class="badge bad">${over.length}</span></div><div class="card-b" style="padding-top:4px">${over.map(taskRow).join('')}</div></div>` : ''}
      <div class="card"><div class="card-h"><h3>Tasks for today</h3><span class="badge">${tod.length}</span></div><div class="card-b" style="padding-top:4px">${tod.map(taskRow).join('') || '<p class="mut sm">Nothing scheduled for today.</p>'}</div></div>
      ${later.length ? `<div class="card"><div class="card-h"><h3>Coming up</h3></div><div class="card-b" style="padding-top:4px">${later.map(taskRow).join('')}</div></div>` : ''}</div>
      <div class="col"><div class="card"><div class="card-h"><h3>${ic('zap', 16)} Follow-ups due</h3><span class="badge">${steps.length}</span></div><div class="card-b" style="padding-top:4px">${steps.length ? steps.slice(0, 25).map(({ e, seq, step, c, due }) => `<div class="li" style="padding:12px 4px"><div class="row jb"><div style="min-width:0"><b class="sm ell">${esc(fullName(c))}</b><div class="xs mut">${esc(seq.name)} · step ${e.idx + 1}/${seq.steps.length} · ${step.channel === 'sms' ? 'Text' : 'Email'}</div></div><span class="xs ${due < startOfDay() ? '' : 'mut'}" style="${due < startOfDay() ? 'color:var(--bad)' : ''}">${fmt.ago(due)}</span></div><div class="xs mut mt8 pl" style="max-height:44px;overflow:hidden">${esc(merge(step.body, c).slice(0, 150))}…</div><div class="row mt8"><button class="btn sm pri" data-send="${e.id}">${ic(step.channel === 'sms' ? 'message' : 'mail', 14)} Send</button><button class="btn sm ghost" data-skip="${e.id}">Skip</button></div></div>`).join('') : '<p class="mut sm">No sequence steps due. New leads are enrolled automatically by your automations.</p>'}</div></div>
      <div class="card"><div class="card-h"><h3>${ic('calendar', 16)} Today’s calls</h3></div><div class="card-b" style="padding-top:4px">${appts.map(a => { const c = contactById(a.contactId); return `<div class="row li" style="padding:10px 4px"><span class="badge info">${fmt.time(a.start)}</span><div style="flex:1;min-width:0"><b class="sm ell">${esc(a.title)}</b></div>${c ? `<a class="btn sm" href="#/contacts/${c.id}">Open</a>` : ''}</div>`; }).join('') || '<p class="mut sm">No calls booked today.</p>'}</div></div></div></div>`);
    $('#nt')?.addEventListener('click', newTask);
  };
  const newTask = () => {
    const s = db(), m = modal({ title: 'Add task', body: `<div class="frm" id="tf">${fld('Task', inp('title', ''))}<div class="frm c2">${fld('Due', inp('due', new Date().toISOString().slice(0, 10), 'type="date"'))}${fld('Type', sel('type', ['todo', 'call', 'email', 'text'], 'todo'))}</div>${fld('Related contact (optional)', sel('c', [['', '—'], ...s.contacts.slice(0, 300).map(c => [c.id, fullName(c)])], ''))}</div>`, actions: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Add', cls: 'pri', onClick: () => { const f = Object.fromEntries($$('#tf [name]', m.el).map(i => [i.name, i.value])); if (!f.title) return false; addTask({ title: f.title, due: new Date(f.due + 'T09:00').getTime(), contactId: f.c, type: f.type }); draw(); } }] });
  };
  draw(); if (query.new) newTask();
  on(root, 'change', '[data-done]', (e, t) => { mutate(s => { const x = s.tasks.find(y => y.id === t.dataset.done); x.done = true; x.doneAt = Date.now(); if (x.contactId) log(x.contactId, 'task', 'Task done: ' + x.title); }); setTimeout(draw, 200); });
  on(root, 'click', '[data-called]', (e, t) => { e.preventDefault(); const cc = contactById(t.dataset.called); placeCall({ to: cc.phone, name: fullName(cc), contact: cc }); mutate(() => { log(t.dataset.called, 'call', 'Call started'); contactById(t.dataset.called).lastContact = Date.now(); }); setTimeout(draw, 500); });
  on(root, 'click', '[data-send]', (e, t) => {
    const x = dueSteps().find(d => d.e.id === t.dataset.send); if (!x) return; const { step, c } = x, body = merge(step.body, c), subj = merge(step.subject || '', c);
    if (step.channel === 'sms' ? !c.phone : !c.email) { toast(`${fullName(c)} has no ${step.channel === 'sms' ? 'phone' : 'email'}. Skipped.`, 'err'); completeStep(x.e.id, true); return draw(); }
    completeStep(x.e.id); if (step.channel === 'sms') openSms({ to: c.phone, body, name: fullName(c) }); else openEmail({ to: c.email, subject: subj, body }); setTimeout(draw, 300);
  });
  on(root, 'click', '[data-skip]', (e, t) => { completeStep(t.dataset.skip, true); draw(); });
}
