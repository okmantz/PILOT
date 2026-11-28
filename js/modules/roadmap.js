import { $, $$, on, ic } from '../core/dom.js';
import { db, mutate } from '../core/store.js';
import { pageHead, esc, toast, confetti } from '../core/ui.js';
import { ROADMAP, stepDone, progress } from '../data/roadmap.js';

export default function view(root, { go }) {
  let open = null;
  const draw = () => {
    const s = db(), pg = progress(s); if (open === null) open = pg.next?.phase.id || ROADMAP[0].id;
    root.innerHTML = pageHead('Launch Roadmap', 'The exact path from first idea to paying customers. Steps check themselves off as you build — or tick them manually.', `<span class="badge pri">${pg.done}/${pg.total} complete</span>`) +
      `<div class="card pad mb16 row wrap" style="gap:20px"><div class="ring" style="--p:${pg.pct}"><b>${pg.pct}%</b></div><div style="flex:1;min-width:220px"><div class="up">Do this next</div>${pg.next ? `<h2 style="font-size:20px;margin:5px 0">${esc(pg.next.title)}</h2><p class="mut sm">${esc(pg.next.why)}</p>` : '<h2>All done 🎉</h2>'}</div>${pg.next ? `<button class="btn pri lg" data-go="${pg.next.route}">${esc(pg.next.cta)} ${ic('arrowR', 16)}</button>` : ''}</div>` +
      ROADMAP.map((p, pi) => { const d = p.steps.filter(x => stepDone(x, s)).length, isOpen = open === p.id; return `<div class="card mb16"><button class="card-h" data-ph="${p.id}" style="width:100%;background:none;border:0;padding:16px 18px;text-align:left;cursor:pointer"><span class="step-n ${d === p.steps.length ? 'done' : ''}">${d === p.steps.length ? ic('check', 15) : pi + 1}</span><div style="flex:1"><h3>${esc(p.title)}</h3><div class="xs mut">${esc(p.blurb)}</div></div><span class="mut sm">${d}/${p.steps.length}</span>${ic(isOpen ? 'chevU' : 'chevD', 18, 'mut')}</button>
      ${isOpen ? `<div class="card-b" style="padding-top:0"><div class="list">${p.steps.map(st => { const done = stepDone(st, s), auto = !!st.check; return `<div class="li" style="align-items:flex-start"><button class="step-n ${done ? 'done' : ''}" data-tick="${st.id}" title="${auto && !s.roadmap.done[st.id] ? 'Completes automatically' : 'Toggle'}" style="cursor:pointer">${done ? ic('check', 14) : ''}</button><div style="flex:1;min-width:0"><div class="b" style="${done ? 'text-decoration:line-through;opacity:.6' : ''}">${esc(st.title)}</div><div class="sm mut">${esc(st.why)}</div><div class="xs mut2 mt8">⏱ ${st.est}${auto ? ' · auto-detected' : ''}</div></div><button class="btn sm ${done ? 'ghost' : 'pri'}" data-go="${st.route}">${esc(st.cta)}</button></div>`; }).join('')}</div></div>` : ''}</div>`; }).join('');
  };
  draw();
  on(root, 'click', '[data-go]', (e, t) => go(t.dataset.go));
  on(root, 'click', '[data-ph]', (e, t) => { open = open === t.dataset.ph ? '' : t.dataset.ph; draw(); });
  on(root, 'click', '[data-tick]', (e, t) => { const id = t.dataset.tick, was = progress(db()).done; mutate(s => { s.roadmap.done[id] = !s.roadmap.done[id]; }); draw(); if (progress(db()).done > was) { confetti(); toast('Nice — step complete'); } });
}
