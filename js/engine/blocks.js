import { esc, uid, num } from '../core/util.js';
import { ic } from '../core/dom.js';
const LEGACY = { '🎯': 'target', '⚡': 'zap', '🛡️': 'shield', '✨': 'sparkles', '🚀': 'rocket', '💰': 'dollar', '⭐': 'star', '✅': 'checkc', '🔒': 'lock', '📈': 'chart' };
const icoHtml = v => { const k = LEGACY[v] || v; return /^[a-z][a-z0-9]*$/i.test(k || '') ? ic(k, 24) : esc(v || ''); };

/* ---------- helpers shared by block renderers ---------- */
const F = (c, p) => c.edit ? ` data-f="${p}"` : '';
export const href = (c, h) => { h = String(h || '#').trim(); if (h === '@next') return c.next || '#'; if (/^\s*(javascript|data):/i.test(h)) return '#'; return esc(h); };
const btn = (c, h, label, path, cls = 'pri') => `<a class="bt ${cls}" href="${href(c, h)}" data-cta><span${F(c, path)}>${esc(label)}</span></a>`;
const hl = (c, s) => c.edit ? esc(s) : esc(s).replace(/\*([^*]+)\*/g, '<em>$1</em>');
const lines = s => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);
const sec = (b, inner, cls = '') => `<section class="blk bg-${b.p.bg || 'default'} pad-${b.p.pad || 'm'} al-${b.p.align || 'center'} ${cls}" data-b="${b.id}"${b.p.anchor ? ` id="${esc(b.p.anchor)}"` : ''}><div class="wrap">${inner}</div></section>`;
const head = (c, p, tag = 'h2') => (p.eyebrow ? `<span class="eyebrow"${F(c, 'eyebrow')}>${esc(p.eyebrow)}</span>` : '') + (p.title ? `<${tag} class="st"${F(c, 'title')}>${hl(c, p.title)}</${tag}>` : '') + (p.sub ? `<p class="lead pl"${F(c, 'sub')}>${esc(p.sub)}</p>` : '');

export function embed(url) {
  url = String(url || '').trim(); if (!url) return ''; let m;
  if (/^<iframe/i.test(url)) { m = url.match(/src=["']([^"']+)/i); if (!m) return ''; url = m[1]; }
  if ((m = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/))) return `<iframe src="https://www.youtube-nocookie.com/embed/${m[1]}?rel=0&modestbranding=1" allow="accelerometer;autoplay;encrypted-media;picture-in-picture" allowfullscreen loading="lazy"></iframe>`;
  if ((m = url.match(/vimeo\.com\/(?:video\/)?(\d+)/))) return `<iframe src="https://player.vimeo.com/video/${m[1]}" allow="autoplay;fullscreen;picture-in-picture" allowfullscreen loading="lazy"></iframe>`;
  if ((m = url.match(/loom\.com\/(?:share|embed)\/(\w+)/))) return `<iframe src="https://www.loom.com/embed/${m[1]}" allowfullscreen loading="lazy"></iframe>`;
  if ((m = url.match(/wistia\.(?:com|net)\/(?:medias|embed\/iframe)\/(\w+)/))) return `<iframe src="https://fast.wistia.net/embed/iframe/${m[1]}" allowfullscreen loading="lazy"></iframe>`;
  if (/\.(mp4|webm|mov)(\?|$)/i.test(url)) return `<video src="${esc(url)}" controls playsinline preload="metadata"></video>`;
  if (/^https:\/\//i.test(url)) return `<iframe src="${esc(url)}" allowfullscreen loading="lazy"></iframe>`;
  return '';
}

export function fieldHtml(fl) {
  const id = 'f_' + fl.id, req = fl.req ? ' required' : '', d = `name="${esc(fl.id)}" data-label="${esc(fl.label)}" data-map="${esc(fl.map || '')}"`;
  const lab = `<label for="${id}">${esc(fl.label)}${fl.req ? ' <i>*</i>' : ''}</label>`, ph = `placeholder="${esc(fl.ph || '')}"`;
  const opts = fl.options || [];
  if (fl.type === 'textarea') return `<div class="ff">${lab}<textarea id="${id}" ${d} ${ph} rows="3"${req}></textarea></div>`;
  if (fl.type === 'select') return `<div class="ff">${lab}<select id="${id}" ${d}${req}><option value="">Select…</option>${opts.map(o => `<option value="${esc(o.label)}" data-score="${+o.score || 0}">${esc(o.label)}</option>`).join('')}</select></div>`;
  if (fl.type === 'radio') return `<div class="ff"><label>${esc(fl.label)}${fl.req ? ' <i>*</i>' : ''}</label>${opts.map((o, i) => `<label class="rd"><input type="radio" ${d} value="${esc(o.label)}" data-score="${+o.score || 0}"${req && !i ? ' required' : ''}>${esc(o.label)}</label>`).join('')}</div>`;
  if (fl.type === 'checkbox') return `<div class="ff"><label class="rd"><input type="checkbox" ${d} value="Yes"${req}>${esc(fl.label)}${fl.req ? ' <i>*</i>' : ''}</label></div>`;
  return `<div class="ff">${lab}<input id="${id}" type="${['email', 'tel', 'number', 'url', 'date'].includes(fl.type) ? fl.type : 'text'}" ${d} ${ph}${req}></div>`;
}

/* Footer extras fed by Settings → Launch setup: social links, business address and email. Nothing renders if none are set. */
const SOC_NAMES = { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', youtube: 'YouTube', x: 'X', linkedin: 'LinkedIn', pinterest: 'Pinterest', reddit: 'Reddit' };
const safeUrl = u => /^https?:\/\//i.test(u || '') ? u : '';
export function footContact(c) {
  const st = c.settings || {}, soc = st.social || {}, b = st.business || {};
  const links = Object.keys(SOC_NAMES).filter(k => safeUrl(soc[k]?.url)).map(k => `<a href="${esc(safeUrl(soc[k].url))}" target="_blank" rel="noopener">${SOC_NAMES[k]}</a>`).join('');
  const info = [b.address, b.email, b.phone].filter(Boolean).map(esc).join(' · ');
  return (links ? `<div class="fs">${links}</div>` : '') + (info ? `<p class="fi">${info}</p>` : '');
}
export const DEFAULT_FORM = { id: 'default', name: 'Quick form', submit: 'Get Started', success: "Thanks — you're in! Check your inbox.", redirect: '', consent: '', fields: [{ id: 'name', label: 'Full name', type: 'text', req: true, map: 'name' }, { id: 'email', label: 'Email', type: 'email', req: true, map: 'email' }] };
export function formHtml(f, c, button) {
  const r = f.redirect ? href(c, f.redirect) : '';
  return `<form class="fm" data-form="${esc(f.id)}" data-redirect="${r}">${f.fields.map(fieldHtml).join('')}<button class="bt pri lg full" type="submit">${esc(button || f.submit || 'Submit')}</button>${f.consent ? `<small class="note">${esc(f.consent)}</small>` : ''}<small class="note">We respect your privacy. No spam, ever.</small></form><div class="fok hid">${esc(f.success)}</div>`;
}
const TXT = (k, l, extra = {}) => ({ k, l, t: 'text', ...extra });
const AREA = (k, l, extra = {}) => ({ k, l, t: 'area', ...extra });

/* ---------- block library ---------- */
export const BLOCKS = {
  nav: {
    name: 'Navigation', cat: 'Top', icon: 'menu', desc: 'Logo, links and a button', bare: true,
    def: { brand: '', links: [{ label: 'How it works', href: '#how' }, { label: 'Results', href: '#proof' }, { label: 'FAQ', href: '#faq' }], cta: 'Get Started', href: '#form', sticky: true },
    fields: [TXT('brand', 'Brand text (blank = brand name)'), { k: 'links', l: 'Links', t: 'list', f: [TXT('label', 'Label'), TXT('href', 'Link')], add: { label: 'Link', href: '#' }, label: 'label' }, TXT('cta', 'Button label'), TXT('href', 'Button link', { hint: '#form scrolls to the form · @next goes to the next funnel step' }), { k: 'sticky', l: 'Stick to top', t: 'bool' }],
    render: (p, c, b) => `<header class="nav ${p.sticky ? 'stk' : ''}" data-b="${b.id}"><div class="wrap nv"><a class="logo-t" href="#">${c.brand.logo ? `<img src="${esc(c.brand.logo)}" alt="">` : ''}<span${F(c, 'brand')}>${esc(p.brand || c.brand.name || 'Your Brand')}</span></a><nav class="nv-l">${(p.links || []).map(l => `<a href="${href(c, l.href)}">${esc(l.label)}</a>`).join('')}</nav>${p.cta ? btn(c, p.href, p.cta, 'cta', 'pri sm') : ''}</div></header>`,
  },
  hero: {
    name: 'Hero', cat: 'Top', icon: 'rocket', desc: 'Headline, subtext and call-to-action',
    def: { eyebrow: 'FOR AMBITIOUS FOUNDERS', title: 'Get the result you want, *without the guesswork*', sub: 'A clear, proven path from where you are now to where you want to be — in plain language, step by step.', cta: 'Get Started Free', href: '#form', cta2: '', href2: '#how', note: 'No credit card required · Takes 60 seconds', image: '', layout: 'center', bg: 'default', pad: 'l' },
    fields: [TXT('eyebrow', 'Eyebrow'), AREA('title', 'Headline', { ai: 'headline', hint: 'Wrap words in *stars* to highlight them' }), AREA('sub', 'Subheadline', { ai: 'subheadline' }), TXT('cta', 'Button label'), TXT('href', 'Button link'), TXT('cta2', 'Second button (optional)'), TXT('href2', 'Second button link'), TXT('note', 'Microcopy under button'), { k: 'layout', l: 'Layout', t: 'select', o: [['center', 'Centered'], ['split', 'Text + image']] }, { k: 'image', l: 'Image', t: 'img' }],
    render: (p, c, b) => { const sp = p.layout === 'split'; return sec(b, `<div class="hero ${sp ? 'hs' : ''}"><div class="hero-t">${p.eyebrow ? `<span class="eyebrow"${F(c, 'eyebrow')}>${esc(p.eyebrow)}</span>` : ''}<h1${F(c, 'title')}>${hl(c, p.title)}</h1><p class="lead pl"${F(c, 'sub')}>${esc(p.sub)}</p><div class="btns">${btn(c, p.href, p.cta, 'cta', 'pri lg')}${p.cta2 ? btn(c, p.href2, p.cta2, 'cta2', 'ghost lg') : ''}</div>${p.note ? `<small class="note"${F(c, 'note')}>${esc(p.note)}</small>` : ''}</div>${p.image ? `<div class="hero-i"><img src="${esc(p.image)}" alt=""></div>` : sp ? '<div class="hero-i ph"></div>' : ''}</div>`, sp ? 'al-left' : ''); },
  },
  vsl: {
    name: 'Video (VSL)', cat: 'Top', icon: 'video', desc: 'Video sales letter with delayed button',
    def: { eyebrow: 'WATCH THIS SHORT VIDEO', title: 'Here’s exactly how it works', sub: '', video: '', delay: 0, cta: 'Book Your Free Call', href: '#form', note: '', bg: 'default', pad: 'l' },
    fields: [TXT('eyebrow', 'Eyebrow'), AREA('title', 'Headline'), AREA('sub', 'Subheadline'), TXT('video', 'Video URL', { hint: 'YouTube, Vimeo, Loom, Wistia or direct .mp4 link' }), { k: 'delay', l: 'Reveal button after (seconds, 0 = immediately)', t: 'num' }, TXT('cta', 'Button label'), TXT('href', 'Button link'), TXT('note', 'Microcopy')],
    render: (p, c, b) => { const d = num(p.delay); return sec(b, `<div class="vsl">${head(c, p, 'h1')}<div class="vid">${embed(p.video) || '<div class="vid-ph"><span>▶</span><small>Paste your video link in the editor</small></div>'}</div><div class="vsl-reveal ${c.edit || !d ? '' : 'hid'}" data-delay="${d}"><div class="btns">${btn(c, p.href, p.cta, 'cta', 'pri lg')}</div>${p.note ? `<small class="note"${F(c, 'note')}>${esc(p.note)}</small>` : ''}</div></div>`); },
  },
  logos: {
    name: 'As Seen On', cat: 'Trust', icon: 'award', desc: 'Logo / press strip', def: { title: 'Trusted by teams and creators at', items: [{ name: 'Acme' }, { name: 'Globex' }, { name: 'Initech' }, { name: 'Umbrella' }, { name: 'Hooli' }], bg: 'alt', pad: 's' },
    fields: [TXT('title', 'Label'), { k: 'items', l: 'Names', t: 'list', f: [TXT('name', 'Name')], add: { name: 'Brand' }, label: 'name' }],
    render: (p, c, b) => sec(b, `<p class="up"${F(c, 'title')}>${esc(p.title)}</p><div class="logos">${(p.items || []).map((i, n) => `<span${F(c, `items.${n}.name`)}>${esc(i.name)}</span>`).join('')}</div>`),
  },
  features: {
    name: 'Features Grid', cat: 'Content', icon: 'grid', desc: 'Icon cards in 2–4 columns',
    def: { eyebrow: 'WHAT YOU GET', title: 'Everything you need to win', sub: '', cols: '3', items: [{ icon: 'zap', title: 'Fast results', text: 'Get moving in days, not months, with a clear plan.' }, { icon: 'target', title: 'Built for you', text: 'Tailored to your goals instead of one-size-fits-all.' }, { icon: 'shield', title: 'Zero risk', text: 'Backed by a clear guarantee so you can start with confidence.' }], bg: 'default', pad: 'm', anchor: 'how' },
    fields: [TXT('eyebrow', 'Eyebrow'), AREA('title', 'Title'), AREA('sub', 'Subtitle'), { k: 'cols', l: 'Columns', t: 'select', o: ['2', '3', '4'] }, { k: 'items', l: 'Cards', t: 'list', f: [TXT('icon', 'Emoji / icon'), TXT('title', 'Title'), AREA('text', 'Text')], add: { icon: 'sparkles', title: 'New feature', text: 'Describe it.' }, label: 'title' }],
    render: (p, c, b) => sec(b, `${head(c, p)}<div class="grid c${p.cols || 3}">${(p.items || []).map((i, n) => `<div class="card"><div class="ico"${F(c, `items.${n}.icon`)}>${icoHtml(i.icon)}</div><h3${F(c, `items.${n}.title`)}>${esc(i.title)}</h3><p class="pl"${F(c, `items.${n}.text`)}>${esc(i.text)}</p></div>`).join('')}</div>`),
  },
  steps: {
    name: 'Steps', cat: 'Content', icon: 'list', desc: 'Numbered how-it-works', def: { eyebrow: 'HOW IT WORKS', title: 'Three simple steps', sub: '', items: [{ title: 'Tell us about you', text: 'Answer a few quick questions so we can tailor everything.' }, { title: 'Get your plan', text: 'We map out the exact steps to reach your goal.' }, { title: 'Take action', text: 'Follow the plan with support whenever you need it.' }], bg: 'alt', pad: 'm' },
    fields: [TXT('eyebrow', 'Eyebrow'), AREA('title', 'Title'), AREA('sub', 'Subtitle'), { k: 'items', l: 'Steps', t: 'list', f: [TXT('title', 'Title'), AREA('text', 'Text')], add: { title: 'New step', text: 'Describe it.' }, label: 'title' }],
    render: (p, c, b) => sec(b, `${head(c, p)}<div class="grid c${Math.min(4, (p.items || []).length || 3)}">${(p.items || []).map((i, n) => `<div class="step"><span class="num">${n + 1}</span><h3${F(c, `items.${n}.title`)}>${esc(i.title)}</h3><p class="pl"${F(c, `items.${n}.text`)}>${esc(i.text)}</p></div>`).join('')}</div>`),
  },
  benefits: {
    name: 'Benefit List', cat: 'Content', icon: 'check', desc: 'Checklist of outcomes', def: { eyebrow: '', title: 'What you’ll walk away with', sub: '', items: [{ text: 'A clear, step-by-step roadmap' }, { text: 'Templates and tools you can use today' }, { text: 'Support when you get stuck' }, { text: 'Confidence that you’re doing it right' }], bg: 'default', pad: 'm' },
    fields: [TXT('eyebrow', 'Eyebrow'), AREA('title', 'Title'), AREA('sub', 'Subtitle'), { k: 'items', l: 'Benefits', t: 'list', f: [TXT('text', 'Benefit')], add: { text: 'New benefit' }, label: 'text' }],
    render: (p, c, b) => sec(b, `${head(c, p)}<ul class="chk">${(p.items || []).map((i, n) => `<li><span class="ck">✓</span><span${F(c, `items.${n}.text`)}>${esc(i.text)}</span></li>`).join('')}</ul>`),
  },
  split: {
    name: 'Image + Text', cat: 'Content', icon: 'layout', desc: 'Side-by-side story section', def: { eyebrow: 'OUR STORY', title: 'Why we built this', text: 'Tell your story here. Share the problem you lived through, what you discovered, and why you are the right guide.', bullets: '', cta: '', href: '#form', image: '', flip: false, bg: 'default', pad: 'm' },
    fields: [TXT('eyebrow', 'Eyebrow'), AREA('title', 'Title'), AREA('text', 'Text', { ai: 'story' }), AREA('bullets', 'Bullets (one per line)'), TXT('cta', 'Button label (optional)'), TXT('href', 'Button link'), { k: 'image', l: 'Image', t: 'img' }, { k: 'flip', l: 'Image on left', t: 'bool' }],
    render: (p, c, b) => sec(b, `<div class="two ${p.flip ? 'flip' : ''}"><div class="al-left">${head(c, { eyebrow: p.eyebrow, title: p.title })}<p class="pl lead"${F(c, 'text')}>${esc(p.text)}</p>${lines(p.bullets).length ? `<ul class="chk">${lines(p.bullets).map(x => `<li><span class="ck">✓</span><span>${esc(x)}</span></li>`).join('')}</ul>` : ''}${p.cta ? `<div class="btns">${btn(c, p.href, p.cta, 'cta')}</div>` : ''}</div><div>${p.image ? `<img class="rimg" src="${esc(p.image)}" alt="">` : '<div class="rimg ph"></div>'}</div></div>`, 'al-left'),
  },
  about: {
    name: 'Meet the Founder', cat: 'Trust', icon: 'user', desc: 'Photo, bio and credentials', def: { eyebrow: 'YOUR GUIDE', title: 'Hi, I’m [Your Name]', text: 'Share your credentials, your story, and why you care about helping people get this result.', stats: '10+ years experience\n500+ people helped\nFeatured in…', image: '', bg: 'alt', pad: 'm' },
    fields: [TXT('eyebrow', 'Eyebrow'), TXT('title', 'Title'), AREA('text', 'Bio', { ai: 'story' }), AREA('stats', 'Credential chips (one per line)'), { k: 'image', l: 'Photo', t: 'img' }],
    render: (p, c, b) => sec(b, `<div class="two"><div>${p.image ? `<img class="rimg" src="${esc(p.image)}" alt="">` : '<div class="rimg ph"></div>'}</div><div class="al-left">${head(c, { eyebrow: p.eyebrow, title: p.title })}<p class="pl lead"${F(c, 'text')}>${esc(p.text)}</p><div class="chips">${lines(p.stats).map(x => `<span>${esc(x)}</span>`).join('')}</div></div></div>`, 'al-left'),
  },
  stats: {
    name: 'Stats', cat: 'Trust', icon: 'chart', desc: 'Big numbers that build credibility', def: { items: [{ value: '1,200+', label: 'Customers served' }, { value: '4.9/5', label: 'Average rating' }, { value: '30 days', label: 'Typical time to first result' }], bg: 'brand', pad: 's' },
    fields: [{ k: 'items', l: 'Stats', t: 'list', f: [TXT('value', 'Value'), TXT('label', 'Label')], add: { value: '100%', label: 'Label' }, label: 'value' }],
    render: (p, c, b) => sec(b, `<div class="grid c${Math.min(4, (p.items || []).length || 3)} stats">${(p.items || []).map((i, n) => `<div><b${F(c, `items.${n}.value`)}>${esc(i.value)}</b><span${F(c, `items.${n}.label`)}>${esc(i.label)}</span></div>`).join('')}</div>`),
  },
  testimonials: {
    name: 'Testimonials', cat: 'Trust', icon: 'star', desc: 'Social proof cards', def: { eyebrow: 'RESULTS', title: 'What customers are saying', sub: '', items: [{ quote: 'Replace this with a real customer quote describing the specific result they got and how it felt.', name: 'Customer Name', role: 'Role / Location' }, { quote: 'Real, specific testimonials convert far better than generic praise. Add a name and photo if you can.', name: 'Customer Name', role: 'Role / Location' }, { quote: 'Include numbers and timeframes when you have them — specifics build trust.', name: 'Customer Name', role: 'Role / Location' }], bg: 'default', pad: 'm', anchor: 'proof' },
    fields: [TXT('eyebrow', 'Eyebrow'), AREA('title', 'Title'), { k: 'items', l: 'Testimonials', t: 'list', f: [AREA('quote', 'Quote'), TXT('name', 'Name'), TXT('role', 'Role / detail'), { k: 'img', l: 'Photo', t: 'img' }], add: { quote: 'Quote…', name: 'Name', role: 'Role' }, label: 'name' }],
    render: (p, c, b) => sec(b, `${head(c, p)}<div class="grid c${Math.min(3, (p.items || []).length || 3)}">${(p.items || []).map((i, n) => `<figure class="card tst"><div class="stars">★★★★★</div><blockquote class="pl"${F(c, `items.${n}.quote`)}>“${esc(i.quote)}”</blockquote><figcaption>${i.img ? `<img src="${esc(i.img)}" alt="">` : `<span class="av">${esc((i.name || '?')[0])}</span>`}<div><b${F(c, `items.${n}.name`)}>${esc(i.name)}</b><small${F(c, `items.${n}.role`)}>${esc(i.role)}</small></div></figcaption></figure>`).join('')}</div>`),
  },
  guarantee: {
    name: 'Guarantee', cat: 'Trust', icon: 'shield', desc: 'Risk-reversal badge', def: { title: '30-Day Money-Back Guarantee', text: 'Try it for 30 days. If you follow the process and don’t see value, email us and we’ll refund you — no hoops, no hard feelings.', badge: '30', bg: 'alt', pad: 'm' },
    fields: [TXT('title', 'Title'), AREA('text', 'Text'), TXT('badge', 'Badge text')],
    render: (p, c, b) => sec(b, `<div class="guar"><div class="seal"><b${F(c, 'badge')}>${esc(p.badge)}</b><small>DAY</small></div><div class="al-left"><h2 class="st"${F(c, 'title')}>${esc(p.title)}</h2><p class="lead pl"${F(c, 'text')}>${esc(p.text)}</p></div></div>`),
  },
  comparison: {
    name: 'Us vs Them', cat: 'Content', icon: 'layers', desc: 'Comparison table', def: { title: 'Why this is different', left: 'The usual way', right: 'Our way', items: [{ label: 'Support', l: 'You’re on your own', r: 'Hands-on help' }, { label: 'Clarity', l: 'Confusing and scattered', r: 'One clear path' }, { label: 'Speed', l: 'Months of trial and error', r: 'Days to first result' }], bg: 'default', pad: 'm' },
    fields: [AREA('title', 'Title'), TXT('left', 'Left column title'), TXT('right', 'Right column title'), { k: 'items', l: 'Rows', t: 'list', f: [TXT('label', 'Row label'), TXT('l', 'Left'), TXT('r', 'Right')], add: { label: 'Row', l: '✗', r: '✓' }, label: 'label' }],
    render: (p, c, b) => sec(b, `${head(c, p)}<div class="cmp"><div class="cr h"><span></span><span${F(c, 'left')}>${esc(p.left)}</span><span class="us"${F(c, 'right')}>${esc(p.right)}</span></div>${(p.items || []).map((i, n) => `<div class="cr"><b${F(c, `items.${n}.label`)}>${esc(i.label)}</b><span${F(c, `items.${n}.l`)}>${esc(i.l)}</span><span class="us"${F(c, `items.${n}.r`)}>${esc(i.r)}</span></div>`).join('')}</div>`),
  },
  pricing: {
    name: 'Pricing / Offer', cat: 'Convert', icon: 'dollar', desc: 'Plans or offer stack with buy button', def: { eyebrow: 'THE OFFER', title: 'Choose your plan', sub: '', plans: [{ name: 'Starter', price: '$97', period: 'one-time', badge: '', features: 'Core training\nTemplates\nCommunity access', cta: 'Get Started', href: '#', hl: false }, { name: 'Pro', price: '$297', period: 'one-time', badge: 'Most popular', features: 'Everything in Starter\nLive coaching calls\nPrivate support\nBonus toolkit', cta: 'Join Pro', href: '#', hl: true }], bg: 'alt', pad: 'm', anchor: 'pricing' },
    fields: [TXT('eyebrow', 'Eyebrow'), AREA('title', 'Title'), AREA('sub', 'Subtitle'), { k: 'plans', l: 'Plans', t: 'list', f: [TXT('name', 'Name'), TXT('price', 'Price'), TXT('period', 'Billing note'), TXT('badge', 'Badge'), AREA('features', 'Features (one per line)'), TXT('cta', 'Button label'), TXT('href', 'Checkout link', { hint: 'Paste a Stripe / PayPal / Whop payment link' }), { k: 'hl', l: 'Highlight', t: 'bool' }], add: { name: 'Plan', price: '$0', period: '', badge: '', features: 'Feature', cta: 'Buy', href: '#', hl: false }, label: 'name' }],
    render: (p, c, b) => sec(b, `${head(c, p)}<div class="grid c${Math.min(3, (p.plans || []).length || 2)} plans">${(p.plans || []).map((pl, n) => `<div class="card plan ${pl.hl ? 'hl' : ''}">${pl.badge ? `<span class="pbadge"${F(c, `plans.${n}.badge`)}>${esc(pl.badge)}</span>` : ''}<h3${F(c, `plans.${n}.name`)}>${esc(pl.name)}</h3><div class="price"><b${F(c, `plans.${n}.price`)}>${esc(pl.price)}</b><small${F(c, `plans.${n}.period`)}>${esc(pl.period)}</small></div><ul class="chk">${lines(pl.features).map(x => `<li><span class="ck">✓</span><span>${esc(x)}</span></li>`).join('')}</ul>${btn(c, pl.href, pl.cta, `plans.${n}.cta`, pl.hl ? 'pri lg full' : 'ghost lg full')}</div>`).join('')}</div>`),
  },
  faq: {
    name: 'FAQ', cat: 'Content', icon: 'info', desc: 'Handle objections', def: { eyebrow: 'FAQ', title: 'Questions, answered', items: [{ q: 'How does it work?', a: 'Explain the process in two or three sentences.' }, { q: 'How long until I see results?', a: 'Be honest and specific about timelines — and note that results vary.' }, { q: 'What if it’s not for me?', a: 'Describe your guarantee or how people can get help.' }], bg: 'default', pad: 'm', anchor: 'faq' },
    fields: [TXT('eyebrow', 'Eyebrow'), AREA('title', 'Title'), { k: 'items', l: 'Questions', t: 'list', f: [TXT('q', 'Question'), AREA('a', 'Answer')], add: { q: 'New question?', a: 'Answer.' }, label: 'q' }],
    render: (p, c, b) => sec(b, `${head(c, p)}<div class="faq">${(p.items || []).map((i, n) => `<details${c.edit ? ' open' : ''}><summary${F(c, `items.${n}.q`)}>${esc(i.q)}</summary><p class="pl"${F(c, `items.${n}.a`)}>${esc(i.a)}</p></details>`).join('')}</div>`),
  },
  cta: {
    name: 'Call to Action', cat: 'Convert', icon: 'zap', desc: 'Closing banner with button', def: { title: 'Ready to get started?', sub: 'Take the first step today — it only takes a minute.', cta: 'Get Started Now', href: '#form', note: '', bg: 'grad', pad: 'l' },
    fields: [AREA('title', 'Headline'), AREA('sub', 'Subtext'), TXT('cta', 'Button label'), TXT('href', 'Button link'), TXT('note', 'Microcopy')],
    render: (p, c, b) => sec(b, `<h2 class="st big"${F(c, 'title')}>${hl(c, p.title)}</h2><p class="lead pl"${F(c, 'sub')}>${esc(p.sub)}</p><div class="btns">${btn(c, p.href, p.cta, 'cta', 'pri lg')}</div>${p.note ? `<small class="note"${F(c, 'note')}>${esc(p.note)}</small>` : ''}`),
  },
  form: {
    name: 'Form', cat: 'Convert', icon: 'form', desc: 'Lead capture or application', def: { eyebrow: '', title: 'Get instant access', sub: 'Enter your details below and we’ll send it right over.', formId: '', button: '', bg: 'alt', pad: 'l', anchor: 'form' },
    fields: [TXT('eyebrow', 'Eyebrow'), AREA('title', 'Title'), AREA('sub', 'Subtitle'), { k: 'formId', l: 'Form to show', t: 'forms' }, TXT('button', 'Button label (blank = form default)')],
    render: (p, c, b) => { const f = c.forms.find(x => x.id === p.formId) || c.forms[0] || DEFAULT_FORM; return sec(b, `<div class="fcard">${head(c, p)}${formHtml(f, c, p.button)}</div>`); },
  },
  countdown: {
    name: 'Countdown', cat: 'Convert', icon: 'clock', desc: 'Evergreen or fixed-date timer', def: { title: 'This offer ends in', mode: 'evergreen', minutes: 60, end: '', bg: 'dark', pad: 's' },
    fields: [TXT('title', 'Label'), { k: 'mode', l: 'Mode', t: 'select', o: [['evergreen', 'Evergreen (resets per visitor)'], ['fixed', 'Fixed end date']] }, { k: 'minutes', l: 'Evergreen minutes', t: 'num' }, { k: 'end', l: 'Fixed end (YYYY-MM-DD HH:MM)', t: 'text' }],
    render: (p, c, b) => sec(b, `<p class="up"${F(c, 'title')}>${esc(p.title)}</p><div class="cd" data-cd data-mode="${esc(p.mode)}" data-min="${num(p.minutes) || 60}" data-end="${esc(p.end)}"><div><b>00</b><small>days</small></div><div><b>00</b><small>hrs</small></div><div><b>00</b><small>min</small></div><div><b>00</b><small>sec</small></div></div>`),
  },
  booking: {
    name: 'Booking Calendar', cat: 'Convert', icon: 'calendar', desc: 'Embed Calendly / Cal.com / etc.', def: { eyebrow: 'NEXT STEP', title: 'Pick a time that works for you', sub: '', url: '', height: 700, bg: 'default', pad: 'm', anchor: 'book' },
    fields: [TXT('eyebrow', 'Eyebrow'), AREA('title', 'Title'), AREA('sub', 'Subtitle'), TXT('url', 'Booking link', { hint: 'Calendly, Cal.com, SavvyCal, TidyCal, Google Calendar scheduling…' }), { k: 'height', l: 'Height (px)', t: 'num' }],
    render: (p, c, b) => sec(b, `${head(c, p)}${/^https:\/\//.test(p.url || '') ? `<iframe class="bk" src="${esc(p.url)}" style="height:${num(p.height) || 700}px" loading="lazy"></iframe>` : '<div class="card tc"><p class="lead">Add your Calendly or Cal.com link in the editor to show your calendar here.</p></div>'}`),
  },
  text: {
    name: 'Text', cat: 'Content', icon: 'type', desc: 'Headline and paragraphs', def: { title: 'A short headline', text: 'Write anything here. Separate paragraphs with a blank line.', bg: 'default', pad: 'm', align: 'left' },
    fields: [AREA('title', 'Headline'), AREA('text', 'Text', { ai: 'paragraph' }), { k: 'align', l: 'Alignment', t: 'select', o: ['left', 'center'] }],
    render: (p, c, b) => sec(b, `<div class="prose">${p.title ? `<h2 class="st"${F(c, 'title')}>${esc(p.title)}</h2>` : ''}<p class="pl lead"${F(c, 'text')}>${esc(p.text)}</p></div>`),
  },
  image: {
    name: 'Image', cat: 'Content', icon: 'image', desc: 'Single image with caption', def: { src: '', caption: '', width: 'wide', bg: 'default', pad: 's' },
    fields: [{ k: 'src', l: 'Image', t: 'img' }, TXT('caption', 'Caption'), { k: 'width', l: 'Width', t: 'select', o: [['narrow', 'Narrow'], ['wide', 'Wide'], ['full', 'Full']] }],
    render: (p, c, b) => sec(b, p.src ? `<figure class="fig ${p.width}"><img src="${esc(p.src)}" alt="${esc(p.caption)}">${p.caption ? `<figcaption${F(c, 'caption')}>${esc(p.caption)}</figcaption>` : ''}</figure>` : '<div class="rimg ph"></div>'),
  },
  embed: {
    name: 'Custom Code', cat: 'Utility', icon: 'code', desc: 'Paste HTML / widget embed code', def: { code: '<!-- paste embed code here -->', bg: 'default', pad: 's' },
    fields: [AREA('code', 'HTML / embed code', { rows: 8 })],
    render: (p, c, b) => sec(b, c.edit ? `<div class="card tc mut"><b>Custom code block</b><br><small>${esc((p.code || '').slice(0, 90))}…</small><br><small>Runs on the live/exported page.</small></div>` : (p.code || '')),
  },
  spacer: {
    name: 'Spacer / Divider', cat: 'Utility', icon: 'more', desc: 'Add breathing room', def: { height: 40, line: false, bg: 'default', pad: 's' },
    fields: [{ k: 'height', l: 'Height (px)', t: 'num' }, { k: 'line', l: 'Show divider line', t: 'bool' }],
    render: (p, c, b) => `<div class="blk bg-${p.bg || 'default'}" data-b="${b.id}" style="height:${num(p.height) || 40}px;display:flex;align-items:center"><div class="wrap" style="width:100%">${p.line ? '<hr class="hrl">' : ''}</div></div>`,
  },
  footer: {
    name: 'Footer', cat: 'Utility', icon: 'flag', desc: 'Links, disclaimer & copyright', bare: true, def: { links: [{ label: 'Privacy Policy', href: '#' }, { label: 'Terms', href: '#' }, { label: 'Contact', href: '#' }], disclaimer: '', copy: '', bg: 'dark' },
    fields: [{ k: 'links', l: 'Links', t: 'list', f: [TXT('label', 'Label'), TXT('href', 'Link')], add: { label: 'Link', href: '#' }, label: 'label' }, AREA('disclaimer', 'Disclaimer / risk disclosure', { rows: 6, hint: 'Required for finance, health and income-related offers.' }), TXT('copy', 'Copyright line (blank = auto)')],
    render: (p, c, b) => `<footer class="foot" data-b="${b.id}"><div class="wrap"><div class="fl">${(p.links || []).map(l => `<a href="${href(c, l.href)}">${esc(l.label)}</a>`).join('')}</div>${footContact(c)}${(p.disclaimer || c.settings.disclaimer) ? `<p class="disc pl"${F(c, 'disclaimer')}>${esc(p.disclaimer || c.settings.disclaimer)}</p>` : ''}<p class="cp">${esc(p.copy || `© ${new Date().getFullYear()} ${c.brand.name || 'Your Brand'}. All rights reserved.`)}</p></div></footer>`,
  },
};
export const BLOCK_CATS = ['Top', 'Trust', 'Content', 'Convert', 'Utility'];
export const newBlock = (type, over = {}) => ({ id: uid('b'), type, p: { ...JSON.parse(JSON.stringify(BLOCKS[type].def)), ...over } });
/* Alt text: a value saved on the block (b.alts[n]) wins; images with no alt stay decorative (alt="") until the SEO tool fills them. */
function withAlt(html, b) {
  if (!b.alts || !b.alts.some(Boolean)) return html; let n = 0;
  return html.replace(/<img\b([^>]*?)>/g, (m, a) => { const i = n++, v = b.alts[i]; if (!v) return m; return /\balt="[^"]*"/.test(a) ? m.replace(/\balt="[^"]*"/, `alt="${esc(v)}"`) : `<img${a} alt="${esc(v)}">`; });
}
export function renderBlock(b, c) {
  const d = BLOCKS[b.type]; if (!d) return '';
  try { return withAlt(d.render(b.p, c, b), b); } catch (e) { return `<section class="blk" data-b="${b.id}"><div class="wrap"><div class="card">Block error: ${esc(e.message)}</div></div></section>`; }
}
export const H = { F, btn, hl, lines, sec, head, TXT, AREA, icoHtml };
