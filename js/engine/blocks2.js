import { BLOCKS, BLOCK_CATS, H, DEFAULT_FORM, formHtml } from './blocks.js';
import { esc, num } from '../core/util.js';
const { F, btn, hl, lines, sec, head, TXT, AREA, icoHtml } = H;
const IMG = (k, l) => ({ k, l, t: 'img' });
const img = (src, cls = '') => src ? `<img class="${cls}" src="${esc(src)}" alt="" loading="lazy">` : `<div class="ph ${cls}"></div>`;
const stars = n => '★★★★★'.slice(0, Math.max(1, Math.min(5, num(n) || 5)));
const BG = { k: 'bg', l: 'Background', t: 'select', o: [['default', 'Plain'], ['alt', 'Soft'], ['dark', 'Dark'], ['brand', 'Brand color'], ['grad', 'Gradient']] };
const SPC = { k: 'pad', l: 'Spacing', t: 'select', o: [['s', 'Small'], ['m', 'Medium'], ['l', 'Large']] };
if (!BLOCK_CATS.includes('Premium')) BLOCK_CATS.push('Premium', 'Local');
const frm = (c, p) => c.forms.find(x => x.id === p.formId) || c.forms[0] || DEFAULT_FORM;

const NEW = {
  announce: {
    name: 'Announcement bar', cat: 'Top', icon: 'megaphone', desc: 'Thin bar above the page: offer, deadline or notice', bare: true,
    def: { text: 'Limited spots this month: book your free strategy call', link: 'Reserve yours', href: '#form', bg: 'brand' },
    fields: [TXT('text', 'Message'), TXT('link', 'Link text'), TXT('href', 'Link'), { k: 'bg', l: 'Color', t: 'select', o: [['brand', 'Brand'], ['dark', 'Dark'], ['grad', 'Gradient']] }],
    render: (p, c, b) => `<div class="annc bg-${p.bg || 'brand'}" data-b="${b.id}"><span${F(c, 'text')}>${esc(p.text)}</span>${p.link ? ` <a href="${esc(p.href || '#')}" class="annc-a"><span${F(c, 'link')}>${esc(p.link)}</span> →</a>` : ''}</div>`,
  },
  stickycta: {
    name: 'Sticky mobile button', cat: 'Convert', icon: 'smartphone', desc: 'A button that follows phone visitors as they scroll', bare: true,
    def: { label: 'Book your free call', href: '#form', sub: 'Takes 60 seconds' },
    fields: [TXT('label', 'Button label'), TXT('href', 'Link'), TXT('sub', 'Small text')],
    render: (p, c, b) => `<div class="stk-cta" data-b="${b.id}" data-stk><a class="bt pri lg full" href="${esc(p.href || '#form')}" data-cta><span${F(c, 'label')}>${esc(p.label)}</span></a>${p.sub ? `<small${F(c, 'sub')}>${esc(p.sub)}</small>` : ''}</div>`,
  },
  heroform: {
    name: 'Hero with form', cat: 'Top', icon: 'rocket', desc: 'Headline on the left, lead form on the right. Best for ads and funnels', 
    def: { eyebrow: 'FREE GUIDE', title: 'Get the plan that *turns visitors into customers*', sub: 'Join thousands who use it every week.', bullets: 'Step-by-step, no fluff\nWorks on a small budget\nInstant access', formId: '', button: '', rating: '4.9', ratingText: 'from 200+ reviews', bg: 'alt', pad: 'm', anchor: 'form' },
    fields: [TXT('eyebrow', 'Eyebrow'), AREA('title', 'Headline'), AREA('sub', 'Subheadline'), AREA('bullets', 'Bullets (one per line)'), { k: 'formId', l: 'Form', t: 'forms' }, TXT('button', 'Button label'), TXT('rating', 'Rating (blank to hide)'), TXT('ratingText', 'Rating caption'), BG, SPC],
    render: (p, c, b) => sec(b, `<div class="two"><div class="al-l">${p.eyebrow ? `<span class="eyebrow"${F(c, 'eyebrow')}>${esc(p.eyebrow)}</span>` : ''}<h1${F(c, 'title')}>${hl(c, p.title)}</h1><p class="lead pl"${F(c, 'sub')}>${esc(p.sub)}</p><ul class="chk">${lines(p.bullets).map(x => `<li><span class="ck">✓</span><span>${esc(x)}</span></li>`).join('')}</ul>${p.rating ? `<div class="rate"><b class="st5">★★★★★</b> <b>${esc(p.rating)}</b> <small>${esc(p.ratingText)}</small></div>` : ''}</div><div class="fcard">${formHtml(frm(c, p), c, p.button)}</div></div>`),
  },
  proofbar: {
    name: 'Proof bar', cat: 'Trust', icon: 'star', desc: 'Stars, customer count and press logos in one strip',
    def: { rating: '4.9', count: '1,200+', label: 'happy customers', items: 'As seen in: Forbes\nInc.\nEntrepreneur', bg: 'default', pad: 's' },
    fields: [TXT('rating', 'Star rating'), TXT('count', 'Number'), TXT('label', 'Label'), AREA('items', 'Extra badges (one per line)'), BG, SPC],
    render: (p, c, b) => sec(b, `<div class="pbar"><div><b class="st5">${stars(p.rating)}</b> <b>${esc(p.rating)}</b></div><div><b${F(c, 'count')}>${esc(p.count)}</b> <span${F(c, 'label')}>${esc(p.label)}</span></div>${lines(p.items).map(x => `<div class="mut">${esc(x)}</div>`).join('')}</div>`),
  },
  casestudy: {
    name: 'Case study', cat: 'Trust', icon: 'trophy', desc: 'A real customer story with before and after numbers',
    def: { eyebrow: 'CASE STUDY', title: 'How Maria doubled her bookings in 60 days', story: 'Maria came to us with an empty calendar. We rebuilt her offer, launched a simple funnel and followed up with every lead.', metrics: [{ n: '2x', l: 'More bookings' }, { n: '-38%', l: 'Cost per lead' }, { n: '60 days', l: 'To results' }], quote: 'I finally have a system that works while I sleep.', name: 'Maria Lopez', role: 'Studio owner', photo: '', cta: 'Get results like this', href: '#form', bg: 'alt', pad: 'm' },
    fields: [TXT('eyebrow', 'Eyebrow'), AREA('title', 'Title'), AREA('story', 'Story'), { k: 'metrics', l: 'Results', t: 'list', f: [TXT('n', 'Number'), TXT('l', 'Caption')], add: { n: '0', l: 'Result' }, label: 'n' }, AREA('quote', 'Quote'), TXT('name', 'Name'), TXT('role', 'Role'), IMG('photo', 'Photo'), TXT('cta', 'Button'), TXT('href', 'Link'), BG, SPC],
    render: (p, c, b) => sec(b, `<div class="two"><div class="al-l">${head(c, { eyebrow: p.eyebrow, title: p.title })}<p class="lead pl"${F(c, 'story')}>${esc(p.story)}</p><div class="mgrid">${(p.metrics || []).map((m, n) => `<div class="card"><b class="mn"${F(c, `metrics.${n}.n`)}>${esc(m.n)}</b><small${F(c, `metrics.${n}.l`)}>${esc(m.l)}</small></div>`).join('')}</div>${p.cta ? `<div class="btns">${btn(c, p.href, p.cta, 'cta', 'pri lg')}</div>` : ''}</div><div class="card qcard"><p class="q"${F(c, 'quote')}>“${esc(p.quote)}”</p><div class="qby">${p.photo ? img(p.photo, 'av') : ''}<div><b${F(c, 'name')}>${esc(p.name)}</b><small${F(c, 'role')}>${esc(p.role)}</small></div></div></div></div>`),
  },
  beforeafter: {
    name: 'Before and after', cat: 'Convert', icon: 'repeat', desc: 'Two columns: life without you vs. with you',
    def: { title: 'Stop struggling. Start winning.', beforeT: 'Without a system', afterT: 'With ' + 'our method', before: 'Chasing leads manually\nGuessing what to post\nInconsistent income', after: 'Leads arrive automatically\nA clear weekly plan\nPredictable bookings', bg: 'default', pad: 'm' },
    fields: [AREA('title', 'Title'), TXT('beforeT', 'Left heading'), AREA('before', 'Left list'), TXT('afterT', 'Right heading'), AREA('after', 'Right list'), BG, SPC],
    render: (p, c, b) => sec(b, `${head(c, p)}<div class="grid c2 ba"><div class="card bad"><h3${F(c, 'beforeT')}>${esc(p.beforeT)}</h3><ul class="chk">${lines(p.before).map(x => `<li><span class="ck x">✕</span><span>${esc(x)}</span></li>`).join('')}</ul></div><div class="card good"><h3${F(c, 'afterT')}>${esc(p.afterT)}</h3><ul class="chk">${lines(p.after).map(x => `<li><span class="ck">✓</span><span>${esc(x)}</span></li>`).join('')}</ul></div></div>`),
  },
  timeline: {
    name: 'Process timeline', cat: 'Content', icon: 'list', desc: 'What happens after they say yes, step by step',
    def: { eyebrow: 'HOW IT WORKS', title: 'Your path from today to results', items: [{ when: 'Day 1', t: 'We learn your goals', d: 'A short call to understand what you need.' }, { when: 'Week 1', t: 'We build the plan', d: 'You get a clear scope, timeline and price.' }, { when: 'Week 2-3', t: 'We do the work', d: 'Regular updates, no surprises.' }, { when: 'Week 4', t: 'Launch and optimize', d: 'We go live and improve with real data.' }], bg: 'default', pad: 'm' },
    fields: [TXT('eyebrow', 'Eyebrow'), AREA('title', 'Title'), { k: 'items', l: 'Steps', t: 'list', f: [TXT('when', 'When'), TXT('t', 'Title'), AREA('d', 'Description')], add: { when: 'Step', t: 'New step', d: '' }, label: 't' }, BG, SPC],
    render: (p, c, b) => sec(b, `${head(c, p)}<ol class="tln">${(p.items || []).map((i, n) => `<li><span class="tw"${F(c, `items.${n}.when`)}>${esc(i.when)}</span><h3${F(c, `items.${n}.t`)}>${esc(i.t)}</h3><p${F(c, `items.${n}.d`)}>${esc(i.d)}</p></li>`).join('')}</ol>`),
  },
  team: {
    name: 'Team', cat: 'Trust', icon: 'users', desc: 'People behind the business. Builds trust fast',
    def: { eyebrow: 'MEET THE TEAM', title: 'Real people who care about your result', people: [{ name: 'Alex Morgan', role: 'Founder', bio: 'Ten years helping businesses grow.', photo: '' }, { name: 'Sam Rivera', role: 'Lead strategist', bio: 'Turns ideas into working systems.', photo: '' }], bg: 'default', pad: 'm' },
    fields: [TXT('eyebrow', 'Eyebrow'), AREA('title', 'Title'), { k: 'people', l: 'People', t: 'list', f: [TXT('name', 'Name'), TXT('role', 'Role'), AREA('bio', 'Short bio'), IMG('photo', 'Photo')], add: { name: 'Name', role: 'Role', bio: '', photo: '' }, label: 'name' }, BG, SPC],
    render: (p, c, b) => sec(b, `${head(c, p)}<div class="grid c${Math.min(4, (p.people || []).length || 2)} team">${(p.people || []).map((m, n) => `<div class="card tm">${img(m.photo, 'tm-i')}<h3${F(c, `people.${n}.name`)}>${esc(m.name)}</h3><small class="mut"${F(c, `people.${n}.role`)}>${esc(m.role)}</small><p${F(c, `people.${n}.bio`)}>${esc(m.bio)}</p></div>`).join('')}</div>`),
  },
  gallery: {
    name: 'Gallery / portfolio', cat: 'Content', icon: 'image', desc: 'Photo grid for work samples, products or results',
    def: { eyebrow: 'OUR WORK', title: 'Recent projects', images: [{ src: '', cap: 'Project one' }, { src: '', cap: 'Project two' }, { src: '', cap: 'Project three' }], cols: '3', bg: 'default', pad: 'm' },
    fields: [TXT('eyebrow', 'Eyebrow'), AREA('title', 'Title'), { k: 'images', l: 'Images', t: 'list', f: [IMG('src', 'Image'), TXT('cap', 'Caption')], add: { src: '', cap: '' }, label: 'cap' }, { k: 'cols', l: 'Columns', t: 'select', o: [['2', '2'], ['3', '3'], ['4', '4']] }, BG, SPC],
    render: (p, c, b) => sec(b, `${head(c, p)}<div class="grid c${p.cols || 3} gal">${(p.images || []).map((m, n) => `<figure>${img(m.src)}${m.cap ? `<figcaption${F(c, `images.${n}.cap`)}>${esc(m.cap)}</figcaption>` : ''}</figure>`).join('')}</div>`),
  },
  offerstack: {
    name: 'Offer stack', cat: 'Convert', icon: 'layers', desc: 'Everything included, the total value, and your price',
    def: { eyebrow: 'EVERYTHING YOU GET', title: 'The complete package', items: [{ t: 'Core program', v: '$997' }, { t: 'Done-with-you templates', v: '$297' }, { t: 'Private support', v: '$497' }], totalLabel: 'Total value', total: '$1,791', priceLabel: 'Your price today', price: '$497', note: '30-day money-back guarantee', cta: 'Get instant access', href: '#form', bg: 'alt', pad: 'm' },
    fields: [TXT('eyebrow', 'Eyebrow'), AREA('title', 'Title'), { k: 'items', l: 'Items', t: 'list', f: [TXT('t', 'What'), TXT('v', 'Value')], add: { t: 'Item', v: '$0' }, label: 't' }, TXT('totalLabel', 'Total label'), TXT('total', 'Total value'), TXT('priceLabel', 'Price label'), TXT('price', 'Your price'), TXT('note', 'Note under button'), TXT('cta', 'Button'), TXT('href', 'Checkout link'), BG, SPC],
    render: (p, c, b) => sec(b, `${head(c, p)}<div class="card stack">${(p.items || []).map((i, n) => `<div class="srow"><span${F(c, `items.${n}.t`)}>✓ ${esc(i.t)}</span><b${F(c, `items.${n}.v`)}>${esc(i.v)}</b></div>`).join('')}<div class="srow tot"><span${F(c, 'totalLabel')}>${esc(p.totalLabel)}</span><s${F(c, 'total')}>${esc(p.total)}</s></div><div class="srow pr"><span${F(c, 'priceLabel')}>${esc(p.priceLabel)}</span><b${F(c, 'price')}>${esc(p.price)}</b></div>${btn(c, p.href, p.cta, 'cta', 'pri lg full')}${p.note ? `<small class="note"${F(c, 'note')}>${esc(p.note)}</small>` : ''}</div>`),
  },
  bonus: {
    name: 'Bonuses', cat: 'Convert', icon: 'gift', desc: 'Extra free gifts that raise the value',
    def: { eyebrow: 'FREE BONUSES', title: 'Act today and also get', items: [{ t: 'Quick-start checklist', v: '$97 value', d: 'Do the first win in one afternoon.' }, { t: 'Swipe file', v: '$147 value', d: 'Copy and paste what already works.' }, { t: 'Priority support', v: '$197 value', d: 'Direct answers when you are stuck.' }], bg: 'default', pad: 'm' },
    fields: [TXT('eyebrow', 'Eyebrow'), AREA('title', 'Title'), { k: 'items', l: 'Bonuses', t: 'list', f: [TXT('t', 'Title'), TXT('v', 'Value'), AREA('d', 'Description')], add: { t: 'Bonus', v: '', d: '' }, label: 't' }, BG, SPC],
    render: (p, c, b) => sec(b, `${head(c, p)}<div class="grid c3">${(p.items || []).map((i, n) => `<div class="card bn"><span class="pbadge"${F(c, `items.${n}.v`)}>${esc(i.v)}</span><h3${F(c, `items.${n}.t`)}>${esc(i.t)}</h3><p${F(c, `items.${n}.d`)}>${esc(i.d)}</p></div>`).join('')}</div>`),
  },
  objections: {
    name: 'Is this for you?', cat: 'Convert', icon: 'check', desc: 'Who it is for and who it is not. Filters and builds trust',
    def: { title: 'Is this right for you?', yesT: 'This is for you if', noT: 'This is not for you if', yes: 'You want a clear step-by-step plan\nYou can commit a few hours a week\nYou are ready to act on what you learn', no: 'You want overnight results\nYou will not follow the steps', bg: 'alt', pad: 'm' },
    fields: [AREA('title', 'Title'), TXT('yesT', 'Yes heading'), AREA('yes', 'Yes list'), TXT('noT', 'No heading'), AREA('no', 'No list'), BG, SPC],
    render: (p, c, b) => sec(b, `${head(c, p)}<div class="grid c2 ba"><div class="card good"><h3${F(c, 'yesT')}>${esc(p.yesT)}</h3><ul class="chk">${lines(p.yes).map(x => `<li><span class="ck">✓</span><span>${esc(x)}</span></li>`).join('')}</ul></div><div class="card bad"><h3${F(c, 'noT')}>${esc(p.noT)}</h3><ul class="chk">${lines(p.no).map(x => `<li><span class="ck x">✕</span><span>${esc(x)}</span></li>`).join('')}</ul></div></div>`),
  },
  calculator: {
    name: 'ROI calculator', cat: 'Convert', icon: 'percent', desc: 'Visitors enter their numbers and see what they could gain',
    def: { eyebrow: 'SEE YOUR NUMBERS', title: 'What could this be worth to you?', sub: 'Move the sliders. Results are estimates based on the numbers you enter.', aLabel: 'Leads per month', aMin: 10, aMax: 500, aVal: 50, bLabel: 'Average sale ($)', bMin: 100, bMax: 10000, bVal: 1000, lift: 20, outLabel: 'Extra revenue per month (estimate)', cta: 'Get my plan', href: '#form', bg: 'alt', pad: 'm' },
    fields: [TXT('eyebrow', 'Eyebrow'), AREA('title', 'Title'), AREA('sub', 'Subtitle'), TXT('aLabel', 'First input'), { k: 'aMin', l: 'Min', t: 'num' }, { k: 'aMax', l: 'Max', t: 'num' }, { k: 'aVal', l: 'Start', t: 'num' }, TXT('bLabel', 'Second input'), { k: 'bMin', l: 'Min', t: 'num' }, { k: 'bMax', l: 'Max', t: 'num' }, { k: 'bVal', l: 'Start', t: 'num' }, { k: 'lift', l: 'Typical improvement (%)', t: 'num', hint: 'Use a number you can back up. It is shown as an estimate.' }, TXT('outLabel', 'Result label'), TXT('cta', 'Button'), TXT('href', 'Link'), BG, SPC],
    render: (p, c, b) => sec(b, `${head(c, p)}<div class="card calc" data-calc data-lift="${num(p.lift) || 20}"><label>${esc(p.aLabel)}: <b data-av>${num(p.aVal)}</b><input type="range" data-a min="${num(p.aMin)}" max="${num(p.aMax)}" value="${num(p.aVal)}"></label><label>${esc(p.bLabel)}: <b data-bv>${num(p.bVal)}</b><input type="range" data-b min="${num(p.bMin)}" max="${num(p.bMax)}" value="${num(p.bVal)}"></label><div class="cout"><small>${esc(p.outLabel)}</small><b data-out>$0</b></div>${btn(c, p.href, p.cta, 'cta', 'pri lg full')}</div>`),
  },
  wall: {
    name: 'Testimonial wall', cat: 'Trust', icon: 'message', desc: 'Many short reviews in a masonry grid',
    def: { eyebrow: 'LOVED BY CUSTOMERS', title: 'Real words from real people', items: [{ q: 'Booked more calls in two weeks than the last two months.', n: 'Dana K.', r: '5' }, { q: 'Clear, simple and it works.', n: 'Marcus T.', r: '5' }, { q: 'The follow-up emails alone paid for it.', n: 'Priya S.', r: '5' }, { q: 'Wish I had found this sooner.', n: 'Leo B.', r: '5' }], bg: 'default', pad: 'm' },
    fields: [TXT('eyebrow', 'Eyebrow'), AREA('title', 'Title'), { k: 'items', l: 'Reviews', t: 'list', f: [AREA('q', 'Quote'), TXT('n', 'Name'), TXT('r', 'Stars (1-5)')], add: { q: '', n: 'Name', r: '5' }, label: 'n' }, BG, SPC],
    render: (p, c, b) => sec(b, `${head(c, p)}<div class="wall">${(p.items || []).map((i, n) => `<div class="card w"><b class="st5">${stars(i.r)}</b><p${F(c, `items.${n}.q`)}>${esc(i.q)}</p><small${F(c, `items.${n}.n`)}>${esc(i.n)}</small></div>`).join('')}</div><p class="xs mut" style="margin-top:14px">Use only real reviews from real customers.</p>`),
  },
  carousel: {
    name: 'Testimonial slider', cat: 'Trust', icon: 'chevR', desc: 'Swipe-friendly testimonials, great on phones',
    def: { title: 'What clients say', items: [{ q: 'They made it effortless.', n: 'Jordan P.', role: 'Owner', photo: '' }, { q: 'Our best marketing decision this year.', n: 'Sasha M.', role: 'Director', photo: '' }, { q: 'Fast, friendly and effective.', n: 'Chris D.', role: 'Founder', photo: '' }], bg: 'alt', pad: 'm' },
    fields: [AREA('title', 'Title'), { k: 'items', l: 'Testimonials', t: 'list', f: [AREA('q', 'Quote'), TXT('n', 'Name'), TXT('role', 'Role'), IMG('photo', 'Photo')], add: { q: '', n: 'Name', role: '', photo: '' }, label: 'n' }, BG, SPC],
    render: (p, c, b) => sec(b, `${head(c, p)}<div class="snap">${(p.items || []).map((i, n) => `<div class="card sn"><p class="q"${F(c, `items.${n}.q`)}>“${esc(i.q)}”</p><div class="qby">${i.photo ? img(i.photo, 'av') : ''}<div><b${F(c, `items.${n}.n`)}>${esc(i.n)}</b><small${F(c, `items.${n}.role`)}>${esc(i.role)}</small></div></div></div>`).join('')}</div>`),
  },
  videowall: {
    name: 'Video testimonials', cat: 'Trust', icon: 'video', desc: 'Grid of YouTube or Vimeo testimonial videos',
    def: { eyebrow: 'WATCH', title: 'Hear it from our clients', videos: [{ url: '', cap: 'Client one' }, { url: '', cap: 'Client two' }], bg: 'default', pad: 'm' },
    fields: [TXT('eyebrow', 'Eyebrow'), AREA('title', 'Title'), { k: 'videos', l: 'Videos', t: 'list', f: [TXT('url', 'YouTube / Vimeo link'), TXT('cap', 'Caption')], add: { url: '', cap: '' }, label: 'cap' }, BG, SPC],
    render: (p, c, b) => { return sec(b, `${head(c, p)}<div class="grid c2">${(p.videos || []).map(v => { const m = String(v.url || '').match(/(?:youtu\.be\/|v=|embed\/)([\w-]{11})|vimeo\.com\/(\d+)/), src = m ? (m[1] ? `https://www.youtube-nocookie.com/embed/${m[1]}` : `https://player.vimeo.com/video/${m[2]}`) : ''; return `<div class="card">${src ? `<div class="vid"><iframe src="${src}" loading="lazy" allowfullscreen title="${esc(v.cap || 'Video')}"></iframe></div>` : '<div class="ph vid"></div>'}<small>${esc(v.cap)}</small></div>`; }).join('')}</div>`); },
  },
  services: {
    name: 'Service cards', cat: 'Content', icon: 'briefcase', desc: 'What you offer, with a starting price and a button',
    def: { eyebrow: 'SERVICES', title: 'How we can help', items: [{ t: 'Starter', d: 'Everything to get going.', price: 'From $499', cta: 'Get a quote', href: '#form', icon: 'rocket' }, { t: 'Growth', d: 'For businesses ready to scale.', price: 'From $1,499', cta: 'Get a quote', href: '#form', icon: 'chart' }, { t: 'Full service', d: 'We handle it all for you.', price: 'Custom', cta: 'Talk to us', href: '#form', icon: 'star' }], bg: 'default', pad: 'm' },
    fields: [TXT('eyebrow', 'Eyebrow'), AREA('title', 'Title'), { k: 'items', l: 'Services', t: 'list', f: [TXT('icon', 'Icon name'), TXT('t', 'Name'), AREA('d', 'Description'), TXT('price', 'Price'), TXT('cta', 'Button'), TXT('href', 'Link')], add: { icon: 'star', t: 'Service', d: '', price: '', cta: 'Learn more', href: '#form' }, label: 't' }, BG, SPC],
    render: (p, c, b) => sec(b, `${head(c, p)}<div class="grid c3">${(p.items || []).map((i, n) => `<div class="card svc"><span class="ico">${icoHtml(i.icon)}</span><h3${F(c, `items.${n}.t`)}>${esc(i.t)}</h3><p${F(c, `items.${n}.d`)}>${esc(i.d)}</p><div class="price"><b${F(c, `items.${n}.price`)}>${esc(i.price)}</b></div>${btn(c, i.href, i.cta, `items.${n}.cta`, 'ghost full')}</div>`).join('')}</div>`),
  },
  magnet: {
    name: 'Free download', cat: 'Convert', icon: 'download', desc: 'Image of your guide next to an email form',
    def: { eyebrow: 'FREE DOWNLOAD', title: 'Get the free *checklist*', sub: 'Instant access. We will email it to you.', image: '', bullets: 'What to do first\nMistakes to avoid\nA simple weekly plan', formId: '', button: 'Send it to me', bg: 'alt', pad: 'm', anchor: 'form' },
    fields: [TXT('eyebrow', 'Eyebrow'), AREA('title', 'Title'), AREA('sub', 'Subtitle'), IMG('image', 'Cover image (try the Mockup Studio)'), AREA('bullets', 'Bullets'), { k: 'formId', l: 'Form', t: 'forms' }, TXT('button', 'Button'), BG, SPC],
    render: (p, c, b) => sec(b, `<div class="two flip"><div>${img(p.image, 'mk')}</div><div class="al-l">${head(c, p)}<ul class="chk">${lines(p.bullets).map(x => `<li><span class="ck">✓</span><span>${esc(x)}</span></li>`).join('')}</ul><div class="fcard sm">${formHtml(frm(c, p), c, p.button)}</div></div></div>`),
  },
  product: {
    name: 'Product showcase', cat: 'Convert', icon: 'package', desc: 'Product image, highlights and buy button',
    def: { eyebrow: 'NEW', title: 'Meet your new favorite', sub: 'Designed to make your day easier.', image: '', features: [{ t: 'Fast results', d: 'See a difference quickly.' }, { t: 'Easy to use', d: 'No learning curve.' }, { t: 'Backed by a guarantee', d: '30 days to decide.' }], price: '$49', was: '$79', cta: 'Buy now', href: '#', bg: 'default', pad: 'm', anchor: 'buy' },
    fields: [TXT('eyebrow', 'Eyebrow'), AREA('title', 'Title'), AREA('sub', 'Subtitle'), IMG('image', 'Product image (try the Mockup Studio)'), { k: 'features', l: 'Highlights', t: 'list', f: [TXT('t', 'Title'), TXT('d', 'Detail')], add: { t: 'Highlight', d: '' }, label: 't' }, TXT('price', 'Price'), TXT('was', 'Old price (optional)'), TXT('cta', 'Button'), TXT('href', 'Checkout link'), BG, SPC],
    render: (p, c, b) => sec(b, `<div class="two"><div>${img(p.image, 'mk')}</div><div class="al-l">${head(c, p)}<ul class="chk">${(p.features || []).map((f, n) => `<li><span class="ck">✓</span><span><b${F(c, `features.${n}.t`)}>${esc(f.t)}</b> <span class="mut"${F(c, `features.${n}.d`)}>${esc(f.d)}</span></span></li>`).join('')}</ul><div class="price"><b${F(c, 'price')}>${esc(p.price)}</b>${p.was ? ` <s class="mut">${esc(p.was)}</s>` : ''}</div><div class="btns">${btn(c, p.href, p.cta, 'cta', 'pri lg')}</div></div></div>`),
  },
  contactcard: {
    name: 'Contact & hours', cat: 'Local', icon: 'mapPin', desc: 'Address, phone, email and opening hours for local businesses',
    def: { eyebrow: 'VISIT US', title: 'Find us', address: '123 Main Street, Your City', phone: '(555) 123-4567', email: 'hello@example.com', hours: 'Mon-Fri: 9am-6pm\nSat: 10am-2pm\nSun: Closed', cta: 'Call now', bg: 'default', pad: 'm' },
    fields: [TXT('eyebrow', 'Eyebrow'), AREA('title', 'Title'), TXT('address', 'Address'), TXT('phone', 'Phone'), TXT('email', 'Email'), AREA('hours', 'Hours (one line each)'), TXT('cta', 'Call button label'), BG, SPC],
    render: (p, c, b) => sec(b, `${head(c, p)}<div class="grid c3 cc"><div class="card"><h3>Address</h3><p${F(c, 'address')}>${esc(p.address)}</p><a class="bt ghost sm" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.address || '')}" target="_blank" rel="noopener">Get directions</a></div><div class="card"><h3>Contact</h3><p><a href="tel:${esc(String(p.phone || '').replace(/[^\d+]/g, ''))}"${F(c, 'phone')}>${esc(p.phone)}</a></p><p><a href="mailto:${esc(p.email)}"${F(c, 'email')}>${esc(p.email)}</a></p>${p.cta ? `<a class="bt pri sm" href="tel:${esc(String(p.phone || '').replace(/[^\d+]/g, ''))}">${esc(p.cta)}</a>` : ''}</div><div class="card"><h3>Hours</h3>${lines(p.hours).map(x => `<p>${esc(x)}</p>`).join('')}</div></div>`),
  },
  map: {
    name: 'Map', cat: 'Local', icon: 'mapPin', desc: 'Google map for your address',
    def: { title: '', address: '1600 Amphitheatre Parkway, Mountain View, CA', height: 380, bg: 'default', pad: 's' },
    fields: [AREA('title', 'Title (optional)'), TXT('address', 'Address'), { k: 'height', l: 'Height (px)', t: 'num' }, BG, SPC],
    render: (p, c, b) => sec(b, `${p.title ? head(c, p) : ''}<iframe class="bk" title="Map" loading="lazy" referrerpolicy="no-referrer-when-downgrade" style="height:${num(p.height) || 380}px" src="https://www.google.com/maps?q=${encodeURIComponent(p.address || '')}&output=embed"></iframe>`),
  },
  newsletter: {
    name: 'Email signup strip', cat: 'Convert', icon: 'mail', desc: 'A compact one-line signup',
    def: { title: 'Get weekly tips in your inbox', sub: 'No spam. Unsubscribe anytime.', formId: '', button: 'Subscribe', bg: 'grad', pad: 's' },
    fields: [AREA('title', 'Title'), TXT('sub', 'Small text'), { k: 'formId', l: 'Form', t: 'forms' }, TXT('button', 'Button'), BG, SPC],
    render: (p, c, b) => sec(b, `<div class="nl"><div><h3${F(c, 'title')}>${esc(p.title)}</h3><small${F(c, 'sub')}>${esc(p.sub)}</small></div><div class="fcard nlf">${formHtml(frm(c, p), c, p.button)}</div></div>`),
  },
  exitpopup: {
    name: 'Exit-intent offer', cat: 'Convert', icon: 'zap', desc: 'Shows once when someone is about to leave (or after 30s on phones)',
    def: { title: 'Wait! Before you go', sub: 'Get our free guide and a special first-time offer.', formId: '', button: 'Send it to me', delay: 30, bg: 'default', pad: 's' },
    fields: [AREA('title', 'Title'), AREA('sub', 'Subtitle'), { k: 'formId', l: 'Form', t: 'forms' }, TXT('button', 'Button'), { k: 'delay', l: 'Phone delay (seconds)', t: 'num' }],
    render: (p, c, b) => c.edit ? `<section class="blk pad-s" data-b="${b.id}"><div class="wrap"><div class="card tc"><b>Exit-intent popup</b><p class="mut">It appears to visitors who are about to leave. Hidden here so it does not block editing.</p></div></div></section>` : `<div class="xpop hid" data-xpop data-delay="${num(p.delay) || 30}" data-b="${b.id}"><div class="xbox"><button class="xx" data-xx aria-label="Close">×</button><h3>${esc(p.title)}</h3><p>${esc(p.sub)}</p>${formHtml(frm(c, p), c, p.button)}</div></div>`,
  },
  bookingembed: {
    name: 'PILOT booking page', cat: 'Convert', icon: 'calendar', desc: 'Embeds the booking page you published in Booking Pages',
    def: { eyebrow: 'NEXT STEP', title: 'Pick a time that works for you', sub: '', height: 760, bg: 'default', pad: 'm', anchor: 'book' },
    fields: [TXT('eyebrow', 'Eyebrow'), AREA('title', 'Title'), AREA('sub', 'Subtitle'), { k: 'height', l: 'Height (px)', t: 'num' }, BG, SPC],
    render: (p, c, b) => { const u = c.settings?.bookingUrl || ''; return sec(b, `${head(c, p)}${/^https:\/\//.test(u) ? `<iframe class="bk" src="${esc(u)}" style="height:${num(p.height) || 760}px" loading="lazy" title="Book a time"></iframe>` : '<div class="card tc"><p class="lead">Publish your Booking Page (Sell → Booking Pages) and it shows here automatically.</p></div>'}`); },
  },
};
Object.assign(BLOCKS, NEW);

export const CSS2 = `
.annc{padding:10px 16px;text-align:center;font-size:14px;font-weight:600}.annc-a{text-decoration:underline;margin-left:6px}.annc.bg-brand,.annc.bg-grad{color:var(--on,#fff)}
.stk-cta{position:fixed;left:0;right:0;bottom:0;z-index:40;padding:10px 14px calc(10px + env(safe-area-inset-bottom));background:var(--bg);border-top:1px solid var(--line);box-shadow:0 -10px 30px -18px rgba(0,0,0,.4);transform:translateY(110%);transition:transform .3s;display:none;text-align:center}.stk-cta small{display:block;color:var(--mut);font-size:12px;margin-top:4px}.stk-cta.on{transform:none}@media(max-width:820px){.stk-cta{display:block}body{padding-bottom:0}}
.al-l{text-align:left}.rate{margin-top:14px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}.rate small{color:var(--mut)}.st5{color:#f5a623;letter-spacing:2px}
.pbar{display:flex;flex-wrap:wrap;gap:14px 34px;align-items:center;justify-content:center;font-size:15px}.pbar .mut{font-weight:600;opacity:.8}
.mgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px;margin:20px 0}.mgrid .card{padding:16px;text-align:center}.mn{display:block;font-size:30px;font-weight:800;color:var(--brand)}.mgrid small{color:var(--mut)}
.qcard{padding:28px}.q{font-size:19px;line-height:1.5;font-weight:500}.qby{display:flex;gap:12px;align-items:center;margin-top:16px}.qby small{display:block;color:var(--mut)}.av{width:46px;height:46px;border-radius:50%;object-fit:cover}
.ba{align-items:stretch}.ba .card{text-align:left}.ba .good{border-color:color-mix(in srgb,#22c55e 55%,var(--line))}.ba .bad{border-color:color-mix(in srgb,#ef4444 40%,var(--line))}.ck.x{background:rgba(239,68,68,.14);color:#ef4444}
.tln{list-style:none;margin:36px auto 0;padding:0 0 0 26px;max-width:720px;border-left:2px solid var(--line);text-align:left}.tln li{position:relative;padding:0 0 30px 22px}.tln li::before{content:"";position:absolute;left:-35px;top:6px;width:16px;height:16px;border-radius:50%;background:var(--brand);box-shadow:0 0 0 5px color-mix(in srgb,var(--brand) 20%,transparent)}.tw{display:inline-block;font-size:12.5px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--brand);margin-bottom:4px}.tln p{color:var(--mut);margin-top:4px}
.team .tm{text-align:center;padding:22px}.tm-i{width:110px;height:110px;border-radius:50%;object-fit:cover;margin:0 auto 14px}.ph{background:linear-gradient(135deg,var(--alt),var(--line));min-height:140px;border-radius:var(--r)}.tm-i.ph{min-height:0;width:110px;height:110px;border-radius:50%;margin:0 auto 14px}
.gal{gap:14px}.gal figure{margin:0}.gal img,.gal .ph{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:var(--r)}.gal figcaption{font-size:14px;color:var(--mut);margin-top:8px;text-align:left}
.stack{max-width:560px;margin:34px auto 0;padding:26px;text-align:left}.srow{display:flex;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid var(--line)}.srow.tot{font-weight:700}.srow.tot s{color:var(--mut)}.srow.pr{border:0;font-size:22px;font-weight:800;padding-bottom:18px}.srow.pr b{color:var(--brand)}
.bn{position:relative;text-align:left}.bn .pbadge{position:static;display:inline-block;margin-bottom:10px;transform:none;left:auto;top:auto;right:auto}
.calc{max-width:560px;margin:30px auto 0;padding:26px;text-align:left}.calc label{display:block;margin-bottom:18px;font-weight:600}.calc input[type=range]{width:100%;margin-top:8px;accent-color:var(--brand)}.cout{text-align:center;padding:18px;margin:6px 0 18px;border-radius:var(--r);background:var(--alt)}.cout small{display:block;color:var(--mut)}.cout b{font-size:clamp(30px,8vw,44px);color:var(--brand)}
.wall{columns:3 260px;column-gap:14px;margin-top:30px;text-align:left}.wall .w{break-inside:avoid;margin-bottom:14px;padding:18px}.wall small{color:var(--mut)}
.snap{display:flex;gap:14px;overflow-x:auto;scroll-snap-type:x mandatory;padding:6px 2px 18px;margin-top:26px;-webkit-overflow-scrolling:touch}.snap .sn{flex:0 0 min(86%,380px);scroll-snap-align:center;text-align:left;padding:22px}
.vid{position:relative;aspect-ratio:16/9;border-radius:var(--r);overflow:hidden;margin-bottom:8px}.vid iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.svc{text-align:left}.svc .ico{display:inline-grid;place-items:center;width:46px;height:46px;border-radius:12px;background:color-mix(in srgb,var(--brand) 14%,transparent);color:var(--brand);margin-bottom:12px}.svc .price{margin:14px 0;font-size:22px;font-weight:800}
.mk{width:100%;height:auto;border-radius:var(--r);filter:drop-shadow(0 30px 40px rgba(0,0,0,.25))}.fcard.sm{margin-top:18px;padding:20px}
.cc .card{text-align:left}.cc p{margin:6px 0}.cc .bt{margin-top:10px}
.nl{display:flex;gap:20px;align-items:center;justify-content:space-between;flex-wrap:wrap;text-align:left}.nlf{flex:1 1 320px;max-width:480px;padding:0;background:none;border:0;box-shadow:none}.nlf .fm{display:flex;gap:10px;flex-wrap:wrap}.nlf .fm>*{flex:1 1 160px}.nlf .note{display:none}
.xpop{position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:18px}.xpop.hid{display:none!important}.xbox{position:relative;background:var(--card);color:var(--fg);border-radius:20px;padding:30px 24px 24px;max-width:440px;width:100%;box-shadow:0 40px 80px -20px rgba(0,0,0,.6);text-align:center}.xbox p{color:var(--mut);margin:8px 0 16px}.xx{position:absolute;right:12px;top:8px;background:none;border:0;color:var(--mut);font-size:28px;cursor:pointer;line-height:1}
@media(max-width:820px){.two{text-align:left}.mgrid{grid-template-columns:repeat(3,1fr)}.nl{flex-direction:column;align-items:stretch}}
`;
export const JS2 = `(function(){var s=document.querySelector('[data-stk]');if(s){var h=function(){s.classList.toggle('on',scrollY>500)};addEventListener('scroll',h,{passive:true});h()}
document.querySelectorAll('[data-calc]').forEach(function(w){var a=w.querySelector('[data-a]'),b=w.querySelector('[data-b]'),o=w.querySelector('[data-out]'),l=+w.dataset.lift||0;function u(){w.querySelector('[data-av]').textContent=a.value;w.querySelector('[data-bv]').textContent=(+b.value).toLocaleString();o.textContent='$'+Math.round(a.value*b.value*l/100).toLocaleString()}a.oninput=b.oninput=u;u()});
var x=document.querySelector('[data-xpop]');if(x){var seen=0;try{seen=sessionStorage.getItem('xp')}catch(e){}function show(){if(seen)return;seen=1;try{sessionStorage.setItem('xp','1')}catch(e){}x.classList.remove('hid')}
x.querySelector('[data-xx]').onclick=function(){x.classList.add('hid')};x.onclick=function(e){if(e.target===x)x.classList.add('hid')};document.addEventListener('mouseout',function(e){if(e.clientY<=0&&innerWidth>820)show()});if(innerWidth<=820)setTimeout(show,(+x.dataset.delay||30)*1000)}})();`;
