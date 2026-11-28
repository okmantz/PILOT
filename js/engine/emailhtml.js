import { esc, isDark, shade } from '../core/util.js';
import { db } from '../core/store.js';
import { PREMIUM_LAYOUTS, isPremium, premiumRows } from './emailpremium.js';

/* Designed, email-client-safe HTML emails (table layout, inline styles, bulletproof button).
   The same fields drive a live preview, the "copy designed email" flow and EmailJS auto-send. */
const CLASSIC_LAYOUTS = [
  { id: 'launch', name: 'Announcement', desc: 'Brand header, big headline, one clear button' },
  { id: 'offer', name: 'Offer / promo', desc: 'Highlighted offer box, trust row, deadline' },
  { id: 'story', name: 'Story / case study', desc: 'Editorial layout with pull-quote' },
  { id: 'newsletter', name: 'Newsletter', desc: 'Sections, bullets and a short roundup' },
  { id: 'invite', name: 'Event invite', desc: 'Date / time box with a save-my-seat button' },
  { id: 'minimal', name: 'Personal note', desc: 'Looks hand-written. Best for outreach' },
];
export const EMAIL_LAYOUTS = [...CLASSIC_LAYOUTS, ...PREMIUM_LAYOUTS];
export const EMAIL_FIELDS = ['layout', 'preheader', 'eyebrow', 'headline', 'body', 'details', 'ctaLabel', 'ctaUrl', 'heroImage', 'ps'];

const F = `-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif`;
export const safeUrl = u => { u = String(u || '').trim(); return /^(https?:\/\/|mailto:|tel:)/i.test(u) ? u : ''; };
export const inline = (s, link) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, t, u) => { u = safeUrl(u.replace(/&amp;/g, '&')); return u ? `<a href="${esc(u)}" style="color:${link};text-decoration:underline">${t}</a>` : t; }).replace(/(^|[\s(])((?:https?:\/\/)[^\s<)]+)/g, (m, p, u) => `${p}<a href="${u}" style="color:${link};text-decoration:underline">${u}</a>`);

/* body markup: blank line = paragraph · "• " or "- " = bullet · "## " = heading · "> " = pull-quote */
export function bodyHtml(txt, o) {
  const out = [], blocks = String(txt || '').replace(/\r/g, '').split(/\n{2,}/);
  for (const b of blocks) {
    const ls = b.split('\n').map(x => x.trim()).filter(Boolean); if (!ls.length) continue;
    if (ls.every(l => /^[•\-*]\s+/.test(l))) out.push(`<ul style="margin:0 0 18px;padding:0;list-style:none">${ls.map(l => `<li style="margin:0 0 9px;padding:0 0 0 28px;position:relative;font-size:16px;line-height:1.55;color:${o.text}"><span style="position:absolute;left:0;top:1px;width:18px;height:18px;line-height:18px;text-align:center;border-radius:9px;background:${o.tint};color:${o.brand};font-size:11px;font-weight:700">&#10003;</span>${inline(l.replace(/^[•\-*]\s+/, ''), o.link)}</li>`).join('')}</ul>`);
    else if (ls[0].startsWith('## ')) { out.push(`<h2 style="margin:26px 0 10px;font-size:19px;line-height:1.3;color:${o.head};font-weight:700">${inline(ls[0].slice(3), o.link)}</h2>`); if (ls.length > 1) out.push(`<p style="margin:0 0 18px;font-size:16px;line-height:1.65;color:${o.text}">${ls.slice(1).map(l => inline(l, o.link)).join('<br>')}</p>`); }
    else if (ls[0].startsWith('> ')) out.push(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 22px"><tr><td style="border-left:4px solid ${o.brand};padding:4px 0 4px 18px;font-size:19px;line-height:1.5;font-style:italic;color:${o.head}">${ls.map(l => inline(l.replace(/^>\s?/, ''), o.link)).join('<br>')}</td></tr></table>`);
    else out.push(`<p style="margin:0 0 18px;font-size:16px;line-height:1.65;color:${o.text}">${ls.map(l => inline(l, o.link)).join('<br>')}</p>`);
  }
  return out.join('');
}
export const button = (label, url, o, full) => { url = safeUrl(url); if (!label || !url) return ''; return `<table role="presentation" cellpadding="0" cellspacing="0" ${full ? 'width="100%"' : ''} style="margin:8px 0 26px"><tr><td align="center" bgcolor="${o.brand}" style="border-radius:10px;background:${o.brand}"><a href="${esc(url)}" style="display:inline-block;padding:15px 34px;font-family:${F};font-size:16px;font-weight:700;color:${o.onBrand};text-decoration:none;border-radius:10px">${esc(label)}</a></td></tr></table>`; };
const detailsRows = (txt, o, kv) => String(txt || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => { const m = kv && l.match(/^([^:]{1,24}):\s*(.+)$/); return m ? `<tr><td style="padding:7px 0;width:96px;font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:${o.mut};vertical-align:top">${esc(m[1])}</td><td style="padding:7px 0;font-size:16px;font-weight:600;color:${o.head}">${inline(m[2], o.link)}</td></tr>` : `<tr><td colspan="2" style="padding:6px 0;font-size:16px;line-height:1.5;color:${o.text}"><span style="color:${o.brand};font-weight:700">&#10003;</span>&nbsp; ${inline(l.replace(/^[•\-*]\s+/, ''), o.link)}</td></tr>`; }).join('');


const SOC = { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', youtube: 'YouTube', x: 'X', linkedin: 'LinkedIn' };
/* Social links + postal address from Settings → Launch setup. Safe to call anywhere; returns empty values if unavailable. */
export function emailInfo() {
  try { const st = db().settings, soc = st.social || {}, b = st.business || {}; return { social: Object.keys(SOC).filter(k => safeUrl(soc[k]?.url)).map(k => [SOC[k], soc[k].url]), address: b.address || '', email: b.email || '', website: b.website || '' }; } catch { return { social: [], address: '', email: '', website: '' }; }
}
const socialRow = (info, color, F) => info.social.length ? `<p style="margin:0 0 12px;font-family:${F};font-size:13px;line-height:2">${info.social.map(([n, u]) => `<a href="${esc(safeUrl(u))}" style="color:${color};text-decoration:none;font-weight:600;margin:0 7px">${n}</a>`).join('<span style="color:#9ca3af">&middot;</span>')}</p>` : '';

/* d = template fields (already merged for the recipient) · opts.brand = { name, logo, color, accent } */
export function buildEmail(d, { brand = {}, footer = '' } = {}) {
  const layout = d.layout || 'minimal', name = brand.name || 'Your Brand', br = /^#[0-9a-f]{6}$/i.test(brand.color || '') ? brand.color : '#4f46e5', ac = /^#[0-9a-f]{6}$/i.test(brand.accent || '') ? brand.accent : shade(br, .12);
  const o = { brand: br, accent: ac, onBrand: isDark(br) ? '#ffffff' : '#0b0d12', tint: br + '1f', text: '#374151', head: '#111827', mut: '#6b7280', link: br };
  const info = emailInfo();
  if (isPremium(layout)) {
    const logoUrl = /^https?:\/\//.test(brand.logo || '') ? brand.logo : '';
    const P = premiumRows(layout, d, { br, ac, name, logoUrl, F, o, H: { bodyHtml, inline, button, safeUrl } });
    const fc = P.foot, addr = info.address ? `<p style="margin:0 0 6px;font-family:${F};font-size:12.5px;line-height:1.6;color:${fc.text}">${esc(name)} &middot; ${esc(info.address)}</p>` : '';
    const foot = `<tr><td align="center" bgcolor="${P.bg}" style="background:${P.bg};padding:26px 44px 36px;border-top:1px solid ${fc.line}">${socialRow(info, fc.link, F)}${addr}<p style="margin:0 0 6px;font-family:${F};font-size:12px;line-height:1.6;color:${fc.text}">${esc(footer || `You’re receiving this because you asked to hear from ${name}.`)} If you’d rather not get these, reply “stop” and we’ll remove you right away.</p><p style="margin:0;font-family:${F};font-size:12px;color:${fc.text};opacity:.8">&copy; ${new Date().getFullYear()} ${esc(name)}</p></td></tr>`;
    const pre = d.preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:${P.canvas}">${esc(d.preheader)}${'&nbsp;&zwnj;'.repeat(24)}</div>` : '';
    const fragment = `<div style="margin:0;padding:0;background:${P.canvas};font-family:${F}">${pre}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${P.canvas}" style="background:${P.canvas}"><tr><td align="center" style="padding:28px 12px"><!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0"><tr><td><![endif]--><table role="presentation" width="600" cellpadding="0" cellspacing="0" bgcolor="${P.bg}" style="width:100%;max-width:600px;background:${P.bg};border-radius:${P.radius}px;overflow:hidden">${P.rows}${foot}</table><!--[if mso]></td></tr></table><![endif]--></td></tr></table></div>`;
    const html = `<!doctype html><html lang="en" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="x-apple-disable-message-reformatting"><meta name="color-scheme" content="${P.dark ? 'dark' : 'light'}"><meta name="supported-color-schemes" content="${P.dark ? 'dark' : 'light'}"><!--[if mso]><noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript><style>td,th,div,p,a,h1,h2{font-family:Arial,sans-serif!important}</style><![endif]--><title>${esc(d.subject || d.headline || name)}</title></head><body style="margin:0;padding:0;background:${P.canvas}">${fragment}</body></html>`;
    return { html, fragment, text: emailText(d) };
  }
  const logo = /^https?:\/\//.test(brand.logo || '') ? `<img src="${esc(brand.logo)}" alt="${esc(name)}" height="34" style="height:34px;width:auto;border:0;display:block">` : `<span style="font-size:19px;font-weight:800;letter-spacing:-.01em;color:#fff">${esc(name)}</span>`;
  const logoDark = /^https?:\/\//.test(brand.logo || '') ? `<img src="${esc(brand.logo)}" alt="${esc(name)}" height="30" style="height:30px;width:auto;border:0">` : `<span style="font-size:18px;font-weight:800;letter-spacing:-.01em;color:${o.head}">${esc(name)}</span>`;
  const hero = safeUrl(d.heroImage) ? `<tr><td style="padding:0;line-height:0"><img src="${esc(safeUrl(d.heroImage))}" width="600" alt="" style="width:100%;max-width:600px;height:auto;display:block;border:0"></td></tr>` : '';
  const band = (extra = '') => `<tr><td bgcolor="${br}" style="background:${br};background-image:linear-gradient(135deg,${br} 0%,${ac} 140%);padding:34px 40px 38px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding-bottom:${d.eyebrow || d.headline ? '26' : '0'}px">${logo}</td></tr>${d.eyebrow ? `<tr><td style="padding-bottom:10px;font-size:12px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:${o.onBrand};opacity:.85">${esc(d.eyebrow)}</td></tr>` : ''}${d.headline ? `<tr><td style="font-size:31px;line-height:1.15;font-weight:800;letter-spacing:-.02em;color:${o.onBrand}">${esc(d.headline)}</td></tr>` : ''}${extra}</table></td></tr>`;
  const pad = c => `<tr><td style="padding:34px 40px 8px">${c}</td></tr>`;
  const body = bodyHtml(d.body, o), btn = button(d.ctaLabel, d.ctaUrl, o), ps = d.ps ? `<p style="margin:6px 0 0;font-size:15px;line-height:1.6;color:${o.text}"><strong>P.S.</strong> ${inline(d.ps, o.link)}</p>` : '';
  let rows = '';
  if (layout === 'launch') rows = band() + hero + pad(body + btn + ps);
  else if (layout === 'offer') rows = band() + hero + pad(body + (d.details ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 24px;border:1.5px solid ${br};border-radius:14px;background:${o.tint}"><tr><td style="padding:20px 24px"><div style="font-size:12px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:${br};margin-bottom:8px">What’s included</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${detailsRows(d.details, o, false)}</table></td></tr></table>` : '') + btn + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:2px 0 14px;border-top:1px solid #e5e7eb"><tr>${['Secure & private', 'Real human support', 'Clear guarantee'].map(t => `<td align="center" style="padding:14px 4px 0;font-size:12.5px;color:${o.mut}"><span style="color:${br};font-weight:700">&#10003;</span> ${t}</td>`).join('')}</tr></table>` + ps);
  else if (layout === 'invite') rows = band() + hero + pad(body + (d.details ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 24px;background:#f9fafb;border:1px solid #e5e7eb;border-radius:14px"><tr><td style="padding:14px 24px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${detailsRows(d.details, o, true)}</table></td></tr></table>` : '') + btn + ps);
  else if (layout === 'story') rows = `<tr><td style="padding:30px 40px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td>${logoDark}</td><td align="right" style="font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:${o.mut};font-weight:700">${esc(d.eyebrow || 'Story')}</td></tr></table><div style="height:3px;width:44px;background:${br};margin:22px 0 0;border-radius:3px"></div></td></tr>` + (d.headline ? `<tr><td style="padding:20px 40px 6px;font-family:Georgia,'Times New Roman',serif;font-size:34px;line-height:1.18;font-weight:700;letter-spacing:-.01em;color:${o.head}">${esc(d.headline)}</td></tr>` : '') + hero + pad(body + btn + ps);
  else if (layout === 'newsletter') rows = `<tr><td bgcolor="${o.head}" style="background:${o.head};padding:22px 40px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td><span style="font-size:19px;font-weight:800;color:#fff;letter-spacing:-.01em">${esc(name)}</span></td><td align="right" style="font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#9ca3af;font-weight:700">${esc(d.eyebrow || 'This week')}</td></tr></table></td></tr>` + (d.headline ? `<tr><td style="padding:30px 40px 0;font-size:28px;line-height:1.2;font-weight:800;letter-spacing:-.02em;color:${o.head}">${esc(d.headline)}</td></tr>` : '') + hero + pad(body + btn + ps);
  else rows = `<tr><td style="padding:36px 40px 8px">${d.headline ? `<h1 style="margin:0 0 18px;font-size:22px;line-height:1.3;color:${o.head}">${esc(d.headline)}</h1>` : ''}${body}${d.ctaLabel && safeUrl(d.ctaUrl) ? `<p style="margin:0 0 18px;font-size:16px"><a href="${esc(safeUrl(d.ctaUrl))}" style="color:${br};font-weight:700;text-decoration:underline">${esc(d.ctaLabel)} &rarr;</a></p>` : ''}${ps}</td></tr>`;
  const foot = `<tr><td style="padding:22px 40px 34px;border-top:1px solid #eef0f3">${socialRow(info, br, F)}${info.address ? `<p style="margin:0 0 6px;font-size:12.5px;line-height:1.6;color:${o.mut}">${esc(name)} &middot; ${esc(info.address)}</p>` : ''}<p style="margin:0 0 6px;font-size:12.5px;line-height:1.6;color:${o.mut}">${esc(footer || `You’re receiving this because you asked to hear from ${name}.`)} If you’d rather not get these, just reply “stop” and we’ll remove you right away.</p><p style="margin:0;font-size:12.5px;color:#9ca3af">&copy; ${new Date().getFullYear()} ${esc(name)}</p></td></tr>`;
  const pre = d.preheader ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:#f3f4f6">${esc(d.preheader)}${'&nbsp;&zwnj;'.repeat(24)}</div>` : '';
  const fragment = `<div style="margin:0;padding:0;background:#f3f4f6;font-family:${F}">${pre}<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#f3f4f6" style="background:#f3f4f6"><tr><td align="center" style="padding:${layout === 'minimal' ? '16' : '28'}px 12px"><table role="presentation" width="600" cellpadding="0" cellspacing="0" bgcolor="#ffffff" style="width:100%;max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 1px 3px rgba(17,24,39,.08)">${rows}${foot}</table></td></tr></table></div>`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(d.subject || d.headline || name)}</title></head><body style="margin:0;padding:0;background:#f3f4f6">${fragment}</body></html>`;
  return { html, fragment, text: emailText(d) };
}
export function emailText(d) {
  const parts = [d.headline, d.body, d.details && String(d.details).split('\n').map(l => '• ' + l.replace(/^[•\-*]\s*/, '')).join('\n'), d.ctaLabel && d.ctaUrl ? `${d.ctaLabel}: ${d.ctaUrl}` : '', d.ps ? 'P.S. ' + d.ps : ''].filter(Boolean);
  return parts.join('\n\n').replace(/\*\*(.+?)\*\*/g, '$1').replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '$1 ($2)').replace(/^## /gm, '').replace(/^> /gm, '');
}
