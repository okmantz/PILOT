import { $, ic } from './dom.js';
import { modal, esc } from './ui.js';
import { initials } from './util.js';

/* 20 premium emblem avatars (icons/avatars/emblem-NN.webp, 256px). Ids are stable: stored as "preset:<id>". */
const LABELS = ['Obsidian', 'Horizon', 'Vector', 'Marble & gold', 'Emerald ribbon', 'Alpine lake', 'Pulse', 'Orbit', 'Compass star', 'Earthrise', 'Ascent', 'Vortex', 'King', 'Summit', 'Slate', 'Atlas', 'Crystal', 'Ridge', 'Neon', 'Tide'];
export const PRESETS = LABELS.map((label, i) => ({ id: 'e' + String(i + 1).padStart(2, '0'), label }));
/* Old vector presets (before the emblem set) map onto the closest emblem so nobody loses their picture. */
const LEGACY = { 'p-navy': 'e02', 'p-graphite': 'e01', 'p-emerald': 'e08', 'p-violet': 'e12', 'p-copper': 'e04', 'p-teal': 'e17', 'm-summit': 'e14', 'm-orbit': 'e08', 'm-prism': 'e17', 'm-grid': 'e11', 'm-wave': 'e20', 'm-compass': 'e09' };
export const presetUrl = id => { id = LEGACY[id] || id; return PRESETS.some(p => p.id === id) ? `icons/avatars/emblem-${id.slice(1)}.webp` : ''; };

/* <span class="avatar"> markup for the signed-in account (photo, preset or initials) */
export function avatarHtml(acct, cls = '') {
  const a = acct?.avatar || '', src = a.startsWith('data:') ? a : a.startsWith('preset:') ? presetUrl(a.slice(7)) : '';
  return `<span class="avatar ${cls}">${src ? `<img src="${esc(src)}" alt="">` : esc(initials(acct?.name))}</span>`;
}

/* Photo editor: drag to position, slider to zoom, saves a 256px square. Resolves with a data URL, 'preset:<id>', '' (remove) or null (cancelled). */
export function avatarEditor(acct) {
  return new Promise(res => {
    let img = null, zoom = 1, ox = 0, oy = 0, picked = (acct.avatar || '').startsWith('preset:') ? 'preset:' + ((LEGACY[acct.avatar.slice(7)]) || acct.avatar.slice(7)) : null, drag = null, done = false;
    const fin = v => { if (!done) { done = true; res(v); } };
    const m = modal({ title: 'Profile picture', size: '', onClose: () => fin(null), body: `<div class="av-ed"><div class="av-stage"><canvas id="avc" width="240" height="240"></canvas><div class="av-hint" id="avh">Upload a photo, or choose an emblem below</div></div>
      <div class="av-ctl"><label class="btn sm" for="avf">${ic('upload', 14)} Upload photo</label><input type="file" id="avf" accept="image/*" hidden><input type="range" id="avz" min="1" max="3" step="0.01" value="1" disabled aria-label="Zoom"></div>
      <div class="up mt16 mb8">Or choose an emblem</div><div class="av-grid">${PRESETS.map(p => `<button type="button" class="av-p" data-p="${p.id}" title="${esc(p.label)}"><img src="${presetUrl(p.id)}" alt="${esc(p.label)}"></button>`).join('')}</div></div>`,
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
