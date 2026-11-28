import { $, $$, on, ic } from '../core/dom.js';
import { db, mutate } from '../core/store.js';
import { pageHead, esc, toast, confetti } from '../core/ui.js';
import { ROADMAP, stepDone, progress } from '../data/roadmap.js';

export default function view(root, { go }) {
  let open = null, filter = 'all', exp = null;
  const row = (st, s, num) => {
    const done = stepDone(st, s), auto = !!st.check, isX = exp === st.id;
    return `<div class="rm-step ${done ? 'done' : ''} ${isX ? 'open' : ''}">
      <button class="rm-tick ${done ? 'done' : ''}" data-tick="${st.id}" title="${auto && !s.roadmap.done[st.id] ? 'Completes automatically when you do it. Click to tick manually.' : 'Toggle'}">${done ? ic('check', 14) : ''}</button>
      <div class="rm-main"><button class="rm-title" data-x="${st.id}"><span>${esc(st.title)}</span>${st.opt ? '<i class="rm-opt">Optional</i>' : ''}<em class="xs mut">${esc(st.est || '')}</em></button>
        <p class="sm mut">${esc(st.why)}</p>
        ${isX ? `<div class="rm-more">${st.how?.length ? `<div class="up mb8">How to do it</div><ol>${st.how.map(h => `<li>${esc(h)}</li>`).join('')}</ol>` : ''}${st.tip ? `<div class="rm-tip">${ic('sparkles', 15)}<span><b>Pro tip.</b> ${esc(st.tip)}</span></div>` : ''}</div>` : ''}
      </div>
      <div class="rm-act"><button class="btn sm ${done ? 'ghost' : 'pri'}" data-go="${st.route}">${esc(st.cta)} ${ic('arrowR', 14)}</button>${st.how?.length || st.tip ? `<button class="btn sm ghost" data-x="${st.id}" aria-label="Details">${ic(isX ? 'x' : 'info', 14)}</button>` : ''}</div></div>`;
  };
  const draw = () => {
    const s = db(), pg = progress(s); if (open === null) open = pg.next?.phase?.id || ROADMAP[0].id;
    const nextPhase = pg.next && ROADMAP.find(p => p.steps.some(x => x.id === pg.next.id));
    const total = pg.total, optional = ROADMAP.flatMap(p => p.steps).filter(x => x.opt).length;
    root.innerHTML = pageHead('Launch Roadmap', `${total} steps, in the exact order a real launch happens. Steps check themselves off as you build, or tick them yourself.`, `<span class="badge pri">${pg.done}/${total} complete</span>`) +
      `<div class="card pad mb16 rm-hero"><div class="row wrap" style="gap:22px"><div class="ring" style="--p:${pg.pct}"><b>${pg.pct}%</b></div><div style="flex:1;min-width:220px"><div class="up">Do this next${nextPhase ? ` · ${esc(nextPhase.title)}` : ''}</div>${pg.next ? `<h2 style="font-size:21px;margin:5px 0">${esc(pg.next.title)}</h2><p class="mut sm">${esc(pg.next.why)}</p>` : '<h2>All done. Time to scale.</h2>'}</div>${pg.next ? `<button class="btn pri lg" data-go="${pg.next.route}">${esc(pg.next.cta)} ${ic('arrowR', 16)}</button>` : ''}</div>
      <div class="rm-phases mt16">${ROADMAP.map((p, i) => { const d = p.steps.filter(x => stepDone(x, s)).length, all = d === p.steps.length; return `<button class="rm-ph ${open === p.id ? 'on' : ''} ${all ? 'done' : ''}" data-ph="${p.id}" title="${esc(p.title)}"><span>${all ? ic('check', 11) : i + 1}</span><i style="--p:${Math.round(d / p.steps.length * 100)}%"></i></button>`; }).join('')}</div></div>
      <div class="row jb wrap mb16" style="gap:10px"><div class="seg"><button data-f="all" class="${filter === 'all' ? 'on' : ''}">All steps</button><button data-f="todo" class="${filter === 'todo' ? 'on' : ''}">To do</button><button data-f="done" class="${filter === 'done' ? 'on' : ''}">Done</button></div><span class="xs mut">${optional} optional steps can be skipped without hurting your launch.</span></div>` +
      ROADMAP.map((p, pi) => {
        const d = p.steps.filter(x => stepDone(x, s)).length, isOpen = open === p.id, list = p.steps.filter(x => filter === 'all' || (filter === 'done') === stepDone(x, s));
        if (!list.length && filter !== 'all') return '';
        return `<div class="card mb16 rm-phase ${isOpen ? 'open' : ''}" id="ph-${p.id}"><button class="card-h rm-ph-h" data-ph="${p.id}"><span class="step-n ${d === p.steps.length ? 'done' : ''}">${d === p.steps.length ? ic('check', 15) : pi + 1}</span><div style="flex:1"><h3>${esc(p.title)}</h3><div class="xs mut">${esc(p.blurb)}</div></div><span class="mut sm">${d}/${p.steps.length}</span><span class="rm-chev">${ic('chevR', 16)}</span></button>
        ${isOpen ? `<div class="card-b" style="padding-top:0"><div class="rm-list">${list.map((st, i) => row(st, s, i + 1)).join('')}</div></div>` : ''}</div>`;
      }).join('');
  };
  draw();
  on(root, 'click', '[data-go]', (e, t) => go(t.dataset.go));
  on(root, 'click', '[data-ph]', (e, t) => { const id = t.dataset.ph; open = open === id && !t.classList.contains('rm-ph') ? '' : id; draw(); $('#ph-' + id, root)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  on(root, 'click', '[data-f]', (e, t) => { filter = t.dataset.f; draw(); });
  on(root, 'click', '[data-x]', (e, t) => { exp = exp === t.dataset.x ? null : t.dataset.x; const y = window.scrollY; draw(); window.scrollTo(0, y); });
  on(root, 'click', '[data-tick]', (e, t) => { const id = t.dataset.tick, was = progress(db()).done; mutate(s => { s.roadmap.done[id] = !s.roadmap.done[id]; }); const y = window.scrollY; draw(); window.scrollTo(0, y); if (progress(db()).done > was) { confetti(); toast('Nice. Step complete.'); } });
}
