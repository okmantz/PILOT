import { $, $$, on, ic } from '../core/dom.js';
import { db, mutate } from '../core/store.js';
import { esc, toast, modal, fld, inp, sel, badge } from '../core/ui.js';
import { download, copy } from '../core/util.js';
import { merge } from '../engine/crm.js';
import { copyRich, openEmail } from '../engine/comms.js';
import { buildEmail, EMAIL_LAYOUTS } from '../engine/emailhtml.js';
import { emailKit, KIT_CATS } from '../data/emailkit.js';

/* Premium email gallery (Messages → Templates). Live previews are rendered by the same engine that builds the real email,
   so what you see is what lands in the inbox. */
const SAMPLE = { first_name: 'Alex', name: 'Alex Morgan', email: 'alex@example.com', phone: '', company: 'Morgan & Co' };
const layoutName = id => EMAIL_LAYOUTS.find(l => l.id === id)?.name || id;
/* Emails can only show images that live at a public https address. A logo that was hosted from the Content Library is used automatically. */
export function emailBrand() {
  const s = db(), b = { ...s.brand };
  if (!/^https?:\/\//.test(b.logo || '')) { const a = (s.library || []).find(x => x.url && (x.tags || []).includes('logo')); b.logo = a ? a.url : ''; }
  return b;
}
export const render = (t, over = {}) => {
  const d = { ...t, ...over }; const m = x => merge(x || '', SAMPLE);
  const dd = { layout: d.layout, preheader: m(d.preheader), eyebrow: m(d.eyebrow), headline: m(d.headline), body: m(d.body), details: m(d.details), ctaLabel: m(d.ctaLabel), ctaUrl: m(d.ctaUrl), heroImage: d.heroImage, ps: m(d.ps), subject: m(d.subject) };
  if (dd.ctaLabel && !/^(https?:\/\/|mailto:|tel:)/i.test(dd.ctaUrl || '')) dd.ctaUrl = 'https://example.com/your-link';   // placeholder so the button shows; the roadmap asks for your real link first
  return { d: dd, ...buildEmail(dd, { brand: emailBrand() }) };
};
const frame = (html, scale, h) => `<div class="eg-fr" style="height:${h}px"><iframe loading="lazy" tabindex="-1" sandbox="" title="Email preview" style="width:600px;height:${Math.round(h / scale)}px;transform:scale(${scale});left:calc(50% - ${(300 * scale).toFixed(1)}px);margin-left:0" srcdoc="${esc(html)}"></iframe></div>`;

let cat = 'all', kit = null;
export function galleryHtml() {
  kit = emailKit(); const have = new Set((db().emailTemplates || []).map(t => t.name));
  const list = kit.filter(t => cat === 'all' || t.cat === cat), added = kit.filter(t => have.has(t.name)).length;
  return `<div class="card pad eg" id="eg"><div class="row jb wrap mb8" style="gap:12px"><div><div class="row" style="gap:10px"><h3>Premium email kit</h3>${badge(kit.length + ' ready to send', 'pri')}</div><p class="sm mut mt8" style="max-width:640px">Written for <b>${esc(db().brand.name || 'your business')}</b>. Your offer, price, guarantee, freebie, booking link and signature are already filled in. Preview any email, then copy it straight into Gmail or Outlook.</p></div><div class="row" style="gap:8px"><button class="btn pri" id="eg-all">${ic('plus', 16)} Add all to my templates</button></div></div>
  <div class="seg eg-cats mb16"><button data-egc="all" class="${cat === 'all' ? 'on' : ''}">All (${kit.length})</button>${KIT_CATS.map(([id, n]) => `<button data-egc="${id}" class="${cat === id ? 'on' : ''}">${n} (${kit.filter(t => t.cat === id).length})</button>`).join('')}</div>
  <div class="eg-grid">${list.map(t => { const r = render(t); return `<div class="eg-card" data-egk="${t.id}"><button class="eg-pv" data-egp="${t.id}" aria-label="Preview ${esc(t.name)}">${frame(r.html, 0.43, 300)}</button><div class="eg-meta"><div><b class="ell">${esc(t.name)}</b><div class="xs mut ell">${esc(layoutName(t.layout))} · ${esc(r.d.subject)}</div></div><div class="row" style="gap:2px">${have.has(t.name) ? `<span class="eg-ok" title="In your templates">${ic('check', 14)}</span>` : `<button class="icb" data-ega="${t.id}" title="Add to my templates">${ic('plus', 15)}</button>`}<button class="icb" data-egg="${t.id}" title="Copy for Gmail / Outlook">${ic('copy', 15)}</button></div></div></div>`; }).join('')}</div>
  <p class="xs mut mt16">${added} of ${kit.length} added. Items in [BRACKETS] are facts only you know (a real customer result, a date). Replace them before sending. Images only show in email when they are hosted at a public link: use Content Library → Host on GitHub.</p></div>`;
}

function previewModal(id, refresh) {
  const base = kit.find(t => t.id === id); if (!base) return;
  const o = { heroImage: base.heroImage || '', ctaUrl: base.ctaUrl, layout: base.layout }; let mobile = false;
  const m = modal({ title: base.name, size: 'xl', body: `<div class="eg-pvm"><div class="eg-side"><div class="frm">${fld('Design', sel('layout', EMAIL_LAYOUTS.map(l => [l.id, l.name]), o.layout))}${fld('Hero image URL (optional)', inp('heroImage', o.heroImage, 'placeholder="https://…/photo.jpg"'), 'Must be a public https link. Host from the Content Library.')}${fld('Button link', inp('ctaUrl', o.ctaUrl))}</div>
    <div class="up mt16 mb8">Use it</div><div class="col" style="gap:8px"><button class="btn pri" id="pm-g">${ic('copy', 16)} Copy for Gmail / Outlook</button><button class="btn" id="pm-t">${ic('mail', 16)} Send a test to me</button><button class="btn" id="pm-h">${ic('code', 16)} Copy HTML</button><button class="btn" id="pm-d">${ic('download', 16)} Download .html</button><button class="btn" id="pm-a">${ic('plus', 16)} Add to my templates</button></div><p class="xs mut mt16">“Copy for Gmail” puts the designed email on your clipboard. In Gmail, click Compose, then paste. Outlook works the same way.</p></div>
    <div class="eg-stage"><div class="row jb mb8"><div class="xs mut ell" id="pm-s"></div><div class="seg"><button data-dv="d" class="on">Desktop</button><button data-dv="m">Phone</button></div></div><div class="eg-dev" id="pm-dev"></div></div></div>`, actions: [{ label: 'Close', cls: 'ghost' }] });
  const cur = () => { const f = {}; $$('.eg-side [name]', m.el).forEach(i => { f[i.name] = i.value.trim(); }); return { ...base, ...f }; };
  const draw = () => { const t = cur(), r = render(t); $('#pm-s', m.el).textContent = 'Subject: ' + r.d.subject + (r.d.preheader ? '  ·  ' + r.d.preheader : ''); $('#pm-dev', m.el).className = 'eg-dev' + (mobile ? ' mob' : ''); $('#pm-dev', m.el).innerHTML = `<iframe title="Email preview" sandbox="" srcdoc="${esc(r.html)}"></iframe>`; return { t, r }; };
  draw(); on(m.el, 'input', '.eg-side [name]', () => { clearTimeout(draw._t); draw._t = setTimeout(draw, 250); }); on(m.el, 'change', '.eg-side select', draw);
  on(m.el, 'click', '[data-dv]', (e, t) => { mobile = t.dataset.dv === 'm'; $$('[data-dv]', m.el).forEach(b => b.classList.toggle('on', b === t)); draw(); });
  $('#pm-g', m.el).onclick = async () => { const { r } = draw(); await copyRich(r.fragment, r.text); toast('Copied. Paste into a new Gmail or Outlook email.'); };
  $('#pm-h', m.el).onclick = async () => { const { r } = draw(); await copy(r.html); toast('HTML copied'); };
  $('#pm-d', m.el).onclick = () => { const { t, r } = draw(); download(t.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.html', r.html, 'text/html'); };
  $('#pm-t', m.el).onclick = () => { const { r } = draw(), to = db().settings.business?.email || ''; openEmail({ to, subject: r.d.subject, body: r.text, html: r.html }); };
  $('#pm-a', m.el).onclick = () => { addTemplates([cur()]); toast('Added to your templates'); refresh(); };
}
function addTemplates(arr) {
  mutate(s => { const have = new Set(s.emailTemplates.map(t => t.name)); for (const t of arr) if (!have.has(t.name)) { const { cat: _c, kit: _k, ...rest } = t; s.emailTemplates.push({ ...rest, kit: true }); } });
}

export function bindGallery(root, refresh) {
  on(root, 'click', '[data-egc]', (e, t) => { cat = t.dataset.egc; refresh(); });
  on(root, 'click', '[data-egp]', (e, t) => previewModal(t.dataset.egp, refresh));
  on(root, 'click', '[data-ega]', (e, t) => { addTemplates([kit.find(x => x.id === t.dataset.ega)]); toast('Added to your templates'); refresh(); });
  on(root, 'click', '[data-egg]', async (e, t) => { const r = render(kit.find(x => x.id === t.dataset.egg)); await copyRich(r.fragment, r.text); toast('Copied. Paste into Gmail or Outlook.'); });
  const all = $('#eg-all', root); if (all) all.onclick = () => { const before = db().emailTemplates.length; addTemplates(kit); toast(`${db().emailTemplates.length - before} templates added`); refresh(); };
}
