/* Ad image engine: renders conversion-oriented ad creatives on a canvas.
   - 11 layouts built from proven ad structures (offer, proof, stat, before/after, checklist, native, thumbnail, luxe …)
   - resolution independent: every coordinate derives from the canvas size, so 1x and 2x exports are identical
   - real typography: webfonts are loaded before drawing, headlines are auto-fitted to their box, *words* in asterisks are highlighted
   - platform safe zones (Stories / Reels UI), subtle grain + vignette, scrims that keep text readable on photos
   - a conversion checklist that scores the creative */

export const SIZES = [
  { id: 'square', label: 'Feed square', w: 1080, h: 1080, note: 'Facebook & Instagram feed' },
  { id: 'portrait', label: 'Feed portrait', w: 1080, h: 1350, note: '4:5, takes the most feed space' },
  { id: 'story', label: 'Story / Reel', w: 1080, h: 1920, note: '9:16, TikTok, Reels, Shorts' },
  { id: 'landscape', label: 'Link ad', w: 1200, h: 628, note: 'Facebook link, LinkedIn, X' },
  { id: 'video', label: 'Video thumbnail', w: 1280, h: 720, note: 'YouTube, VSL poster' },
  { id: 'pin', label: 'Pinterest', w: 1000, h: 1500, note: '2:3 pin' },
];
export const LAYOUTS = [
  { id: 'bold', name: 'Bold headline', best: 'Cold traffic', tip: 'One big promise. The safest starting point.' },
  { id: 'photo', name: 'Photo hero', best: 'Any audience', tip: 'A real photo with the headline over a soft scrim.' },
  { id: 'split', name: 'Split', best: 'Offer or product', tip: 'Text on one side, photo or shape on the other.' },
  { id: 'proof', name: 'Testimonial', best: 'Warm audiences', tip: 'A real quote and five stars. Proof converts.' },
  { id: 'offer', name: 'Offer burst', best: 'Promos & launches', tip: 'A big badge (50% OFF, FREE) draws the eye first.' },
  { id: 'stat', name: 'Big number', best: 'Results & proof', tip: 'One huge number tells the story in a glance.' },
  { id: 'ba', name: 'Before / after', best: 'Transformation', tip: 'Shows the gap between where they are and where they want to be.' },
  { id: 'list', name: 'Checklist', best: 'Education & leads', tip: 'Three quick benefits people can scan in two seconds.' },
  { id: 'native', name: 'Native / organic', best: 'Cold feeds', tip: 'Looks like a post, not an ad. Often the cheapest clicks.' },
  { id: 'thumb', name: 'Video thumbnail', best: 'VSL & YouTube', tip: 'Face, four big words and a play button.' },
  { id: 'luxe', name: 'Luxe', best: 'Premium offers', tip: 'Dark, serif and restrained. For high-ticket.' },
  { id: 'product', name: 'Product hero', best: 'Mockups & products', tip: 'Your mockup or product shot, big and clean, with one promise and a button.' },
  { id: 'spotlight', name: 'Spotlight', best: 'Launches & products', tip: 'Product floats in a soft spotlight. Looks like a premium brand ad.' },
  { id: 'price', name: 'Price card', best: 'Offers & trials', tip: 'A price card with what is included. Clear and high-converting.' },
  { id: 'steps', name: '3 steps', best: 'How it works', tip: 'Numbered steps remove doubt about what happens next.' },
  { id: 'poster', name: 'Poster', best: 'Scroll-stoppers', tip: 'Huge type, nothing else. Wins attention in a crowded feed.' },
];
export const THEMES = [['dark', 'Dark'], ['light', 'Light'], ['brand', 'Brand color'], ['mesh', 'Mesh gradient'], ['aurora', 'Aurora'], ['sunset', 'Sunset'], ['midnight', 'Midnight'], ['studio', 'Studio'], ['cream', 'Cream']];
const TONE = { mesh: 'dark', aurora: 'dark', sunset: 'dark', midnight: 'dark', studio: 'light', cream: 'light' };
export const TREATS = [['float', 'Float (best for transparent mockups)'], ['card', 'On a card'], ['cover', 'Fill the frame'], ['circle', 'Circle']];
/* one-click looks: layout + theme + picture treatment */
export const STYLES = [
  { id: 'clean', name: 'Clean product', layout: 'product', theme: 'studio', treat: 'float' }, { id: 'premium', name: 'Premium dark', layout: 'spotlight', theme: 'midnight', treat: 'float' },
  { id: 'bold', name: 'Bold promise', layout: 'poster', theme: 'brand', treat: 'float' }, { id: 'offer', name: 'Offer card', layout: 'price', theme: 'mesh', treat: 'float' },
  { id: 'native', name: 'Looks organic', layout: 'native', theme: 'cream', treat: 'cover' }, { id: 'steps', name: 'How it works', layout: 'steps', theme: 'aurora', treat: 'float' },
  { id: 'fresh', name: 'Fresh and light', layout: 'product', theme: 'cream', treat: 'card' }, { id: 'sun', name: 'Warm sunset', layout: 'spotlight', theme: 'sunset', treat: 'float' },
];

/* ---------- colour helpers ---------- */
const hex = c => { c = String(c || '#4f46e5').replace('#', ''); if (c.length === 3) c = c.split('').map(x => x + x).join(''); const n = parseInt(c, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const toHex = ([r, g, b]) => '#' + [r, g, b].map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
const lum = c => { const [r, g, b] = hex(c).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
export const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const mix = (a, b, t) => { const x = hex(a), y = hex(b); return toHex(x.map((v, i) => v + (y[i] - v) * t)); };
const rgba = (c, a) => { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${a})`; };
const onColor = c => lum(c) > .42 ? '#0b0d12' : '#ffffff';

/* ---------- fonts ---------- */
const FALLBACK = `-apple-system,"Segoe UI",Helvetica,Arial,sans-serif`;
const stack = f => !f || f === 'System' ? FALLBACK : `"${f}",${FALLBACK}`;
const FONT_P = {};
export function loadFonts(family) { return FONT_P[family] || (FONT_P[family] = loadFontsOnce(family)); }
async function loadFontsOnce(family) {
  if (!document.fonts || !family || family === 'System') return;
  const tasks = [`800 48px "${family}"`, `600 32px "${family}"`, `500 28px "${family}"`, `700 28px "${family}"`].map(f => document.fonts.load(f).catch(() => { }));
  await Promise.race([Promise.all(tasks), new Promise(r => setTimeout(r, 1800))]);
}

/* ---------- drawing primitives ---------- */
function rr(g, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function cover(g, img, x, y, w, h, fx = .5, fy = .5) { const r = Math.max(w / img.width, h / img.height), iw = img.width * r, ih = img.height * r; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(img, x - (iw - w) * fx, y - (ih - h) * fy, iw, ih); g.restore(); }
let grainTile = null;
function grain(g, w, h, a) {
  if (!grainTile) { const c = document.createElement('canvas'); c.width = c.height = 220; const x = c.getContext('2d'), d = x.createImageData(220, 220); let s = 1234567; for (let i = 0; i < d.data.length; i += 4) { s = (s * 1664525 + 1013904223) >>> 0; const v = 100 + (s >>> 24) % 110; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); grainTile = c; }
  g.save(); g.globalAlpha = a; g.globalCompositeOperation = 'overlay'; g.fillStyle = g.createPattern(grainTile, 'repeat'); g.fillRect(0, 0, w, h); g.restore();
}
function vignette(g, w, h, a) { const v = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .45, w / 2, h / 2, Math.max(w, h) * .78); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${a})`); g.fillStyle = v; g.fillRect(0, 0, w, h); }
function star(g, cx, cy, R, fill) { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? R * .42 : R, a = -Math.PI / 2 + i * Math.PI / 5; g[i ? 'lineTo' : 'moveTo'](cx + r * Math.cos(a), cy + r * Math.sin(a)); } g.closePath(); g.fillStyle = fill; g.fill(); }

/* ---------- text engine ---------- */
/* "Stop *wasting* money" → tokens with an emphasis flag */
function tokens(text) {
  const out = [], re = /\*([^*]+)\*|([^\s*]+)/g; let m;
  while ((m = re.exec(String(text || '')))) { if (m[1]) m[1].split(/\s+/).filter(Boolean).forEach(t => out.push({ t, em: true })); else out.push({ t: m[2], em: false }); }
  return out;
}
const setFont = (g, size, weight, fam, style = '') => { g.font = `${style} ${weight} ${size}px ${fam}`.trim(); };
function wrap(g, toks, maxW) {
  const sp = g.measureText(' ').width, lines = []; let cur = [], w = 0;
  for (const k of toks) { const kw = g.measureText(k.t).width; if (cur.length && w + sp + kw > maxW) { lines.push(cur); cur = [k]; w = kw; } else { w += (cur.length ? sp : 0) + kw; cur.push(k); } }
  if (cur.length) lines.push(cur); return lines;
}
/* largest font size at which the text fits the box */
function fit(g, text, { w, h, max, min = 14, weight = 800, fam, lh = 1.08, maxLines = 6, upper = false, style = '' }) {
  const toks = tokens(upper ? String(text).toUpperCase() : text); if (!toks.length) return { size: min, lines: [], lh, h: 0 };
  for (let s = max; s >= min; s -= Math.max(1, s * .03)) { setFont(g, s, weight, fam, style); const ls = wrap(g, toks, w); if (ls.length <= maxLines && ls.length * s * lh <= h) return { size: s, lines: ls, lh, h: ls.length * s * lh }; }
  setFont(g, min, weight, fam, style); const ls = wrap(g, toks, w).slice(0, maxLines); return { size: min, lines: ls, lh, h: ls.length * min * lh };
}
function lineW(g, line) { return line.reduce((t, k, i) => t + g.measureText(k.t).width + (i ? g.measureText(' ').width : 0), 0); }
/* draws fitted lines. mark = highlighter-pen rectangles behind emphasised words */
function paint(g, fx, x, y, { ink, em, align = 'left', weight = 800, fam, shadow = 0, mark = null, style = '', spacing = 0 }) {
  setFont(g, fx.size, weight, fam, style); if ('letterSpacing' in g) g.letterSpacing = spacing + 'px'; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
  const sp = g.measureText(' ').width;
  fx.lines.forEach((line, i) => {
    const lw = lineW(g, line), by = y + i * fx.size * fx.lh + fx.size * .86; let cx = align === 'center' ? x - lw / 2 : align === 'right' ? x - lw : x;
    line.forEach(k => {
      const kw = g.measureText(k.t).width;
      if (mark && k.em) { g.save(); g.fillStyle = mark; g.globalAlpha = .9; rr(g, cx - fx.size * .1, by - fx.size * .86, kw + fx.size * .2 + (k === line[line.length - 1] ? 0 : sp * .9), fx.size * .98, fx.size * .14); g.fill(); g.restore(); }
      g.save(); if (shadow) { g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = shadow; g.shadowOffsetY = shadow * .3; }
      g.fillStyle = k.em && !mark ? em : (mark && k.em ? onColor(mark) : ink); g.fillText(k.t, cx, by); g.restore(); cx += kw + sp;
    });
  });
  if ('letterSpacing' in g) g.letterSpacing = '0px';
}

/* ---------- shared components ---------- */
function button(g, C, label, x, y, { align = 'left', size = C.u * 34, ghost = false } = {}) {
  if (!label) return { w: 0, h: 0 };
  setFont(g, size, 700, C.fam); const arrow = '  →', tw = g.measureText(label + arrow).width, bw = tw + size * 1.7, bh = size * 2.15, bx = align === 'center' ? x - bw / 2 : align === 'right' ? x - bw : x;
  g.save(); if (!ghost) { g.shadowColor = rgba(C.cta, .45); g.shadowBlur = size * .9; g.shadowOffsetY = size * .28; }
  rr(g, bx, y, bw, bh, bh / 2); if (ghost) { g.lineWidth = Math.max(2, size * .07); g.strokeStyle = C.ink; g.stroke(); } else { g.fillStyle = C.cta; g.fill(); } g.restore();
  g.fillStyle = ghost ? C.ink : C.onCta; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillText(label + arrow, bx + size * .85, y + bh / 2 + size * .34);
  return { w: bw, h: bh };
}
function pill(g, C, label, x, y, { fill, color, size = C.u * 24, align = 'left' } = {}) {
  if (!label) return 0; setFont(g, size, 800, C.fam); if ('letterSpacing' in g) g.letterSpacing = size * .12 + 'px'; const t = label.toUpperCase(), tw = g.measureText(t).width, bw = tw + size * 1.6, bh = size * 1.95, bx = align === 'center' ? x - bw / 2 : x;
  rr(g, bx, y, bw, bh, bh / 2); g.fillStyle = fill || rgba(C.accent, .18); g.fill(); g.fillStyle = color || C.accent; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText(t, bx + size * .8, y + bh / 2 + size * .34); if ('letterSpacing' in g) g.letterSpacing = '0px'; return bh;
}
function logo(g, C, x, y, { align = 'left', h = C.u * 46 } = {}) {
  if (!C.d.showLogo) return;
  if (C.logo) { const r = C.logo.width / C.logo.height, w = h * r, lx = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x; g.drawImage(C.logo, lx, y, w, h); return; }
  if (!C.brand.name) return; const size = h * .5; setFont(g, size, 800, C.fam); if ('letterSpacing' in g) g.letterSpacing = size * .16 + 'px'; g.fillStyle = C.ink; g.globalAlpha = .9; g.textAlign = align; g.textBaseline = 'alphabetic'; g.fillText(C.brand.name.toUpperCase(), x, y + h * .7); g.globalAlpha = 1; g.textAlign = 'left'; if ('letterSpacing' in g) g.letterSpacing = '0px';
}
function stars(g, x, y, R, fill = '#fbbf24', align = 'left') { const w = R * 2.5 * 5 - R * .5, x0 = align === 'center' ? x - w / 2 : x; for (let i = 0; i < 5; i++) star(g, x0 + R + i * R * 2.5, y + R, R, fill); return R * 2; }
function background(g, C) {
  const { w, h, d } = C, bs = C.bgStyle;
  if (bs && bs !== C.theme) {
    const acc = C.brand.accent || C.brand.color, c1 = C.brand.color;
    if (bs === 'mesh') { g.fillStyle = mix(c1, '#000000', .55); g.fillRect(0, 0, w, h); [[.15, .1, c1, .9], [.9, .25, acc, .8], [.5, .95, mix(c1, '#ffffff', .15), .7], [.05, .8, mix(acc, '#000000', .2), .6]].forEach(([x, y, c, a]) => { const r = g.createRadialGradient(w * x, h * y, 5, w * x, h * y, Math.max(w, h) * .7); r.addColorStop(0, rgba(c, a)); r.addColorStop(1, rgba(c, 0)); g.fillStyle = r; g.fillRect(0, 0, w, h); }); return; }
    if (bs === 'aurora') { g.fillStyle = '#07070f'; g.fillRect(0, 0, w, h); [[.2, .2, c1, .75], [.85, .3, acc, .6], [.5, .95, mix(c1, '#ffffff', .2), .5]].forEach(([x, y, c, a]) => { const r = g.createRadialGradient(w * x, h * y, 5, w * x, h * y, Math.max(w, h) * .6); r.addColorStop(0, rgba(c, a)); r.addColorStop(1, rgba(c, 0)); g.fillStyle = r; g.fillRect(0, 0, w, h); }); return; }
    if (bs === 'sunset') { const gr = g.createLinearGradient(0, 0, w * .6, h); gr.addColorStop(0, '#ff7a59'); gr.addColorStop(.55, '#c026d3'); gr.addColorStop(1, '#4c1d95'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = g.createRadialGradient(w * .8, h * .15, 5, w * .8, h * .15, Math.max(w, h) * .5); r.addColorStop(0, 'rgba(255,214,110,.55)'); r.addColorStop(1, 'rgba(255,214,110,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); return; }
    if (bs === 'midnight') { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1c2447'); gr.addColorStop(1, '#0b1020'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = g.createRadialGradient(w * .85, h * .08, 5, w * .85, h * .08, Math.max(w, h) * .6); r.addColorStop(0, 'rgba(201,162,75,.3)'); r.addColorStop(1, 'rgba(201,162,75,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); return; }
    if (bs === 'studio') { const r = g.createRadialGradient(w * .5, h * .4, 10, w * .5, h * .4, Math.max(w, h) * .8); r.addColorStop(0, '#f8f8fa'); r.addColorStop(1, '#c9ccd4'); g.fillStyle = r; g.fillRect(0, 0, w, h); return; }
    if (bs === 'cream') { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#fcf9f3'); gr.addColorStop(1, '#f1e9db'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = g.createRadialGradient(w * .9, h * .05, 5, w * .9, h * .05, Math.max(w, h) * .6); r.addColorStop(0, rgba(c1, .14)); r.addColorStop(1, rgba(c1, 0)); g.fillStyle = r; g.fillRect(0, 0, w, h); return; }
  }
  if (C.theme === 'dark') { g.fillStyle = '#090b10'; g.fillRect(0, 0, w, h); const r = g.createRadialGradient(w * .88, h * .06, 10, w * .88, h * .06, Math.max(w, h) * .85); r.addColorStop(0, rgba(C.accent, .5)); r.addColorStop(.55, rgba(C.brand.color, .12)); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); const r2 = g.createRadialGradient(w * .05, h * .98, 10, w * .05, h * .98, Math.max(w, h) * .6); r2.addColorStop(0, rgba(C.brand.color, .22)); r2.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r2; g.fillRect(0, 0, w, h); }
  else if (C.theme === 'light') { g.fillStyle = '#f6f7fb'; g.fillRect(0, 0, w, h); const r = g.createRadialGradient(w * .9, h * .05, 10, w * .9, h * .05, Math.max(w, h) * .8); r.addColorStop(0, rgba(C.brand.color, .2)); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }
  else { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, C.brand.color); gr.addColorStop(1, mix(C.brand.accent || C.brand.color, '#000000', .25)); g.fillStyle = gr; g.fillRect(0, 0, w, h); const r = g.createRadialGradient(w * .85, h * .1, 10, w * .85, h * .1, Math.max(w, h) * .7); r.addColorStop(0, 'rgba(255,255,255,.22)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }
}
function photoScrim(g, C, from = 'bottom', strength = .86) { const { w, h } = C, gr = from === 'bottom' ? g.createLinearGradient(0, h * .28, 0, h) : g.createLinearGradient(0, 0, w, 0); if (from === 'bottom') { gr.addColorStop(0, 'rgba(6,8,12,0)'); gr.addColorStop(.62, `rgba(6,8,12,${strength * .7})`); gr.addColorStop(1, `rgba(6,8,12,${strength})`); } else { gr.addColorStop(0, `rgba(6,8,12,${strength})`); gr.addColorStop(.6, `rgba(6,8,12,${strength * .55})`); gr.addColorStop(1, 'rgba(6,8,12,0)'); } g.fillStyle = gr; g.fillRect(0, 0, w, h); }
const shape = (g, C, x, y, w, h, r) => { const gr = g.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, C.brand.color); gr.addColorStop(1, C.brand.accent || mix(C.brand.color, '#ffffff', .3)); g.save(); rr(g, x, y, w, h, r); g.clip(); g.fillStyle = gr; g.fillRect(x, y, w, h); g.globalAlpha = .18; g.fillStyle = '#fff'; g.beginPath(); g.arc(x + w * .78, y + h * .28, Math.min(w, h) * .42, 0, 7); g.fill(); g.beginPath(); g.arc(x + w * .2, y + h * .9, Math.min(w, h) * .5, 0, 7); g.fill(); g.restore(); };

/* ---------- layouts ---------- */
/* C = { g, w, h, u, safe:{l,r,t,b}, d, brand, theme, ink, sub, accent, cta, onCta, fam, img, logo, tall, wide } */
const L = {
  bold(g, C) {
    const { safe: s, d, w, h } = C, bw = s.r - s.l; background(g, C); if (C.img) { cover(g, C.img, 0, 0, w, h, d.fx, d.fy); g.fillStyle = `rgba(6,8,12,${.35 + d.overlay * .5})`; g.fillRect(0, 0, w, h); }
    logo(g, C, s.l, s.t); const top = s.t + C.u * (C.tall ? 120 : 96), btnH = C.u * 34 * 2.15, bottom = s.b - btnH - C.u * 40;
    if (d.badge) pill(g, C, d.badge, s.l, top);
    const y0 = top + (d.badge ? C.u * 66 : 0), fx = fit(g, d.headline, { w: bw * (C.wide ? .78 : 1), h: bottom - y0 - (d.sub ? C.u * 150 : 0), max: C.u * (C.tall ? 138 : 118), min: C.u * 40, fam: C.fam });
    paint(g, fx, s.l, y0, { ink: C.ink, em: C.accent, fam: C.fam, shadow: C.img ? C.u * 14 : 0 }); let y = y0 + fx.h + C.u * 26;
    if (d.sub) { const f2 = fit(g, d.sub, { w: bw * (C.wide ? .72 : .92), h: C.u * 150, max: C.u * 40, min: C.u * 24, weight: 500, fam: C.fam, lh: 1.3, maxLines: 3 }); paint(g, f2, s.l, y, { ink: C.sub, em: C.ink, fam: C.fam, weight: 500 }); }
    button(g, C, d.cta, s.l, s.b - btnH);
  },
  photo(g, C) {
    const { safe: s, d, w, h } = C, bw = s.r - s.l; if (C.img) cover(g, C.img, 0, 0, w, h, d.fx, d.fy); else { background(g, C); shape(g, C, w * .08, h * .06, w * .84, h * .52, C.u * 36); }
    photoScrim(g, C, 'bottom', .55 + d.overlay * .4); logo(g, C, s.l, s.t); if (d.badge) pill(g, C, d.badge, s.r, s.t + C.u * 4, { align: 'left', fill: C.accent, color: C.onAccent });
    const btnH = C.u * 34 * 2.15, boxH = h * (C.tall ? .3 : .36), y0 = s.b - btnH - C.u * 34 - boxH, fx = fit(g, d.headline, { w: bw, h: boxH - (d.sub ? C.u * 56 : 0), max: C.u * 108, min: C.u * 38, fam: C.fam });
    const ty = s.b - btnH - C.u * 34 - fx.h - (d.sub ? C.u * 58 : 0); paint(g, fx, s.l, ty, { ink: '#ffffff', em: C.accent, fam: C.fam, shadow: C.u * 16 });
    if (d.sub) { const f2 = fit(g, d.sub, { w: bw, h: C.u * 60, max: C.u * 36, min: C.u * 22, weight: 500, fam: C.fam, lh: 1.25, maxLines: 2 }); paint(g, f2, s.l, ty + fx.h + C.u * 12, { ink: 'rgba(255,255,255,.88)', em: '#ffffff', fam: C.fam, weight: 500 }); }
    button(g, C, d.cta, s.l, s.b - btnH);
  },
  split(g, C) {
    const { safe: s, d, w, h, tall } = C; background(g, C); const gap = C.u * 40;
    const pic = tall ? { x: s.l, y: s.t + C.u * 70, w: s.r - s.l, h: h * .36 } : { x: w * .52, y: C.u * 36, w: w * .48 - C.u * 36, h: h - C.u * 72 };
    if (C.img) { g.save(); rr(g, pic.x, pic.y, pic.w, pic.h, C.u * 34); g.clip(); cover(g, C.img, pic.x, pic.y, pic.w, pic.h, d.fx, d.fy); g.restore(); } else shape(g, C, pic.x, pic.y, pic.w, pic.h, C.u * 34);
    const tx = s.l, tw = tall ? s.r - s.l : pic.x - s.l - gap; logo(g, C, tx, s.t); const ty = tall ? pic.y + pic.h + C.u * 48 : s.t + C.u * 110, btnH = C.u * 32 * 2.15, th = s.b - btnH - C.u * 36 - ty - (d.sub ? C.u * 120 : 0);
    if (d.badge && !tall) pill(g, C, d.badge, tx, s.t + C.u * 66);
    const fx = fit(g, d.headline, { w: tw, h: th - (d.badge && !tall ? C.u * 64 : 0), max: C.u * (tall ? 100 : 96), min: C.u * 36, fam: C.fam }), y0 = ty + (d.badge && !tall ? C.u * 64 : 0); paint(g, fx, tx, y0, { ink: C.ink, em: C.accent, fam: C.fam });
    if (d.sub) { const f2 = fit(g, d.sub, { w: tw, h: C.u * 120, max: C.u * 34, min: C.u * 22, weight: 500, fam: C.fam, lh: 1.3, maxLines: 3 }); paint(g, f2, tx, y0 + fx.h + C.u * 20, { ink: C.sub, em: C.ink, fam: C.fam, weight: 500 }); }
    button(g, C, d.cta, tx, s.b - btnH, { size: C.u * 32 });
  },
  proof(g, C) {
    const { safe: s, d, w, h } = C, bw = s.r - s.l, cx = w / 2; background(g, C); if (C.img) { g.save(); g.beginPath(); g.arc(cx, s.t + C.u * 130, C.u * 78, 0, 7); g.clip(); cover(g, C.img, cx - C.u * 78, s.t + C.u * 52, C.u * 156, C.u * 156, d.fx, d.fy); g.restore(); g.lineWidth = C.u * 5; g.strokeStyle = C.accent; g.beginPath(); g.arc(cx, s.t + C.u * 130, C.u * 78, 0, 7); g.stroke(); }
    const qy = s.t + (C.img ? C.u * 235 : C.u * 70); setFont(g, C.u * 220, 800, 'Georgia,serif'); g.fillStyle = rgba(C.accent, .85); g.textAlign = 'center'; g.fillText('“', cx, qy + C.u * 130); g.textAlign = 'left';
    const btnH = C.u * 30 * 2.15, y0 = qy + C.u * 110, boxH = s.b - btnH - C.u * 190 - y0, fx = fit(g, d.headline, { w: bw * .92, h: boxH, max: C.u * 76, min: C.u * 32, weight: 700, fam: 'Georgia,"Times New Roman",serif', style: 'italic', lh: 1.22 });
    paint(g, fx, cx, y0, { ink: C.ink, em: C.accent, fam: 'Georgia,"Times New Roman",serif', weight: 700, style: 'italic', align: 'center' });
    const sy = y0 + fx.h + C.u * 30; stars(g, cx, sy, C.u * 20, '#fbbf24', 'center'); if (d.sub) { setFont(g, C.u * 30, 700, C.fam); g.fillStyle = C.sub; g.textAlign = 'center'; g.fillText(d.sub, cx, sy + C.u * 88); g.textAlign = 'left'; }
    button(g, C, d.cta, cx, s.b - btnH, { align: 'center', size: C.u * 30 });
  },
  offer(g, C) {
    const { safe: s, d, w, h, tall } = C, bw = s.r - s.l; background(g, C); if (C.img) { cover(g, C.img, 0, 0, w, h, d.fx, d.fy); g.fillStyle = `rgba(6,8,12,${.4 + d.overlay * .45})`; g.fillRect(0, 0, w, h); }
    logo(g, C, s.l, s.t); const R = Math.min(w, h) * (C.wide ? .27 : tall ? .2 : .235), cx = C.wide ? s.r - R - C.u * 20 : s.r - R * .85, cy = C.wide ? h / 2 : s.t + R + C.u * 80;
    g.save(); g.translate(cx, cy); g.rotate(-.1); g.beginPath(); const sp = 22; for (let i = 0; i < sp * 2; i++) { const a = i * Math.PI / sp, r = i % 2 ? R * .9 : R; g[i ? 'lineTo' : 'moveTo'](r * Math.cos(a), r * Math.sin(a)); } g.closePath(); g.shadowColor = rgba(C.accent, .6); g.shadowBlur = C.u * 40; g.fillStyle = C.accent; g.fill(); g.shadowBlur = 0;
    const bf = fit(g, d.badge || 'FREE', { w: R * 1.5, h: R * 1.1, max: R * .62, min: R * .2, fam: C.fam, lh: 1, maxLines: 2, upper: true }); paint(g, bf, 0, -bf.h / 2, { ink: C.onAccent, em: C.onAccent, fam: C.fam, align: 'center' }); g.restore();
    const tw = C.wide ? bw - R * 2.3 : bw, ty = C.wide ? s.t + C.u * 90 : cy + R + C.u * 50, btnH = C.u * 34 * 2.15, th = s.b - btnH - C.u * 38 - ty - (d.sub ? C.u * 110 : 0), fx = fit(g, d.headline, { w: tw, h: th, max: C.u * 104, min: C.u * 36, fam: C.fam });
    paint(g, fx, s.l, ty, { ink: C.ink, em: C.accent, fam: C.fam, shadow: C.img ? C.u * 12 : 0 }); if (d.sub) { const f2 = fit(g, d.sub, { w: tw, h: C.u * 110, max: C.u * 36, min: C.u * 22, weight: 500, fam: C.fam, lh: 1.3, maxLines: 3 }); paint(g, f2, s.l, ty + fx.h + C.u * 18, { ink: C.sub, em: C.ink, fam: C.fam, weight: 500 }); }
    button(g, C, d.cta, s.l, s.b - btnH);
  },
  stat(g, C) {
    const { safe: s, d, w, h } = C, bw = s.r - s.l; background(g, C); if (C.img) { cover(g, C.img, 0, 0, w, h, d.fx, d.fy); g.fillStyle = `rgba(6,8,12,${.5 + d.overlay * .4})`; g.fillRect(0, 0, w, h); }
    logo(g, C, s.l, s.t); const btnH = C.u * 32 * 2.15, nbox = { y: s.t + C.u * 90, h: (s.b - btnH - s.t) * (C.wide ? .62 : .46) }, nf = fit(g, d.badge || '3x', { w: bw, h: nbox.h, max: C.u * 420, min: C.u * 120, weight: 900, fam: C.fam, lh: 1, maxLines: 1 });
    const grad = g.createLinearGradient(s.l, 0, s.r, 0); grad.addColorStop(0, C.accent); grad.addColorStop(1, mix(C.accent, C.theme === 'light' ? '#000000' : '#ffffff', .45)); g.save(); g.fillStyle = grad; setFont(g, nf.size, 900, C.fam); if ('letterSpacing' in g) g.letterSpacing = -nf.size * .03 + 'px'; g.textBaseline = 'alphabetic'; g.shadowColor = rgba(C.accent, .5); g.shadowBlur = C.u * 50; g.fillText(nf.lines[0]?.map(k => k.t).join(' ') || '', s.l, nbox.y + nf.size * .84); g.restore(); if ('letterSpacing' in g) g.letterSpacing = '0px';
    const ty = nbox.y + nf.size + C.u * 20, th = s.b - btnH - C.u * 36 - ty - (d.sub ? C.u * 100 : 0), fx = fit(g, d.headline, { w: bw, h: th, max: C.u * 76, min: C.u * 30, weight: 700, fam: C.fam, lh: 1.15, maxLines: 4 });
    paint(g, fx, s.l, ty, { ink: C.ink, em: C.accent, fam: C.fam, weight: 700 }); if (d.sub) { const f2 = fit(g, d.sub, { w: bw, h: C.u * 100, max: C.u * 32, min: C.u * 20, weight: 500, fam: C.fam, lh: 1.3, maxLines: 2 }); paint(g, f2, s.l, ty + fx.h + C.u * 14, { ink: C.sub, em: C.ink, fam: C.fam, weight: 500 }); }
    button(g, C, d.cta, s.l, s.b - btnH, { size: C.u * 32 });
  },
  ba(g, C) {
    const { safe: s, d, w, h, wide } = C, bw = s.r - s.l; background(g, C); logo(g, C, s.l, s.t); const btnH = C.u * 30 * 2.15, hy = s.t + C.u * 84, hf = fit(g, d.headline, { w: bw, h: h * (wide ? .26 : .2), max: C.u * 84, min: C.u * 32, fam: C.fam, maxLines: 3 }); paint(g, hf, s.l, hy, { ink: C.ink, em: C.accent, fam: C.fam });
    const y0 = hy + hf.h + C.u * 30, y1 = s.b - btnH - C.u * 34, gap = C.u * 22, cols = wide, cw = cols ? (bw - gap) / 2 : bw, ch = cols ? y1 - y0 : (y1 - y0 - gap) / 2, pts = d.points.length ? d.points : ['Stuck, guessing, wasting time', 'Clear plan, steady progress'];
    [[pts[0] || '', 'BEFORE', '#ef4444'], [pts[1] || '', 'AFTER', '#22c55e']].forEach(([txt, lab, col], i) => {
      const x = cols ? s.l + i * (cw + gap) : s.l, y = cols ? y0 : y0 + i * (ch + gap); rr(g, x, y, cw, ch, C.u * 28); g.fillStyle = C.theme === 'light' ? '#ffffff' : 'rgba(255,255,255,.06)'; g.fill(); g.lineWidth = C.u * 3; g.strokeStyle = rgba(col, i ? .9 : .55); g.stroke();
      pill(g, C, lab, x + C.u * 26, y + C.u * 24, { fill: rgba(col, .18), color: col, size: C.u * 22 }); const f = fit(g, txt, { w: cw - C.u * 52, h: ch - C.u * 112, max: C.u * 54, min: C.u * 22, weight: 700, fam: C.fam, lh: 1.2, maxLines: 4 }); paint(g, f, x + C.u * 26, y + C.u * 84, { ink: C.ink, em: col, fam: C.fam, weight: 700 });
    });
    button(g, C, d.cta, s.l, s.b - btnH, { size: C.u * 30 });
  },
  list(g, C) {
    const { safe: s, d, w, h } = C, bw = s.r - s.l; background(g, C); if (C.img) { cover(g, C.img, 0, 0, w, h, d.fx, d.fy); g.fillStyle = `rgba(6,8,12,${.55 + d.overlay * .35})`; g.fillRect(0, 0, w, h); }
    logo(g, C, s.l, s.t); const btnH = C.u * 32 * 2.15, hy = s.t + C.u * 86, hf = fit(g, d.headline, { w: bw, h: h * (C.wide ? .3 : .24), max: C.u * 92, min: C.u * 34, fam: C.fam, maxLines: 3 }); paint(g, hf, s.l, hy, { ink: C.ink, em: C.accent, fam: C.fam });
    const pts = (d.points.length ? d.points : ['Step-by-step plan', 'Done in minutes, not months', 'Backed by a guarantee']).slice(0, 4), y0 = hy + hf.h + C.u * 34, avail = s.b - btnH - C.u * 40 - y0, rowH = Math.min(C.u * 118, avail / pts.length);
    pts.forEach((p, i) => { const y = y0 + i * rowH, r = Math.min(C.u * 27, rowH * .26); g.beginPath(); g.arc(s.l + r, y + rowH * .4, r, 0, 7); g.fillStyle = C.accent; g.fill(); g.strokeStyle = C.onAccent; g.lineWidth = r * .24; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(s.l + r * .5, y + rowH * .4); g.lineTo(s.l + r * .88, y + rowH * .4 + r * .32); g.lineTo(s.l + r * 1.52, y + rowH * .4 - r * .38); g.stroke(); const f = fit(g, p, { w: bw - r * 2 - C.u * 28, h: rowH * .8, max: C.u * 46, min: C.u * 22, weight: 600, fam: C.fam, lh: 1.15, maxLines: 2 }); paint(g, f, s.l + r * 2 + C.u * 24, y + rowH * .4 - f.h / 2, { ink: C.ink, em: C.accent, fam: C.fam, weight: 600 }); });
    button(g, C, d.cta, s.l, s.b - btnH, { size: C.u * 32 });
  },
  native(g, C) {
    const { safe: s, d, w, h } = C, bw = s.r - s.l; g.fillStyle = C.theme === 'dark' ? '#14171f' : '#fbfaf6'; g.fillRect(0, 0, w, h); if (C.img) { const ph = C.tall ? h * .34 : h * .4; cover(g, C.img, 0, 0, w, ph, d.fx, d.fy); g.fillStyle = C.theme === 'dark' ? '#14171f' : '#fbfaf6'; }
    const ink = C.theme === 'dark' ? '#f4f5f8' : '#14161c', top = C.img ? (C.tall ? h * .34 : h * .4) + C.u * 48 : s.t + C.u * 54, btnH = C.u * 28, mark = rgba(C.theme === 'dark' ? C.accent : mix(C.brand.color, '#ffffff', .1), C.theme === 'dark' ? .55 : .32), boxH = s.b - top - btnH - C.u * (d.sub ? 230 : 140);
    const fx = fit(g, d.headline, { w: bw, h: boxH, max: C.u * 104, min: C.u * 36, fam: C.fam, lh: 1.2, maxLines: 6 }); paint(g, fx, s.l, top, { ink, em: ink, fam: C.fam, mark }); let y = top + fx.h + C.u * 26;
    if (d.sub) { const f2 = fit(g, d.sub, { w: bw, h: C.u * 150, max: C.u * 38, min: C.u * 22, weight: 500, fam: C.fam, lh: 1.35, maxLines: 3 }); paint(g, f2, s.l, y, { ink: C.theme === 'dark' ? '#aab1c0' : '#5a606d', em: ink, fam: C.fam, weight: 500 }); y += f2.h + C.u * 24; }
    if (d.cta) { setFont(g, C.u * 34, 700, C.fam); g.fillStyle = C.theme === 'dark' ? C.accent : C.brand.color; g.textBaseline = 'alphabetic'; const t = d.cta + '  →'; g.fillText(t, s.l, s.b - C.u * 6); const tw = g.measureText(t).width; g.fillRect(s.l, s.b + C.u * 6, tw, Math.max(2, C.u * 3)); }
    if (C.d.showLogo && C.brand.name) { setFont(g, C.u * 24, 700, C.fam); g.fillStyle = C.theme === 'dark' ? '#8f97a8' : '#8a8f9b'; g.textAlign = 'right'; g.fillText(C.brand.name, s.r, s.b - C.u * 6); g.textAlign = 'left'; }
  },
  thumb(g, C) {
    const { safe: s, d, w, h } = C; background(g, C); if (C.img) { cover(g, C.img, w * .34, 0, w * .66, h, d.fx, d.fy); const gr = g.createLinearGradient(w * .3, 0, w * .62, 0); gr.addColorStop(0, C.theme === 'light' ? '#f6f7fb' : '#090b10'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(w * .3, 0, w * .34, h); } else { g.save(); g.globalAlpha = .9; shape(g, C, w * .56, h * .08, w * .38, h * .84, C.u * 40); g.restore(); }
    const tw = w * .6, fx = fit(g, d.headline, { w: tw, h: h * .68, max: Math.min(w, h) * .25, min: C.u * 40, weight: 900, fam: C.fam, lh: .98, maxLines: 4, upper: true }), y0 = (h - fx.h) / 2 - (d.badge ? C.u * 18 : 0);
    if (d.badge) pill(g, C, d.badge, s.l, y0 - C.u * 76, { fill: C.accent, color: C.onAccent }); g.save(); g.lineJoin = 'round'; paint(g, fx, s.l, y0, { ink: C.ink, em: C.accent, fam: C.fam, weight: 900, shadow: C.u * 18 }); g.restore();
    const R = C.u * 46, px = s.l + R, py = Math.min(h - R - C.u * 36, y0 + fx.h + R + C.u * 20); g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = C.u * 20; g.fillStyle = C.accent; g.beginPath(); g.arc(px, py, R, 0, 7); g.fill(); g.restore(); g.fillStyle = C.onAccent; g.beginPath(); g.moveTo(px - R * .26, py - R * .36); g.lineTo(px + R * .42, py); g.lineTo(px - R * .26, py + R * .36); g.closePath(); g.fill();
  },
  luxe(g, C) {
    const { safe: s, d, w, h } = C, cx = w / 2, bw = s.r - s.l; g.fillStyle = '#0b0c10'; g.fillRect(0, 0, w, h); if (C.img) { cover(g, C.img, 0, 0, w, h, d.fx, d.fy); g.fillStyle = `rgba(8,9,12,${.62 + d.overlay * .3})`; g.fillRect(0, 0, w, h); }
    const gold = C.theme === 'brand' ? C.brand.color : '#c9a24b', gl = lum(gold) < .12 ? mix(gold, '#ffffff', .4) : gold, inset = C.u * 34; g.strokeStyle = rgba(gl, .6); g.lineWidth = Math.max(1.5, C.u * 2); g.strokeRect(inset, inset, w - inset * 2, h - inset * 2); g.strokeStyle = rgba(gl, .25); g.strokeRect(inset + C.u * 12, inset + C.u * 12, w - (inset + C.u * 12) * 2, h - (inset + C.u * 12) * 2);
    if (d.badge) { setFont(g, C.u * 24, 600, C.fam); if ('letterSpacing' in g) g.letterSpacing = C.u * 7 + 'px'; g.fillStyle = gl; g.textAlign = 'center'; g.fillText(d.badge.toUpperCase(), cx + C.u * 3, s.t + C.u * 90); g.textAlign = 'left'; if ('letterSpacing' in g) g.letterSpacing = '0px'; }
    const serif = 'Georgia,"Times New Roman",Times,serif', btnH = C.u * 30 * 2.15, y0 = s.t + C.u * 150, th = s.b - btnH - C.u * 90 - y0 - (d.sub ? C.u * 120 : 0), fx = fit(g, d.headline, { w: bw * .88, h: th, max: C.u * 100, min: C.u * 36, weight: 400, fam: serif, lh: 1.14, maxLines: 5 }); const yy = y0 + Math.max(0, (th - fx.h) / 2); paint(g, fx, cx, yy, { ink: '#ffffff', em: gl, fam: serif, weight: 400, align: 'center' });
    g.fillStyle = gl; g.fillRect(cx - C.u * 34, yy + fx.h + C.u * 30, C.u * 68, Math.max(2, C.u * 2)); if (d.sub) { const f2 = fit(g, d.sub, { w: bw * .74, h: C.u * 120, max: C.u * 32, min: C.u * 20, weight: 400, fam: C.fam, lh: 1.5, maxLines: 3 }); paint(g, f2, cx, yy + fx.h + C.u * 62, { ink: 'rgba(255,255,255,.72)', em: '#ffffff', fam: C.fam, weight: 400, align: 'center' }); }
    if (d.cta) { setFont(g, C.u * 26, 600, C.fam); if ('letterSpacing' in g) g.letterSpacing = C.u * 5 + 'px'; const t = d.cta.toUpperCase(), tw = g.measureText(t).width, bw2 = tw + C.u * 96, by = s.b - btnH; g.strokeStyle = gl; g.lineWidth = Math.max(1.5, C.u * 2); rr(g, cx - bw2 / 2, by, bw2, btnH, btnH / 2); g.stroke(); g.fillStyle = gl; g.textAlign = 'center'; g.fillText(t, cx + C.u * 2, by + btnH / 2 + C.u * 9); g.textAlign = 'left'; if ('letterSpacing' in g) g.letterSpacing = '0px'; }
    if (C.d.showLogo) logo(g, C, cx, s.t + C.u * 14, { align: 'center', h: C.u * 40 });
  },
};

/* ---------- picture treatments for product shots and mockups ---------- */
function heroImg(g, C, x, y, w, h) {
  const t = C.d.treat || 'float', u = C.u;
  if (!C.img) { shape(g, C, x, y, w, h, u * 34); return; }
  const iw = C.img.width, ih = C.img.height;
  if (t === 'cover') { g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = u * 40; g.shadowOffsetY = u * 18; rr(g, x, y, w, h, u * 34); g.fillStyle = '#000'; g.fill(); g.restore(); g.save(); rr(g, x, y, w, h, u * 34); g.clip(); cover(g, C.img, x, y, w, h, C.d.fx, C.d.fy); g.restore(); return; }
  if (t === 'circle') { const R = Math.min(w, h) / 2; g.save(); g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = u * 40; g.shadowOffsetY = u * 16; g.beginPath(); g.arc(x + w / 2, y + h / 2, R, 0, 7); g.fillStyle = C.accent; g.fill(); g.restore(); g.save(); g.beginPath(); g.arc(x + w / 2, y + h / 2, R * .96, 0, 7); g.clip(); cover(g, C.img, x + w / 2 - R, y + h / 2 - R, R * 2, R * 2, C.d.fx, C.d.fy); g.restore(); return; }
  if (t === 'card') { g.save(); g.shadowColor = 'rgba(0,0,0,.28)'; g.shadowBlur = u * 44; g.shadowOffsetY = u * 18; rr(g, x, y, w, h, u * 36); g.fillStyle = C.theme === 'light' ? '#ffffff' : 'rgba(255,255,255,.96)'; g.fill(); g.restore(); const p = Math.min(w, h) * .06, r = Math.min((w - p * 2) / iw, (h - p * 2) / ih); g.drawImage(C.img, x + w / 2 - iw * r / 2, y + h / 2 - ih * r / 2, iw * r, ih * r); return; }
  const r = Math.min(w / iw, h / ih), dw = iw * r, dh = ih * r, gl = g.createRadialGradient(x + w / 2, y + h / 2, 5, x + w / 2, y + h / 2, Math.max(w, h) * .55); gl.addColorStop(0, rgba(C.accent, C.theme === 'light' ? .16 : .3)); gl.addColorStop(1, rgba(C.accent, 0)); g.fillStyle = gl; g.fillRect(x - w * .2, y - h * .2, w * 1.4, h * 1.4);
  g.save(); g.shadowColor = 'rgba(0,0,0,.38)'; g.shadowBlur = u * 46; g.shadowOffsetY = u * 22; g.drawImage(C.img, x + w / 2 - dw / 2, y + h / 2 - dh / 2, dw, dh); g.restore();
}
const tick = (g, cx, cy, r, fill, ink) => { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fillStyle = fill; g.fill(); g.strokeStyle = ink; g.lineWidth = r * .24; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(cx - r * .42, cy); g.lineTo(cx - r * .1, cy + r * .32); g.lineTo(cx + r * .46, cy - r * .3); g.stroke(); };
Object.assign(L, {
  product(g, C) {
    const { safe: s, d, w, h, u } = C, bw = s.r - s.l, btnH = u * 34 * 2.15; background(g, C); logo(g, C, s.l, s.t);
    if (C.wide) {
      const ix = w * .48; heroImg(g, C, ix, s.t, s.r - ix, s.b - s.t); const tw = ix - s.l - u * 30, y0 = s.t + u * (d.badge ? 150 : 96); if (d.badge) pill(g, C, d.badge, s.l, s.t + u * 84);
      const fx = fit(g, d.headline, { w: tw, h: s.b - btnH - u * 50 - y0 - (d.sub ? u * 120 : 0), max: u * 96, min: u * 34, fam: C.fam }); paint(g, fx, s.l, y0, { ink: C.ink, em: C.accent, fam: C.fam });
      if (d.sub) { const f2 = fit(g, d.sub, { w: tw, h: u * 120, max: u * 34, min: u * 20, weight: 500, fam: C.fam, lh: 1.3, maxLines: 3 }); paint(g, f2, s.l, y0 + fx.h + u * 18, { ink: C.sub, em: C.ink, fam: C.fam, weight: 500 }); }
      button(g, C, d.cta, s.l, s.b - btnH); return;
    }
    const top = s.t + u * 86; if (d.badge) pill(g, C, d.badge, w / 2, top - u * 8, { align: 'center' }); const hy = top + (d.badge ? u * 70 : 0), fx = fit(g, d.headline, { w: bw, h: h * .2, max: u * 100, min: u * 36, fam: C.fam, maxLines: 3 }); paint(g, fx, w / 2, hy, { ink: C.ink, em: C.accent, fam: C.fam, align: 'center' });
    let y = hy + fx.h + u * 20; if (d.sub) { const f2 = fit(g, d.sub, { w: bw * .9, h: u * 100, max: u * 34, min: u * 20, weight: 500, fam: C.fam, lh: 1.3, maxLines: 2 }); paint(g, f2, w / 2, y, { ink: C.sub, em: C.ink, fam: C.fam, weight: 500, align: 'center' }); y += f2.h + u * 20; }
    const by = s.b - btnH - u * 30; heroImg(g, C, s.l, y, bw, Math.max(u * 200, by - y)); button(g, C, d.cta, w / 2, s.b - btnH, { align: 'center' });
  },
  spotlight(g, C) {
    const { safe: s, d, w, h, u } = C, bw = s.r - s.l, btnH = u * 32 * 2.15; background(g, C); const sp = g.createRadialGradient(w / 2, h * .42, 10, w / 2, h * .42, Math.max(w, h) * .55); sp.addColorStop(0, rgba('#ffffff', C.theme === 'light' ? .75 : .2)); sp.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sp; g.fillRect(0, 0, w, h);
    logo(g, C, w / 2, s.t, { align: 'center' }); if (d.badge) pill(g, C, d.badge, w / 2, s.t + u * 70, { align: 'center', fill: C.accent, color: C.onAccent });
    const wide = C.wide, ty = wide ? s.t + u * 100 : s.b - btnH - u * 40 - h * .22, iy = wide ? s.t + u * 20 : s.t + u * (d.badge ? 150 : 100);
    if (wide) { const ix = w * .45; heroImg(g, C, ix, s.t, s.r - ix, s.b - s.t); const fx = fit(g, d.headline, { w: ix - s.l - u * 20, h: s.b - btnH - u * 60 - ty, max: u * 92, min: u * 34, fam: C.fam }); paint(g, fx, s.l, ty, { ink: C.ink, em: C.accent, fam: C.fam }); button(g, C, d.cta, s.l, s.b - btnH, { size: u * 32 }); return; }
    heroImg(g, C, s.l, iy, bw, ty - iy - u * 10); const fx = fit(g, d.headline, { w: bw, h: s.b - btnH - u * 40 - ty - (d.sub ? u * 50 : 0), max: u * 86, min: u * 32, fam: C.fam, maxLines: 3 }); paint(g, fx, w / 2, ty, { ink: C.ink, em: C.accent, fam: C.fam, align: 'center' });
    if (d.sub) { const f2 = fit(g, d.sub, { w: bw * .9, h: u * 50, max: u * 30, min: u * 18, weight: 500, fam: C.fam, lh: 1.25, maxLines: 1 }); paint(g, f2, w / 2, ty + fx.h + u * 10, { ink: C.sub, em: C.ink, fam: C.fam, weight: 500, align: 'center' }); }
    button(g, C, d.cta, w / 2, s.b - btnH, { align: 'center', size: u * 32 });
  },
  price(g, C) {
    const { safe: s, d, w, h, u, wide } = C, bw = s.r - s.l, btnH = u * 32 * 2.15; background(g, C); logo(g, C, s.l, s.t);
    const hy = s.t + u * 86, hf = fit(g, d.headline, { w: wide ? bw * .5 : bw, h: h * (wide ? .5 : .19), max: u * 84, min: u * 32, fam: C.fam, maxLines: 3 }); paint(g, hf, s.l, hy, { ink: C.ink, em: C.accent, fam: C.fam });
    const cx0 = wide ? w * .55 : s.l, cy0 = wide ? s.t + u * 30 : hy + hf.h + u * 30, cw = wide ? s.r - cx0 : bw, ch = (wide ? s.b - s.t - u * 30 : s.b - btnH - u * 36 - cy0), card = C.theme === 'light' ? '#ffffff' : 'rgba(255,255,255,.08)';
    g.save(); g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = u * 40; g.shadowOffsetY = u * 14; rr(g, cx0, cy0, cw, ch, u * 36); g.fillStyle = card; g.fill(); g.restore(); g.lineWidth = Math.max(2, u * 2.5); g.strokeStyle = rgba(C.accent, .55); rr(g, cx0, cy0, cw, ch, u * 36); g.stroke();
    const pad = u * 34, pf = fit(g, d.badge || '$97', { w: cw - pad * 2, h: ch * .3, max: u * 230, min: u * 80, weight: 900, fam: C.fam, lh: 1, maxLines: 1 }); paint(g, pf, cx0 + pad, cy0 + pad, { ink: C.accent, em: C.accent, fam: C.fam, weight: 900 });
    if (d.sub) { const f2 = fit(g, d.sub, { w: cw - pad * 2, h: u * 50, max: u * 30, min: u * 18, weight: 600, fam: C.fam, lh: 1.2, maxLines: 1 }); paint(g, f2, cx0 + pad, cy0 + pad + pf.h + u * 8, { ink: C.sub, em: C.ink, fam: C.fam, weight: 600 }); }
    const pts = (d.points.length ? d.points : ['Everything you need', 'Done-for-you setup', 'Cancel any time']).slice(0, 4), y0 = cy0 + pad + pf.h + u * 70, rowH = Math.min(u * 84, (cy0 + ch - pad - y0) / pts.length), r = Math.min(u * 20, rowH * .26);
    pts.forEach((t, i) => { const y = y0 + i * rowH; tick(g, cx0 + pad + r, y + rowH * .4, r, C.accent, C.onAccent); const f = fit(g, t, { w: cw - pad * 2 - r * 3, h: rowH * .8, max: u * 34, min: u * 18, weight: 600, fam: C.fam, lh: 1.15, maxLines: 2 }); paint(g, f, cx0 + pad + r * 2.6, y + rowH * .4 - f.h / 2, { ink: C.ink, em: C.accent, fam: C.fam, weight: 600 }); });
    button(g, C, d.cta, wide ? cx0 : s.l, s.b - btnH, { size: u * 32 });
  },
  steps(g, C) {
    const { safe: s, d, w, h, u } = C, bw = s.r - s.l, btnH = u * 32 * 2.15; background(g, C); logo(g, C, s.l, s.t);
    const hy = s.t + u * 86, hf = fit(g, d.headline, { w: bw, h: h * (C.wide ? .26 : .2), max: u * 88, min: u * 32, fam: C.fam, maxLines: 3 }); paint(g, hf, s.l, hy, { ink: C.ink, em: C.accent, fam: C.fam });
    const pts = (d.points.length ? d.points : ['Tell us your goal', 'We build your plan', 'You see results']).slice(0, 3), y0 = hy + hf.h + u * 34, avail = s.b - btnH - u * 40 - y0, cols = C.wide, gap = u * 20, cw = cols ? (bw - gap * 2) / 3 : bw, ch = cols ? avail : (avail - gap * 2) / 3, card = C.theme === 'light' ? '#ffffff' : 'rgba(255,255,255,.07)';
    pts.forEach((t, i) => { const x = cols ? s.l + i * (cw + gap) : s.l, y = cols ? y0 : y0 + i * (ch + gap); g.save(); g.shadowColor = 'rgba(0,0,0,.18)'; g.shadowBlur = u * 24; g.shadowOffsetY = u * 8; rr(g, x, y, cw, ch, u * 28); g.fillStyle = card; g.fill(); g.restore(); const R = Math.min(u * 36, ch * .22); g.beginPath(); g.arc(x + u * 30 + R, cols ? y + u * 30 + R : y + ch / 2, R, 0, 7); g.fillStyle = C.accent; g.fill(); setFont(g, R * 1.1, 900, C.fam); g.fillStyle = C.onAccent; g.textAlign = 'center'; g.fillText(String(i + 1), x + u * 30 + R, (cols ? y + u * 30 + R : y + ch / 2) + R * .4); g.textAlign = 'left'; const tx0 = cols ? x + u * 30 : x + u * 30 + R * 2 + u * 24, ty0 = cols ? y + u * 30 + R * 2 + u * 20 : y + ch * .5 - u * 28, f = fit(g, t, { w: cw - (tx0 - x) - u * 24, h: cols ? ch - (ty0 - y) - u * 20 : ch * .7, max: u * 44, min: u * 20, weight: 700, fam: C.fam, lh: 1.2, maxLines: 3 }); paint(g, f, tx0, cols ? ty0 : y + ch / 2 - f.h / 2, { ink: C.ink, em: C.accent, fam: C.fam, weight: 700 }); });
    button(g, C, d.cta, s.l, s.b - btnH, { size: u * 32 });
  },
  poster(g, C) {
    const { safe: s, d, w, h, u } = C, bw = s.r - s.l, btnH = u * 34 * 2.15; background(g, C); if (C.img) { g.save(); g.globalAlpha = .35; cover(g, C.img, 0, 0, w, h, d.fx, d.fy); g.restore(); }
    logo(g, C, s.l, s.t); if (d.badge) pill(g, C, d.badge, s.l, s.t + u * 76, { fill: C.accent, color: C.onAccent });
    const y0 = s.t + u * (d.badge ? 170 : 110), fx = fit(g, d.headline, { w: bw, h: s.b - btnH - u * 50 - y0 - (d.sub ? u * 90 : 0), max: Math.min(w, h) * .3, min: u * 50, weight: 900, fam: C.fam, lh: .98, maxLines: 5, upper: true });
    paint(g, fx, s.l, y0, { ink: C.ink, em: C.accent, fam: C.fam, weight: 900, spacing: -fx.size * .02 });
    if (d.sub) { const f2 = fit(g, d.sub, { w: bw * .85, h: u * 90, max: u * 36, min: u * 20, weight: 500, fam: C.fam, lh: 1.3, maxLines: 2 }); paint(g, f2, s.l, y0 + fx.h + u * 22, { ink: C.sub, em: C.ink, fam: C.fam, weight: 500 }); }
    button(g, C, d.cta, s.l, s.b - btnH);
  },
});

/* ---------- config, rendering ---------- */
export const defaults = (brand = {}, o = {}) => ({ treat: 'float', layout: 'bold', size: 'square', theme: 'dark', headline: 'Stop *guessing*. Start getting results.', sub: '', cta: 'Learn More', badge: '', points: [], img: '', fx: .5, fy: .4, overlay: .5, showLogo: true, guides: false, ...o });
const loadImg = src => new Promise(res => { if (!src) return res(null); const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
const sizeOf = id => SIZES.find(x => x.id === id) || SIZES[0];
/* keep important content out of the zones covered by Stories / Reels UI */
const safeZone = (w, h, u, id) => id === 'story' ? { l: 64 * u, r: w - 64 * u, t: 250 * u, b: h - 340 * u } : id === 'pin' ? { l: 70 * u, r: w - 70 * u, t: 80 * u, b: h - 90 * u } : id === 'landscape' ? { l: 64 * u, r: w - 64 * u, t: 44 * u, b: h - 50 * u } : id === 'video' ? { l: 70 * u, r: w - 70 * u, t: 48 * u, b: h - 54 * u } : { l: 72 * u, r: w - 72 * u, t: 68 * u, b: h - 76 * u };

export async function renderAd(cfg, brand, { scale = 1, canvas = null, logoSrc = '' } = {}) {
  const d = { ...defaults(brand), ...cfg }, sz = sizeOf(d.size), w = Math.round(sz.w * scale), h = Math.round(sz.h * scale), u = (Math.min(sz.w, sz.h) / 1080) * scale * (sz.id === 'landscape' || sz.id === 'video' ? 1.15 : 1);
  const fam = stack(brand.font), cv = canvas || document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
  await loadFonts(brand.font); const [img, lg] = await Promise.all([loadImg(d.img), loadImg(logoSrc || (d.showLogo ? brand.logo : ''))]);
  const color = /^#[0-9a-f]{6}$/i.test(brand.color || '') ? brand.color : '#4f46e5', acc0 = /^#[0-9a-f]{6}$/i.test(brand.accent || '') ? brand.accent : mix(color, '#ffffff', .25);
  const bgStyle = d.theme, theme = TONE[d.theme] || d.theme, dark = theme !== 'light' && (theme === 'dark' || lum(color) < .5);
  /* the accent used for highlights/CTA must read on the background */
  let accent = theme === 'light' ? (lum(color) > .5 ? mix(color, '#000000', .45) : color) : theme === 'brand' ? '#ffffff' : (lum(color) < .08 ? mix(acc0, '#ffffff', .25) : lum(color) < .25 ? mix(color, '#ffffff', .3) : color);
  if (theme === 'dark' && lum(accent) < .12) accent = mix(accent, '#ffffff', .35);
  const ink = theme === 'light' ? '#0f172a' : theme === 'brand' ? onColor(color) : '#ffffff', subc = theme === 'light' ? '#4b5563' : theme === 'brand' ? rgba(onColor(color), .85) : 'rgba(255,255,255,.76)';
  const cta = theme === 'brand' ? (lum(color) > .5 ? '#0b0d12' : '#ffffff') : accent, C = { g, w, h, u, d, bgStyle, brand: { ...brand, color, accent: acc0 }, theme, ink, sub: subc, accent, cta, onCta: onColor(cta), onAccent: onColor(accent), fam, img, logo: lg, tall: h / w > 1.2, wide: w / h > 1.4, safe: safeZone(w, h, u, d.size) };
  (L[d.layout] || L.bold)(g, C);
  if (img || theme !== 'light') vignette(g, w, h, theme === 'light' ? .06 : .28); grain(g, w, h, theme === 'light' ? .05 : .08);
  if (d.guides && d.size === 'story') { g.save(); g.fillStyle = 'rgba(239,68,68,.16)'; g.fillRect(0, 0, w, C.safe.t); g.fillRect(0, C.safe.b, w, h - C.safe.b); g.setLineDash([12 * scale, 10 * scale]); g.strokeStyle = 'rgba(239,68,68,.9)'; g.lineWidth = 2 * scale; g.strokeRect(C.safe.l, C.safe.t, C.safe.r - C.safe.l, C.safe.b - C.safe.t); g.restore(); }
  return cv;
}
export const toBlob = (cv, type = 'image/png', q = .92) => new Promise(r => cv.toBlob(r, type, q));

/* old call signature kept for the template picker and any saved callers */
export async function makeImage({ w, h, headline, sub, cta, style, img, brand }) {
  const size = w === h ? 'square' : h > w ? (h / w > 1.6 ? 'story' : 'portrait') : 'landscape', theme = style === 'light' ? 'light' : style === 'dark' ? 'dark' : 'brand';
  const cv = await renderAd({ layout: img ? 'photo' : 'bold', size, theme, headline, sub, cta, img: img || '' }, brand || {}, { scale: w / sizeOf(size).w });
  return cv.toDataURL('image/jpeg', .9);
}

/* ---------- conversion checklist ---------- */
export function scoreAd(cfg, brand = {}) {
  const d = { ...defaults(brand), ...cfg }, head = d.headline.replace(/\*/g, ''), words = head.trim().split(/\s+/).filter(Boolean).length, total = [head, d.sub].join(' ').trim().split(/\s+/).filter(Boolean).length;
  const color = /^#[0-9a-f]{6}$/i.test(brand.color || '') ? brand.color : '#4f46e5', tn = TONE[d.theme] || d.theme, bg = tn === 'light' ? '#f6f7fb' : tn === 'dark' ? '#090b10' : color, fg = tn === 'light' ? '#0f172a' : tn === 'brand' ? onColor(color) : '#ffffff', cr = contrast(bg, fg);
  const hasNum = /\d|free|\$|%/i.test(head + ' ' + d.badge), photoLayouts = ['photo', 'thumb', 'product', 'spotlight'], needsPhoto = photoLayouts.includes(d.layout) && !d.img;
  const items = [
    { ok: words >= 3 && words <= 9, label: 'Headline is short and punchy', hint: words > 9 ? `${words} words. Aim for 9 or fewer so it reads in one glance.` : words < 3 ? 'Too short to say anything specific.' : `${words} words. Good.` },
    { ok: hasNum, label: 'Includes a number, price or specific result', hint: 'Specifics beat vague claims. Try “in 14 days”, “$0”, “3 steps”.' },
    { ok: !!d.cta.trim(), label: 'Has a clear call to action', hint: 'Tell people exactly what to do next.' },
    { ok: cr >= 4.5, label: 'Text is easy to read (strong contrast)', hint: `Contrast ${cr.toFixed(1)}:1. Aim for 4.5 or higher.` },
    { ok: total <= 22, label: 'Not too much text', hint: `${total} words on the image. Keep it under about 22; put detail in the ad copy.` },
    { ok: !!d.img || !needsPhoto, label: d.layout === 'thumb' ? 'Has a face or photo' : 'Photo present where the layout needs one', hint: 'A real photo of a person or your work builds trust. Add one in the Photo tab.' },
    { ok: ['proof', 'stat', 'ba'].includes(d.layout) || /\d+\s*(\+|x|%|clients|customers|students|reviews)|★|stars?|rated|testimonial/i.test(head + ' ' + d.sub + ' ' + d.badge) || !!d.badge, label: 'Shows proof or a hook', hint: 'A number, quote or before/after gives people a reason to believe you.' },
  ];
  const pass = items.filter(i => i.ok).length; return { score: Math.round(pass / items.length * 100), items };
}

/* ---------- variants ---------- */
export function variants(cfg) {
  const base = { ...cfg }, set = [['bold', 'dark'], ['bold', 'brand'], ['native', 'light'], ['split', 'light'], ['list', 'dark'], ['luxe', 'dark'], ['photo', 'dark'], ['offer', 'brand']];
  return set.filter(([l, t]) => !(l === base.layout && t === base.theme)).slice(0, 6).map(([layout, theme]) => ({ ...base, layout, theme }));
}
