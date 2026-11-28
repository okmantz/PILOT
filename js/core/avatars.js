import { $, ic } from './dom.js';
import { modal, esc } from './ui.js';
import { initials } from './util.js';

/* Professional preset avatars: pure vector shapes on refined gradients. No emojis, no clip-art. */
const P = [
  ['navy', '#0b1b3a', '#2447a8'], ['graphite', '#0f1115', '#4b5565'], ['emerald', '#052e26', '#13a07a'], ['violet', '#1e1b4b', '#7c5cff'],
  ['copper', '#2b1608', '#c9772f'], ['teal', '#0b2b30', '#27b5c4'], ['ink', '#111827', '#6366f1'], ['rose', '#2a0f1a', '#d6456f'],
];
const person = (a, b, n) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g${n}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="64" height="64" fill="url(#g${n})"/><circle cx="32" cy="25" r="10.5" fill="#fff" fill-opacity=".92"/><path d="M11 64c1.5-14 10-21 21-21s19.500 7 21 21z" fill="#fff" fill-opacity=".78"/></svg>`;
const motifs = {
  summit: (a, b) => `<path d="M-2 52 20 22l10 14 8-10 28 26z" fill="#fff" fill-opacity=".9"/><path d="M20 22l-6 8h12z" fill="${b}" fill-opacity=".55"/><circle cx="46" cy="16" r="5" fill="#fff" fill-opacity=".55"/>`,
  orbit: () => `<circle cx="32" cy="32" r="22" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="2"/><circle cx="32" cy="32" r="13" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2.5"/><circle cx="32" cy="32" r="5" fill="#fff"/><circle cx="50" cy="20" r="3.5" fill="#fff"/>`,
  prism: () => `<path d="M32 12l20 36H12z" fill="#fff" fill-opacity=".92"/><path d="M32 12l10 36H22z" fill="#fff" fill-opacity=".35"/><path d="M12 48l20-8 20 8" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2"/>`,
  grid: () => `<g fill="#fff"><rect x="14" y="14" width="16" height="16" rx="3" fill-opacity=".95"/><rect x="34" y="14" width="16" height="16" rx="3" fill-opacity=".5"/><rect x="14" y="34" width="16" height="16" rx="3" fill-opacity=".5"/><rect x="34" y="34" width="16" height="16" rx="3" fill-opacity=".8"/></g>`,
  wave: () => `<path d="M6 38c8-12 14-12 22 0s14 12 22 0l8-6v26H6z" fill="#fff" fill-opacity=".9"/><path d="M6 28c8-12 14-12 22 0s14 12 22 0" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2.5" stroke-linecap="round"/>`,
  compass: () => `<circle cx="32" cy="32" r="21" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2.5"/><path d="M32 17l7 17-7 13-7-13z" fill="#fff" fill-opacity=".95"/><path d="M32 17l7 17h-14z" fill="#fff" fill-opacity=".5"/>`,
};
const mot = (a, b, n, key) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="g${n}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="64" height="64" fill="url(#g${n})"/>${motifs[key](a, b)}</svg>`;
export const PRESETS = [
  ...P.slice(0, 6).map(([id, a, b], i) => ({ id: 'p-' + id, label: 'Portrait · ' + id, svg: person(a, b, i) })),
  { id: 'm-summit', label: 'Summit', svg: mot(P[0][1], P[0][2], 20, 'summit') }, { id: 'm-orbit', label: 'Orbit', svg: mot(P[3][1], P[3][2], 21, 'orbit') },
  { id: 'm-prism', label: 'Prism', svg: mot(P[6][1], P[6][2], 22, 'prism') }, { id: 'm-grid', label: 'Grid', svg: mot(P[1][1], P[1][2], 23, 'grid') },
  { id: 'm-wave', label: 'Wave', svg: mot(P[5][1], P[5][2], 24, 'wave') }, { id: 'm-compass', label: 'Compass', svg: mot(P[2][1], P[2][2], 25, 'compass') },
];
export const presetUrl = id => { const p = PRESETS.find(x => x.id === id); return p ? 'data:image/svg+xml;utf8,' + encodeURIComponent(p.svg) : ''; };

/* <span class="avatar"> markup for the signed-in account (photo, preset or initials) */
export function avatarHtml(acct, cls = '') {
  const a = acct?.avatar || '', src = a.startsWith('data:') ? a : a.startsWith('preset:') ? presetUrl(a.slice(7)) : '';
  return `<span class="avatar ${cls}">${src ? `<img src="${esc(src)}" alt="">` : esc(initials(acct?.name))}</span>`;
}

/* Photo editor: drag to position, slider to zoom, saves a 256px square. Resolves with a data URL, 'preset:<id>', '' (remove) or null (cancelled). */
export function avatarEditor(acct) {
  return new Promise(res => {
    let img = null, zoom = 1, ox = 0, oy = 0, picked = (acct.avatar || '').startsWith('preset:') ? acct.avatar : null, drag = null, done = false;
    const fin = v => { if (!done) { done = true; res(v); } };
    const m = modal({ title: 'Profile picture', size: '', onClose: () => fin(null), body: `<div class="av-ed"><div class="av-stage"><canvas id="avc" width="240" height="240"></canvas><div class="av-hint" id="avh">Upload a photo, or choose a style below</div></div>
      <div class="av-ctl"><label class="btn sm" for="avf">${ic('upload', 14)} Upload photo</label><input type="file" id="avf" accept="image/*" hidden><input type="range" id="avz" min="1" max="3" step="0.01" value="1" disabled aria-label="Zoom"></div>
      <div class="up mt16 mb8">Or pick a style</div><div class="av-grid">${PRESETS.map(p => `<button type="button" class="av-p" data-p="${p.id}" title="${esc(p.label)}"><img src="${presetUrl(p.id)}" alt="${esc(p.label)}"></button>`).join('')}</div></div>`,
      actions: [{ label: 'Remove', cls: 'ghost', onClick: () => { fin(''); } }, { label: 'Cancel', cls: 'ghost', onClick: () => { fin(null); } }, { label: 'Save', cls: 'pri', onClick: () => { if (picked) fin(picked); else if (img) fin(render(256)); else fin(null); } }] });
    const cv = $('#avc', m.el), g = cv.getContext('2d'), hint = $('#avh', m.el), zr = $('#avz', m.el);
    function render(size) {
      const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), k = size / 240, s = Math.max(240 / img.width, 240 / img.height) * zoom;
      x.fillStyle = '#0f1115'; x.fillRect(0, 0, size, size); x.drawImage(img, (240 - img.width * s) / 2 * k + ox * k, (240 - img.height * s) / 2 * k + oy * k, img.width * s * k, img.height * s * k); return c.toDataURL('image/jpeg', .86);
    }
    const draw = () => {
      g.clearRect(0, 0, 240, 240); g.fillStyle = '#0f1115'; g.fillRect(0, 0, 240, 240);
      if (img) { const s = Math.max(240 / img.width, 240 / img.height) * zoom; g.drawImage(img, (240 - img.width * s) / 2 + ox, (240 - img.height * s) / 2 + oy, img.width * s, img.height * s); hint.style.display = 'none'; }
      else if (picked) { const im = new Image(); im.onload = () => { g.drawImage(im, 0, 0, 240, 240); }; im.src = presetUrl(picked.slice(7)); hint.style.display = 'none'; }
      else hint.style.display = '';
    };
    const clampPos = () => { const s = Math.max(240 / img.width, 240 / img.height) * zoom, mx = Math.max(0, (img.width * s - 240) / 2), my = Math.max(0, (img.height * s - 240) / 2); ox = Math.max(-mx, Math.min(mx, ox)); oy = Math.max(-my, Math.min(my, oy)); };
    $('#avf', m.el).onchange = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { const im = new Image(); im.onload = () => { img = im; picked = null; zoom = 1; ox = oy = 0; zr.disabled = false; zr.value = 1; draw(); }; im.src = r.result; }; r.readAsDataURL(f); };
    zr.oninput = () => { zoom = +zr.value; if (img) { clampPos(); draw(); } };
    cv.onpointerdown = e => { if (!img) return; drag = [e.clientX, e.clientY, ox, oy]; cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = e => { if (!drag) return; ox = drag[2] + e.clientX - drag[0]; oy = drag[3] + e.clientY - drag[1]; clampPos(); draw(); };
    cv.onpointerup = () => { drag = null; };
    m.el.addEventListener('click', e => { const b = e.target.closest('.av-p'); if (!b) return; picked = 'preset:' + b.dataset.p; img = null; zr.disabled = true; m.el.querySelectorAll('.av-p').forEach(x => x.classList.toggle('on', x === b)); draw(); });
    draw();
  });
}
