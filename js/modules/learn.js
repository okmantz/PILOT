import { $, on, ic } from '../core/dom.js';
import { pageHead, esc, modal, empty } from '../core/ui.js';
import { mdLite } from '../core/util.js';
import { KB } from '../data/kb.js';

export default function view(root, { go, parts }) {
  let cat = 'All', q = '';
  const cats = ['All', ...new Set(KB.map(a => a.cat))];
  const openArt = a => { const m = modal({ title: esc(a.title), size: 'lg', body: `<div class="prose-app">${mdLite(a.body)}</div>`, actions: [{ label: 'Close', cls: 'ghost' }, ...(a.act ? [{ label: a.act.l + ' →', cls: 'pri', onClick: () => go(a.act.r) }] : [])] }); };
  const draw = () => {
    const list = KB.filter(a => (cat === 'All' || a.cat === cat) && (!q || (a.title + a.tags + a.body).toLowerCase().includes(q.toLowerCase())));
    $('#kbl').innerHTML = list.length ? list.map(a => `<button class="card pad hov" data-a="${a.id}" style="text-align:left"><span class="badge pri">${a.cat}</span><h3 style="margin:10px 0 6px;font-size:16px">${esc(a.title)}</h3><p class="sm mut">${esc(a.body.replace(/\*\*/g, '').slice(0, 120))}…</p></button>`).join('') : empty('search', 'No articles match', 'Try a different search — or ask the Coach (bottom right).');
  };
  root.innerHTML = pageHead('Playbooks', 'Short, practical guides for every stage — the same knowledge your Coach uses to answer questions.') + `<div class="row wrap mb16"><input class="inp" id="kq" placeholder="Search playbooks…" style="max-width:320px"><div class="row wrap gap6">${cats.map(c => `<button class="chip ${c === cat ? 'on' : ''}" data-c="${c}">${c}</button>`).join('')}</div></div><div class="grid gauto" id="kbl"></div>`;
  draw();
  $('#kq').oninput = e => { q = e.target.value; draw(); };
  on(root, 'click', '[data-c]', (e, t) => { cat = t.dataset.c; root.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('on', x === t)); draw(); });
  on(root, 'click', '[data-a]', (e, t) => openArt(KB.find(a => a.id === t.dataset.a)));
  if (parts[0]) { const a = KB.find(x => x.id === parts[0]); if (a) openArt(a); }
}
