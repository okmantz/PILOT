import { nextAction } from '../engine/nextaction.js';
import { $, $$, on, ic } from '../core/dom.js';
import { db, mutate, coreOffer } from '../core/store.js';
import { pageHead, esc, toast, modal, empty, fld, inp, sel, badge, avatar } from '../core/ui.js';
import { fmt } from '../core/util.js';
import { moveDeal, createDeal, contactById, fullName } from '../engine/crm.js';

export default function pipeline(root, { go }) {
  const draw = () => {
    const s = db(), open = s.deals.filter(d => !['won', 'lost'].includes(d.stage)), forecast = open.reduce((t, d) => t + d.value * (s.stages.find(x => x.id === d.stage)?.p || 0), 0), won = s.deals.filter(d => d.stage === 'won').reduce((t, d) => t + d.value, 0);
    root.innerHTML = pageHead('Pipeline', 'Drag deals between stages. Every move is logged and can trigger automations.', `<button class="btn pri" id="nd">${ic('plus', 16)} New deal</button>`) + `<div class="grid mb16" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr))">${[['Open deals', open.length], ['Open value', fmt.money(open.reduce((t, d) => t + d.value, 0))], ['Weighted forecast', fmt.money(forecast)], ['Won revenue', fmt.money(won)]].map(([l, v]) => `<div class="card kpi"><div class="l">${l}</div><div class="v" style="font-size:22px">${v}</div></div>`).join('')}</div>` +
      (s.deals.length ? '' : `<div class="callout mb16"><span>${ic('info', 18)}</span><div class="sm">No deals yet. Deals are created automatically when a lead comes in through a form — or add one manually.</div></div>`) +
      `<div class="kan">${s.stages.map(st => { const ds = s.deals.filter(d => d.stage === st.id); return `<div class="kcol" data-stage="${st.id}"><div class="kcol-h"><i style="background:${st.color}"></i><b>${esc(st.name)}</b><span class="badge">${ds.length}</span><span class="sp"></span><span class="xs mut">${fmt.money(ds.reduce((t, d) => t + d.value, 0))}</span></div><div class="kcol-b">${ds.map(d => { const c = contactById(d.contactId); return `<div class="kcard" draggable="true" data-deal="${d.id}"><div class="row">${avatar(c ? fullName(c) : '?')}<div style="min-width:0"><b class="ell sm">${esc(c ? fullName(c) : 'Unknown')}</b><div class="xs mut ell">${esc(c ? d.title.replace(fullName(c) + ' — ', '') : d.title)}</div></div></div><div class="row jb mt8"><b class="sm">${fmt.money(d.value)}</b><span class="xs mut">${fmt.ago(d.created)}</span></div>${c && !['won', 'lost'].includes(d.stage) ? (a => a.urgency ? `<div class="xs mt8" title="${esc(a.why)}" style="color:var(--brand2)">Next: ${esc(a.label)}</div>` : '')(nextAction(c)) : ''}${innerWidth < 900 ? `<select class="inp mt8" data-mv="${d.id}" style="padding:5px 8px">${s.stages.map(x => `<option value="${x.id}" ${x.id === d.stage ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select>` : ''}</div>`; }).join('')}</div></div>`; }).join('')}</div>`;
    $('#nd').onclick = newDeal;
  };
  const newDeal = () => {
    const s = db(); if (!s.contacts.length) { toast('Add a contact first', 'err'); return go('/contacts?new=1'); }
    const m = modal({ title: 'New deal', body: `<div class="frm" id="df">${fld('Contact', sel('c', s.contacts.slice(0, 300).map(c => [c.id, fullName(c)]), s.contacts[0].id))}${fld('Deal title', inp('title', ''))}<div class="frm c2">${fld('Value ($)', inp('value', coreOffer(s)?.price || s.profile.price || 997, 'type="number"'))}${fld('Stage', sel('stage', s.stages.map(x => [x.id, x.name]), 'new'))}</div></div>`, actions: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Create', cls: 'pri', onClick: () => { const f = Object.fromEntries($$('#df [name]', m.el).map(i => [i.name, i.value])); const d = createDeal(f.c, { title: f.title || undefined, value: f.value, stage: f.stage }); if (d) draw(); } }] });
  };
  draw();
  let drag = null;
  root.addEventListener('dragstart', e => { const k = e.target.closest?.('[data-deal]'); if (!k) return; drag = k.dataset.deal; k.classList.add('drag'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', drag); } catch { } });
  root.addEventListener('dragend', e => { $$('.kcard.drag,.kcol.over', root).forEach(x => x.classList.remove('drag', 'over')); });
  root.addEventListener('dragover', e => { const c = e.target.closest?.('.kcol'); if (c && drag) { e.preventDefault(); $$('.kcol.over', root).forEach(x => x !== c && x.classList.remove('over')); c.classList.add('over'); } });
  root.addEventListener('drop', e => { const c = e.target.closest?.('.kcol'); if (!c || !drag) return; e.preventDefault(); const id = drag; drag = null; moveDeal(id, c.dataset.stage); if (c.dataset.stage === 'won') { import('../core/ui.js').then(u => u.confetti && u.confetti()); } draw(); });
  on(root, 'change', '[data-mv]', (e, t) => { moveDeal(t.dataset.mv, t.value); draw(); });
  on(root, 'click', '.kcard', (e, t) => { if (e.target.closest('select')) return; const d = db().deals.find(x => x.id === t.dataset.deal); if (d) go('/contacts/' + d.contactId); });
}
