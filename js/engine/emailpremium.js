import { esc, isDark, shade } from '../core/util.js';
import { STYLE_LAYOUTS, STYLE_IDS, styleRows } from './emailstyles.js';

/* Premium email layouts. Same field model as the classic layouts (headline, body, details, cta, hero…),
   same client-safe construction: nested tables, inline styles, bgcolor fallbacks, bulletproof buttons, no CSS the big clients strip.
   `H` carries the shared helpers from emailhtml.js so this file has no import cycle. */
export const PREMIUM_LAYOUTS = [
  { id: 'luxe', name: 'Luxe (dark)', desc: 'Black and gold editorial. Serif headline, hairline accents' },
  { id: 'spotlight', name: 'Spotlight', desc: 'Oversized headline with stat tiles' },
  { id: 'receipt', name: 'Welcome / receipt', desc: 'Order summary card with what-happens-next' },
  { id: 'video', name: 'Video', desc: 'Thumbnail with play button that opens your video' },
  { id: 'testimonial', name: 'Testimonial', desc: 'Big quote, five stars, proof first' },
  { id: 'deadline', name: 'Deadline', desc: 'Urgency bar, checklist and a full-width button' },
  { id: 'ladder', name: 'Offer ladder', desc: 'Numbered steps: free, starter, main' },
  ...STYLE_LAYOUTS,
];
export const isPremium = id => PREMIUM_LAYOUTS.some(l => l.id === id);

const SERIF = `Georgia,'Times New Roman',Times,serif`;
const GOLD = '#c9a24b';

/* kv lines "Label: value" → [label, value] */
const kv = txt => String(txt || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => { const m = l.match(/^([^:]{1,40}):\s*(.+)$/); return m ? [m[1].trim(), m[2].trim()] : ['', l.replace(/^[•\-*]\s*/, '')]; });

export function premiumRows(layout, d, c) {
  const { br, ac, name, logoUrl, F, H, o } = c;
  const { bodyHtml, inline, button, safeUrl } = H;
  if (STYLE_IDS.has(layout)) return styleRows(layout, d, c);
  const lift = isDark(br) ? shade(br, .42) : br;                 // brand colour that is readable on a dark canvas
  const onLift = isDark(lift) ? '#ffffff' : '#0b0d12';
  const logoLight = logoUrl ? `<img src="${esc(logoUrl)}" alt="${esc(name)}" height="36" style="height:36px;width:auto;border:0;display:inline-block">` : `<span style="font-family:${F};font-size:15px;font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:#ffffff">${esc(name)}</span>`;
  const logoInk = logoUrl ? `<img src="${esc(logoUrl)}" alt="${esc(name)}" height="30" style="height:30px;width:auto;border:0;display:block">` : `<span style="font-family:${F};font-size:15px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:${o.head}">${esc(name)}</span>`;
  const hero = (w = 600) => safeUrl(d.heroImage) ? `<tr><td style="padding:0;line-height:0;font-size:0"><img src="${esc(safeUrl(d.heroImage))}" width="${w}" alt="" style="width:100%;max-width:${w}px;height:auto;display:block;border:0"></td></tr>` : '';
  const cta = (full, dark) => { const u = safeUrl(d.ctaUrl); if (!d.ctaLabel || !u) return ''; const bg = dark ? lift : br, fg = dark ? onLift : o.onBrand; return `<table role="presentation" cellpadding="0" cellspacing="0" ${full ? 'width="100%"' : ''} style="margin:10px 0 28px"><tr><td align="center" bgcolor="${bg}" style="border-radius:999px;background:${bg}"><a href="${esc(u)}" style="display:block;padding:17px 38px;font-family:${F};font-size:15px;font-weight:700;letter-spacing:.04em;color:${fg};text-decoration:none;border-radius:999px;mso-padding-alt:0">${esc(d.ctaLabel)}</a></td></tr></table>`; };
  const ps = (color, link) => d.ps ? `<p style="margin:4px 0 0;font-family:${F};font-size:15px;line-height:1.65;color:${color}"><strong>P.S.</strong> ${inline(d.ps, link)}</p>` : '';
  const eyebrow = (txt, color, center) => txt ? `<div style="font-family:${F};font-size:11.5px;font-weight:700;letter-spacing:.24em;text-transform:uppercase;color:${color};${center ? 'text-align:center;' : ''}margin:0 0 14px">${esc(txt)}</div>` : '';

  /* ---------- LUXE: dark, serif, gold hairlines ---------- */
  if (layout === 'luxe') {
    const od = { ...o, text: '#c8cdd8', head: '#ffffff', mut: '#8b93a3', tint: lift + '26', brand: lift, link: lift };
    const rule = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td height="1" style="height:1px;line-height:1px;font-size:1px;background:${lift};opacity:.55" bgcolor="${lift}">&nbsp;</td></tr></table>`;
    return {
      bg: '#0d0f14', canvas: '#05060a', dark: true, radius: 4,
      rows: `<tr><td align="center" style="padding:42px 40px 8px"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td align="center">${logoLight}</td></tr></table></td></tr>
      <tr><td style="padding:22px 56px 0">${rule}</td></tr>
      ${hero()}
      <tr><td style="padding:40px 48px 6px">${eyebrow(d.eyebrow, lift, true)}${d.headline ? `<h1 style="margin:0 0 26px;font-family:${SERIF};font-size:36px;line-height:1.16;font-weight:400;letter-spacing:-.01em;color:#ffffff;text-align:center">${esc(d.headline)}</h1>` : ''}<div style="width:42px;height:2px;background:${lift};margin:0 auto 30px;line-height:2px;font-size:2px">&nbsp;</div>${bodyHtml(d.body, od)}${d.details ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 26px;border:1px solid #2a2f3a"><tr><td style="padding:20px 26px;background:#12151c"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${kv(d.details).map(([k, v]) => `<tr>${k ? `<td style="padding:9px 0;width:120px;border-bottom:1px solid #232834;font-family:${F};font-size:11.5px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:${lift};vertical-align:top">${esc(k)}</td>` : ''}<td ${k ? '' : 'colspan="2"'} style="padding:9px 0;border-bottom:1px solid #232834;font-family:${F};font-size:15.5px;line-height:1.5;color:#ffffff">${inline(v, lift)}</td></tr>`).join('')}</table></td></tr></table>` : ''}<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">${cta(false, true)}</td></tr></table>${ps('#c8cdd8', lift)}</td></tr>`,
      foot: { text: '#7d8596', line: '#232834', link: lift },
    };
  }

  /* ---------- SPOTLIGHT: huge headline + stat tiles ---------- */
  if (layout === 'spotlight') {
    const tiles = kv(d.details).slice(0, 3);
    return {
      bg: '#ffffff', canvas: '#eef0f4', radius: 20,
      rows: `<tr><td style="padding:28px 40px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td>${logoInk}</td><td align="right" style="font-family:${F};font-size:11.5px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:${br}">${esc(d.eyebrow || '')}</td></tr></table></td></tr>
      <tr><td style="padding:34px 40px 6px">${d.headline ? `<h1 style="margin:0;font-family:${F};font-size:44px;line-height:1.05;font-weight:800;letter-spacing:-.035em;color:${o.head}">${esc(d.headline)}</h1>` : ''}</td></tr>
      ${hero()}
      ${tiles.length ? `<tr><td style="padding:26px 40px 4px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${tiles.map(([k, v], i) => `<td width="${Math.floor(100 / tiles.length)}%" valign="top" style="padding:${i ? '0 0 0 8px' : '0 8px 0 0'}"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td bgcolor="${br}" style="background:${br};border-radius:14px;padding:18px 14px;text-align:center"><div style="font-family:${F};font-size:${tiles.length > 2 ? 26 : 32}px;line-height:1.1;font-weight:800;color:${o.onBrand}">${esc(k ? v : v)}</div><div style="font-family:${F};font-size:11px;letter-spacing:.14em;text-transform:uppercase;margin-top:6px;color:${o.onBrand};opacity:.8">${esc(k)}</div></td></tr></table></td>`).join('')}</tr></table></td></tr>` : ''}
      <tr><td style="padding:30px 40px 8px">${bodyHtml(d.body, o)}${cta(false)}${ps(o.text, o.link)}</td></tr>`,
      foot: { text: o.mut, line: '#e8ebf0', link: br },
    };
  }

  /* ---------- RECEIPT: welcome / order confirmation ---------- */
  if (layout === 'receipt') {
    const items = kv(d.details), total = items.find(([k]) => /^total/i.test(k)), lines = items.filter(x => x !== total);
    return {
      bg: '#ffffff', canvas: '#f2f3f6', radius: 16,
      rows: `<tr><td align="center" style="padding:36px 40px 0">${logoInk.replace('display:block', 'display:inline-block')}</td></tr>
      <tr><td align="center" style="padding:26px 40px 0"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td width="56" height="56" align="center" bgcolor="${br}" style="width:56px;height:56px;border-radius:28px;background:${br};font-family:${F};font-size:26px;line-height:56px;color:${o.onBrand};font-weight:700">&#10003;</td></tr></table></td></tr>
      <tr><td style="padding:22px 44px 4px;text-align:center">${d.headline ? `<h1 style="margin:0 0 6px;font-family:${F};font-size:28px;line-height:1.2;font-weight:800;letter-spacing:-.02em;color:${o.head}">${esc(d.headline)}</h1>` : ''}${d.eyebrow ? `<div style="font-family:${F};font-size:14px;color:${o.mut}">${esc(d.eyebrow)}</div>` : ''}</td></tr>
      ${lines.length || total ? `<tr><td style="padding:26px 40px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e5e7eb;border-radius:14px;background:#fafafb"><tr><td style="padding:8px 24px">${lines.map(([k, v]) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding:13px 0;border-bottom:1px solid #eceef2;font-family:${F};font-size:15.5px;color:${o.head};font-weight:600">${esc(k || v)}</td><td align="right" style="padding:13px 0;border-bottom:1px solid #eceef2;font-family:${F};font-size:15.5px;color:${o.text}">${k ? inline(v, o.link) : ''}</td></tr></table>`).join('')}${total ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding:16px 0 12px;font-family:${F};font-size:13px;letter-spacing:.12em;text-transform:uppercase;font-weight:700;color:${o.mut}">${esc(total[0])}</td><td align="right" style="padding:16px 0 12px;font-family:${F};font-size:24px;font-weight:800;color:${o.head}">${esc(total[1])}</td></tr></table>` : ''}</td></tr></table></td></tr>` : ''}
      <tr><td style="padding:30px 44px 8px">${bodyHtml(d.body, o)}<div style="text-align:center">${cta(false)}</div>${ps(o.text, o.link)}</td></tr>`,
      foot: { text: o.mut, line: '#eceef2', link: br },
    };
  }

  /* ---------- VIDEO: thumbnail + play button ---------- */
  if (layout === 'video') {
    const u = safeUrl(d.ctaUrl), thumb = safeUrl(d.heroImage);
    const play = `<table role="presentation" cellpadding="0" cellspacing="0"><tr><td width="76" height="76" align="center" bgcolor="${br}" style="width:76px;height:76px;border-radius:38px;background:${br};font-family:Arial,sans-serif;font-size:30px;line-height:76px;color:${o.onBrand};padding-left:5px">&#9654;</td></tr></table>`;
    const stage = thumb
      ? `<tr><td style="padding:0 40px"><a href="${esc(u || '#')}" style="display:block;text-decoration:none"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" background="${esc(thumb)}" bgcolor="#0b0d12" style="background:#0b0d12 url('${esc(thumb)}') center/cover no-repeat;border-radius:16px;overflow:hidden"><tr><td align="center" valign="middle" height="270" style="height:270px">${play}</td></tr></table></a></td></tr>`
      : `<tr><td style="padding:0 40px"><a href="${esc(u || '#')}" style="display:block;text-decoration:none"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#0b0d12" style="background:#0b0d12;background-image:linear-gradient(135deg,#0b0d12,${br});border-radius:16px"><tr><td align="center" valign="middle" height="250" style="height:250px">${play}</td></tr></table></a></td></tr>`;
    return {
      bg: '#ffffff', canvas: '#eef0f4', radius: 18,
      rows: `<tr><td style="padding:30px 40px 0">${logoInk}</td></tr>
      <tr><td style="padding:26px 40px 22px">${eyebrow(d.eyebrow, br)}${d.headline ? `<h1 style="margin:0;font-family:${F};font-size:31px;line-height:1.15;font-weight:800;letter-spacing:-.025em;color:${o.head}">${esc(d.headline)}</h1>` : ''}</td></tr>
      ${stage}
      <tr><td align="center" style="padding:12px 40px 0;font-family:${F};font-size:13px;color:${o.mut}">${d.ctaLabel ? `&#9654;&nbsp; ${esc(d.ctaLabel)}` : ''}</td></tr>
      <tr><td style="padding:26px 40px 8px">${bodyHtml(d.body, o)}${cta(false)}${ps(o.text, o.link)}</td></tr>`,
      foot: { text: o.mut, line: '#e8ebf0', link: br },
    };
  }

  /* ---------- TESTIMONIAL ---------- */
  if (layout === 'testimonial') {
    const who = kv(d.details)[0];
    return {
      bg: '#ffffff', canvas: '#f1f2f6', radius: 18,
      rows: `<tr><td style="padding:30px 40px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td>${logoInk}</td><td align="right" style="font-family:${F};font-size:11.5px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:${o.mut}">${esc(d.eyebrow || 'Real results')}</td></tr></table></td></tr>
      <tr><td style="padding:34px 40px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${br}" style="background:${br};background-image:linear-gradient(135deg,${br},${ac} 150%);border-radius:18px"><tr><td style="padding:34px 34px 30px"><div style="font-family:${SERIF};font-size:72px;line-height:46px;color:${o.onBrand};opacity:.4;height:34px">&ldquo;</div><div style="font-family:${SERIF};font-size:25px;line-height:1.38;color:${o.onBrand};font-style:italic">${d.headline ? esc(d.headline) : ''}</div><div style="margin-top:20px;font-family:Arial,sans-serif;font-size:18px;letter-spacing:3px;color:${o.onBrand}">&#9733;&#9733;&#9733;&#9733;&#9733;</div>${who ? `<div style="margin-top:8px;font-family:${F};font-size:14px;font-weight:700;color:${o.onBrand}">${esc(who[0] ? who[0] : who[1])}${who[0] ? `<span style="font-weight:400;opacity:.85"> &middot; ${esc(who[1])}</span>` : ''}</div>` : ''}</td></tr></table></td></tr>
      ${hero()}
      <tr><td style="padding:30px 40px 8px">${bodyHtml(d.body, o)}${cta(false)}${ps(o.text, o.link)}</td></tr>`,
      foot: { text: o.mut, line: '#e8ebf0', link: br },
    };
  }

  /* ---------- DEADLINE ---------- */
  if (layout === 'deadline') {
    const items = kv(d.details);
    return {
      bg: '#ffffff', canvas: '#f1f2f6', radius: 16,
      rows: `<tr><td align="center" bgcolor="#111318" style="background:#111318;padding:11px 20px;font-family:${F};font-size:12px;font-weight:800;letter-spacing:.2em;text-transform:uppercase;color:#ffffff">&#9201;&nbsp; ${esc(d.eyebrow || 'Closing soon')}</td></tr>
      <tr><td style="padding:30px 40px 0">${logoInk}</td></tr>
      ${hero()}
      <tr><td style="padding:26px 40px 4px">${d.headline ? `<h1 style="margin:0 0 18px;font-family:${F};font-size:34px;line-height:1.1;font-weight:800;letter-spacing:-.03em;color:${o.head}">${esc(d.headline)}</h1>` : ''}${bodyHtml(d.body, o)}${items.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 26px;border:2px solid ${br};border-radius:14px;background:${o.tint}"><tr><td style="padding:20px 24px"><div style="font-family:${F};font-size:12px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:${br};margin-bottom:10px">What you get</div>${items.map(([k, v]) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td width="26" valign="top" style="padding:5px 0;font-family:${F};font-size:15px;color:${br};font-weight:800">&#10003;</td><td style="padding:5px 0;font-family:${F};font-size:15.5px;line-height:1.45;color:${o.head}">${k ? `<strong>${esc(k)}</strong> &mdash; ` : ''}${inline(v, o.link)}</td></tr></table>`).join('')}</td></tr></table>` : ''}${cta(true)}${ps(o.text, o.link)}</td></tr>`,
      foot: { text: o.mut, line: '#e8ebf0', link: br },
    };
  }

  /* ---------- LADDER: numbered offer steps ---------- */
  const steps = kv(d.details);
  return {
    bg: '#ffffff', canvas: '#eef0f4', radius: 18,
    rows: `<tr><td style="padding:30px 40px 0">${logoInk}</td></tr>
    <tr><td style="padding:26px 40px 6px">${eyebrow(d.eyebrow, br)}${d.headline ? `<h1 style="margin:0;font-family:${F};font-size:32px;line-height:1.14;font-weight:800;letter-spacing:-.03em;color:${o.head}">${esc(d.headline)}</h1>` : ''}</td></tr>
    ${hero()}
    <tr><td style="padding:22px 40px 4px">${bodyHtml(d.body, o)}${steps.map(([k, v], i) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 12px;border:1px solid #e5e7eb;border-radius:14px;${i === steps.length - 1 ? `border-color:${br};background:${o.tint}` : 'background:#ffffff'}"><tr><td width="64" align="center" valign="middle" style="padding:18px 0 18px 18px"><table role="presentation" cellpadding="0" cellspacing="0"><tr><td width="40" height="40" align="center" bgcolor="${i === steps.length - 1 ? br : '#111318'}" style="width:40px;height:40px;border-radius:20px;background:${i === steps.length - 1 ? br : '#111318'};font-family:${F};font-size:16px;line-height:40px;font-weight:800;color:${i === steps.length - 1 ? o.onBrand : '#ffffff'}">${i + 1}</td></tr></table></td><td style="padding:18px 20px 18px 8px;font-family:${F}"><div style="font-size:16px;font-weight:800;color:${o.head}">${esc(k || v)}</div>${k ? `<div style="font-size:14.5px;line-height:1.5;color:${o.text};margin-top:2px">${inline(v, o.link)}</div>` : ''}</td></tr></table>`).join('')}<div style="height:10px;line-height:10px;font-size:10px">&nbsp;</div>${cta(false)}${ps(o.text, o.link)}</td></tr>`,
    foot: { text: o.mut, line: '#e8ebf0', link: br },
  };
}
