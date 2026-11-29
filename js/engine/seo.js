/* SEO engine: pure functions, no UI. Everything here is heuristic and honest:
   there is no search-volume data in a browser-only app, so keywords get a "fit" score, not fake volume. */
import { esc, slug } from '../core/util.js';

const STOP = new Set('a an and are as at be but by for from has have how i in is it its of on or our so than that the their then there these this to was we what when where which who why will with you your do does can should would could about into over under up out if not no yes more most very just also'.split(' '));
export const tokens = t => String(t || '').toLowerCase().replace(/[^a-z0-9'\s-]/g, ' ').split(/\s+/).filter(Boolean);
export const content = t => tokens(t).filter(w => !STOP.has(w) && w.length > 2);
export const wc = t => tokens(t).length;

/* ---------- search intent ---------- */
const INT = [
  ['transactional', /\b(buy|price|pricing|cost|cheap|discount|coupon|deal|order|hire|book|quote|sign ?up|free trial|near me|for sale|promo|subscription|enroll)\b/],
  ['commercial', /\b(best|top|review|reviews|vs|versus|compare|comparison|alternative|alternatives|worth it|legit|rated|recommend|ranking)\b/],
  ['informational', /^(how|what|why|when|where|who|which|can|does|do|is|are|should)\b|\b(guide|tutorial|tips|ideas|examples|learn|explained|meaning|definition|checklist|template|steps|mistakes)\b/],
];
export const intentOf = kw => { const k = String(kw).toLowerCase(); for (const [n, r] of INT) if (r.test(k)) return n; return wc(k) <= 2 ? 'navigational' : 'informational'; };
export const INTENT_META = { informational: { label: 'Learn', tone: 'info', use: 'Blog post, guide, video, lead magnet' }, commercial: { label: 'Compare', tone: 'warn', use: 'Comparison page, review, case study' }, transactional: { label: 'Buy', tone: 'ok', use: 'Sales page, booking page, pricing' }, navigational: { label: 'Broad', tone: '', use: 'Home page or pillar page; refine first' } };

/* ---------- keyword ideas ---------- */
const MODS = {
  questions: ['how to', 'what is', 'why', 'is', 'can you', 'how much does', 'how long does', 'does', 'should i', 'how do i'],
  commercial: ['best', 'top', 'review', 'reviews', 'vs', 'alternative', 'alternatives', 'worth it', 'legit', 'compared'],
  transactional: ['cost', 'price', 'pricing', 'cheap', 'discount', 'near me', 'for beginners', 'service', 'online', 'program', 'course', 'free'],
  info: ['guide', 'tips', 'mistakes', 'examples', 'checklist', 'template', 'strategy', 'steps', 'ideas', 'tutorial'],
};
export function expand(seed) {
  const s = String(seed).trim().toLowerCase(); if (!s) return [];
  const out = new Set();
  MODS.questions.forEach(m => out.add(`${m} ${s}`.replace(/^is (.*)$/, 'is $1 worth it')));
  MODS.commercial.forEach(m => out.add(['best', 'top'].includes(m) ? `${m} ${s}` : `${s} ${m}`));
  MODS.transactional.forEach(m => out.add(`${s} ${m}`));
  MODS.info.forEach(m => out.add(`${s} ${m}`));
  out.delete(s); return [...out];
}

async function getJson(url, ms = 3500) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw 0; return await r.json(); } finally { clearTimeout(t); }
}
/* Live autosuggest. Browsers may block these (CORS); callers fall back to expand(). */
export async function suggest(q) {
  q = String(q).trim(); if (!q) return { list: [], live: false };
  const tries = [
    async () => (await getJson('https://duckduckgo.com/ac/?type=list&q=' + encodeURIComponent(q)))[1] || [],
    async () => (await getJson('https://suggestqueries.google.com/complete/search?client=firefox&q=' + encodeURIComponent(q)))[1] || [],
  ];
  for (const f of tries) { try { const l = await f(); if (l && l.length) return { list: l.map(String), live: true }; } catch { /* next */ } }
  return { list: [], live: false };
}

/* Fit score 0-100: how good a target this phrase is for a NEW site. Not search volume. */
export function fit(kw, ctx = {}) {
  const k = String(kw).toLowerCase(), n = wc(k), it = intentOf(k), terms = new Set((ctx.terms || []).map(x => x.toLowerCase()));
  let sc = 28;
  sc += { transactional: 15, commercial: 12, informational: 7, navigational: -6 }[it];
  sc += n >= 4 ? 12 : n === 3 ? 8 : n === 2 ? 2 : -10;           // long-tail is easier to rank for
  const hit = content(k).filter(w => [...terms].some(t => t.includes(w) || w.includes(t))).length;
  sc += Math.min(14, hit * 5);                                      // relevance to the business
  if (/\b(free|cheap|jobs|salary|pdf|definition)\b/.test(k)) sc -= 10; // low buyer intent
  if (n > 7) sc -= 8;
  return Math.max(5, Math.min(98, Math.round(sc)));
}
export const fitLabel = n => n >= 70 ? ['Strong', 'ok'] : n >= 50 ? ['Good', 'info'] : n >= 35 ? ['Okay', 'warn'] : ['Weak', 'bad'];

export function cluster(list) {
  const freq = {}; list.forEach(k => new Set(content(k)).forEach(w => (freq[w] = (freq[w] || 0) + 1)));
  const groups = {};
  list.forEach(k => { const best = content(k).sort((a, b) => (freq[b] - freq[a]) || (b.length - a.length))[0] || 'other'; (groups[freq[best] > 1 ? best : 'other'] ||= []).push(k); });
  return Object.entries(groups).sort((a, b) => b[1].length - a[1].length).map(([name, items]) => ({ name, items }));
}

/* ---------- text analysis ---------- */
const syl = w => { w = w.toLowerCase().replace(/[^a-z]/g, ''); if (w.length <= 3) return 1; w = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, ''); return (w.match(/[aeiouy]{1,2}/g) || []).length || 1; };
export function readability(text) {
  const sents = String(text).split(/[.!?]+\s/).filter(s => s.trim().length > 2), ws = tokens(text);
  if (!ws.length || !sents.length) return { score: 0, grade: 'n/a', label: 'No text', avgSentence: 0 };
  const sy = ws.reduce((t, w) => t + syl(w), 0), score = Math.round(206.835 - 1.015 * (ws.length / sents.length) - 84.6 * (sy / ws.length));
  const s = Math.max(0, Math.min(100, score));
  return { score: s, avgSentence: Math.round(ws.length / sents.length), label: s >= 70 ? 'Easy to read' : s >= 55 ? 'Fairly easy' : s >= 40 ? 'Getting hard' : 'Hard to read' };
}
export function density(text, kw) {
  const t = ' ' + tokens(text).join(' ') + ' ', k = tokens(kw).join(' '); if (!k) return { count: 0, pct: 0 };
  const count = t.split(' ' + k + ' ').length - 1, total = tokens(text).length || 1; return { count, pct: +(count * wc(k) / total * 100).toFixed(2) };
}
export function topTerms(text, n = 12) {
  const f = {}; content(text).forEach(w => (f[w] = (f[w] || 0) + 1));
  const bi = {}; const tk = tokens(text); for (let i = 0; i < tk.length - 1; i++) { if (STOP.has(tk[i]) || STOP.has(tk[i + 1])) continue; const b = tk[i] + ' ' + tk[i + 1]; bi[b] = (bi[b] || 0) + 1; }
  return { words: Object.entries(f).sort((a, b) => b[1] - a[1]).slice(0, n), phrases: Object.entries(bi).filter(x => x[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 8) };
}

/* Parse html -> facts */
export function parseHtml(htmlStr) {
  const d = new DOMParser().parseFromString(String(htmlStr || ''), 'text/html');
  d.querySelectorAll('script,style,noscript,template').forEach(n => n.remove());
  d.querySelectorAll('br,p,div,li,h1,h2,h3,h4,h5,h6,section,header,footer,nav,td,tr,button,a,span,label,small,summary,blockquote').forEach(n => n.after(' '));
  const q = s => [...d.querySelectorAll(s)], tx = n => (n.textContent || '').replace(/\s+/g, ' ').trim();
  const meta = (n, a = 'name') => d.querySelector(`meta[${a}="${n}"]`)?.getAttribute('content') || '';
  const imgs = q('img');
  return {
    title: d.querySelector('title')?.textContent.trim() || '', desc: meta('description'), canonical: d.querySelector('link[rel=canonical]')?.getAttribute('href') || '', robots: meta('robots'), viewport: !!meta('viewport'), lang: d.documentElement.getAttribute('lang') || '',
    og: { title: meta('og:title', 'property'), desc: meta('og:description', 'property'), image: meta('og:image', 'property') }, ld: q('script[type="application/ld+json"]').length || /application\/ld\+json/.test(htmlStr),
    h1: q('h1').map(tx), h2: q('h2').map(tx), h3: q('h3').map(tx), text: tx(d.body || d.documentElement),
    imgs: imgs.length, noAlt: imgs.filter(i => !(i.getAttribute('alt') || '').trim()).length,
    links: q('a[href]').map(a => ({ href: a.getAttribute('href'), text: tx(a) })), forms: q('form').length,
  };
}

/* ---------- on-page analysis ---------- */
export function analyze(p, kw = '') {
  const k = String(kw).trim().toLowerCase(), checks = [], add = (id, w, lvl, label, tip, weight = 1) => checks.push({ id, lvl, label, tip, w: weight });
  const title = p.title || '', desc = p.desc || '', text = p.text || '', words = wc(text), h1 = p.h1 || [], has = (s, kk = k) => kk && s.toLowerCase().includes(kk);
  const tl = title.length, dl = desc.length;
  if (!tl) add('t', 3, 'bad', 'Missing page title', 'Add a title of 30–60 characters. It is the clickable headline in Google.', 3);
  else if (tl < 30) add('t', 3, 'warn', `Title is short (${tl} chars)`, 'Aim for 30–60 characters so it uses the space and says what the page is about.', 2);
  else if (tl > 60) add('t', 3, 'warn', `Title may get cut off (${tl} chars)`, 'Keep it under about 60 characters, or Google will truncate it.', 2);
  else add('t', 3, 'ok', `Title length is good (${tl})`, '', 2);
  if (k) add('tk', 3, has(title) ? 'ok' : 'bad', has(title) ? 'Keyword is in the title' : 'Keyword missing from the title', has(title) ? '' : `Put “${kw}” near the start of the title.`, 3);
  if (!dl) add('d', 3, 'bad', 'Missing meta description', 'Write 70–160 characters that promise the result and invite the click.', 2);
  else if (dl < 70) add('d', 3, 'warn', `Description is short (${dl} chars)`, 'Use 70–160 characters. Include the benefit and a reason to click.', 1);
  else if (dl > 160) add('d', 3, 'warn', `Description may get cut off (${dl} chars)`, 'Trim to 160 characters or less.', 1);
  else add('d', 3, 'ok', `Description length is good (${dl})`, '', 1);
  if (k && dl) add('dk', 3, has(desc) ? 'ok' : 'warn', has(desc) ? 'Keyword is in the description' : 'Keyword not in the description', has(desc) ? '' : 'Google bolds matching words. Work the phrase in naturally.', 1);
  if (h1.length === 0) add('h1', 3, 'bad', 'No H1 headline', 'Every page needs exactly one H1 that states the main promise.', 3);
  else if (h1.length > 1) add('h1', 3, 'warn', `${h1.length} H1 headlines`, 'Use one H1. Make the others H2.', 2);
  else add('h1', 3, 'ok', 'One clear H1', '', 2);
  if (k && h1.length) add('h1k', 3, has(h1.join(' ')) ? 'ok' : 'warn', has(h1.join(' ')) ? 'Keyword is in the H1' : 'Keyword not in the H1', has(h1.join(' ')) ? '' : 'Say the main phrase (or a close variant) in your headline.', 2);
  if (k && words) { const fw = tokens(text).slice(0, 120).join(' '); add('fk', 2, fw.includes(k) ? 'ok' : 'warn', fw.includes(k) ? 'Keyword appears early' : 'Keyword not in the first 100 words', fw.includes(k) ? '' : 'Mention it in the opening paragraph so readers and search engines see it fast.', 1); }
  if (words < 150) add('w', 2, words ? 'bad' : 'warn', words ? `Very little text (${words} words)` : 'No readable text found', 'Landing pages can be short, but add enough copy to explain, prove and answer objections (300+ words).', 2);
  else if (words < 300) add('w', 2, 'warn', `Light on text (${words} words)`, 'Add proof, FAQs and a how-it-works section. 300+ words helps.', 1);
  else add('w', 2, 'ok', `Good amount of text (${words} words)`, '', 1);
  if (k && words >= 100) { const d = density(text, k); add('dn', 2, d.pct === 0 ? 'warn' : d.pct > 3 ? 'warn' : 'ok', d.pct === 0 ? 'Keyword never used in the copy' : d.pct > 3 ? `Keyword used too often (${d.pct}%)` : `Keyword density is natural (${d.pct}%)`, d.pct === 0 ? 'Use the phrase 2–4 times where it reads naturally.' : d.pct > 3 ? 'Reduce repeats. Use variations and synonyms instead.' : '', 1); }
  if (p.h2 && words > 250) add('h2', 2, p.h2.length >= 2 ? 'ok' : 'warn', p.h2.length >= 2 ? `${p.h2.length} section headings` : 'Few section headings', p.h2.length >= 2 ? '' : 'Break the page up with H2 headings so it is easy to scan.', 1);
  if (p.imgs) add('alt', 2, p.noAlt ? 'warn' : 'ok', p.noAlt ? `${p.noAlt} of ${p.imgs} images missing alt text` : 'All images have alt text', p.noAlt ? 'Describe each image in a few words. It helps accessibility and image search.' : '', 1);
  if (p.og !== undefined) add('og', 1, p.og.image ? 'ok' : 'warn', p.og.image ? 'Social share image is set' : 'No social share image', p.og.image ? '' : 'Add an og:image (1200×630) so links look professional when shared.', 1);
  if (p.ld !== undefined) add('ld', 1, p.ld ? 'ok' : 'warn', p.ld ? 'Structured data is present' : 'No structured data', p.ld ? '' : 'Add schema markup so Google can show your business details and FAQ answers.', 1);
  if (p.viewport === false) add('vp', 2, 'bad', 'Not mobile-friendly (no viewport tag)', 'Add <meta name="viewport" content="width=device-width,initial-scale=1">.', 2);
  if (p.canonical === '' && p.hasOwnProperty('canonical') && p.live) add('cn', 1, 'warn', 'No canonical URL', 'Add a canonical link to avoid duplicate-content confusion.', 1);
  if (/noindex/i.test(p.robots || '')) add('ni', 3, 'bad', 'Page is set to noindex', 'Google will not show this page. Remove noindex if you want traffic.', 3);
  if (p.links) { const ext = p.links.filter(l => /^https?:/i.test(l.href)).length, generic = p.links.filter(l => /^(click here|here|read more|learn more|link)$/i.test(l.text)).length; if (generic) add('lt', 1, 'warn', `${generic} vague link${generic > 1 ? 's' : ''} (“click here”)`, 'Use descriptive link text. It helps readers and search engines.', 1); if (words > 300 && !p.links.length) add('lk', 1, 'warn', 'No links on the page', 'Link to related pages and a clear next step.', 1); void ext; }
  const rd = readability(text); if (words >= 80) add('rd', 2, rd.score >= 55 ? 'ok' : rd.score >= 40 ? 'warn' : 'bad', `${rd.label} (score ${rd.score}, ~${rd.avgSentence} words per sentence)`, rd.score >= 55 ? '' : 'Shorter sentences and simpler words convert better. Aim for 8th-grade reading level.', 1);
  const max = checks.reduce((t, c) => t + c.w, 0), got = checks.reduce((t, c) => t + c.w * (c.lvl === 'ok' ? 1 : c.lvl === 'warn' ? .5 : 0), 0);
  return { score: max ? Math.round(got / max * 100) : 0, checks: checks.sort((a, b) => ({ bad: 0, warn: 1, ok: 2 }[a.lvl] - { bad: 0, warn: 1, ok: 2 }[b.lvl]) || b.w - a.w), words, readability: rd };
}

/* ---------- ideas for titles / meta ---------- */
export function titleIdeas(kw, k = {}) {
  const K = cap(kw), b = k.biz || '', out = k.out || 'real results';
  return [`${K}: The Step-by-Step Guide${b ? ' | ' + b : ''}`, `${K} (What Actually Works in ${new Date().getFullYear()})`, `How to ${kw.replace(/^how to /i, '')}: ${out}`.slice(0, 70), `${K}: Mistakes to Avoid and What to Do Instead`, `The Simple ${K} Plan${b ? ' from ' + b : ''}`, `${K}: Pricing, Process and What to Expect`].map(t => t.length > 64 ? t.slice(0, 61).replace(/\s+\S*$/, '') + '…' : t);
}
export const trunc = (s, n) => { s = String(s || ''); if (s.length <= n) return s; const c = s.slice(0, n + 1).replace(/\s+\S*$/, '').replace(/[,;:\u2013-]+$/, ''); return c.length > n * .5 ? c : s.slice(0, n); };
const joinFit = (parts, n) => { let out = ''; for (const p of parts) { const t = out ? out + ' ' + p : p; if (t.length > n) break; out = t; } return out || trunc(parts[0], n); };
export function metaIdeas(kw, k = {}) {
  const o = String(k.out || 'the result you want').replace(/\.$/, '').toLowerCase(), cta = (k.cta || 'Get started') + ' today.';
  return [joinFit([`Learn ${kw} step by step.`, `Clear advice, real examples and a simple plan to ${o}.`, cta], 158), joinFit([`Looking for ${kw}?`, 'Here is exactly what works, what to avoid and how to start.', 'Free guide inside.'], 158), joinFit([`${cap(kw)} made simple.`, `See the process, the common mistakes and how ${k.biz || 'we'} help you ${o}.`, cta], 158)];
}
const cap = s => String(s || '').replace(/\b\w/g, c => c.toUpperCase());

/* ---------- content brief ---------- */
export function brief(kw, k = {}, related = []) {
  const it = intentOf(kw), K = cap(kw), b = k.biz || 'your business';
  const fmt = { informational: 'Long-form guide (1,200–2,000 words) with a downloadable freebie', commercial: 'Comparison or “best of” page (1,500+ words) with a clear recommendation', transactional: 'Sales or service page (600–1,000 words) with proof and a single CTA', navigational: 'Pillar page that links to your focused pages' }[it];
  const h2 = it === 'transactional'
    ? [`What ${kw} includes`, 'Who it is for (and who it is not for)', 'How it works, step by step', 'Results and proof', `${K} pricing and what you get`, 'Guarantee and risk reversal', 'Frequently asked questions', 'Ready to start? Next step']
    : it === 'commercial'
      ? [`How we evaluated ${kw}`, 'Quick comparison table', 'Option-by-option breakdown', 'Who each option fits best', 'Mistakes to avoid when choosing', `Our recommendation`, 'Frequently asked questions']
      : [`What ${kw} actually means`, `Why ${kw} matters`, `${K}: step-by-step`, 'Common mistakes and how to avoid them', 'Real examples', 'Tools and templates', 'Frequently asked questions', 'What to do next'];
  const faqs = [`What is ${kw}?`, `How much does ${kw} cost?`, `How long does ${kw} take to work?`, `Is ${kw} worth it?`, `What is the best way to start with ${kw}?`, `What mistakes should I avoid with ${kw}?`];
  const rel = [...new Set([...related, ...expand(kw).slice(0, 8)])].slice(0, 10);
  return { kw, intent: it, format: fmt, titles: titleIdeas(kw, k), metas: metaIdeas(kw, k), h1: `${K}: ${k.out ? 'How to ' + k.out.toLowerCase() : 'The Complete Guide'}`, h2, faqs, related: rel, words: it === 'transactional' ? '600–1,000' : '1,200–2,000',
    rules: [`Put “${kw}” in the title, H1, first 100 words and one H2.`, `Answer the main question in the first two paragraphs. Then go deep.`, `Add one original proof element: a result, screenshot, quote or case study from ${b}.`, `Link to 2–3 related pages on your site, and point every page to one next step.`, `Add FAQ schema (use the Schema tab) to qualify for rich results.`, `Write at an 8th-grade reading level. Short paragraphs. One idea each.`] };
}
export const briefText = b => `CONTENT BRIEF: ${b.kw}\nSearch intent: ${INTENT_META[b.intent].label} (${b.intent})\nFormat: ${b.format}\nTarget length: ${b.words} words\n\nTITLE OPTIONS\n${b.titles.map(t => '- ' + t).join('\n')}\n\nMETA DESCRIPTION OPTIONS\n${b.metas.map(t => '- ' + t).join('\n')}\n\nH1: ${b.h1}\n\nOUTLINE (H2s)\n${b.h2.map((h, i) => `${i + 1}. ${h}`).join('\n')}\n\nFAQ (use as H3s + schema)\n${b.faqs.map(f => '- ' + f).join('\n')}\n\nRELATED PHRASES TO WORK IN\n${b.related.map(r => '- ' + r).join('\n')}\n\nRULES\n${b.rules.map(r => '- ' + r).join('\n')}\n`;

/* ---------- schema / sitemap / robots ---------- */
export function schema(type, d) {
  const o = { '@context': 'https://schema.org' };
  const clean = x => JSON.parse(JSON.stringify(x, (k, v) => (v === '' || v == null || (Array.isArray(v) && !v.length) ? undefined : v)));
  if (type === 'Organization') Object.assign(o, { '@type': 'Organization', name: d.name, url: d.url, logo: d.logo, email: d.email, telephone: d.phone, sameAs: d.sameAs });
  else if (type === 'LocalBusiness') Object.assign(o, { '@type': 'LocalBusiness', name: d.name, url: d.url, image: d.logo, telephone: d.phone, email: d.email, address: d.address ? { '@type': 'PostalAddress', streetAddress: d.address } : undefined, openingHours: d.hours, priceRange: d.price, sameAs: d.sameAs });
  else if (type === 'Product') Object.assign(o, { '@type': 'Product', name: d.pname, description: d.pdesc, image: d.logo, brand: d.name ? { '@type': 'Brand', name: d.name } : undefined, offers: { '@type': 'Offer', price: d.pprice, priceCurrency: d.currency || 'USD', availability: 'https://schema.org/InStock', url: d.url } });
  else if (type === 'Course') Object.assign(o, { '@type': 'Course', name: d.pname, description: d.pdesc, provider: { '@type': 'Organization', name: d.name, sameAs: d.url } });
  else if (type === 'Service') Object.assign(o, { '@type': 'Service', name: d.pname, description: d.pdesc, provider: { '@type': 'Organization', name: d.name, url: d.url }, areaServed: d.area, offers: d.pprice ? { '@type': 'Offer', price: d.pprice, priceCurrency: d.currency || 'USD' } : undefined });
  else if (type === 'Article') Object.assign(o, { '@type': 'Article', headline: d.pname, description: d.pdesc, image: d.logo, author: { '@type': 'Person', name: d.author || d.name }, publisher: { '@type': 'Organization', name: d.name, logo: d.logo ? { '@type': 'ImageObject', url: d.logo } : undefined }, datePublished: d.date || new Date().toISOString().slice(0, 10), mainEntityOfPage: d.url });
  else if (type === 'VideoObject') Object.assign(o, { '@type': 'VideoObject', name: d.pname, description: d.pdesc, thumbnailUrl: d.logo, uploadDate: d.date || new Date().toISOString().slice(0, 10), contentUrl: d.video });
  else if (type === 'FAQPage') Object.assign(o, { '@type': 'FAQPage', mainEntity: (d.faqs || []).filter(f => f.q && f.a).map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });
  return JSON.stringify(clean(o), null, 2);
}
export const schemaTag = json => `<script type="application/ld+json">\n${json}\n</script>`;
export function sitemap(base, paths) { const b = base.replace(/\/+$/, ''), d = new Date().toISOString().slice(0, 10); return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p, i) => `  <url><loc>${esc(b + '/' + String(p).replace(/^\/+/, ''))}</loc><lastmod>${d}</lastmod><priority>${i === 0 ? '1.0' : '0.8'}</priority></url>`).join('\n')}\n</urlset>\n`; }
export const robots = (base, block = []) => `User-agent: *\n${block.length ? block.map(b => 'Disallow: ' + b).join('\n') : 'Allow: /'}\n\nSitemap: ${base.replace(/\/+$/, '')}/sitemap.xml\n`;

/* ---------- paid search helpers ---------- */
export function matchTypes(list) { return { broad: list.map(k => k), phrase: list.map(k => `"${k}"`), exact: list.map(k => `[${k}]`) }; }
export const NEGATIVES = { universal: ['free', 'jobs', 'job', 'salary', 'career', 'internship', 'pdf', 'torrent', 'cheap', 'diy', 'definition', 'meaning', 'wikipedia', 'reddit', 'youtube', 'scam', 'lawsuit', 'complaints', 'login', 'support number'], buyer: ['how to become', 'course free', 'what is', 'examples', 'template free', 'near my house'] };
export function rsaCheck(heads, descs) {
  const H = heads.filter(Boolean), D = descs.filter(Boolean), issues = [];
  if (H.length < 8) issues.push(['warn', `Add ${8 - H.length} more headlines (aim for 8–15). More variety gives Google more to test.`]);
  if (D.length < 3) issues.push(['warn', `Add ${3 - D.length} more descriptions (aim for 3–4).`]);
  H.forEach((h, i) => { if (h.length > 30) issues.push(['bad', `Headline ${i + 1} is ${h.length} chars. Max 30.`]); });
  D.forEach((d, i) => { if (d.length > 90) issues.push(['bad', `Description ${i + 1} is ${d.length} chars. Max 90.`]); });
  if (new Set(H.map(h => h.toLowerCase())).size < H.length) issues.push(['warn', 'Some headlines are duplicates.']);
  return issues;
}

/* ---------- content plan ---------- */
export function plan(keywords, weeks = 8, startAt = Date.now()) {
  const sorted = [...keywords].sort((a, b) => b.fit - a.fit), rows = [], WEEK = 7 * 864e5;
  const fmt = { transactional: 'Sales / service page', commercial: 'Comparison post', informational: 'Guide / blog post', navigational: 'Pillar page' };
  sorted.slice(0, weeks * 2).forEach((k, i) => rows.push({ week: Math.floor(i / 2) + 1, at: startAt + Math.floor(i / 2) * WEEK + (i % 2) * 3 * 864e5, kw: k.kw, intent: k.intent, format: fmt[k.intent], slug: slug(k.kw) }));
  return rows;
}
