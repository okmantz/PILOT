import { esc, shade, isDark } from '../core/util.js';

/* Mockup engine: turns a product or service (name, tagline, colours, optional picture) into premium presentation images.
   Everything is drawn as SVG and rasterised to PNG in the browser: nothing to install and nothing leaves the device.
   Every kind has several variants, and every background (including transparent) works with every variant. */
export const KINDS = [
  ['phone', 'Phone', 'App, course or landing page', 'phone'],
  ['laptop', 'Laptop', 'Software, website or program', 'layout'],
  ['box', 'Product box', 'Digital product or kit', 'package'],
  ['book', 'Book / guide', 'Ebook, playbook or checklist', 'book'],
  ['jar', 'Jar / bottle', 'Supplements, skincare, food', 'bag'],
  ['pouch', 'Pouch / bag', 'Coffee, snacks, pet products', 'bag'],
  ['service', 'Results card', 'Service, agency or coaching', 'award'],
  ['report', 'Report / proposal', 'Audits, reports, deliverables', 'file'],
];
export const VARIANTS = {
  phone: [['single', 'Single'], ['duo', 'Duo'], ['trio', 'Trio'], ['hero', 'With headline'], ['angled', 'Angled']],
  laptop: [['macbook', 'Laptop'], ['browser', 'Browser window'], ['devices', 'Laptop + phone'], ['hero', 'With headline']],
  box: [['standard', 'Brand colour'], ['white', 'White'], ['dark', 'Dark'], ['duo', 'Two boxes'], ['hero', 'With headline']],
  book: [['paperback', 'Paperback'], ['hardcover', 'Hardcover'], ['stack', 'Book stack'], ['open', 'Open book'], ['hero', 'With headline']],
  jar: [['amber', 'Amber bottle'], ['white', 'White jar'], ['dropper', 'Dropper'], ['pump', 'Pump bottle'], ['hero', 'With headline']],
  pouch: [['standup', 'Stand-up pouch'], ['kraft', 'Kraft pouch'], ['duo', 'Front + back'], ['hero', 'With headline']],
  service: [['stat', 'Big result'], ['testimonial', 'Testimonial'], ['dashboard', 'Dashboard'], ['stack', 'Card stack']],
  report: [['booklet', 'Booklet'], ['spread', 'Open brochure'], ['folder', 'Folder'], ['cover', 'Flat cover'], ['hero', 'With headline']],
};
export const BGS = [['brand', 'Brand gradient'], ['dark', 'Dark'], ['midnight', 'Midnight'], ['aurora', 'Aurora'], ['sunset', 'Sunset'], ['light', 'Light'], ['studio', 'Studio grey'], ['warm', 'Warm'], ['mint', 'Mint'], ['paper', 'Paper'], ['transparent', 'Transparent (PNG)']];
export const SIZES = [['wide', 'Wide (1600×900) · websites & funnels', 1600, 900], ['square', 'Square (1080×1080) · ads & social', 1080, 1080], ['portrait', 'Portrait (1080×1350) · feed ads', 1080, 1350], ['story', 'Story (1080×1920) · reels & stories', 1080, 1920], ['email', 'Email (1200×750)', 1200, 750]];
const BGDARK = { brand: true, dark: true, midnight: true, aurora: true, sunset: true };

const F = 'Inter,Helvetica,Arial,sans-serif';
let N = 0; const nid = () => 'm' + (++N);
const wrap = (t, n) => { const w = String(t || '').split(/\s+/).filter(Boolean), out = []; let l = ''; for (const x of w) { if ((l + ' ' + x).trim().length > n) { if (l) out.push(l); l = x; } else l = (l + ' ' + x).trim(); } if (l) out.push(l); return out; };
const wl = (t, w, size, max = 3) => { const L = wrap(t, Math.max(4, Math.floor(w / (size * .62)))); if (L.length > max) { L.length = max; L[max - 1] = L[max - 1].replace(/[\s.,;:]+\S*$/, '') + '…'; } return L; };
const tx = (lines, x, y, size, fill, { weight = 800, anchor = 'middle', lh = 1.18, ls = 0, op = 1, italic = false, serif = false } = {}) => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${serif ? 'Georgia,Times New Roman,serif' : F}" font-weight="${weight}" font-size="${size}" fill="${fill}" letter-spacing="${ls}" opacity="${op}" ${italic ? 'font-style="italic"' : ''}>${lines.map((l, i) => `<tspan x="${x}" dy="${i ? size * lh : 0}">${esc(l)}</tspan>`).join('')}</text>`;
const lgrad = (id, a, b, x1 = 0, y1 = 0, x2 = 1, y2 = 1) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const img = (src, x, y, w, h, r = 0) => { if (!src) return ''; const id = nid(); return `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath><image href="${esc(src)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/>`; };
const fgOn = c => isDark(c) ? '#ffffff' : '#0b0b14';
const initials = s => String(s || 'A').split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase();

/* ---------- backgrounds ---------- */
function bg(W, H, kind, c1, c2) {
  const R = (id, a, b, cx = .5, cy = .4, r = .9) => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`;
  const common = `<filter id="sh" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="${H * .028}" stdDeviation="${H * .026}" flood-color="#000" flood-opacity=".36"/></filter><filter id="sh2" x="-30%" y="-100%" width="160%" height="300%"><feGaussianBlur stdDeviation="${H * .012}"/></filter><filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${H * .06}"/></filter><filter id="shs" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="${H * .008}" stdDeviation="${H * .008}" flood-color="#000" flood-opacity=".25"/></filter>`;
  if (kind === 'transparent') return `<defs>${common}</defs>`;
  const D = {
    brand: lgrad('bg', shade(c1, -.18), c2), dark: R('bg', '#22222f', '#07070c'), midnight: R('bg', '#1c2447', '#0b1020', .7, .2, 1), aurora: R('bg', '#14142a', '#06060f'), sunset: lgrad('bg', '#ff7a59', '#6d28d9', 0, 0, 1, 1),
    light: lgrad('bg', '#ffffff', '#e8ecf5', 0, 0, 0, 1), studio: R('bg', '#f6f6f8', '#c8cad2', .5, .35, .85), warm: lgrad('bg', '#fff4e8', '#f4d6b8', 0, 0, 1, 1), mint: lgrad('bg', '#ecfcf6', '#c4ece0', 0, 0, 1, 1), paper: lgrad('bg', '#fbf8f3', '#f1ece3', 0, 0, 0, 1),
  };
  let extra = '';
  if (kind === 'brand' || kind === 'dark') extra = `<circle cx="${W * .78}" cy="${H * .2}" r="${H * .45}" fill="${c2}" opacity=".18"/><circle cx="${W * .15}" cy="${H * .9}" r="${H * .4}" fill="${c1}" opacity=".18"/>`;
  if (kind === 'aurora') extra = `<g filter="url(#soft)"><circle cx="${W * .2}" cy="${H * .25}" r="${H * .38}" fill="${c1}" opacity=".6"/><circle cx="${W * .85}" cy="${H * .3}" r="${H * .34}" fill="${c2}" opacity=".5"/><circle cx="${W * .55}" cy="${H * .95}" r="${H * .4}" fill="${shade(c1, .1)}" opacity=".45"/></g>`;
  if (kind === 'midnight') extra = `<circle cx="${W * .85}" cy="${H * .1}" r="${H * .5}" fill="#c9a24b" opacity=".12"/>`;
  if (kind === 'sunset') extra = `<circle cx="${W * .8}" cy="${H * .22}" r="${H * .3}" fill="#ffd36e" opacity=".35"/>`;
  if (kind === 'studio') extra = `<rect x="0" y="${H * .74}" width="${W}" height="${H * .26}" fill="#000" opacity=".05"/>`;
  return `<defs>${D[kind] || D.brand}${common}</defs><rect width="${W}" height="${H}" fill="url(#bg)"/>${extra}`;
}
const floor = (W, H, y, k = .26) => `<ellipse cx="${W / 2}" cy="${y}" rx="${W * k}" ry="${H * .026}" fill="#000" opacity=".3" filter="url(#sh2)"/>`;

/* ---------- app screens ---------- */
function uiTall(x, y, w, h, r, p, alt = false) {
  const id = nid(), g = nid(); let s = `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath><defs>${lgrad(g, p.c1, p.c2)}</defs><g clip-path="url(#${id})">`;
  if (p.image && !alt) s += `<image href="${esc(p.image)}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"/>`;
  else {
    const hh = h * .52, fs = w * .105, L = wl(p.title, w * .84, fs, 3), sub = wl(p.sub, w * .84, w * .05, 3);
    s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${alt ? '#10111a' : '#f5f6fa'}"/><rect x="${x}" y="${y}" width="${w}" height="${hh}" fill="url(#${g})"/><circle cx="${x + w * .95}" cy="${y + hh * .1}" r="${w * .4}" fill="#fff" opacity=".1"/><circle cx="${x + w * .05}" cy="${y + hh}" r="${w * .3}" fill="#fff" opacity=".08"/>`;
    s += tx([(p.brand || 'BRAND').toUpperCase()], x + w * .08, y + h * .085, w * .042, '#ffffffcc', { anchor: 'start', ls: 2, weight: 700 }) + tx(L, x + w * .08, y + hh * .36, fs, '#fff', { anchor: 'start' });
    const sy = y + hh * .36 + L.length * fs * 1.18 + w * .02; s += tx(sub, x + w * .08, sy, w * .05, '#ffffffd9', { anchor: 'start', weight: 500, lh: 1.3 });
    const by = y + hh - w * .2; s += `<rect x="${x + w * .08}" y="${by}" width="${w * .46}" height="${w * .13}" rx="${w * .065}" fill="#fff"/>` + tx([p.cta || 'Get started'], x + w * .31, by + w * .085, w * .05, p.c1, { weight: 800 });
    for (let i = 0; i < 3; i++) { const cy = y + hh + h * .035 + i * h * .13; s += `<rect x="${x + w * .06}" y="${cy}" width="${w * .88}" height="${h * .105}" rx="${w * .04}" fill="${alt ? '#1b1d2b' : '#fff'}"/><circle cx="${x + w * .15}" cy="${cy + h * .0525}" r="${w * .05}" fill="${i % 2 ? p.c2 : p.c1}" opacity=".9"/><rect x="${x + w * .26}" y="${cy + h * .03}" width="${w * .45}" height="${h * .014}" rx="3" fill="${alt ? '#e8e8f2' : '#1b1b2a'}" opacity=".85"/><rect x="${x + w * .26}" y="${cy + h * .058}" width="${w * .3}" height="${h * .011}" rx="3" fill="${alt ? '#7c7c92' : '#9a9aae'}"/>`; }
  }
  return s + '</g>';
}
function uiWide(x, y, w, h, p) {
  if (p.image) return img(p.image, x, y, w, h, 0);
  const g = nid(), fs = h * .115, L = wl(p.title, w * .46, fs, 3), sub = wl(p.sub, w * .44, h * .042, 3);
  let s = `<defs>${lgrad(g, p.c1, p.c2)}</defs><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff"/><rect x="${x}" y="${y}" width="${w}" height="${h * .1}" fill="#fff"/><circle cx="${x + w * .04}" cy="${y + h * .05}" r="${h * .022}" fill="${p.c1}"/>${tx([p.brand || 'Brand'], x + w * .06, y + h * .058, h * .036, '#14141f', { anchor: 'start' })}`;
  [0, 1, 2].forEach(i => { s += `<rect x="${x + w * (.58 + i * .1)}" y="${y + h * .045}" width="${w * .07}" height="${h * .012}" rx="3" fill="#8b8ba0"/>`; });
  s += `<rect x="${x + w * .86}" y="${y + h * .028}" width="${w * .1}" height="${h * .045}" rx="${h * .022}" fill="${p.c1}"/><rect x="${x}" y="${y + h * .1}" width="${w}" height="${h * .9}" fill="#f6f7fb"/><rect x="${x + w * .5}" y="${y + h * .15}" width="${w * .44}" height="${h * .72}" rx="${h * .035}" fill="url(#${g})"/><circle cx="${x + w * .86}" cy="${y + h * .28}" r="${h * .2}" fill="#fff" opacity=".12"/><rect x="${x + w * .56}" y="${y + h * .6}" width="${w * .32}" height="${h * .2}" rx="${h * .025}" fill="#fff" opacity=".95"/><rect x="${x + w * .58}" y="${y + h * .64}" width="${w * .14}" height="${h * .018}" rx="3" fill="#14141f"/><rect x="${x + w * .58}" y="${y + h * .69}" width="${w * .2}" height="${h * .012}" rx="3" fill="#9a9aae"/><rect x="${x + w * .58}" y="${y + h * .74}" width="${w * .12}" height="${h * .03}" rx="${h * .015}" fill="${p.c1}"/>`;
  s += tx(L, x + w * .05, y + h * .34, fs, '#14141f', { anchor: 'start' }) + tx(sub, x + w * .05, y + h * .34 + L.length * fs * 1.18 + h * .04, h * .042, '#6b6b80', { anchor: 'start', weight: 500, lh: 1.35 });
  const by = y + h * .34 + L.length * fs * 1.18 + h * .04 + sub.length * h * .056 + h * .04; s += `<rect x="${x + w * .05}" y="${by}" width="${w * .17}" height="${h * .085}" rx="${h * .042}" fill="${p.c1}"/>` + tx([p.cta || 'Get started'], x + w * .135, by + h * .055, h * .034, fgOn(p.c1), { weight: 800 });
  return s;
}

/* ---------- devices ---------- */
function phone(cx, y, h, p, { rot = 0, alt = false, frame = 'dark' } = {}) {
  const w = h * .485, x = cx - w / 2, r = w * .16, g = nid(), id = nid(), fc = frame === 'light' ? ['#f2f2f5', '#bdbdc6'] : ['#52525c', '#0b0b10'];
  return `<g transform="rotate(${rot} ${cx} ${y + h / 2})"><defs>${lgrad(g, fc[0], fc[1], 0, 0, 1, 1)}<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
  <rect x="${x - w * .012}" y="${y + h * .2}" width="${w * .014}" height="${h * .06}" rx="2" fill="#2a2a32"/><rect x="${x - w * .012}" y="${y + h * .29}" width="${w * .014}" height="${h * .09}" rx="2" fill="#2a2a32"/><rect x="${x + w - w * .002}" y="${y + h * .26}" width="${w * .014}" height="${h * .13}" rx="2" fill="#2a2a32"/>
  <g filter="url(#sh)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#${g})"/><rect x="${x + w * .016}" y="${y + h * .008}" width="${w * .968}" height="${h * .984}" rx="${r * .94}" fill="#05050a"/></g>
  ${uiTall(x + w * .042, y + h * .02, w * .916, h * .96, r * .82, p, alt)}<rect x="${cx - w * .15}" y="${y + h * .03}" width="${w * .3}" height="${h * .024}" rx="${h * .012}" fill="#05050a"/><rect x="${x + w * .042}" y="${y + h * .02}" width="${w * .916}" height="${h * .96}" rx="${r * .82}" fill="url(#${id})"/><rect x="${cx - w * .17}" y="${y + h * .958}" width="${w * .34}" height="${h * .006}" rx="3" fill="#fff" opacity=".7"/></g>`;
}
function laptop(cx, y, w, p, { alt = false } = {}) {
  const h = w * .62, x = cx - w / 2, g = nid(), g2 = nid(), id = nid();
  return `<defs>${lgrad(g, '#d9dbe3', '#a9acb8', 0, 0, 0, 1)}${lgrad(g2, '#8d909c', '#c5c8d2', 0, 0, 0, 1)}<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
  <g filter="url(#sh)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w * .022}" fill="#111116"/><rect x="${x + w * .008}" y="${y + w * .008}" width="${w * .984}" height="${h - w * .016}" rx="${w * .016}" fill="#000"/>
  <clipPath id="${id}c"><rect x="${x + w * .02}" y="${y + w * .02}" width="${w * .96}" height="${h - w * .04}" rx="${w * .008}"/></clipPath><g clip-path="url(#${id}c)">${uiWide(x + w * .02, y + w * .02, w * .96, h - w * .04, p)}</g><rect x="${x + w * .02}" y="${y + w * .02}" width="${w * .96}" height="${h - w * .04}" fill="url(#${id})"/><circle cx="${cx}" cy="${y + w * .012}" r="${w * .003}" fill="#2b2b33"/>
  <path d="M${x - w * .045} ${y + h} H${x + w * 1.045} L${x + w * 1.02} ${y + h + w * .02} Q${x + w * 1.015} ${y + h + w * .032} ${x + w * .99} ${y + h + w * .032} H${x + w * .01} Q${x - w * .015} ${y + h + w * .032} ${x - w * .02} ${y + h + w * .02} Z" fill="url(#${g})"/><path d="M${cx - w * .085} ${y + h} h${w * .17} q0 ${w * .014} ${-w * .02} ${w * .014} h${-w * .13} q${-w * .02} 0 ${-w * .02} ${-w * .014}z" fill="url(#${g2})"/></g>`;
}
function browser(x, y, w, h, p) {
  const id = nid(); return `<g filter="url(#sh)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h * .03}" fill="#fff"/></g><clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${h * .03}"/></clipPath><g clip-path="url(#${id})"><rect x="${x}" y="${y}" width="${w}" height="${h * .075}" fill="#eceef4"/>${[0, 1, 2].map(i => `<circle cx="${x + w * .022 + i * w * .02}" cy="${y + h * .0375}" r="${h * .01}" fill="${['#ff5f57', '#febc2e', '#28c840'][i]}"/>`).join('')}<rect x="${x + w * .12}" y="${y + h * .02}" width="${w * .5}" height="${h * .035}" rx="${h * .018}" fill="#fff"/>${uiWide(x, y + h * .075, w, h * .925, p)}</g>`;
}
/* headline column used by every "With headline" variant */
function withText(W, H, p, draw) {
  const wide = W > H * 1.15, dark = p.onDark, fg = dark ? '#fff' : '#12121c', mu = dark ? '#ffffffcc' : '#55556a';
  const col = (x, y0, tw, fs, anchor) => {
    const L = wl(p.title, tw, fs, 4), sub = wl(p.sub, tw, fs * .4, 3), ty = y0 + fs * 1.5, last = ty + (L.length - 1) * fs * 1.1, sy = last + fs * .9, slast = sy + (sub.length - 1) * fs * .4 * 1.4, by = slast + fs * .55, bw = fs * 3.4, bx = anchor === 'middle' ? x - bw / 2 : x;
    return { bottom: by + fs * 1.1, svg: tx([(p.brand || '').toUpperCase()], x, y0, fs * .3, fg, { anchor, ls: 4, weight: 700, op: .75 }) + tx(L, x, ty, fs, fg, { anchor, lh: 1.1 }) + tx(sub, x, sy, fs * .4, mu, { anchor, weight: 500, lh: 1.4 }) + `<rect x="${bx}" y="${by}" width="${bw}" height="${fs * .95}" rx="${fs * .475}" fill="${p.c2}"/>` + tx([p.cta || 'Get started'], bx + bw / 2, by + fs * .62, fs * .36, fgOn(p.c2), { weight: 800 }) };
  };
  if (wide) { const fs = Math.min(H * .095, W * .05), c = col(W * .07, H * .22, W * .38, fs, 'start'); return `<g transform="translate(${W * .42} 0)">${draw(W * .58, H)}</g>` + c.svg; }
  const fs = Math.min(W * .07, H * .052), c = col(W / 2, H * .05, W * .86, fs, 'middle');
  return c.svg + `<g transform="translate(0 ${c.bottom})">${draw(W, H - c.bottom)}</g>`;
}

/* ---------- cover art shared by books, boxes, reports ---------- */
function coverArt(x, y, w, h, p, { style = 'a', r = 4, tc } = {}) {
  const g = nid(), fg = tc || fgOn(p.c1);
  const cp = nid(); let s = `<defs>${lgrad(g, shade(p.c1, .06), shade(p.c1, -.26), 0, 0, 1, 1)}<clipPath id="${cp}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}"/></clipPath></defs><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#${g})"/><g clip-path="url(#${cp})">`;
  if (style === 'a') s += `<circle cx="${x + w * .9}" cy="${y + h * .92}" r="${w * .55}" fill="${p.c2}" opacity=".35"/><circle cx="${x + w * .95}" cy="${y + h * .05}" r="${w * .25}" fill="#fff" opacity=".07"/>`;
  if (style === 'b') s += `<rect x="${x}" y="${y + h * .8}" width="${w}" height="${h * .2}" fill="${p.c2}" opacity=".95"/><path d="M${x} ${y + h * .8} Q${x + w * .5} ${y + h * .74} ${x + w} ${y + h * .8}" fill="${p.c2}"/>`;
  if (style === 'c') s += `<rect x="${x + w * .08}" y="${y + h * .08}" width="${w * .84}" height="${h * .84}" fill="none" stroke="${fg}" stroke-opacity=".35" stroke-width="${w * .006}"/>`;
  s += '</g>'; const L = wl(p.title, w * .8, w * .105, 4), fs = w * .105;
  s += tx([(p.brand || 'BRAND').toUpperCase()], x + w * .1, y + h * .09, w * .04, fg, { anchor: 'start', ls: 3, weight: 700, op: .85 }) + `<rect x="${x + w * .1}" y="${y + h * .125}" width="${w * .18}" height="${Math.max(2, w * .008)}" fill="${style === 'b' ? p.c2 : fg}" opacity=".8"/>` + tx(L, x + w * .1, y + h * .26, fs, fg, { anchor: 'start', lh: 1.1 });
  const sy = y + h * .26 + L.length * fs * 1.1 + w * .03; s += tx(wl(p.sub, w * .74, w * .045, 3), x + w * .1, sy, w * .045, fg, { anchor: 'start', weight: 500, op: .85, lh: 1.35 });
  if (p.image) s += img(p.image, x + w * .1, y + h * .68, w * .8, h * .22, w * .02);
  else s += tx([(p.brand || 'Author').replace(/^./, c => c.toUpperCase())], x + w * .1, y + h * .94, w * .045, style === 'b' ? fgOn(p.c2) : fg, { anchor: 'start', weight: 600, op: .8 });
  return s;
}
const gloss = (x, y, w, h, r = 4) => { const id = nid(); return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".35" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient></defs><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#${id})"/>`; };

/* ---------- scenes ---------- */
const SCENES = {
  phone(W, H, p) {
    const v = p.variant || 'single', hh = Math.min(H * .84, W * 1.0), cx = W / 2, y = (H - hh) / 2, glow = `<circle cx="${cx}" cy="${H / 2}" r="${Math.min(W, H) * .36}" fill="${p.c2}" opacity=".22" filter="url(#soft)"/>`;
    if (v === 'hero') return withText(W, H, p, (w, h) => SCENES.phone(w, h, { ...p, variant: 'angled' }));
    if (v === 'duo') { const h2 = Math.min(H * .78, W * .78); return glow + `${floor(W, H, (H + h2) / 2 + H * .01, .3)}${phone(cx - h2 * .3, (H - h2) / 2 + H * .03, h2, p, { rot: -7, alt: true })}${phone(cx + h2 * .24, (H - h2) / 2 - H * .015, h2, p, { rot: 5 })}`; }
    if (v === 'trio') { const h2 = Math.min(H * .66, W * .6), h3 = h2 * 1.15; return glow + `${phone(cx - h2 * .62, (H - h2) / 2 + H * .05, h2, p, { rot: -8, alt: true })}${phone(cx + h2 * .62, (H - h2) / 2 + H * .05, h2, p, { rot: 8, alt: true })}${phone(cx, (H - h3) / 2, h3, p, {})}`; }
    if (v === 'angled') { const h2 = Math.min(H * .84, W * .95); return glow + `${phone(cx + h2 * .16, (H - h2) / 2 - H * .01, h2 * .94, p, { rot: 9, alt: true })}${phone(cx - h2 * .14, (H - h2) / 2 + H * .015, h2, p, { rot: -9 })}`; }
    return glow + `${floor(W, H, y + hh + H * .014)}${phone(cx, y, hh, p)}`;
  },
  laptop(W, H, p) {
    const v = p.variant || 'macbook', w = Math.min(W * .78, H * 1.4), cx = W / 2, y = (H - w * .66) / 2 - H * .02, glow = `<circle cx="${cx}" cy="${H / 2}" r="${Math.min(W, H) * .38}" fill="${p.c2}" opacity=".2" filter="url(#soft)"/>`;
    if (v === 'hero') return withText(W, H, p, (a, b) => SCENES.laptop(a, b, { ...p, variant: 'devices' }));
    if (v === 'browser') { const bw = Math.min(W * .84, H * 1.5), bh = bw * .62; return glow + `${floor(W, H, (H + bh) / 2 + H * .03, .3)}${browser((W - bw) / 2, (H - bh) / 2, bw, bh, p)}`; }
    if (v === 'devices') { const lw = Math.min(W * .72, H * 1.3), ph = lw * .5; return glow + `${floor(W, H, (H + lw * .62) / 2 + H * .05)}${laptop(cx - lw * .08, (H - lw * .66) / 2 - H * .02, lw, p)}${phone(cx + lw * .38, (H + lw * .6) / 2 - ph - H * .0, ph, p, { rot: 4 })}`; }
    return glow + `${floor(W, H, y + w * .66 + H * .03)}${laptop(cx, y, w, p)}`;
  },
  box(W, H, p) {
    const v = p.variant || 'standard';
    if (v === 'hero') return withText(W, H, p, (a, b) => SCENES.box(a, b, { ...p, variant: 'standard' }));
    const one = (cx, top, h, q, rot = 0) => {
      const w = h * .74, d = w * .24, x = cx - w / 2 - d / 2, bs = nid(), tp = nid(), qq = { ...q };
      let face;
      if (v === 'white') { qq.c1 = '#ffffff'; face = coverArt(x, top, w, h, { ...qq, c1: '#fafafa' }, { style: 'b', tc: '#12121c' }); }
      else if (v === 'dark') { qq.c1 = '#101018'; face = coverArt(x, top, w, h, qq, { style: 'c', tc: '#fff' }); }
      else face = coverArt(x, top, w, h, q, { style: 'a' });
      const side = v === 'white' ? '#d6d7de' : shade(v === 'dark' ? '#101018' : q.c1, -.3), topc = v === 'white' ? '#ffffff' : shade(v === 'dark' ? '#101018' : q.c1, .18);
      return `<g transform="rotate(${rot} ${cx} ${top + h / 2})"><g filter="url(#sh)"><polygon points="${x + w},${top} ${x + w + d},${top - d * .5} ${x + w + d},${top + h - d * .5} ${x + w},${top + h}" fill="${side}"/><polygon points="${x},${top} ${x + d},${top - d * .5} ${x + w + d},${top - d * .5} ${x + w},${top}" fill="${topc}"/>${face}${gloss(x, top, w, h, 4)}</g></g>`;
    };
    if (v === 'duo') { const h = H * .56; return `${floor(W, H, H * .5 + h / 2 + H * .06, .32)}${one(W / 2 - h * .36, H * .5 - h / 2 + H * .04, h * .92, { ...p, c1: p.c2 }, -4)}${one(W / 2 + h * .3, H * .5 - h / 2 - H * .02, h, p, 3)}`; }
    const h = H * .66; return `${floor(W, H, H * .17 + h + H * .03)}${one(W / 2, H * .17, h, p)}`;
  },
  book(W, H, p) {
    const v = p.variant || 'paperback', h = H * .74, w = h * .68, cx = W / 2, y = (H - h) / 2 - H * .01, x = cx - w / 2;
    if (v === 'hero') return withText(W, H, p, (a, b) => SCENES.book(a, b, { ...p, variant: 'hardcover' }));
    if (v === 'open') { const pw = Math.min(W * .4, H * .62), ph = pw * 1.3, yy = (H - ph) / 2, lines = (x0, n, off = 0) => Array.from({ length: n }, (_, i) => `<rect x="${x0 + pw * .1}" y="${yy + ph * (.34 + i * .055)}" width="${pw * (.8 - ((i + off) % 4) * .09)}" height="${ph * .012}" rx="2" fill="#c9cbd6"/>`).join(''); const id = nid();
      return `${floor(W, H, yy + ph + H * .02, .34)}<defs><linearGradient id="${id}a" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset=".85" stop-color="#f1f1f5"/><stop offset="1" stop-color="#d5d6de"/></linearGradient><linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d5d6de"/><stop offset=".15" stop-color="#f1f1f5"/><stop offset="1" stop-color="#fff"/></linearGradient></defs><g filter="url(#sh)"><rect x="${cx - pw - W * .006}" y="${yy + ph * .02}" width="${pw * 2 + W * .012}" height="${ph}" rx="8" fill="${shade(p.c1, -.3)}"/><path d="M${cx} ${yy} H${cx - pw} V${yy + ph} H${cx}Z" fill="url(#${id}a)"/><path d="M${cx} ${yy} H${cx + pw} V${yy + ph} H${cx}Z" fill="url(#${id}b)"/></g>${tx([(p.brand || 'CHAPTER 1').toUpperCase()], cx - pw * .9, yy + ph * .12, pw * .05, p.c1, { anchor: 'start', ls: 3, weight: 700 })}${tx(wl(p.title, pw * .8, pw * .11, 3), cx - pw * .9, yy + ph * .22, pw * .11, '#12121c', { anchor: 'start', lh: 1.1 })}${lines(cx - pw, 8)}${p.image ? img(p.image, cx + pw * .1, yy + ph * .1, pw * .8, ph * .36, 8) : `<rect x="${cx + pw * .1}" y="${yy + ph * .1}" width="${pw * .8}" height="${ph * .36}" rx="8" fill="${p.c1}"/><circle cx="${cx + pw * .75}" cy="${yy + ph * .18}" r="${pw * .2}" fill="${p.c2}" opacity=".5"/>`}${lines(cx, 7, 2).replace(new RegExp(`y="${yy + ph * .34}"`, 'g'), `y="${yy + ph * .52}"`)}`; }
    if (v === 'stack') { const bh = H * .6, bw = bh * .68, a = { ...p, c1: p.c2 }, b = { ...p, c1: shade(p.c1, -.12) };
      return `${floor(W, H, (H + bh) / 2 + H * .06, .34)}<g filter="url(#sh)">${[[-bw * .62, -7, a], [bw * .62, 7, b]].map(([dx, r, q]) => `<g transform="rotate(${r} ${cx + dx} ${H / 2})">${coverArt(cx + dx - bw / 2, (H - bh) / 2 + H * .03, bw, bh, q, { style: 'c' })}${gloss(cx + dx - bw / 2, (H - bh) / 2 + H * .03, bw, bh)}</g>`).join('')}${coverArt(cx - bw / 2 * 1.08, (H - bh * 1.08) / 2, bw * 1.08, bh * 1.08, p, { style: 'a' })}${gloss(cx - bw / 2 * 1.08, (H - bh * 1.08) / 2, bw * 1.08, bh * 1.08)}</g>`; }
    if (v === 'hardcover') { const t = w * .035;
      return `${floor(W, H, y + h + H * .02, .22)}<g filter="url(#sh)"><rect x="${x + w * .03}" y="${y + h * .012}" width="${w}" height="${h - h * .004}" rx="5" fill="#f4f1ea"/>${[0, 1, 2].map(i => `<rect x="${x + w * .03}" y="${y + h * .012 + i * h * .004}" width="${w + i * 1.5}" height="${h * .985}" rx="4" fill="none" stroke="#d6d1c4" stroke-width="1"/>`).join('')}${coverArt(x, y, w, h, p, { style: 'a', r: 6 })}<rect x="${x}" y="${y}" width="${w * .075}" height="${h}" rx="6" fill="#000" opacity=".28"/><rect x="${x + w * .075}" y="${y}" width="${t * .35}" height="${h}" fill="#fff" opacity=".18"/><path d="M${x + w * .8} ${y} v${h * .13} l${w * .035} ${-h * .03} l${w * .035} ${h * .03} v${-h * .13}z" fill="${p.c2}"/>${gloss(x, y, w, h, 6)}</g>`; }
    return `${floor(W, H, y + h + H * .02, .2)}<g filter="url(#sh)"><rect x="${x + w * .018}" y="${y + h * .008}" width="${w}" height="${h}" rx="3" fill="#ededed"/>${coverArt(x, y, w, h, p, { style: 'b', r: 3 })}<rect x="${x}" y="${y}" width="${w * .05}" height="${h}" fill="#000" opacity=".16"/><rect x="${x + w * .05}" y="${y}" width="${w * .006}" height="${h}" fill="#fff" opacity=".4"/>${gloss(x, y, w, h, 3)}</g>`;
  },
  jar(W, H, p) {
    const v = p.variant || 'amber', h = H * .72, cx = W / 2, y = (H - h) / 2, fg = '#12121c';
    if (v === 'hero') return withText(W, H, p, (a, b) => SCENES.jar(a, b, { ...p, variant: 'amber' }));
    const label = (x, yy, w, hh, q, rr = 6) => `<rect x="${x}" y="${yy}" width="${w}" height="${hh}" rx="${rr}" fill="#fff"/><rect x="${x}" y="${yy}" width="${w}" height="${hh * .12}" rx="${rr}" fill="${q.c1}"/><rect x="${x}" y="${yy + hh * .07}" width="${w}" height="${hh * .05}" fill="${q.c1}"/>${tx([(q.brand || 'BRAND').toUpperCase()], x + w / 2, yy + hh * .095, w * .06, fgOn(q.c1), { ls: 3, weight: 700 })}${tx(wl(q.title, w * .84, w * .12, 3), x + w / 2, yy + hh * .3, w * .12, q.c1, { lh: 1.08 })}${tx(wl(q.sub, w * .8, w * .052, 2), x + w / 2, yy + hh * .64, w * .052, '#555566', { weight: 500, lh: 1.3 })}<rect x="${x + w * .3}" y="${yy + hh * .8}" width="${w * .4}" height="${hh * .08}" rx="${hh * .04}" fill="${q.c2}"/>${tx([q.cta || 'NATURAL'], x + w / 2, yy + hh * .853, w * .045, fgOn(q.c2), { weight: 800, ls: 1 })}`;
    const a = nid(), b = nid();
    if (v === 'amber') { const w = h * .5, x = cx - w / 2;
      return `${floor(W, H, y + h + H * .014, .16)}<defs>${lgrad(a, '#7a3b0c', '#3a1a05', 0, 0, 1, 0)}<linearGradient id="${b}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".25" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient></defs><g filter="url(#sh)"><rect x="${x + w * .22}" y="${y}" width="${w * .56}" height="${h * .14}" rx="${w * .04}" fill="#15151c"/>${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${x + w * (.25 + i * .085)}" y="${y + h * .01}" width="${w * .012}" height="${h * .12}" fill="#fff" opacity=".1"/>`).join('')}<path d="M${x + w * .3} ${y + h * .14} h${w * .4} v${h * .04} q${w * .3} ${h * .03} ${w * .3} ${h * .12} V${y + h * .96} q0 ${h * .04} ${-w * .06} ${h * .04} H${x + w * .06} q${-w * .06} 0 ${-w * .06} ${-h * .04} V${y + h * .3} q0 ${-h * .09} ${w * .3} ${-h * .12} z" fill="url(#${a})"/>${label(x + w * .08, y + h * .34, w * .84, h * .5, p, 5)}<path d="M${x + w * .3} ${y + h * .14} h${w * .4} v${h * .04} q${w * .3} ${h * .03} ${w * .3} ${h * .12} V${y + h * .96} q0 ${h * .04} ${-w * .06} ${h * .04} H${x + w * .06} q${-w * .06} 0 ${-w * .06} ${-h * .04} V${y + h * .3} q0 ${-h * .09} ${w * .3} ${-h * .12} z" fill="url(#${b})"/></g>`; }
    if (v === 'white') { const w = h * .74, x = cx - w / 2, jh = h * .8, jy = y + h * .2;
      return `${floor(W, H, jy + jh + H * .014, .2)}<defs>${lgrad(a, '#ffffff', '#dfe1e8', 0, 0, 1, 0)}<linearGradient id="${b}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient></defs><g filter="url(#sh)"><rect x="${x + w * .04}" y="${jy - h * .17}" width="${w * .92}" height="${h * .19}" rx="${w * .04}" fill="${p.c1}"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `<rect x="${x + w * (.09 + i * .1)}" y="${jy - h * .155}" width="${w * .012}" height="${h * .16}" fill="#000" opacity=".1"/>`).join('')}<rect x="${x}" y="${jy}" width="${w}" height="${jh}" rx="${w * .08}" fill="url(#${a})"/>${label(x + w * .1, jy + jh * .14, w * .8, jh * .7, p, 8)}<rect x="${x}" y="${jy}" width="${w}" height="${jh}" rx="${w * .08}" fill="url(#${b})"/></g>`; }
    if (v === 'dropper') { const w = h * .42, x = cx - w / 2, by = y + h * .24, bh = h * .76;
      return `${floor(W, H, by + bh + H * .012, .14)}<defs>${lgrad(a, '#1f6f6b', '#0d3d3b', 0, 0, 1, 0)}<linearGradient id="${b}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".4"/><stop offset=".25" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></linearGradient></defs><g filter="url(#sh)"><path d="M${cx - w * .06} ${y} q${w * .06} ${-h * .02} ${w * .12} 0 v${h * .1} h${-w * .12}z" fill="#111"/><rect x="${cx - w * .2}" y="${y + h * .1}" width="${w * .4}" height="${h * .13}" rx="${w * .06}" fill="#111"/><rect x="${cx - w * .2}" y="${y + h * .15}" width="${w * .4}" height="${h * .015}" fill="#fff" opacity=".12"/><path d="M${cx - w * .2} ${by} h${w * .4} v${h * .03} q${w * .3} ${h * .03} ${w * .3} ${h * .1} V${by + bh - h * .03} q0 ${h * .03} ${-w * .06} ${h * .03} H${x + w * .06} q${-w * .06} 0 ${-w * .06} ${-h * .03} V${by + h * .13} q0 ${-h * .07} ${w * .3} ${-h * .1} z" fill="url(#${a})"/>${label(x + w * .09, by + bh * .3, w * .82, bh * .55, p, 5)}<path d="M${cx - w * .2} ${by} h${w * .4} v${h * .03} q${w * .3} ${h * .03} ${w * .3} ${h * .1} V${by + bh - h * .03} q0 ${h * .03} ${-w * .06} ${h * .03} H${x + w * .06} q${-w * .06} 0 ${-w * .06} ${-h * .03} V${by + h * .13} q0 ${-h * .07} ${w * .3} ${-h * .1} z" fill="url(#${b})"/></g>`; }
    const w = h * .46, x = cx - w / 2, by = y + h * .22, bh = h * .78;
    return `${floor(W, H, by + bh + H * .012, .16)}<defs>${lgrad(a, '#ffffff', '#d9dbe3', 0, 0, 1, 0)}<linearGradient id="${b}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></linearGradient></defs><g filter="url(#sh)"><path d="M${cx - w * .02} ${y + h * .1} h${w * .5} q${w * .08} 0 ${w * .08} ${h * .02} v${h * .02} h${-w * .12} v${h * .04} h${-w * .46}z" fill="${p.c1}"/><rect x="${cx - w * .02}" y="${y + h * .02}" width="${w * .1}" height="${h * .12}" fill="${p.c1}"/><rect x="${cx - w * .12}" y="${y + h * .1}" width="${w * .24}" height="${h * .03}" fill="${p.c1}"/><rect x="${cx - w * .14}" y="${y + h * .15}" width="${w * .28}" height="${h * .07}" rx="${w * .02}" fill="${shade(p.c1, -.15)}"/><rect x="${x}" y="${by}" width="${w}" height="${bh}" rx="${w * .12}" fill="url(#${a})"/>${label(x + w * .1, by + bh * .16, w * .8, bh * .62, p, 8)}<rect x="${x}" y="${by}" width="${w}" height="${bh}" rx="${w * .12}" fill="url(#${b})"/></g>`;
  },
  pouch(W, H, p) {
    const v = p.variant || 'standup', cx = W / 2;
    if (v === 'hero') return withText(W, H, p, (a, b) => SCENES.pouch(a, b, { ...p, variant: 'standup' }));
    const one = (cx0, top, h, q, kraft = false) => {
      const w = h * .64, x = cx0 - w / 2, a = nid(), b = nid(), body = kraft ? '#b98a56' : q.c1, fg = kraft ? '#2a1b0b' : fgOn(q.c1), lab = kraft ? '#faf5ea' : '#ffffff';
      const path = `M${x} ${top + h * .06} Q${cx0} ${top - h * .005} ${x + w} ${top + h * .06} L${x + w * 1.035} ${top + h * .93} Q${cx0} ${top + h * 1.03} ${x - w * .035} ${top + h * .93} Z`;
      return `<defs>${lgrad(a, shade(body, .08), shade(body, -.22), 0, 0, 0, 1)}<linearGradient id="${b}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".2" stop-color="#fff" stop-opacity="0"/><stop offset=".78" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient></defs><g filter="url(#sh)"><path d="${path}" fill="url(#${a})"/><rect x="${x + w * .02}" y="${top + h * .075}" width="${w * .96}" height="${h * .012}" fill="#000" opacity=".12"/><rect x="${x + w * .02}" y="${top + h * .1}" width="${w * .96}" height="${h * .006}" fill="#fff" opacity=".18"/><circle cx="${x + w * .1}" cy="${top + h * .045}" r="${w * .02}" fill="#000" opacity=".2"/>
      ${tx([(q.brand || 'BRAND').toUpperCase()], cx0, top + h * .2, w * .07, fg, { ls: 4, weight: 700 })}<rect x="${x + w * .1}" y="${top + h * .26}" width="${w * .8}" height="${h * .46}" rx="${w * .06}" fill="${lab}" opacity="${kraft ? 1 : .96}"/>${tx(wl(q.title, w * .66, w * .13, 3), cx0, top + h * .37, w * .13, kraft ? '#3d2812' : q.c1, { lh: 1.08 })}${tx(wl(q.sub, w * .64, w * .055, 2), cx0, top + h * .6, w * .055, '#555', { weight: 500, lh: 1.3 })}${q.image ? '' : `<circle cx="${cx0}" cy="${top + h * .82}" r="${w * .09}" fill="${q.c2}"/>${tx(['✓'], cx0, top + h * .835, w * .09, fgOn(q.c2))}`}${q.image ? img(q.image, cx0 - w * .1, top + h * .73, w * .2, w * .2, w * .1) : ''}${tx(['NET WT 12 OZ'], cx0, top + h * .9, w * .04, fg, { ls: 2, weight: 700, op: .8 })}<path d="${path}" fill="url(#${b})"/></g>`;
    };
    if (v === 'duo') { const h = H * .7, y = (H - h) / 2; return `${floor(W, H, y + h + H * .02, .3)}${one(cx - h * .26, y + H * .03, h * .94, { ...p, c1: p.c2, c2: p.c1 })}${one(cx + h * .24, y - H * .01, h, p)}`; }
    const h = H * .76, y = (H - h) / 2; return `${floor(W, H, y + h + H * .018, .2)}${one(cx, y, h, p, v === 'kraft')}`;
  },
  service(W, H, p) {
    const v = p.variant || 'stat', cx = W / 2, pts = String(p.points || '').split('\n').filter(Boolean).slice(0, 3), P3 = pts.length ? pts : ['Done-for-you setup', 'Weekly reporting', 'Cancel any time'];
    const stat = (x, y, w, h, q) => { const g = nid(); return `<g filter="url(#sh)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w * .05}" fill="#fff"/><defs>${lgrad(g, q.c1, q.c2)}</defs><path d="M${x} ${y + h * .36} V${y + w * .05} Q${x} ${y} ${x + w * .05} ${y} H${x + w - w * .05} Q${x + w} ${y} ${x + w} ${y + w * .05} V${y + h * .36}z" fill="url(#${g})"/></g>${tx([(q.brand || 'BRAND').toUpperCase()], x + w * .07, y + h * .1, w * .035, '#ffffffcc', { anchor: 'start', ls: 3, weight: 700 })}${tx([q.stat || '+212%'], x + w * .07, y + h * .27, w * .14, '#fff', { anchor: 'start' })}${tx(wl(q.statLabel || 'more qualified leads in 90 days', w * .36, w * .04, 2), x + w * .56, y + h * .2, w * .04, '#fff', { anchor: 'start', weight: 600 })}${tx(wl(q.title, w * .86, w * .06, 2), x + w * .07, y + h * .5, w * .06, '#0b0b14', { anchor: 'start' })}${P3.map((t, i) => `<circle cx="${x + w * .09}" cy="${y + h * (.7 + i * .075) - w * .012}" r="${w * .018}" fill="${q.c1}"/>${tx([t], x + w * .13, y + h * (.7 + i * .075), w * .036, '#333', { anchor: 'start', weight: 600 })}`).join('')}<rect x="${x + w * .07}" y="${y + h * .92}" width="${w * .4}" height="${h * .07}" rx="${h * .035}" fill="${q.c1}"/>${tx([q.cta || 'Book a call'], x + w * .27, y + h * .966, w * .034, fgOn(q.c1))}${q.image ? img(q.image, x + w * .72, y + h * .62, w * .21, w * .21, w * .105) : ''}`; };
    const quote = (x, y, w, h, q) => `<g filter="url(#sh)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w * .05}" fill="#fff"/></g>${tx(['“'], x + w * .07, y + h * .27, w * .26, q.c1, { anchor: 'start', serif: true })}${tx(wl(q.statLabel && q.statLabel.length > 12 ? q.title : q.title, w * .84, w * .062, 4), x + w * .08, y + h * .36, w * .062, '#14141f', { anchor: 'start', weight: 700, lh: 1.25 })}${['#f5b301', '#f5b301', '#f5b301', '#f5b301', '#f5b301'].map((c, i) => `<path transform="translate(${x + w * (.08 + i * .06)} ${y + h * .64}) scale(${w * .0011})" d="M12 0l3.7 7.8 8.3 1.1-6 5.9 1.5 8.3L12 18.9 4.5 23.1 6 14.8 0 8.9l8.3-1.1z" fill="${c}"/>`).join('')}${q.image ? img(q.image, x + w * .08, y + h * .74, h * .15, h * .15, h * .075) : `<circle cx="${x + w * .08 + h * .075}" cy="${y + h * .815}" r="${h * .075}" fill="${q.c1}"/>${tx([initials(q.brand)], x + w * .08 + h * .075, y + h * .84, h * .06, fgOn(q.c1))}`}${tx([q.brand || 'Happy client'], x + w * .08 + h * .19, y + h * .8, w * .04, '#14141f', { anchor: 'start', weight: 700 })}${tx(['Verified customer'], x + w * .08 + h * .19, y + h * .86, w * .032, '#8b8ba0', { anchor: 'start', weight: 500 })}`;
    const dash = (x, y, w, h, q) => { const pts2 = [.7, .62, .66, .5, .54, .38, .42, .26, .3, .14], pp = pts2.map((v2, i) => `${x + w * .07 + i * (w * .86 / 9)},${y + h * .36 + v2 * h * .34}`), id = nid(); return `<g filter="url(#sh)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${w * .05}" fill="#fff"/></g>${tx([q.title || 'Performance'], x + w * .07, y + h * .12, w * .05, '#14141f', { anchor: 'start' })}${tx(['Last 90 days'], x + w * .07, y + h * .17, w * .03, '#8b8ba0', { anchor: 'start', weight: 500 })}${[[q.stat || '+212%', 'Growth'], ['3.4x', 'ROI'], ['-38%', 'Cost / lead']].map((k, i) => `<rect x="${x + w * (.07 + i * .3)}" y="${y + h * .2}" width="${w * .27}" height="${h * .1}" rx="${w * .02}" fill="${i ? '#f3f4f9' : q.c1}"/>${tx([k[0]], x + w * (.07 + i * .3 + .135), y + h * .255, w * .05, i ? '#14141f' : fgOn(q.c1))}${tx([k[1]], x + w * (.07 + i * .3 + .135), y + h * .29, w * .026, i ? '#8b8ba0' : fgOn(q.c1), { weight: 600, op: .8 })}`).join('')}<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${q.c1}" stop-opacity=".35"/><stop offset="1" stop-color="${q.c1}" stop-opacity="0"/></linearGradient></defs><polygon points="${pp.join(' ')} ${x + w * .93},${y + h * .88} ${x + w * .07},${y + h * .88}" fill="url(#${id})"/><polyline points="${pp.join(' ')}" fill="none" stroke="${q.c1}" stroke-width="${w * .008}" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${pp[9].split(',')[0]}" cy="${pp[9].split(',')[1]}" r="${w * .014}" fill="${q.c1}" stroke="#fff" stroke-width="${w * .005}"/>`; };
    if (v === 'testimonial') { const w = Math.min(W * .6, H * .98), h = w * .72; return quote(cx - w / 2, (H - h) / 2, w, h, p); }
    if (v === 'dashboard') { const w = Math.min(W * .68, H * 1.05), h = w * .68; return dash(cx - w / 2, (H - h) / 2, w, h, p); }
    if (v === 'stack') { const w = Math.min(W * .5, H * .78), h = w * .74; return `<g transform="rotate(-7 ${cx - w * .3} ${H / 2})">${dash(cx - w * .62, (H - h) / 2 - H * .02, w, h * .95, p)}</g><g transform="rotate(6 ${cx + w * .3} ${H / 2})">${quote(cx - w * .08, (H - h) / 2 + H * .05, w, h * .95, p)}</g>${stat(cx - w * .38, (H - h) / 2 + H * .06, w * 1.0, h * 1.18, p)}`.replace(/^/, ''); }
    const w = Math.min(W * .62, H * 1.1), h = w * .78; return stat(cx - w / 2, (H - h) / 2, w, h, p);
  },
  report(W, H, p) {
    const v = p.variant || 'booklet', cx = W / 2, h = H * .76, w = h * .74, y = (H - h) / 2;
    if (v === 'hero') return withText(W, H, p, (a, b) => SCENES.report(a, b, { ...p, variant: 'booklet' }));
    const page = (x0, y0, ww, hh, rot, fill) => `<g transform="rotate(${rot} ${x0 + ww / 2} ${y0 + hh / 2})"><rect x="${x0}" y="${y0}" width="${ww}" height="${hh}" rx="4" fill="${fill}"/></g>`;
    if (v === 'spread') { const pw = Math.min(W * .4, H * .66), ph = pw * 1.28, yy = (H - ph) / 2, id = nid(); const cols = (x0, off) => [0, 1, 2].map(i => `<rect x="${x0 + pw * .08}" y="${yy + ph * (.55 + i * .1)}" width="${pw * .26}" height="${ph * .075}" rx="4" fill="${i === off ? p.c1 : '#eceef4'}"/><rect x="${x0 + pw * .38}" y="${yy + ph * (.56 + i * .1)}" width="${pw * .5}" height="${ph * .012}" rx="2" fill="#c9cbd6"/><rect x="${x0 + pw * .38}" y="${yy + ph * (.585 + i * .1)}" width="${pw * .38}" height="${ph * .012}" rx="2" fill="#dcdee7"/>`).join('');
      return `${floor(W, H, yy + ph + H * .02, .36)}<defs><linearGradient id="${id}a" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset=".9" stop-color="#f2f2f6"/><stop offset="1" stop-color="#d4d5de"/></linearGradient><linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d4d5de"/><stop offset=".1" stop-color="#f2f2f6"/><stop offset="1" stop-color="#fff"/></linearGradient></defs><g filter="url(#sh)"><path d="M${cx} ${yy} H${cx - pw} V${yy + ph} H${cx}Z" fill="url(#${id}a)"/><path d="M${cx} ${yy} H${cx + pw} V${yy + ph} H${cx}Z" fill="url(#${id}b)"/></g><rect x="${cx - pw}" y="${yy}" width="${pw}" height="${ph * .5}" fill="${p.c1}"/><circle cx="${cx - pw * .2}" cy="${yy + ph * .1}" r="${pw * .35}" fill="${p.c2}" opacity=".35"/>${tx([(p.brand || 'BRAND').toUpperCase()], cx - pw * .9, yy + ph * .09, pw * .045, fgOn(p.c1), { anchor: 'start', ls: 3, weight: 700 })}${tx(wl(p.title, pw * .8, pw * .12, 3), cx - pw * .9, yy + ph * .24, pw * .12, fgOn(p.c1), { anchor: 'start', lh: 1.1 })}${tx(wl(p.sub, pw * .76, pw * .045, 3), cx - pw * .9, yy + ph * .4, pw * .045, fgOn(p.c1), { anchor: 'start', weight: 500, op: .85, lh: 1.35 })}${cols(cx - pw, 0)}${p.image ? img(p.image, cx + pw * .08, yy + ph * .06, pw * .84, ph * .38, 8) : `<rect x="${cx + pw * .08}" y="${yy + ph * .06}" width="${pw * .84}" height="${ph * .38}" rx="8" fill="${p.c2}" opacity=".85"/><circle cx="${cx + pw * .7}" cy="${yy + ph * .2}" r="${pw * .2}" fill="#fff" opacity=".25"/>`}${tx(['What you get'], cx + pw * .08, yy + ph * .53, pw * .07, '#14141f', { anchor: 'start' })}${cols(cx, 1).replace(/y="/g, 'y="')}`; }
    if (v === 'folder') { const fw = Math.min(W * .62, H * 1.0), fh = fw * .72, x = cx - fw / 2, yy = (H - fh) / 2, g = nid();
      return `${floor(W, H, yy + fh + H * .02, .3)}<defs>${lgrad(g, shade(p.c1, .06), shade(p.c1, -.22), 0, 0, 0, 1)}</defs><g filter="url(#sh)"><path d="M${x} ${yy + fh * .1} Q${x} ${yy} ${x + fw * .03} ${yy} H${x + fw * .36} L${x + fw * .42} ${yy + fh * .09} H${x + fw * .97} Q${x + fw} ${yy + fh * .09} ${x + fw} ${yy + fh * .12} V${yy + fh * .95} Q${x + fw} ${yy + fh} ${x + fw * .97} ${yy + fh} H${x + fw * .03} Q${x} ${yy + fh} ${x} ${yy + fh * .95}z" fill="${shade(p.c1, -.3)}"/><rect x="${x + fw * .06}" y="${yy + fh * .06}" width="${fw * .88}" height="${fh * .8}" rx="5" fill="#fff"/><rect x="${x + fw * .08}" y="${yy + fh * .1}" width="${fw * .88}" height="${fh * .8}" rx="5" fill="#f1f2f7" transform="rotate(2 ${x + fw / 2} ${yy + fh / 2})"/>${tx(wl(p.title, fw * .5, fw * .045, 2), x + fw * .12, yy + fh * .22, fw * .045, '#14141f', { anchor: 'start' })}${[0, 1, 2, 3].map(i => `<rect x="${x + fw * .12}" y="${yy + fh * (.34 + i * .06)}" width="${fw * (.6 - i * .06)}" height="${fh * .018}" rx="3" fill="#c9cbd6"/>`).join('')}<path d="M${x} ${yy + fh * .3} H${x + fw} V${yy + fh * .95} Q${x + fw} ${yy + fh} ${x + fw * .97} ${yy + fh} H${x + fw * .03} Q${x} ${yy + fh} ${x} ${yy + fh * .95}z" fill="url(#${g})"/><rect x="${x}" y="${yy + fh * .3}" width="${fw}" height="${fh * .012}" fill="#fff" opacity=".25"/>${tx([(p.brand || 'BRAND').toUpperCase()], x + fw * .08, yy + fh * .46, fw * .035, fgOn(p.c1), { anchor: 'start', ls: 3, weight: 700, op: .85 })}${tx(wl(p.title, fw * .8, fw * .075, 2), x + fw * .08, yy + fh * .6, fw * .075, fgOn(p.c1), { anchor: 'start', lh: 1.1 })}${tx(wl(p.sub, fw * .7, fw * .033, 2), x + fw * .08, yy + fh * .82, fw * .033, fgOn(p.c1), { anchor: 'start', weight: 500, op: .85 })}</g>`; }
    if (v === 'cover') { const g = nid(); return `${floor(W, H, y + h + H * .02, .22)}<g filter="url(#sh)">${coverArt(cx - w / 2, y, w, h, p, { style: 'b', r: 3 })}${gloss(cx - w / 2, y, w, h, 3)}</g>`; }
    return `${floor(W, H, y + h + H * .02, .28)}<g filter="url(#sh)">${page(cx - w / 2 - w * .12, y + 10, w, h, -6, '#e4e5ec')}${page(cx - w / 2 + w * .1, y + 4, w, h, 5, '#f4f4f7')}${coverArt(cx - w / 2, y, w, h, p, { style: 'a', r: 5 })}${gloss(cx - w / 2, y, w, h, 5)}</g>`;
  },
};

/* params: { kind, variant, bg, size, title, sub, brand, cta, c1, c2, image(dataURL), points, stat, statLabel } */
export function buildSvg(p) {
  N = 0;
  const [, , W, H] = SIZES.find(s => s[0] === p.size) || SIZES[0], c1 = p.c1 || '#7c5cff', c2 = p.c2 || '#22d3ee', kind = SCENES[p.kind] ? p.kind : 'phone';
  const vs = (VARIANTS[kind] || []).map(x => x[0]), variant = vs.includes(p.variant) ? p.variant : vs[0], bgk = p.bg || 'brand';
  const q = { ...p, kind, variant, c1, c2, onDark: BGDARK[bgk] || false };
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${bg(W, H, bgk, c1, c2)}${SCENES[kind](W, H, q)}</svg>`, W, H };
}
export async function toPng(p) {
  const { svg, W, H } = buildSvg(p); const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Could not draw the mockup')); i.src = url; });
    const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(im, 0, 0, W, H);
    return await new Promise(r => c.toBlob(r, 'image/png'));
  } finally { URL.revokeObjectURL(url); }
}
