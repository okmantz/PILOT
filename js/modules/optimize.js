import { $, on, ic } from '../core/dom.js';
import { db, mutate } from '../core/store.js';
import { pageHead, esc, toast, badge, help } from '../core/ui.js';
import { kpis, guide } from '../core/ui2.js';
import { audit, apply, snapshot, isFunnelPage } from '../engine/cro.js';

export default function optimize(root, { parts }) {
  let open = parts[0] || '', undo = null;
  const draw = () => {
    const pages = db().pages.map(p => ({ p, a: audit(p) })), avg = pages.length ? Math.round(pages.reduce((x, y) => x + y.a.score, 0) / pages.length) : 0;
    root.innerHTML = pageHead('Conversion Optimizer', 'Checks every page and funnel step against what makes visitors act. Fix most issues in one click.') + kpis([['Average score', avg + '/100', '', avg >= 80 ? 'ok' : avg >= 55 ? 'warn' : 'bad'], ['Pages checked', pages.length], ['Issues to fix', pages.reduce((a, x) => a + x.a.checks.filter(c => !c.ok).length, 0)]]) +
      (undo ? `<div class="callout"><span>${ic('check', 16)}</span><div>${esc(undo.msg)} <button class="btn sm" id="undo">Undo</button></div></div>` : '') +
      (pages.length ? pages.sort((a, b) => a.a.score - b.a.score).map(({ p, a }) => `<div class="card pad mt16"><div class="row jb wrap" style="gap:8px"><div><b>${esc(p.name)}</b> ${isFunnelPage(p.id) ? badge('Funnel step') : ''}<div class="xs mut">${a.checks.filter(c => !c.ok).length} to fix</div></div><div class="row" style="gap:8px"><b style="font-size:22px;color:var(--${a.score >= 80 ? 'ok' : a.score >= 55 ? 'warn' : 'bad'})">${a.score}</b><button class="btn sm" data-o="${p.id}">${open === p.id ? 'Hide' : 'Review'}</button><a class="btn sm ghost" href="#/sites/${p.id}">Edit page</a></div></div>${open === p.id ? `<div class="mt16">${a.checks.map(c => `<div class="row" style="gap:10px;padding:10px 0;border-top:1px solid var(--line);align-items:flex-start"><span style="color:var(--${c.ok ? 'ok' : 'warn'})">${ic(c.ok ? 'check' : 'alert', 18)}</span><div style="flex:1"><b class="sm">${esc(c.label)}</b>${c.ok ? '' : `<div class="xs mut">${esc(c.why)}</div>`}</div>${!c.ok && c.fix ? `<button class="btn sm pri" data-fx="${p.id}|${c.id}">Fix</button>` : ''}</div>`).join('')}${a.checks.some(c => !c.ok && c.fix) ? `<button class="btn mt8" data-fa="${p.id}">Fix everything fixable</button>` : ''}</div>` : ''}</div>`).join('') : guide('No pages yet', 'Build a page or funnel first, then come back to optimize it.'));
  };
  const doFix = (id, cids) => { const p = db().pages.find(x => x.id === id), snap = snapshot(p); let msg = []; mutate(() => { cids.forEach(cid => { const c = audit(p).checks.find(x => x.id === cid); if (c && !c.ok && c.fix) msg.push(apply(p, c.fix)); }); }); undo = { id, snap, msg: msg.join(' ') + ' Open the page to edit the text.' }; draw(); };
  on(root, 'click', '[data-o]', (e, t) => { open = open === t.dataset.o ? '' : t.dataset.o; draw(); });
  on(root, 'click', '[data-fx]', (e, t) => { const [id, cid] = t.dataset.fx.split('|'); doFix(id, [cid]); });
  on(root, 'click', '[data-fa]', (e, t) => { const id = t.dataset.fa, p = db().pages.find(x => x.id === id); doFix(id, audit(p).checks.filter(c => !c.ok && c.fix).map(c => c.id)); });
  on(root, 'click', '#undo', () => { const p = db().pages.find(x => x.id === undo.id); mutate(() => { const o = JSON.parse(undo.snap); p.settings = o.settings; p.blocks = o.blocks; }); undo = null; draw(); });
  draw();
}
