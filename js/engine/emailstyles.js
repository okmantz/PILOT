import { esc, isDark, shade } from '../core/util.js';

/* Eight more premium email layouts. Same contract as emailpremium.js: they return { bg, canvas, dark, radius, rows, foot }
   and are built from nested tables + inline styles + bulletproof buttons so they render in Gmail, Outlook and Apple Mail. */
export const STYLE_LAYOUTS = [
  { id: 'aurora', name: 'Aurora (glow)', desc: 'Dark glass look with a brand-colour glow. Modern SaaS feel' },
  { id: 'editorial', name: 'Editorial', desc: 'Magazine masthead on cream paper. Serif headline, numbered contents' },
  { id: 'neo', name: 'Neo-bold', desc: 'Thick borders, hard shadows, loud colour. Impossible to ignore' },
  { id: 'pastel', name: 'Soft pastel', desc: 'Friendly rounded cards in gentle brand tints' },
  { id: 'digest', name: 'Digest', desc: 'Numbered roundup with a featured story. Perfect for newsletters' },
  { id: 'launchpad', name: 'Launchpad', desc: 'New-release layout with a feature grid and a big button' },
  { id: 'ticket', name: 'Ticket', desc: 'Event / webinar pass with date, time and a save-my-seat button' },
  { id: 'letter', name: 'Founder letter', desc: 'Quiet letterhead and serif body. High-trust one-to-one feel' },
];
export const STYLE_IDS = new Set(STYLE_LAYOUTS.map(l => l.id));
const SERIF = `Georgia,'Times New Roman',Times,serif`;
const kv = txt => String(txt || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => { const m = l.match(/^([^:]{1,40}):\s*(.+)$/); return m ? [m[1].trim(), m[2].trim()] : ['', l.replace(/^[•\-*]\s*/, '')]; });
const mix = (hex, amt) => shade(hex, amt);
const tint = (hex, a = '1f') => (/^#[0-9a-f]{6}$/i.test(hex) ? hex + a : hex);

export function styleRows(layout, d, c) {
  const { br, ac, name, logoUrl, F, H, o } = c, { bodyHtml, inline, safeUrl } = H;
  const lift = isDark(br) ? shade(br, .42) : br, onLift = isDark(lift) ? '#ffffff' : '#0b0d12', onBr = o.onBrand;
  const hero = (w = 600, r = 0) => safeUrl(d.heroImage) ? `<tr><td style="padding:0;line-height:0;font-size:0"><img src="${esc(safeUrl(d.heroImage))}" width="${w}" alt="" style="width:100%;max-width:${w}px;height:auto;display:block;border:0;border-radius:${r}px"></td></tr>` : '';
  const url = safeUrl(d.ctaUrl);
  const pill = (bg, fg, full, radius = 999, extra = '') => d.ctaLabel && url ? `<table role="presentation" cellpadding="0" cellspacing="0" ${full ? 'width="100%"' : ''} style="margin:10px 0 28px"><tr><td align="center" bgcolor="${bg}" style="border-radius:${radius}px;background:${bg};${extra}"><a href="${esc(url)}" style="display:block;padding:17px 38px;font-family:${F};font-size:15px;font-weight:700;letter-spacing:.03em;color:${fg};text-decoration:none;border-radius:${radius}px;mso-padding-alt:0">${esc(d.ctaLabel)}</a></td></tr></table>` : '';
  const ps = (col, lk) => d.ps ? `<p style="margin:6px 0 0;font-family:${F};font-size:15px;line-height:1.65;color:${col}"><strong>P.S.</strong> ${inline(d.ps, lk)}</p>` : '';
  const eb = (t, col, center) => t ? `<div style="font-family:${F};font-size:11.5px;font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:${col};${center ? 'text-align:center;' : ''}margin:0 0 14px">${esc(t)}</div>` : '';
  const logoW = logoUrl ? `<img src="${esc(logoUrl)}" alt="${esc(name)}" height="34" style="height:34px;width:auto;border:0;display:inline-block">` : `<span style="font-family:${F};font-size:15px;font-weight:800;letter-spacing:.18em;text-transform:uppercase;color:#ffffff">${esc(name)}</span>`;
  const logoI = (col) => logoUrl ? `<img src="${esc(logoUrl)}" alt="${esc(name)}" height="30" style="height:30px;width:auto;border:0;display:block">` : `<span style="font-family:${F};font-size:15px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:${col}">${esc(name)}</span>`;

  /* ───── AURORA ───── */
  if (layout === 'aurora') {
    const od = { ...o, text: '#c4c9d8', head: '#ffffff', mut: '#8f97ab', tint: tint(lift, '26'), brand: lift, link: lift }, rows = kv(d.details);
    return {
      bg: '#0e0f1a', canvas: '#06060c', dark: true, radius: 24,
      rows: `<tr><td bgcolor="#0e0f1a" style="background:#0e0f1a;background-image:linear-gradient(135deg,${tint(br, '55')} 0%,#0e0f1a 55%,${tint(ac, '40')} 120%);padding:34px 40px 8px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td>${logoW}</td><td align="right" style="font-family:${F};font-size:11px;letter-spacing:.2em;text-transform:uppercase;color:${lift};font-weight:700">${esc(d.eyebrow || '')}</td></tr></table></td></tr>
      <tr><td bgcolor="#0e0f1a" style="background:#0e0f1a;background-image:linear-gradient(135deg,${tint(br, '55')} 0%,#0e0f1a 55%,${tint(ac, '40')} 120%);padding:34px 44px 30px">${d.headline ? `<h1 style="margin:0;font-family:${F};font-size:38px;line-height:1.1;font-weight:800;letter-spacing:-.035em;color:#ffffff">${esc(d.headline)}</h1>` : ''}</td></tr>
      ${hero(600)}
      <tr><td style="padding:34px 44px 6px">${bodyHtml(d.body, od)}${rows.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 26px">${rows.map(([k, v]) => `<tr><td style="padding:0 0 10px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #262a3b;border-radius:14px;background:#141626"><tr>${k ? `<td style="padding:14px 18px;width:130px;font-family:${F};font-size:11.5px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:${lift};vertical-align:top">${esc(k)}</td>` : ''}<td ${k ? '' : 'colspan="2"'} style="padding:14px 18px;font-family:${F};font-size:15px;line-height:1.5;color:#ffffff">${inline(v, lift)}</td></tr></table></td></tr>`).join('')}</table>` : ''}<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">${pill(lift, onLift, false, 999)}</td></tr></table>${ps('#c4c9d8', lift)}</td></tr>`,
      foot: { text: '#7b8399', line: '#21253a', link: lift },
    };
  }

  /* ───── EDITORIAL ───── */
  if (layout === 'editorial') {
    const ink = '#1d1a16', paper = '#fffdf8', rows = kv(d.details), oe = { ...o, text: '#3a352d', head: ink, mut: '#8a8174', tint: '#f1eadc', brand: br, link: br };
    return {
      bg: paper, canvas: '#f1ebdf', dark: false, radius: 2,
      rows: `<tr><td style="padding:34px 48px 0;text-align:center"><div style="font-family:${F};font-size:11px;letter-spacing:.28em;text-transform:uppercase;color:#8a8174;margin-bottom:10px">${esc(d.eyebrow || 'The letter')}</div><div style="border-top:3px double ${ink};border-bottom:1px solid ${ink};padding:14px 0"><span style="font-family:${SERIF};font-size:30px;letter-spacing:.02em;color:${ink};font-style:italic">${logoUrl ? `<img src="${esc(logoUrl)}" alt="${esc(name)}" height="34" style="height:34px;width:auto;border:0;display:inline-block;vertical-align:middle">` : esc(name)}</span></div></td></tr>
      ${hero(600)}
      <tr><td style="padding:34px 54px 4px">${d.headline ? `<h1 style="margin:0 0 22px;font-family:${SERIF};font-size:40px;line-height:1.12;font-weight:400;letter-spacing:-.015em;color:${ink}">${esc(d.headline)}</h1>` : ''}${bodyHtml(d.body, oe)}${rows.length ? `<div style="border-top:1px solid ${ink};border-bottom:1px solid ${ink};padding:6px 0;margin:10px 0 26px"><div style="font-family:${F};font-size:11px;letter-spacing:.24em;text-transform:uppercase;color:#8a8174;padding:10px 0 4px">In this note</div>${rows.map(([k, v], i) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td width="34" valign="top" style="padding:9px 0;font-family:${SERIF};font-size:20px;font-style:italic;color:${br}">${i + 1}.</td><td style="padding:9px 0;border-bottom:${i < rows.length - 1 ? '1px dotted #cfc6b4' : '0'};font-family:${SERIF};font-size:17px;line-height:1.45;color:${ink}">${k ? `<b>${esc(k)}</b> — ` : ''}${inline(v, br)}</td></tr></table>`).join('')}</div>` : ''}${d.ctaLabel && url ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:6px 0 26px"><tr><td bgcolor="${ink}" style="background:${ink};border-radius:2px"><a href="${esc(url)}" style="display:block;padding:16px 34px;font-family:${F};font-size:13px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:#ffffff;text-decoration:none">${esc(d.ctaLabel)}</a></td></tr></table>` : ''}${ps('#3a352d', br)}</td></tr>`,
      foot: { text: '#8a8174', line: '#e3dac6', link: br },
    };
  }

  /* ───── NEO-BOLD ───── */
  if (layout === 'neo') {
    const Y = '#ffe14d', ink = '#111111', rows = kv(d.details), on = { ...o, text: '#222222', head: ink, mut: '#555555', tint: Y, brand: ink, link: ink };
    return {
      bg: '#ffffff', canvas: Y, dark: false, radius: 0,
      rows: `<tr><td style="padding:0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:3px solid ${ink}"><tr><td bgcolor="${ink}" style="background:${ink};padding:14px 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td>${logoW}</td><td align="right" style="font-family:${F};font-size:12px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:${Y}">${esc(d.eyebrow || 'Read this')}</td></tr></table></td></tr>
      <tr><td style="padding:30px 28px 8px;background:#ffffff">${d.headline ? `<h1 style="margin:0;font-family:${F};font-size:42px;line-height:1.02;font-weight:900;letter-spacing:-.04em;color:${ink};text-transform:uppercase">${esc(d.headline)}</h1>` : ''}</td></tr>
      ${hero(594)}
      <tr><td style="padding:18px 28px 6px;background:#ffffff">${bodyHtml(d.body, on)}${rows.map(([k, v], i) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 12px;border:3px solid ${ink};background:${i % 2 ? '#ffffff' : Y}"><tr>${k ? `<td style="padding:12px 16px;width:120px;font-family:${F};font-size:12px;font-weight:900;letter-spacing:.1em;text-transform:uppercase;color:${ink};border-right:3px solid ${ink}" valign="top">${esc(k)}</td>` : ''}<td ${k ? '' : 'colspan="2"'} style="padding:12px 16px;font-family:${F};font-size:15px;font-weight:600;line-height:1.45;color:${ink}">${inline(v, ink)}</td></tr></table>`).join('')}${d.ctaLabel && url ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:14px 0 26px"><tr><td align="center" bgcolor="${Y}" style="background:${Y};border:3px solid ${ink}"><a href="${esc(url)}" style="display:block;padding:18px 20px;font-family:${F};font-size:18px;font-weight:900;letter-spacing:.04em;text-transform:uppercase;color:${ink};text-decoration:none">${esc(d.ctaLabel)} →</a></td></tr></table>` : ''}${ps('#222222', ink)}</td></tr></table></td></tr>`,
      foot: { text: '#333333', line: '#e5d58a', link: ink },
    };
  }

  /* ───── PASTEL ───── */
  if (layout === 'pastel') {
    const soft = mix(br, isDark(br) ? .55 : .42), rows = kv(d.details), op = { ...o, text: '#4a4f63', head: '#22253a', mut: '#7c8196', tint: tint(br, '18'), brand: br, link: br };
    return {
      bg: '#ffffff', canvas: soft, dark: false, radius: 30,
      rows: `<tr><td style="padding:34px 40px 0" align="center">${logoI('#22253a')}</td></tr>
      <tr><td style="padding:26px 44px 6px" align="center">${d.eyebrow ? `<span style="display:inline-block;padding:7px 16px;border-radius:999px;background:${tint(br, '1c')};font-family:${F};font-size:12px;font-weight:700;letter-spacing:.08em;color:${br}">${esc(d.eyebrow)}</span>` : ''}${d.headline ? `<h1 style="margin:18px 0 0;font-family:${F};font-size:34px;line-height:1.15;font-weight:800;letter-spacing:-.03em;color:#22253a">${esc(d.headline)}</h1>` : ''}</td></tr>
      ${safeUrl(d.heroImage) ? `<tr><td style="padding:24px 28px 0"><img src="${esc(safeUrl(d.heroImage))}" width="544" alt="" style="width:100%;max-width:544px;height:auto;display:block;border:0;border-radius:22px"></td></tr>` : ''}
      <tr><td style="padding:26px 44px 4px">${bodyHtml(d.body, op)}${rows.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 24px"><tr>${rows.slice(0, 3).map(([k, v], i) => `<td valign="top" width="${Math.floor(100 / Math.min(3, rows.length))}%" style="padding:0 ${i < Math.min(3, rows.length) - 1 ? 6 : 0}px 0 ${i ? 6 : 0}px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${tint(i % 2 ? ac : br, '18')};border-radius:18px"><tr><td style="padding:16px 14px;text-align:center"><div style="font-family:${F};font-size:${k ? 22 : 15}px;font-weight:800;color:${i % 2 ? ac : br};letter-spacing:-.02em;line-height:1.15">${esc(k || '')}</div><div style="font-family:${F};font-size:13px;line-height:1.4;color:#4a4f63;margin-top:4px">${inline(v, br)}</div></td></tr></table></td>`).join('')}</tr></table>` : ''}<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">${pill(br, onBr, false, 999)}</td></tr></table>${ps('#4a4f63', br)}</td></tr>`,
      foot: { text: '#7c8196', line: '#eceef6', link: br },
    };
  }

  /* ───── DIGEST ───── */
  if (layout === 'digest') {
    const rows = kv(d.details), od = { ...o, text: '#3c4256', head: '#10131d', mut: '#7a8196', tint: tint(br, '14'), brand: br, link: br };
    return {
      bg: '#ffffff', canvas: '#eceef3', dark: false, radius: 12,
      rows: `<tr><td bgcolor="#10131d" style="background:#10131d;padding:22px 40px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td>${logoW}</td><td align="right" style="font-family:${F};font-size:11.5px;letter-spacing:.16em;text-transform:uppercase;color:#9aa2b8;font-weight:700">${esc(d.eyebrow || 'The weekly')}</td></tr></table></td></tr>
      ${hero(600)}
      <tr><td style="padding:32px 40px 4px"><div style="font-family:${F};font-size:11.5px;font-weight:800;letter-spacing:.18em;text-transform:uppercase;color:${br};margin-bottom:10px">Top story</div>${d.headline ? `<h1 style="margin:0 0 16px;font-family:${F};font-size:29px;line-height:1.2;font-weight:800;letter-spacing:-.025em;color:#10131d">${esc(d.headline)}</h1>` : ''}${bodyHtml(d.body, od)}${d.ctaLabel && url ? `<p style="margin:2px 0 26px"><a href="${esc(url)}" style="font-family:${F};font-size:15px;font-weight:800;color:${br};text-decoration:none;border-bottom:2px solid ${br};padding-bottom:2px">${esc(d.ctaLabel)} →</a></p>` : ''}</td></tr>
      ${rows.length ? `<tr><td style="padding:0 40px 6px"><div style="border-top:1px solid #e3e6ee;padding-top:22px;font-family:${F};font-size:11.5px;font-weight:800;letter-spacing:.18em;text-transform:uppercase;color:#7a8196;margin-bottom:6px">Also in this issue</div>${rows.map(([k, v], i) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td width="44" valign="top" style="padding:14px 0;font-family:${F};font-size:24px;font-weight:800;color:${tint(br, '66').slice(0, 7)};letter-spacing:-.03em">${String(i + 1).padStart(2, '0')}</td><td style="padding:14px 0;border-bottom:1px solid #eef0f5;font-family:${F};font-size:15px;line-height:1.5;color:#3c4256">${k ? `<b style="color:#10131d;font-size:16px">${esc(k)}</b><br>` : ''}${inline(v, br)}</td></tr></table>`).join('')}</td></tr>` : ''}
      <tr><td style="padding:14px 40px 4px">${ps('#3c4256', br)}</td></tr>`,
      foot: { text: '#7a8196', line: '#e8eaf1', link: br },
    };
  }

  /* ───── LAUNCHPAD ───── */
  if (layout === 'launchpad') {
    const rows = kv(d.details), ol = { ...o, text: '#3b4052', head: '#0f1220', mut: '#737a90', tint: tint(br, '14'), brand: br, link: br };
    const cells = rows.slice(0, 6), pair = [];
    for (let i = 0; i < cells.length; i += 2) pair.push(cells.slice(i, i + 2));
    return {
      bg: '#ffffff', canvas: '#eef0f6', dark: false, radius: 20,
      rows: `<tr><td style="padding:30px 40px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td>${logoI('#0f1220')}</td><td align="right"><span style="display:inline-block;padding:6px 14px;border-radius:999px;background:${br};font-family:${F};font-size:11px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:${onBr}">${esc(d.eyebrow || 'New')}</span></td></tr></table></td></tr>
      <tr><td style="padding:30px 44px 8px" align="center">${d.headline ? `<h1 style="margin:0;font-family:${F};font-size:40px;line-height:1.08;font-weight:800;letter-spacing:-.04em;color:#0f1220">${esc(d.headline)}</h1>` : ''}</td></tr>
      ${safeUrl(d.heroImage) ? `<tr><td style="padding:22px 28px 0"><img src="${esc(safeUrl(d.heroImage))}" width="544" alt="" style="width:100%;max-width:544px;height:auto;display:block;border:0;border-radius:16px"></td></tr>` : ''}
      <tr><td style="padding:26px 44px 4px">${bodyHtml(d.body, ol)}${pair.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 22px">${pair.map(r => `<tr>${r.map((p, i) => `<td valign="top" width="50%" style="padding:0 ${i ? 0 : 6}px 12px ${i ? 6 : 0}px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #e6e9f2;border-top:3px solid ${i ? ac : br};border-radius:12px"><tr><td style="padding:16px 16px 18px"><div style="font-family:${F};font-size:15px;font-weight:800;color:#0f1220;margin-bottom:4px">${esc(p[0] || '')}</div><div style="font-family:${F};font-size:13.5px;line-height:1.5;color:#5a6178">${inline(p[1], br)}</div></td></tr></table></td>`).join('')}${r.length === 1 ? '<td width="50%"></td>' : ''}</tr>`).join('')}</table>` : ''}<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">${pill(br, onBr, true, 14)}</td></tr></table>${ps('#3b4052', br)}</td></tr>`,
      foot: { text: '#737a90', line: '#e8ebf3', link: br },
    };
  }

  /* ───── TICKET ───── */
  if (layout === 'ticket') {
    const rows = kv(d.details), ot = { ...o, text: '#3b4052', head: '#0f1220', mut: '#737a90', tint: tint(br, '14'), brand: br, link: br };
    return {
      bg: '#ffffff', canvas: br, dark: false, radius: 22,
      rows: `<tr><td bgcolor="${br}" style="background:${br};background-image:linear-gradient(135deg,${br},${ac});padding:30px 40px 26px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td>${logoW}</td><td align="right" style="font-family:${F};font-size:11px;font-weight:800;letter-spacing:.2em;text-transform:uppercase;color:${onBr};opacity:.9">${esc(d.eyebrow || 'Admit one')}</td></tr></table>${d.headline ? `<h1 style="margin:24px 0 0;font-family:${F};font-size:34px;line-height:1.12;font-weight:800;letter-spacing:-.03em;color:${onBr}">${esc(d.headline)}</h1>` : ''}</td></tr>
      <tr><td style="padding:0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td width="20" style="font-size:0;line-height:0;background:${br}" bgcolor="${br}">&nbsp;</td><td style="border-top:2px dashed #d9dcea;font-size:0;line-height:0">&nbsp;</td><td width="20" style="font-size:0;line-height:0;background:${br}" bgcolor="${br}">&nbsp;</td></tr></table></td></tr>
      ${rows.length ? `<tr><td style="padding:24px 40px 4px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${tint(br, '10')};border-radius:14px"><tr><td style="padding:10px 22px">${rows.map(([k, v], i) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${k ? `<td width="96" valign="top" style="padding:12px 0;font-family:${F};font-size:11px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:${br};border-bottom:${i < rows.length - 1 ? '1px solid ' + tint(br, '26') : '0'}">${esc(k)}</td>` : ''}<td ${k ? '' : 'colspan="2"'} style="padding:12px 0;font-family:${F};font-size:16px;font-weight:700;color:#0f1220;border-bottom:${i < rows.length - 1 ? '1px solid ' + tint(br, '26') : '0'}">${inline(v, br)}</td></tr></table>`).join('')}</td></tr></table></td></tr>` : ''}
      <tr><td style="padding:22px 40px 4px">${bodyHtml(d.body, ot)}<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">${pill(br, onBr, true, 12)}</td></tr></table>${ps('#3b4052', br)}</td></tr>`,
      foot: { text: '#737a90', line: '#e8ebf3', link: br },
    };
  }

  /* ───── LETTER (founder letter) ───── */
  const ol = { ...o, text: '#2b2b2b', head: '#111111', mut: '#777777', tint: '#f5f5f2', brand: br, link: br };
  return {
    bg: '#ffffff', canvas: '#f3f3f0', dark: false, radius: 4,
    rows: `<tr><td style="padding:34px 50px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td valign="bottom">${logoI('#111111')}</td><td align="right" valign="bottom" style="font-family:${SERIF};font-size:12.5px;line-height:1.5;color:#777777">${esc(d.eyebrow || '')}</td></tr></table><div style="height:2px;width:100%;background:${br};margin-top:16px;line-height:2px;font-size:2px">&nbsp;</div></td></tr>
    ${hero(600)}
    <tr><td style="padding:30px 54px 4px">${d.headline ? `<p style="margin:0 0 20px;font-family:${SERIF};font-size:22px;line-height:1.35;color:#111111;font-style:italic">${esc(d.headline)}</p>` : ''}<div style="font-family:${SERIF}">${bodyHtml(d.body, { ...ol, text: '#2b2b2b' })}</div>${d.details ? `<div style="border-left:3px solid ${br};padding:4px 0 4px 18px;margin:8px 0 24px">${kv(d.details).map(([k, v]) => `<p style="margin:0 0 8px;font-family:${SERIF};font-size:16px;line-height:1.5;color:#2b2b2b">${k ? `<b>${esc(k)}:</b> ` : ''}${inline(v, br)}</p>`).join('')}</div>` : ''}${d.ctaLabel && url ? `<p style="margin:6px 0 26px"><a href="${esc(url)}" style="display:inline-block;padding:14px 26px;background:${br};color:${onBr};font-family:${F};font-size:15px;font-weight:700;text-decoration:none;border-radius:4px">${esc(d.ctaLabel)}</a></p>` : ''}${ps('#2b2b2b', br)}<p style="margin:22px 0 4px;font-family:${SERIF};font-size:16px;color:#2b2b2b">Warmly,</p><p style="margin:0 0 6px;font-family:${SERIF};font-size:22px;font-style:italic;color:#111111">${esc(name)}</p></td></tr>`,
    foot: { text: '#888888', line: '#eeeeea', link: br },
  };
}
