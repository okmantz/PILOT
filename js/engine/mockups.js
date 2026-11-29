import { esc, shade, isDark } from '../core/util.js';

/* Mockup engine: turns a product or service (name, tagline, colors, optional picture) into clean presentation images.
   Everything is drawn as SVG and rasterised to PNG in the browser, so there is nothing to install and nothing leaves the device. */
export const KINDS = [
  ['phone', 'Phone', 'Show an app, course or landing page', 'phone'],
  ['laptop', 'Laptop', 'Software, website or online program', 'layout'],
  ['box', 'Product box', 'Digital product or kit', 'package'],
  ['book', 'Book / guide', 'Ebook, playbook or checklist', 'book'],
  ['jar', 'Jar / bottle', 'Supplements, skincare, food', 'bag'],
  ['pouch', 'Pouch / bag', 'Coffee, snacks, pet products', 'bag'],
  ['service', 'Results card', 'Service, agency or coaching', 'award'],
  ['report', 'Report / proposal', 'Audits, reports, deliverables', 'file'],
];
export const BGS = [['brand', 'Brand gradient'], ['dark', 'Dark'], ['light', 'Light'], ['studio', 'Studio grey'], ['warm', 'Warm']];
export const SIZES = [['wide', 'Wide (1600×900) · websites & funnels', 1600, 900], ['square', 'Square (1080×1080) · ads & social', 1080, 1080], ['story', 'Story (1080×1920) · reels & stories', 1080, 1920], ['email', 'Email (1200×750)', 1200, 750]];

const wrap = (t, n) => { const w = String(t || '').split(/\s+/), out = []; let l = ''; for (const x of w) { if ((l + ' ' + x).trim().length > n) { out.push(l); l = x; } else l = (l + ' ' + x).trim(); } if (l) out.push(l); return out; };
const tx = (lines, x, y, size, fill, { weight = 800, anchor = 'middle', lh = 1.18, ls = 0 } = {}) => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="Inter,Helvetica,Arial,sans-serif" font-weight="${weight}" font-size="${size}" fill="${fill}" letter-spacing="${ls}">${lines.map((l, i) => `<tspan x="${x}" dy="${i ? size * lh : 0}">${esc(l)}</tspan>`).join('')}</text>`;
const img = (src, x, y, w, h, r = 0, id) => src ? `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath><image href="${esc(src)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/>` : '';

function bg(W, H, kind, c1, c2) {
  const defs = { brand: `<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(c1, -.18)}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`, dark: `<radialGradient id="bg" cx=".5" cy=".4" r=".9"><stop offset="0" stop-color="#232338"/><stop offset="1" stop-color="#07070c"/></radialGradient>`, light: `<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e8ebf3"/></linearGradient>`, studio: `<radialGradient id="bg" cx=".5" cy=".35" r=".85"><stop offset="0" stop-color="#f4f4f6"/><stop offset="1" stop-color="#b9bcc6"/></radialGradient>`, warm: `<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1e0"/><stop offset="1" stop-color="#ffc9a8"/></linearGradient>` };
  const glow = kind === 'brand' || kind === 'dark' ? `<circle cx="${W * .78}" cy="${H * .2}" r="${H * .45}" fill="${c2}" opacity=".18"/><circle cx="${W * .15}" cy="${H * .9}" r="${H * .4}" fill="${c1}" opacity=".18"/>` : '';
  return `<defs>${defs[kind] || defs.brand}<filter id="sh" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="${H * .03}" stdDeviation="${H * .028}" flood-color="#000" flood-opacity=".38"/></filter><filter id="sh2"><feDropShadow dx="0" dy="6" stdDeviation="10" flood-color="#000" flood-opacity=".25"/></filter></defs><rect width="${W}" height="${H}" fill="url(#bg)"/>${glow}`;
}
const floor = (W, H, y) => `<ellipse cx="${W / 2}" cy="${y}" rx="${W * .26}" ry="${H * .028}" fill="#000" opacity=".28" filter="url(#sh2)"/>`;

const SCENES = {
  phone(W, H, p) {
    const h = Math.min(H * .82, W * 1.05), w = h * .49, x = (W - w) / 2, y = (H - h) / 2, r = w * .13, sx = x + w * .04, sw = w * .92;
    const screen = p.image ? img(p.image, sx, y + h * .025, sw, h * .95, r * .8, 'pi') : `<rect x="${sx}" y="${y + h * .025}" width="${sw}" height="${h * .95}" rx="${r * .8}" fill="${p.c1}"/><rect x="${sx}" y="${y + h * .025}" width="${sw}" height="${h * .5}" rx="${r * .8}" fill="${p.c2}" opacity=".35"/>${tx(['PREMIUM'], W / 2, y + h * .19, w * .07, '#fff', { ls: 3, weight: 700 })}${tx(wrap(p.title, 12), W / 2, y + h * .3, w * .13, '#fff')}${tx(wrap(p.sub, 22).slice(0, 3), W / 2, y + h * .56, w * .058, '#ffffffd9', { weight: 500 })}<rect x="${W / 2 - sw * .36}" y="${y + h * .78}" width="${sw * .72}" height="${h * .07}" rx="${h * .035}" fill="#fff"/>${tx([p.cta || 'Get started'], W / 2, y + h * .825, w * .06, p.c1)}`;
    return `${floor(W, H, y + h + H * .02)}<g filter="url(#sh)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="#0b0b10"/>${screen}<rect x="${W / 2 - w * .17}" y="${y + h * .03}" width="${w * .34}" height="${h * .026}" rx="${h * .013}" fill="#0b0b10"/></g>`;
  },
  laptop(W, H, p) {
    const w = Math.min(W * .78, H * 1.45), h = w * .6, x = (W - w) / 2, y = (H - h) / 2 - H * .05, sx = x + w * .03, sy = y + h * .045, sw = w * .94, sh = h * .91;
    const inner = `<rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="6" fill="#fff"/><rect x="${sx}" y="${sy}" width="${sw}" height="${sh * .09}" fill="#eceef3"/>${[0, 1, 2].map(i => `<circle cx="${sx + sw * .02 + i * sw * .018}" cy="${sy + sh * .045}" r="${sh * .014}" fill="${['#ff5f57', '#febc2e', '#28c840'][i]}"/>`).join('')}<rect x="${sx}" y="${sy + sh * .09}" width="${sw}" height="${sh * .91}" fill="${shade(p.c1, -.1)}"/><rect x="${sx}" y="${sy + sh * .09}" width="${sw}" height="${sh * .91}" fill="${p.c2}" opacity=".28"/>
      ${tx(wrap(p.title, 20), sx + sw * .07, sy + sh * .34, sw * .05, '#fff', { anchor: 'start' })}${tx(wrap(p.sub, 38).slice(0, 3), sx + sw * .07, sy + sh * .62, sw * .022, '#ffffffd0', { anchor: 'start', weight: 500 })}<rect x="${sx + sw * .07}" y="${sy + sh * .78}" width="${sw * .2}" height="${sh * .09}" rx="${sh * .045}" fill="#fff"/>${tx([p.cta || 'Get started'], sx + sw * .17, sy + sh * .84, sw * .019, p.c1)}${p.image ? img(p.image, sx + sw * .55, sy + sh * .2, sw * .38, sh * .68, 14, 'li') : `<rect x="${sx + sw * .55}" y="${sy + sh * .2}" width="${sw * .38}" height="${sh * .68}" rx="14" fill="#fff" opacity=".16"/>`}`;
    return `${floor(W, H, y + h + h * .12)}<g filter="url(#sh)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="#1a1a22"/>${inner}<path d="M${x - w * .04} ${y + h} h${w * 1.08} l${-w * .03} ${h * .05} h${-w * 1.02} z" fill="#c9ccd6"/></g>`;
  },
  box(W, H, p) {
    const h = H * .66, w = h * .78, d = w * .26, x = W / 2 - w / 2 - d / 2, y = H * .17, dark = isDark(p.c1), fg = dark ? '#fff' : '#0b0b14';
    return `${floor(W, H, y + h + H * .03)}<g filter="url(#sh)"><polygon points="${x + w},${y} ${x + w + d},${y - d * .5} ${x + w + d},${y + h - d * .5} ${x + w},${y + h}" fill="${shade(p.c1, -.28)}"/><polygon points="${x},${y} ${x + d},${y - d * .5} ${x + w + d},${y - d * .5} ${x + w},${y}" fill="${shade(p.c1, .12)}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${p.c1}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#bx)"/><defs><linearGradient id="bx" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="${p.c2}" stop-opacity=".45"/></linearGradient></defs>
      ${p.image ? img(p.image, x + w * .1, y + h * .08, w * .8, h * .38, 10, 'bi') : ''}${tx([p.brand || 'BRAND'], x + w / 2, y + h * (p.image ? .54 : .14), w * .06, fg, { ls: 4, weight: 700 })}${tx(wrap(p.title, 11).slice(0, 4), x + w / 2, y + h * (p.image ? .64 : .3), w * .125, fg)}${tx(wrap(p.sub, 24).slice(0, 2), x + w / 2, y + h * .88, w * .05, fg, { weight: 500 })}</g>`;
  },
  book(W, H, p) {
    const h = H * .72, w = h * .7, x = (W - w) / 2, y = (H - h) / 2 - H * .02, dark = isDark(p.c1), fg = dark ? '#fff' : '#0b0b14';
    return `${floor(W, H, y + h + H * .025)}<g filter="url(#sh)"><rect x="${x + w * .02}" y="${y + h * .01}" width="${w}" height="${h}" rx="6" fill="#f3f3f3"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${p.c1}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${p.c2}" opacity=".3"/><rect x="${x}" y="${y}" width="${w * .06}" height="${h}" fill="#000" opacity=".18"/>
      ${tx([(p.brand || 'BRAND').toUpperCase()], x + w * .55, y + h * .12, w * .045, fg, { ls: 4, weight: 700 })}<rect x="${x + w * .2}" y="${y + h * .16}" width="${w * .7}" height="4" fill="${fg}" opacity=".5"/>${tx(wrap(p.title, 12).slice(0, 4), x + w * .2, y + h * .33, w * .11, fg, { anchor: 'start' })}${tx(wrap(p.sub, 26).slice(0, 3), x + w * .2, y + h * .7, w * .045, fg, { anchor: 'start', weight: 500 })}${p.image ? img(p.image, x + w * .2, y + h * .78, w * .7, h * .14, 8, 'bk') : ''}</g>`;
  },
  jar(W, H, p) {
    const h = H * .7, w = h * .62, x = (W - w) / 2, y = (H - h) / 2, fg = isDark(p.c1) ? '#fff' : '#0b0b14';
    return `${floor(W, H, y + h + H * .02)}<g filter="url(#sh)"><rect x="${x + w * .08}" y="${y}" width="${w * .84}" height="${h * .17}" rx="${w * .06}" fill="#1b1b22"/><rect x="${x + w * .08}" y="${y + h * .05}" width="${w * .84}" height="6" fill="#000" opacity=".3"/><rect x="${x}" y="${y + h * .15}" width="${w}" height="${h * .85}" rx="${w * .16}" fill="${shade(p.c1, -.05)}"/><rect x="${x + w * .06}" y="${y + h * .2}" width="${w * .1}" height="${h * .72}" rx="${w * .05}" fill="#fff" opacity=".16"/><rect x="${x + w * .08}" y="${y + h * .36}" width="${w * .84}" height="${h * .42}" rx="${w * .06}" fill="#fff"/>
      ${tx([(p.brand || 'BRAND').toUpperCase()], x + w / 2, y + h * .45, w * .06, '#111', { ls: 3, weight: 700 })}${tx(wrap(p.title, 12).slice(0, 2), x + w / 2, y + h * .54, w * .11, p.c1)}${tx(wrap(p.sub, 22).slice(0, 2), x + w / 2, y + h * .68, w * .05, '#444', { weight: 500 })}${p.image ? img(p.image, x + w * .3, y + h * .8, w * .4, h * .1, 8, 'ji') : ''}</g>`;
  },
  pouch(W, H, p) {
    const h = H * .76, w = h * .62, x = (W - w) / 2, y = (H - h) / 2, fg = isDark(p.c1) ? '#fff' : '#0b0b14';
    return `${floor(W, H, y + h + H * .015)}<g filter="url(#sh)"><path d="M${x} ${y + h * .05} Q${x + w / 2} ${y - h * .02} ${x + w} ${y + h * .05} L${x + w * 1.03} ${y + h * .96} Q${x + w / 2} ${y + h * 1.02} ${x - w * .03} ${y + h * .96} Z" fill="${p.c1}"/><path d="M${x} ${y + h * .05} Q${x + w / 2} ${y - h * .02} ${x + w} ${y + h * .05} L${x + w} ${y + h * .1} Q${x + w / 2} ${y + h * .03} ${x} ${y + h * .1} Z" fill="#000" opacity=".2"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${p.c2}" opacity=".18"/><rect x="${x + w * .1}" y="${y + h * .3}" width="${w * .8}" height="${h * .45}" rx="${w * .05}" fill="#fff" opacity=".96"/>
      ${tx([(p.brand || 'BRAND').toUpperCase()], x + w / 2, y + h * .2, w * .075, fg, { ls: 4, weight: 700 })}${tx(wrap(p.title, 11).slice(0, 3), x + w / 2, y + h * .42, w * .13, p.c1)}${tx(wrap(p.sub, 20).slice(0, 2), x + w / 2, y + h * .64, w * .055, '#444', { weight: 500 })}${p.image ? img(p.image, x + w * .1, y + h * .8, w * .8, h * .12, 8, 'pc') : ''}</g>`;
  },
  service(W, H, p) {
    const w = Math.min(W * .62, H * 1.1), h = w * .78, x = (W - w) / 2, y = (H - h) / 2;
    const items = String(p.points || '').split('\n').filter(Boolean).slice(0, 3); const pts = items.length ? items : ['Done-for-you setup', 'Weekly reporting', 'Cancel any time'];
    return `<g filter="url(#sh)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w * .05}" fill="#fff"/><rect x="${x}" y="${y}" width="${w}" height="${h * .36}" rx="${w * .05}" fill="${p.c1}"/><rect x="${x}" y="${y + h * .2}" width="${w}" height="${h * .16}" fill="${p.c1}"/><rect x="${x}" y="${y}" width="${w}" height="${h * .36}" rx="${w * .05}" fill="${p.c2}" opacity=".3"/>
      ${tx([(p.brand || 'BRAND').toUpperCase()], x + w * .07, y + h * .1, w * .035, '#ffffffcc', { anchor: 'start', ls: 3, weight: 700 })}${tx([p.stat || '+212%'], x + w * .07, y + h * .27, w * .13, '#fff', { anchor: 'start' })}${tx(wrap(p.statLabel || 'more qualified leads in 90 days', 26).slice(0, 2), x + w * .5, y + h * .21, w * .04, '#fff', { anchor: 'start', weight: 600 })}
      ${tx(wrap(p.title, 24).slice(0, 2), x + w * .07, y + h * .5, w * .06, '#0b0b14', { anchor: 'start' })}${pts.map((t, i) => `<circle cx="${x + w * .09}" cy="${y + h * (.63 + i * .09) - w * .012}" r="${w * .018}" fill="${p.c1}"/>${tx([t], x + w * .13, y + h * (.63 + i * .09), w * .036, '#333', { anchor: 'start', weight: 600 })}`).join('')}<rect x="${x + w * .07}" y="${y + h * .88}" width="${w * .4}" height="${h * .08}" rx="${h * .04}" fill="${p.c1}"/>${tx([p.cta || 'Book a call'], x + w * .27, y + h * .935, w * .035, isDark(p.c1) ? '#fff' : '#0b0b14')}${p.image ? img(p.image, x + w * .72, y + h * .62, w * .21, w * .21, w * .105, 'sv') : ''}</g>`;
  },
  report(W, H, p) {
    const h = H * .76, w = h * .74, x = W / 2 - w / 2, y = (H - h) / 2, fg = isDark(p.c1) ? '#fff' : '#0b0b14';
    const page = (dx, dy, rot, fill) => `<g transform="translate(${dx} ${dy}) rotate(${rot} ${x + w / 2} ${y + h / 2})"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${fill}"/></g>`;
    return `<g filter="url(#sh)">${page(-w * .12, 10, -6, '#e9e9ee')}${page(w * .1, 4, 5, '#f4f4f7')}<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${p.c1}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${p.c2}" opacity=".28"/>${tx([(p.brand || 'BRAND').toUpperCase()], x + w * .1, y + h * .1, w * .04, fg, { anchor: 'start', ls: 4, weight: 700 })}<rect x="${x + w * .1}" y="${y + h * .14}" width="${w * .25}" height="5" fill="${fg}"/>${tx(wrap(p.title, 13).slice(0, 4), x + w * .1, y + h * .34, w * .11, fg, { anchor: 'start' })}${tx(wrap(p.sub, 28).slice(0, 3), x + w * .1, y + h * .72, w * .042, fg, { anchor: 'start', weight: 500 })}${p.image ? img(p.image, x + w * .1, y + h * .8, w * .8, h * .12, 8, 'rp') : ''}</g>`;
  },
};

/* params: { kind, bg, size, title, sub, brand, cta, c1, c2, image(dataURL), points, stat, statLabel } */
export function buildSvg(p) {
  const [, , W, H] = SIZES.find(s => s[0] === p.size) || SIZES[0];
  const body = (SCENES[p.kind] || SCENES.phone)(W, H, { ...p, c1: p.c1 || '#7c5cff', c2: p.c2 || '#22d3ee' });
  /* portrait canvases: scale the scene into the middle so devices are not stretched */
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${bg(W, H, p.bg || 'brand', p.c1 || '#7c5cff', p.c2 || '#22d3ee')}${body}</svg>`, W, H };
}
export async function toPng(p) {
  const { svg, W, H } = buildSvg(p); const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Could not draw the mockup')); i.src = url; });
    const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(im, 0, 0, W, H);
    return await new Promise(r => c.toBlob(r, 'image/png'));
  } finally { URL.revokeObjectURL(url); }
}
