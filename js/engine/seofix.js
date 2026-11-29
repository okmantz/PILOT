import { renderBlock, newBlock } from './blocks.js';
import { analyze, parseHtml, titleIdeas, metaIdeas, brief, trunc, tokens } from './seo.js';
import { uid } from '../core/util.js';

/* One-click SEO fixes. For every problem the checker finds, this proposes ready-to-use values written from the user's own
   page, offer and brand; applying one writes it straight into the page. Nothing is a vague tip any more. */
const cap = s => String(s || '').replace(/\b\w/g, c => c.toUpperCase());
const strip = s => String(s || '').replace(/\*/g, '').replace(/\s+/g, ' ').trim();
const join = (parts, n) => { let out = ''; for (const p of parts.filter(Boolean)) { const t = out ? out + ' ' + p : p; if (t.length > n) break; out = t; } return out; };
const uniq = a => [...new Set(a.map(x => x.trim()).filter(Boolean))];
const firstOf = (page, types, k) => { for (const b of page.blocks || []) if (types.includes(b.type) && strip(b.p[k])) return b; return null; };

/* images inside a block, in render order: this is the index the alt-text fix writes to */
export function blockImages(html) { const out = []; String(html).replace(/<img\b([^>]*?)>/g, (m, a) => { out.push({ i: out.length, src: (/\bsrc="([^"]*)"/.exec(a) || [])[1] || '', alt: (/\balt="([^"]*)"/.exec(a) || [])[1] || '' }); }); return out; }
const shortSrc = s => (s || '').startsWith('data:') ? 'uploaded image' : (s || '').split('/').pop().split('?')[0].replace(/\.[a-z0-9]+$/i, '').replace(/^[a-z0-9]{6,}-/, '').replace(/[-_]+/g, ' ');

function altOptions(b, img, ctx) {
  const brand = ctx.brand?.name || 'our business', t = strip(b.p.title || b.p.headline || ''), lib = (ctx.library || []).find(a => a.url && a.url === img.src);
  const base = lib?.name && !/^img|^image|^screenshot|\d{5,}/i.test(lib.name) ? lib.name.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ') : '';
  if (b.type === 'nav' || img.src === ctx.brand?.logo || b.type === 'footer') return [`${brand} logo`, `${brand}`];
  if (b.type === 'testimonials') return uniq([`Photo of ${strip((b.p.items || []).find(i => i.img === img.src)?.name) || 'a happy customer'}`, `Customer who got results with ${brand}`]);
  if (b.type === 'about') return uniq([`${strip(b.p.title).replace(/^Hi, I[’']m /, '')}, founder of ${brand}`, `Founder of ${brand}`]);
  if (b.type === 'hero') return uniq([base, t && `${trunc(t, 80)}`, `${brand}: ${ctx.offer || 'what we offer'}`]);
  return uniq([base, t && `Illustration for: ${trunc(t, 80)}`, shortSrc(img.src) && `${cap(shortSrc(img.src))} (${brand})`, `${brand} image`]).slice(0, 3);
}

const faqAnswer = (q, k, kw) => {
  const biz = k.biz || 'We', aud = strip(k.aud || 'people like you'), out = strip(k.out || 'get a clear result'), l = q.toLowerCase();
  if (/cost|price|pricing/.test(l)) return `${k.priceTxt && k.priceTxt !== 'Free' ? `Our main program is ${k.priceTxt}.` : 'Pricing depends on what you need.'} Everything included is listed on this page, and you can ask us anything before you decide.`;
  if (/how long|take|time/.test(l)) return `It depends on where you are starting and how much time you put in. Most people notice progress in the first few weeks. Results vary, and we will give you an honest estimate when we talk.`;
  if (/worth/.test(l)) return `It is built for ${aud} who want to ${out}. If that sounds like you, take the next step on this page and we will tell you honestly whether it is a good fit.`;
  if (/mistake/.test(l)) return `The most common mistakes are starting without a clear plan, trying to do everything at once and not tracking results. ${biz} gives you a simple, step-by-step process to avoid them.`;
  if (/start/.test(l)) return `Start with the button on this page. It takes about a minute, and we will guide you through the first steps.`;
  return `${biz} helps ${aud} ${out}.${kw ? ` If you are researching ${kw}, this page explains how it works and what to expect.` : ''} Get in touch if you would like details for your situation.`;
};

/* Build the list of fixes for one page. `ctx` = { brand, kw, k (kit vars), library, base, offer, settings } */
export function plan(page, ctx) {
  const s = page.settings || {}, kw = (ctx.kw || '').trim(), k = ctx.k || {}, brand = ctx.brand?.name || '';
  const hero = firstOf(page, ['hero', 'vsl'], 'title'), heroT = strip(hero?.p.title), heroS = strip(hero?.p.sub);
  const f = parseHtml(ctx.html), a = analyze({ ...f, live: !!page.published }, kw), fixes = [], bad = id => a.checks.find(c => c.id === id && c.lvl !== 'ok');
  const add = x => fixes.push({ page: page.id, ...x });

  if (bad('t') || bad('tk')) {
    const base = kw ? cap(kw) : (heroT || page.name || 'Welcome'), seed = [];
    if (kw) seed.push(...titleIdeas(kw, k));
    seed.push(`${base} | ${brand}`.replace(/ \| $/, ''), `${trunc(base, 40)}: ${trunc(strip(k.out || ctx.offer || ''), 22)} | ${brand}`);
    const opts = uniq(seed.map(x => { let t = trunc(x, 60); if (t.length < 30 && brand && !t.includes(brand)) t = trunc(`${t} | ${brand}`, 60); if (t.length < 30) t += ' | Official site'; return trunc(t, 60); })).filter(t => !kw || t.toLowerCase().includes(kw.toLowerCase()) || !kw);
    add({ id: 't', field: 'title', kind: 'text', label: 'Page title', why: bad('t')?.label || bad('tk').label, options: opts.length ? opts : [trunc(`${base} | ${brand}`, 60)], max: 60 });
  }
  if (bad('d') || bad('dk')) {
    const seed = [];
    if (kw) seed.push(...metaIdeas(kw, k));
    if (heroS) seed.push(join([kw ? `${cap(kw)}: ` + heroS : heroS, (k.cta || 'Get started') + ' today.'], 158));
    if (ctx.offer || k.out) seed.push(join([`${brand ? brand + ' helps ' : 'We help '}${strip(k.aud || 'you')} ${strip(k.out || ctx.offer)}.`, 'See how it works and get started today.'], 158));
    const opts = uniq(seed.map(x => trunc(x, 158))).filter(x => x.length >= 70);
    add({ id: 'd', field: 'desc', kind: 'text', label: 'Meta description', why: (bad('d') || bad('dk')).label, options: opts.length ? opts : [trunc(`${heroT || page.name}. ${heroS || 'Learn more and get started today.'} ${brand}`, 158)], max: 160 });
  }
  if (bad('h1')?.label === 'No H1 headline') add({ id: 'h1', kind: 'h1', label: 'Main headline (H1)', why: 'Every page needs one H1.', options: uniq([kw ? `${cap(kw)}: ${strip(k.out || 'a clear path')}` : '', heroT, page.name]) });
  if (bad('h1')?.label.includes('H1 headlines')) add({ id: 'h1m', kind: 'manual', label: 'More than one H1', why: 'Open the page in the builder and make the extra headlines H2 (use a Text or Features block instead of a second Hero).', options: [] });
  if (bad('alt')) {
    const items = []; (page.blocks || []).forEach(b => { const html = renderBlock(b, { ...ctx.render, edit: false }); blockImages(html).filter(i => !i.alt.trim()).forEach(img => items.push({ blockId: b.id, i: img.i, src: img.src, options: altOptions(b, img, ctx) })); });
    if (items.length) add({ id: 'alt', kind: 'alt', label: `Alt text for ${items.length} image${items.length > 1 ? 's' : ''}`, why: bad('alt').label, items, options: [] });
  }
  if (bad('og')) {
    const urls = uniq([hero?.p.image, ...(page.blocks || []).flatMap(b => [b.p.image, b.p.src]), ctx.brand?.logo].filter(u => /^https?:\/\//.test(u || '')));
    add({ id: 'og', field: 'ogImage', kind: 'choice', label: 'Social share image', why: 'Links look bare when shared.', options: urls, hint: urls.length ? '' : 'None of your images is online yet. In the Content Library, press “Host” on a good image, then come back and this fixes in one click.' });
  }
  if (analyze({ ...f, live: true }, kw).checks.find(c => c.id === 'cn' && c.lvl !== 'ok') || (!f.canonical && ctx.base)) { const u = page.published?.url || (ctx.base ? `${ctx.base}/${page.slug || ''}/`.replace(/([^:])\/+/g, '$1/') : ''); if (u && !f.canonical) add({ id: 'cn', field: 'canonical', kind: 'choice', label: 'Canonical address', why: 'Tells Google which address is the real one.', options: [u] }); }
  if (bad('w') || bad('fk') || bad('dn') || (kw && bad('h1k'))) {
    const K = kw ? cap(kw) : '', intro = `${kw ? K + ': ' : ''}${brand || 'We'} ${k.aud ? `helps ${strip(k.aud)}` : 'helps people'} ${strip(k.out || ctx.offer || 'get a clear result')}. ${heroS || 'Here is how it works, who it is for and what to expect.'} ${kw ? `If you are looking into ${kw}, this page walks you through the process in plain language.` : ''}`.replace(/\s+/g, ' ').trim();
    if (!(page.blocks || []).some(b => b.p?._seo === 'intro')) add({ id: 'intro', kind: 'block', label: 'Add an intro paragraph with your keyword', why: (bad('fk') || bad('w') || bad('dn') || bad('h1k')).label, block: { type: 'text', p: { title: kw ? `What is ${kw}?` : `About ${brand || 'us'}`, text: intro, align: 'left', bg: 'default', pad: 'm', _seo: 'intro' }, after: 'hero' }, preview: intro });
  }
  if ((bad('h2') || bad('w')) && !(page.blocks || []).some(b => b.type === 'faq' && b.p?._seo)) {
    const b = brief(kw || heroT || page.name, k), faqs = (b.faqs || []).slice(0, 4).map(x => ({ q: x.q, a: x.a }));
    if (faqs.length && !(page.blocks || []).some(x => x.type === 'faq')) add({ id: 'faq', kind: 'block', label: 'Add an FAQ section', why: 'Adds helpful text and a chance to appear in Google answers.', block: { type: 'faq', p: { eyebrow: 'FAQ', title: 'Questions, answered', items: faqs, bg: 'default', pad: 'm', _seo: 'faq' }, before: 'cta' }, preview: faqs.map(x => x.q).join(' · ') });
  }
  if (bad('ld')) add({ id: 'ld', field: 'autoSchema', kind: 'flag', label: 'Add structured data', why: 'Helps Google show your business details and FAQ answers.', value: true });
  return fixes;
}

/* Write one chosen value into the page. Call inside mutate(). */
export function apply(page, fix, choice) {
  page.settings = page.settings || {};
  if (fix.kind === 'text' || fix.kind === 'choice') { if (choice) page.settings[fix.field] = choice; }
  else if (fix.kind === 'flag') page.settings[fix.field] = fix.value;
  else if (fix.kind === 'h1') {
    const t = choice || fix.options[0]; if (!t) return; const b = firstOf(page, ['hero', 'vsl'], 'title') || (page.blocks || []).find(x => ['hero', 'vsl'].includes(x.type));
    if (b) b.p.title = t; else { const i = (page.blocks || []).findIndex(x => x.type === 'nav'); page.blocks.splice(i + 1, 0, newBlock('hero', { title: t })); }
  } else if (fix.kind === 'alt') {
    const pick = fix.picked || {}; fix.items.forEach((it, n) => { const v = pick[n] ?? it.options[0]; if (!v) return; const b = page.blocks.find(x => x.id === it.blockId); if (b) { b.alts = b.alts || []; b.alts[it.i] = v; } });
  } else if (fix.kind === 'block') {
    const bl = { id: uid('b'), type: fix.block.type, p: { ...JSON.parse(JSON.stringify(newBlock(fix.block.type).p)), ...fix.block.p } };
    let at = (page.blocks || []).length - 1; if (fix.block.after) { const i = page.blocks.findIndex(x => x.type === fix.block.after); if (i >= 0) at = i + 1; } else if (fix.block.before) { const i = page.blocks.findIndex(x => x.type === fix.block.before); if (i >= 0) at = i; }
    page.blocks.splice(Math.max(0, at), 0, bl);
  }
}
export const snapshot = page => JSON.stringify({ settings: page.settings || {}, blocks: page.blocks || [] });
export const restore = (page, snap) => { const o = JSON.parse(snap); page.settings = o.settings; page.blocks = o.blocks; };
export const fixable = fixes => fixes.filter(f => f.kind !== 'manual' && (f.options?.length || f.items?.length || f.kind === 'block' || f.kind === 'flag'));
export { tokens };
