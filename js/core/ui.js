import { $, $$, html, on, ic } from './dom.js';
import { esc, initials } from './util.js';
export { esc };

/* toast */
export function toast(msg, type = 'ok') {
  let box = $('.toasts'); if (!box) { box = html('<div class="toasts"></div>'); document.body.appendChild(box); }
  const t = html(`<div class="toast ${type === 'ok' ? '' : type}">${esc(msg)}</div>`); box.appendChild(t);
  setTimeout(() => { t.style.opacity = 0; t.style.transition = '.3s'; setTimeout(() => t.remove(), 300); }, 2800);
}

/* modal */
export function modal({ title = '', body = '', actions = [], size = '', onClose, noX } = {}) {
  const m = html(`<div class="mdl-back"><div class="mdl ${size}" role="dialog" aria-modal="true"><div class="mdl-h"><h3>${title}</h3>${noX ? '' : `<button class="icb" data-x aria-label="Close">${ic('x')}</button>`}</div><div class="mdl-b"></div><div class="mdl-f"></div></div></div>`);
  const b = $('.mdl-b', m), f = $('.mdl-f', m);
  if (typeof body === 'string') b.innerHTML = body; else b.appendChild(body);
  const close = () => { document.removeEventListener('keydown', esc_); m.remove(); onClose && onClose(); };
  const esc_ = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', esc_);
  const ctl = { el: m, body: b, close, setTitle: t => ($('h3', m).innerHTML = t) };
  actions.forEach(a => {
    const bt = html(`<button class="btn ${a.cls || ''}">${a.icon ? ic(a.icon, 16) : ''}${a.label}</button>`);
    bt.onclick = async () => { const r = a.onClick ? await a.onClick(ctl, bt) : undefined; if (r !== false) close(); };
    f.appendChild(bt);
  });
  m.addEventListener('mousedown', e => { if (e.target === m) close(); });
  on(m, 'click', '[data-x]', close);
  document.body.appendChild(m);
  const first = $('input:not([type=file]):not([type=hidden]),textarea,select', b); if (first && !('ontouchstart' in window)) first.focus();
  return ctl;
}
export const confirmBox = (msg, { danger = true, yes = 'Confirm', title = 'Are you sure?' } = {}) => new Promise(res => {
  let done = false; const fin = v => { if (!done) { done = true; res(v); } };
  modal({ title, size: 'sm', body: `<p class="mut">${msg}</p>`, onClose: () => fin(false), actions: [{ label: 'Cancel', cls: 'ghost' }, { label: yes, cls: danger ? 'danger' : 'pri', onClick: () => { fin(true); } }] });
});
export const promptBox = (title, value = '', { label = '', ph = '', area = false, yes = 'Save' } = {}) => new Promise(res => {
  let done = false; const fin = v => { if (!done) { done = true; res(v); } };
  const m = modal({ title, size: 'sm', body: `<label class="fld">${label ? `<span>${label}</span>` : ''}${area ? `<textarea class="inp" rows="5" placeholder="${esc(ph)}">${esc(value)}</textarea>` : `<input class="inp" value="${esc(value)}" placeholder="${esc(ph)}">`}</label>`, onClose: () => fin(null), actions: [{ label: 'Cancel', cls: 'ghost' }, { label: yes, cls: 'pri', onClick: c => { fin($('.inp', c.body).value.trim()); } }] });
  const i = $('.inp', m.body); if (!area) i.addEventListener('keydown', e => { if (e.key === 'Enter') { fin(i.value.trim()); m.close(); } });
});

/* popover menu */
export function menu(anchor, items) {
  $$('.menu').forEach(x => x.remove());
  const m = html(`<div class="menu">${items.map((it, i) => it === '-' ? '<hr>' : `<button data-i="${i}" class="${it.danger ? 'danger' : ''}">${it.icon ? ic(it.icon, 16) : ''}${it.label}</button>`).join('')}</div>`);
  document.body.appendChild(m);
  const r = anchor.getBoundingClientRect(), mw = m.offsetWidth, mh = m.offsetHeight;
  m.style.left = Math.max(8, Math.min(innerWidth - mw - 8, r.right - mw)) + 'px';
  m.style.top = (r.bottom + mh + 12 > innerHeight ? Math.max(8, r.top - mh - 6) : r.bottom + 6) + 'px';
  const kill = e => { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('mousedown', kill, true); } };
  setTimeout(() => document.addEventListener('mousedown', kill, true));
  on(m, 'click', '[data-i]', (e, b) => { m.remove(); document.removeEventListener('mousedown', kill, true); items[+b.dataset.i].onClick?.(); });
}

/* html builders */
export const fld = (label, inner, hint = '') => `<label class="fld"><span>${label}</span>${inner}${hint ? `<small>${hint}</small>` : ''}</label>`;
export const inp = (name, val = '', attrs = '') => `<input class="inp" name="${name}" value="${esc(val)}" ${attrs}>`;
export const txa = (name, val = '', rows = 4, attrs = '') => `<textarea class="inp" name="${name}" rows="${rows}" ${attrs}>${esc(val)}</textarea>`;
export const sel = (name, opts, val, attrs = '') => `<select class="inp" name="${name}" ${attrs}>${opts.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}</select>`;
export const sw = (name, on_, attrs = '') => `<label class="switch"><input type="checkbox" name="${name}" ${on_ ? 'checked' : ''} ${attrs}><i></i></label>`;
export const pageHead = (title, sub = '', acts = '') => `<div class="pg-h"><div><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ''}</div><div class="acts">${acts}</div></div>`;
export const empty = (icon, title, text, btn = '') => `<div class="empty"><div class="eic">${ic(icon, 26)}</div><h3>${title}</h3><p>${text}</p>${btn}</div>`;
export const badge = (t, c = '') => `<span class="badge ${c}">${t}</span>`;
export const avatar = (name, cls = '') => `<span class="avatar ${cls}">${esc(initials(name))}</span>`;
export const tabsBar = (tabs, cur, cls = '') => `<div class="tabs ${cls}" role="tablist">${tabs.map(t => `<button class="tab ${t.id === cur ? 'on' : ''}" data-tab="${t.id}" role="tab" aria-selected="${t.id === cur}">${t.icon ? ic(t.icon, 16) : ''}${t.label}</button>`).join('')}</div>`;
export const progress = p => `<div class="prog"><i style="width:${Math.max(0, Math.min(100, p))}%"></i></div>`;
export const help = (t, type = '') => `<div class="callout ${type}"><span>${ic(type === 'warn' ? 'alert' : type === 'ok' ? 'check' : 'info', 18)}</span><div class="sm">${t}</div></div>`;

/* read all named inputs inside a root */
export function formData(root) {
  const o = {};
  $$('[name]', root).forEach(el => {
    if (el.type === 'checkbox') o[el.name] = el.checked;
    else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; }
    else if (el.type === 'file') return;
    else o[el.name] = el.value;
  });
  return o;
}

/* pointer-based sortable list (mouse + touch) */
export function sortable(box, { item, handle, onSort }) {
  box.addEventListener('pointerdown', e => {
    const hd = e.target.closest(handle); if (!hd) return; const it = hd.closest(item); if (!it || !box.contains(it)) return;
    e.preventDefault(); it.classList.add('dragging');
    const move = ev => {
      for (const s of [...box.querySelectorAll(item)]) {
        if (s === it) continue; const r = s.getBoundingClientRect();
        if (ev.clientY > r.top && ev.clientY < r.bottom) { ev.clientY < r.top + r.height / 2 ? box.insertBefore(it, s) : box.insertBefore(it, s.nextSibling); break; }
      }
    };
    const up = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', up); it.classList.remove('dragging'); onSort([...box.querySelectorAll(item)].map(x => x.dataset.id)); };
    addEventListener('pointermove', move); addEventListener('pointerup', up);
  });
}
export const reorder = (arr, ids) => ids.map(id => arr.find(x => x.id === id)).filter(Boolean).concat(arr.filter(x => !ids.includes(x.id)));

/* file input helper */
export function pickFile(accept = '*/*') {
  return new Promise(res => { const i = document.createElement('input'); i.type = 'file'; i.accept = accept; i.onchange = () => res(i.files[0] || null); i.click(); });
}

/* tiny confetti */
export function confetti() {
  const c = html('<canvas style="position:fixed;inset:0;pointer-events:none;z-index:300;width:100%;height:100%"></canvas>'); document.body.appendChild(c);
  const w = c.width = innerWidth, h = c.height = innerHeight, g = c.getContext('2d'), cols = ['#7c5cff', '#22d3ee', '#22c55e', '#f59e0b', '#fb7185'];
  const ps = Array.from({ length: 110 }, () => ({ x: w / 2, y: h / 2, vx: (Math.random() - .5) * 16, vy: Math.random() * -15 - 4, s: Math.random() * 7 + 3, c: cols[Math.floor(Math.random() * 5)], r: Math.random() * 6 }));
  let f = 0; (function tick() { g.clearRect(0, 0, w, h); ps.forEach(p => { p.vy += .4; p.x += p.vx; p.y += p.vy; p.r += .2; g.fillStyle = p.c; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillRect(-p.s / 2, -p.s / 2, p.s, p.s * .6); g.restore(); }); if (++f < 110) requestAnimationFrame(tick); else c.remove(); })();
}
