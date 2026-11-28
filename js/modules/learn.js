import { $, on, ic } from '../core/dom.js';
import { pageHead, esc, empty } from '../core/ui.js';
import { KB } from '../data/kb.js';

/* Playbook reader. Body syntax is documented at the top of data/kb2.js. */
const CAT_IC = { 'Start here': 'rocket', Offer: 'tag', Funnels: 'target', Pages: 'globe', Video: 'play', Traffic: 'megaphone', Metrics: 'trend', Convert: 'phone', Nurture: 'mail', Compliance: 'shield', Niche: 'briefcase', Optimize: 'refresh', Audience: 'users' };
const inline = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
const read = a => Math.max(1, Math.round(String(a.body).split(/\s+/).length / 200));
const plain = a => String(a.body).replace(/^(#+ |TIP:|WARNING:|NOTE:|• |- |\d+\. )/gm, '').replace(/\*\*/g, '').replace(/\n+/g, ' ').trim();

export function renderBody(src) {
  const out = []; let list = null;
  const flush = () => { if (list) { out.push(`<${list.t} class="pb-${list.t}">${list.items.map(i => `<li>${inline(i)}</li>`).join('')}</${list.t}>`); list = null; } };
  String(src).split(/\n/).forEach(raw => {
    const l = raw.trimEnd(); let m;
    if (!l.trim()) { flush(); return; }
    if ((m = l.match(/^#{2,3}\s+(.+)/))) { flush(); out.push(`<h3 class="pb-h">${inline(m[1])}</h3>`); return; }
    if ((m = l.match(/^(TIP|WARNING|NOTE):\s*(.+)/))) { flush(); const k = m[1].toLowerCase(); out.push(`<div class="pb-call ${k}"><span>${ic(k === 'tip' ? 'sparkles' : k === 'warning' ? 'alert' : 'info', 16)}</span><div><b>${k === 'tip' ? 'Pro tip' : k === 'warning' ? 'Watch out' : 'Note'}</b>${inline(m[2])}</div></div>`); return; }
    if ((m = l.match(/^(?:•|-)\s+(.+)/))) { if (!list || list.t !== 'ul') { flush(); list = { t: 'ul', items: [] }; } list.items.push(m[1]); return; }
    if ((m = l.match(/^\d+\.\s+(.+)/))) { if (!list || list.t !== 'ol') { flush(); list = { t: 'ol', items: [] }; } list.items.push(m[1]); return; }
    flush(); out.push(`<p>${inline(l)}</p>`);
  });
  flush(); return out.join('');
}

export default function view(root, { go, parts }) {
  let cat = 'All', q = '';
  const cats = ['All', ...new Set(KB.map(a => a.cat))];
  const article = a => {
    const sib = KB.filter(x => x.cat === a.cat), i = sib.findIndex(x => x.id === a.id), prev = sib[i - 1], next = sib[i + 1];
    root.innerHTML = `<div class="pb-wrap"><button class="btn ghost sm" data-back>${ic('chevL', 14)} All playbooks</button>
    <article class="pb-art"><header class="pb-hero"><span class="pb-ic">${ic(CAT_IC[a.cat] || 'info', 22)}</span><div><span class="badge pri">${esc(a.cat)}</span><h1>${esc(a.title)}</h1><p class="xs mut">${read(a)} min read</p></div></header>
    <div class="pb-body">${renderBody(a.body)}</div>
    ${a.act ? `<div class="pb-cta"><div><b>Put it into practice</b><div class="sm mut">Do this step now, inside PILOT.</div></div><button class="btn pri" data-go="${esc(a.act.r)}">${esc(a.act.l)} ${ic('arrowR', 15)}</button></div>` : ''}
    <nav class="pb-nav">${prev ? `<button class="pb-n" data-art="${prev.id}"><small>${ic('chevL', 12)} Previous</small><b>${esc(prev.title)}</b></button>` : '<span></span>'}${next ? `<button class="pb-n r" data-art="${next.id}"><small>Next ${ic('chevR', 12)}</small><b>${esc(next.title)}</b></button>` : '<span></span>'}</nav></article></div>`;
    root.scrollIntoView?.(); window.scrollTo?.(0, 0);
  };
  const list = () => {
    root.innerHTML = pageHead('Playbooks', 'Short, practical guides for every stage. The same knowledge your Coach uses to answer questions.') + `<div class="pb-tools"><input class="inp" id="kq" placeholder="Search playbooks…" value="${esc(q)}"><div class="pb-cats">${cats.map(c => `<button class="pb-cat ${c === cat ? 'on' : ''}" data-c="${esc(c)}">${c !== 'All' ? ic(CAT_IC[c] || 'info', 14) : ''}${esc(c)}</button>`).join('')}</div></div><div id="kbl"></div>`;
    draw();
    $('#kq').oninput = e => { q = e.target.value; draw(); };
  };
  const draw = () => {
    const l = KB.filter(a => (cat === 'All' || a.cat === cat) && (!q || (a.title + ' ' + a.tags + ' ' + a.body).toLowerCase().includes(q.toLowerCase())));
    $('#kbl').innerHTML = l.length ? `<div class="pb-grid">${l.map(a => `<button class="pb-card" data-art="${a.id}"><span class="pb-ic sm">${ic(CAT_IC[a.cat] || 'info', 18)}</span><span class="pb-cc">${esc(a.cat)}</span><h3>${esc(a.title)}</h3><p>${esc(plain(a).slice(0, 118))}…</p><span class="pb-rt">${read(a)} min read ${ic('arrowR', 13)}</span></button>`).join('')}</div>` : empty('search', 'No playbooks match', 'Try a different search, or ask the Coach.');
  };
  on(root, 'click', '[data-c]', (e, t) => { cat = t.dataset.c; list(); });
  on(root, 'click', '[data-art]', (e, t) => { const a = KB.find(x => x.id === t.dataset.art); if (a) { history.replaceState(null, '', '#/learn/' + a.id); article(a); } });
  on(root, 'click', '[data-back]', () => { history.replaceState(null, '', '#/learn'); list(); });
  on(root, 'click', '[data-go]', (e, t) => go(t.dataset.go));
  const a0 = parts[0] && KB.find(x => x.id === parts[0]); a0 ? article(a0) : list();
}
