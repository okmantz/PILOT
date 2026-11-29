import { $, $$, on, ic } from '../core/dom.js';
import { db, mutate } from '../core/store.js';
import { esc, toast, fld, inp, txa, badge } from '../core/ui.js';
import { SOCIALS } from '../data/socials.js';
import { domainHtml, bindDomain, domainStatus } from './domain.js';

/* "Launch setup": the one screen where every link and detail the platform reuses is entered once.
   Emails, pages, footers, ads and the roadmap all read from here. */
const SHOW = ['instagram', 'facebook', 'tiktok', 'youtube', 'x', 'linkedin'];
const has = v => !!(v && String(v).trim());

export function setupChecks(s = db()) {
  const st = s.settings, b = st.business || {}, c = st.comms || {}, soc = st.social || {};
  const linked = SOCIALS.filter(p => has(soc[p.id]?.url)).length;
  return [
    { id: 'biz', label: 'Business name & brand', ok: has(s.brand?.name), sec: 'sec-biz' },
    { id: 'contact', label: 'Business email & phone', ok: has(b.email) && has(b.phone), sec: 'sec-biz' },
    { id: 'social', label: 'Social profiles (at least 2)', ok: linked >= 2, sec: 'sec-social' },
    { id: 'booking', label: 'Booking link (Calendly or similar)', ok: has(st.bookingUrl), sec: 'sec-booking' },
    { id: 'sender', label: 'Email sender name & signature', ok: has(c.fromName) && has(c.signature), sec: 'sec-email' },
    { id: 'phone', label: 'Your phone for texts & calls', ok: has(c.myPhone), sec: 'sec-phone' },
    { id: 'disc', label: 'Compliance footer', ok: has(st.disclaimer), sec: 'sec-disc' },
    { id: 'git', label: 'GitHub publishing connected', ok: !!(st.github?.connected && st.github?.owner && st.github?.repo), sec: '', href: '#/settings/github' }
  ];
}
export const setupDone = (s = db()) => { const k = setupChecks(s); return { n: k.filter(x => x.ok).length, total: k.length }; };

const sec = (id, icon, title, sub, body, badgeHtml = '') => `<div class="card pad setup-sec" id="${id}"><div class="row jb mb8"><div class="row" style="gap:12px"><span class="step-n" style="color:var(--brand2)">${ic(icon, 15)}</span><h3>${title}</h3></div>${badgeHtml}</div><p class="sm mut mb16">${sub}</p>${body}</div>`;

export function setupHtml() {
  const s = db(), st = s.settings, b = st.business || {}, c = st.comms || {}, soc = st.social || {}, chk = setupChecks(s), n = chk.filter(x => x.ok).length, pct = Math.round(n / chk.length * 100);
  const meter = `<div class="card pad setup-meter"><div class="row jb mb8"><div><h3>Launch setup</h3><p class="sm mut">Enter these once. Your emails, pages, ads and footers fill themselves in from here.</p></div><div class="setup-pct"><b>${pct}%</b><span class="xs mut">${n} of ${chk.length}</span></div></div><div class="prog"><i style="width:${pct}%"></i></div>
    <a class="card pad row jb mt16" href="#/scorecard" style="gap:12px;text-decoration:none;color:inherit"><span class="row" style="gap:12px"><span class="ico-tile">${ic('award', 20)}</span><span><b>Opportunity Scorecard</b><span class="sm mut" style="display:block">See how strong your business idea is, backed by evidence. Re-run it any time.</span></span></span>${ic('arrowR', 16)}</a>
    <div class="setup-chk mt16">${chk.map(x => `<a class="setup-i ${x.ok ? 'ok' : ''}" ${x.href ? `href="${x.href}"` : `data-jump="${x.sec}" href="javascript:void(0)"`}><span>${x.ok ? ic('check', 13) : ''}</span>${x.label}</a>`).join('')}</div></div>`;
  const biz = sec('sec-biz', 'briefcase', 'Business details', 'Shown in your email footers and on the contact section of your website. A real address is required by email law (CAN-SPAM) for marketing emails.',
    `<div class="frm" id="f-biz"><div class="frm c2">${fld('Business name', inp('brandName', s.brand?.name || '', 'placeholder="Your business"'), 'Also editable in Brand.')}${fld('Website', inp('website', b.website, 'placeholder="https://yourbrand.com"'))}</div><div class="frm c2">${fld('Business email', inp('email', b.email, 'type="email" placeholder="hello@yourbrand.com"'))}${fld('Business phone', inp('phone', b.phone, 'placeholder="(555) 123-4567"'))}</div>${fld('Business address', inp('address', b.address, 'placeholder="123 Main St, City, ST 00000"'), 'A PO box or registered-agent address works.')}${fld('Hours or response time', inp('hours', b.hours, 'placeholder="Mon–Fri 9–5 · replies within 24h"'))}</div>`, has(b.email) && has(b.phone) ? badge('Done', 'ok') : badge('To do'));
  const socials = sec('sec-social', 'link', 'Social media links', 'Paste each profile link. They appear in your email footers, website footers and are used by the Ads Manager shortcuts. Skip any you do not use.',
    `<div class="frm c2" id="f-soc">${SOCIALS.filter(p => SHOW.includes(p.id)).map(p => fld(`<span class="row" style="gap:8px"><span class="soc-ic sm" style="--c:${p.color}">${ic(p.icon, 14)}</span>${p.name}</span>`, inp('soc:' + p.id, soc[p.id]?.url || '', `placeholder="${p.ph}"`))).join('')}</div><p class="xs mut mt8">Ad account IDs and the other networks (Pinterest, Reddit, Google Ads) are under <a href="#/settings/accounts" style="color:var(--brand2)">Connected accounts</a>.</p>`, SOCIALS.filter(p => has(soc[p.id]?.url)).length >= 2 ? badge('Done', 'ok') : badge('To do'));
  const booking = sec('sec-booking', 'calendar', 'Booking link (Calendly)', 'Where leads book a call. It becomes the button on your booking page, the <code>{{booking_link}}</code> in every email and text, and the call-to-action on your thank-you page.',
    `<div class="frm" id="f-book">${fld('Calendly / Cal.com / Google Calendar link', inp('bookingUrl', st.bookingUrl, 'placeholder="https://calendly.com/you/strategy-call"'))}</div><div class="row wrap mt16" style="gap:8px"><a class="btn sm" href="https://calendly.com/event_types/user/me" target="_blank" rel="noopener">${ic('external', 14)} Create an event in Calendly</a>${has(st.bookingUrl) ? `<a class="btn sm" href="${esc(st.bookingUrl)}" target="_blank" rel="noopener">${ic('external', 14)} Test my link</a>` : ''}</div><div class="callout mt16"><span>${ic('info', 18)}</span><div class="sm"><b>Quick setup:</b> make one 30-minute event called “Strategy Call”, add 2–3 screening questions, connect your calendar and turn on email reminders. Paste its link above.</div></div>`, has(st.bookingUrl) ? badge('Done', 'ok') : badge('To do'));
  const email = sec('sec-email', 'mail', 'Email sender & signature', 'Added to the bottom of every email you send from Messages.',
    `<div class="frm" id="f-email">${fld('Your name (as the sender)', inp('fromName', c.fromName, 'placeholder="Alex from Brand"'))}${fld('Signature', txa('signature', c.signature, 4, 'placeholder="Alex Smith&#10;Founder, Brand&#10;hello@yourbrand.com"'))}</div>`, has(c.fromName) && has(c.signature) ? badge('Done', 'ok') : badge('To do'));
  const phone = sec('sec-phone', 'phone', 'Phone for texts & calls', 'Your own number. Used when you text or call leads from PILOT, and for the “text me” links on your pages.',
    `<div class="frm c2" id="f-phone">${fld('Your mobile number', inp('myPhone', c.myPhone, 'placeholder="(555) 123-4567"'))}${fld('Country code', inp('country', c.country, 'placeholder="1"'))}</div><p class="xs mut mt8">More options (which email, text and calling apps to open) are in <a href="#/settings/calling" style="color:var(--brand2)">Email, text & calls</a>.</p>`, has(c.myPhone) ? badge('Done', 'ok') : badge('To do'));
  const disc = sec('sec-disc', 'shield', 'Compliance footer', 'Risk or income disclaimer shown at the bottom of every page. Important for trading, finance, coaching and health offers.',
    `<div class="frm" id="f-disc">${fld('Disclaimer text', txa('disclaimer', st.disclaimer, 4))}</div>`, has(st.disclaimer) ? badge('Done', 'ok') : badge('To do'));
  return `${meter}<div class="grid g2 mt16" style="align-items:start"><div class="col">${biz}${socials}${booking}</div><div class="col">${email}${phone}${disc}<div id="dom-wrap">${domainHtml()}</div></div></div>
  <div class="card pad mt16"><div class="row jb wrap" style="gap:12px"><div><b>All set?</b><p class="sm mut">Go back to your roadmap and tick this step off.</p></div><a class="btn pri" href="#/roadmap">${ic('arrowR', 16)} Back to roadmap</a></div></div>`;
}

/* root: container holding setupHtml(); refresh: redraw the whole tab */
export function bindSetup(root, refresh) {
  const quiet = fn => { mutate(fn); };
  on(root, 'input', '#f-biz [name]', (e, t) => quiet(s => { if (t.name === 'brandName') s.brand.name = t.value.trim(); else s.settings.business[t.name] = t.value.trim(); }));
  on(root, 'input', '#f-soc [name]', (e, t) => quiet(s => { const id = t.name.slice(4), o = (s.settings.social = s.settings.social || {}); (o[id] = o[id] || {}).url = t.value.trim(); }));
  on(root, 'input', '#f-book [name]', (e, t) => quiet(s => { s.settings.bookingUrl = t.value.trim(); }));
  on(root, 'input', '#f-email [name], #f-phone [name]', (e, t) => quiet(s => { s.settings.comms[t.name] = t.value.trim(); }));
  on(root, 'input', '#f-disc [name]', (e, t) => quiet(s => { s.settings.disclaimer = t.value; }));
  /* redraw the meter and badges when a field loses focus (not on every key, which would steal focus) */
  on(root, 'change', '#f-biz [name], #f-soc [name], #f-book [name], #f-email [name], #f-phone [name], #f-disc [name]', () => { const y = window.scrollY; refresh(); window.scrollTo(0, y); });
  on(root, 'click', '[data-jump]', (e, t) => { const el = document.getElementById(t.dataset.jump); if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1600); } });
  bindDomain($('#dom-wrap', root), () => { const y = window.scrollY; refresh(); window.scrollTo(0, y); });
}
export { domainStatus };
