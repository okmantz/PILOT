import { db, mutate } from '../core/store.js';
import { NICHES } from '../data/niches.js';
import { num, clamp, uid, sum } from '../core/util.js';

/* Opportunity engine. Every number carries a SOURCE and a CONFIDENCE so the scorecard is evidence-backed:
     verified  = measured from real data (Wikipedia page-views, OpenStreetMap / Places counts, your own CRM, competitor prices you entered)
     reported  = typed in by you from your own research or customers
     estimate  = a benchmark or AI estimate: useful for a first pass, but flagged "validate this"
   Nothing here pretends an estimate is a fact. The score tells you how good the idea looks AND how much of that rests on evidence. */

/* Benchmarks per niche (rough ranges from public industry norms; shown to the user as estimates). */
export const BENCH = {
  trading: { buyers: 4e6, spend: 600, cac: 140, cogs: .08, startup: [800, 4000], sat: 78, trend: 62, diff: 'Compliance-safe education and verified results are the differentiators.' },
  coaching: { buyers: 9e6, spend: 1800, cac: 220, cogs: .05, startup: [500, 3000], sat: 70, trend: 58, diff: 'A narrow niche plus a named result beats generic “life/business coach”.' },
  agency: { buyers: 3e6, spend: 6000, cac: 450, cogs: .45, startup: [1000, 6000], sat: 72, trend: 55, diff: 'Pick one industry and one outcome. Generalist agencies compete on price.' },
  local: { buyers: 1.2e6, spend: 900, cac: 60, cogs: .4, startup: [3000, 25000], sat: 55, trend: 50, diff: 'Local reviews, speed and a clear guarantee win in a single service area.' },
  ecom: { buyers: 2e7, spend: 220, cac: 32, cogs: .55, startup: [2000, 12000], sat: 85, trend: 50, diff: 'A product angle or brand story. Generic dropshipping is a margin trap.' },
  saas: { buyers: 5e6, spend: 1200, cac: 380, cogs: .18, startup: [5000, 60000], sat: 74, trend: 66, diff: 'A narrow workflow you can own beats a feature-by-feature fight.' },
  course: { buyers: 8e6, spend: 280, cac: 55, cogs: .08, startup: [300, 2500], sat: 76, trend: 52, diff: 'Outcome-led programs with proof beat topic-led courses.' },
  realestate: { buyers: 2.5e6, spend: 4500, cac: 300, cogs: .3, startup: [2000, 15000], sat: 68, trend: 48, diff: 'Local expertise and speed to lead.' },
  fitness: { buyers: 1.5e7, spend: 520, cac: 70, cogs: .2, startup: [500, 5000], sat: 80, trend: 54, diff: 'A specific audience (e.g. new mums, desk workers) and visible transformations.' },
  custom: { buyers: 3e6, spend: 700, cac: 120, cogs: .25, startup: [800, 8000], sat: 65, trend: 50, diff: 'Define who it is for and the single result they pay for.' },
};
const SRC = { verified: ['Verified', 'ok'], reported: ['You reported', 'info'], estimate: ['Estimate', 'warn'] };
export const srcInfo = k => SRC[k] || SRC.estimate;
export const money = n => n >= 1e9 ? '$' + (n / 1e9).toFixed(1) + 'B' : n >= 1e6 ? '$' + (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? '$' + Math.round(n / 1e3) + 'K' : '$' + Math.round(n);
export const count = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'K' : String(Math.round(n));
export const op = () => db().opportunity;

/* TAM / SAM / SOM, bottom-up, with every assumption visible and editable. */
export function sizeMarket(o = op(), p = db().profile) {
  const b = BENCH[p.niche] || BENCH.custom, i = o.inputs || {};
  const buyers = num(i.buyers) || b.buyers, spend = num(i.spend) || num(p.price) || b.spend;
  const geo = clamp(num(i.geoShare) || 100, .1, 100) / 100, seg = clamp(num(i.segShare) || 8, .1, 100) / 100;
  const tam = buyers * spend, sam = tam * geo * seg;
  const budget = num(i.adBudget) || 1500, cac = num(i.cac) || b.cac, custPerMo = budget / cac, price = num(p.price) || spend;
  const som = Math.min(sam, custPerMo * 12 * price * 1.4);
  const kinds = { buyers: num(i.buyers) ? 'reported' : 'estimate', spend: num(i.spend) ? 'reported' : num(p.price) ? 'reported' : 'estimate', geo: i.geoShare ? 'reported' : 'estimate', seg: i.segShare ? 'reported' : 'estimate', cac: num(i.cac) ? 'reported' : 'estimate' };
  return { tam, sam, som, buyers, spend, geo, seg, budget, cac, custPerMo, price, kinds, note: `TAM = ${count(buyers)} potential buyers × ${money(spend)}/yr. SAM = TAM × ${(geo * 100).toFixed(0)}% reachable area × ${(seg * 100).toFixed(0)}% matching your segment. SOM = what ${money(budget)}/mo of marketing can realistically win in year one at ~${money(cac)} per customer.` };
}

/* Competition: saturation, pricing position, differentiation. */
export function pricing(o = op(), p = db().profile) {
  const pr = (o.competitors || []).map(c => num(c.price)).filter(x => x > 0).sort((a, b) => a - b);
  if (!pr.length) return null;
  const med = pr[Math.floor(pr.length / 2)], mine = num(p.price), pos = !mine ? 'unknown' : mine < pr[0] * .8 ? 'well below the market' : mine < med * .9 ? 'below the median' : mine <= med * 1.15 ? 'in line with the market' : mine <= pr[pr.length - 1] ? 'premium' : 'above every competitor you listed';
  return { min: pr[0], med, max: pr[pr.length - 1], n: pr.length, mine, pos, avg: sum(pr) / pr.length };
}
export function economics(o = op(), p = db().profile) {
  const b = BENCH[p.niche] || BENCH.custom, i = o.inputs || {}, price = num(p.price) || b.spend, cogs = i.cogs !== undefined && i.cogs !== '' ? num(i.cogs) / 100 : b.cogs;
  const cac = num(i.cac) || b.cac, gm = price * (1 - cogs), net = gm - cac, startup = num(i.startup) || Math.round((b.startup[0] + b.startup[1]) / 2), fixed = num(i.fixed) || 300;
  const breakeven = gm > cac ? Math.ceil((startup + fixed * 3) / Math.max(1, gm - cac)) : null, goal = num(p.goal) || 10000;
  return { price, cogs, gm, gmPct: 1 - cogs, cac, net, ltvCac: price * (1 - cogs) / cac, startup, fixed, breakeven, custForGoal: Math.ceil((goal + fixed) / Math.max(1, gm)), goal, range: b.startup, kinds: { cogs: i.cogs !== undefined && i.cogs !== '' ? 'reported' : 'estimate', cac: num(i.cac) ? 'reported' : 'estimate', startup: num(i.startup) ? 'reported' : 'estimate', price: 'reported' } };
}
export const startupItems = niche => ({
  trading: [['Education platform + hosting', 300], ['Ads test budget (first 30 days)', 1500], ['Compliance / legal review', 800], ['Video + brand assets', 600]],
  agency: [['Website + portfolio', 600], ['CRM, email and tools (first 3 months)', 450], ['Ads test budget', 1500], ['Contracts and legal template', 300]],
  local: [['Equipment / tools', 4000], ['Licensing + insurance', 1500], ['Vehicle / signage', 2000], ['Launch marketing', 1500]],
  ecom: [['Initial inventory / samples', 3500], ['Store + branding', 800], ['Ads test budget', 2000], ['Photography / content', 700]],
  saas: [['MVP build or no-code tools', 6000], ['Hosting and services (6 months)', 600], ['Launch marketing', 2000], ['Legal + terms', 600]],
}[niche] || [['Brand + website', 500], ['Software and tools (first 3 months)', 300], ['Ads test budget', 1500], ['Legal / admin set-up', 400]]);

/* Opportunity score: eight dimensions, each 0-100 with the reasoning attached. */
export function score(o = op(), p = db().profile) {
  const b = BENCH[p.niche] || BENCH.custom, m = sizeMarket(o, p), e = economics(o, p), pr = pricing(o, p), i = o.inputs || {};
  const comp = o.competitors || [], pains = o.pains || [], tr = o.trend;
  const D = [];
  const add = (id, label, s, why, kind, w) => D.push({ id, label, score: Math.round(clamp(s, 0, 100)), why, kind, w });
  /* demand: real trend slope if we have it, otherwise the benchmark */
  let demand = b.trend, dk = 'estimate', dwhy = 'Based on a niche benchmark. Run Demand research to replace this with real search-interest data.';
  if (tr?.points?.length > 5) { const pts = tr.points, half = Math.floor(pts.length / 2), a = sum(pts.slice(0, half)) / half, c = sum(pts.slice(half)) / (pts.length - half), ch = a ? (c - a) / a : 0; demand = clamp(55 + ch * 120 + Math.min(20, Math.log10(Math.max(10, c)) * 4), 5, 98); dk = 'verified'; dwhy = `Wikipedia page-views for “${tr.topic}” are ${ch >= 0 ? 'up' : 'down'} ${Math.abs(Math.round(ch * 100))}% over the period (about ${count(c)}/month recently).`; }
  add('demand', 'Demand & trend', demand, dwhy, dk, 1.3);
  /* market size */
  const ms = clamp(Math.log10(Math.max(1e5, m.sam)) * 14 - 40, 5, 98); add('size', 'Market size', ms, `Serviceable market ≈ ${money(m.sam)}; realistic year-one capture ≈ ${money(m.som)}.`, m.kinds.buyers === 'reported' && m.kinds.spend === 'reported' ? 'reported' : 'estimate', 1);
  /* competition / saturation */
  const sat = comp.length ? clamp(b.sat * .5 + Math.min(50, comp.length * 6), 10, 98) : b.sat; const gaps = comp.filter(c => c.weak).length;
  add('compete', 'Room to compete', 100 - sat + Math.min(18, gaps * 4), comp.length ? `${comp.length} competitors mapped; ${gaps} have a weakness you can exploit.` : 'No competitors mapped yet. Use Competitors to discover real ones nearby or online.', comp.length ? 'reported' : 'estimate', 1.2);
  /* differentiation */
  const dif = clamp((i.angle ? 55 : 25) + (pr && pr.mine && pr.pos.startsWith('prem') ? 8 : 0) + (i.proof ? 15 : 0) + (i.unique ? 15 : 0), 5, 95); add('diff', 'Differentiation', dif, i.angle ? 'You wrote a clear angle.' : 'Add your angle and what only you can claim. ' + b.diff, i.angle ? 'reported' : 'estimate', 1.1);
  /* customer pain evidence */
  const vp = pains.filter(x => x.src === 'verified' || x.url).length, hyp = pains.filter(x => x.src === 'suggested').length, pn = clamp(30 + (pains.length - hyp) * 7 + hyp * 2 + vp * 10, 20, 98); add('pain', 'Customer pain evidence', pn, `${pains.length} pain points logged (${hyp} are suggestions), ${vp} backed by a real quote or link.`, vp ? 'verified' : pains.length ? 'reported' : 'estimate', 1.2);
  /* acquisition ease */
  const acq = clamp(100 - (e.cac / Math.max(1, e.price)) * 140, 5, 98); add('acq', 'Ease of getting customers', acq, `Estimated ${money(e.cac)} to win a ${money(e.price)} customer (${e.ltvCac.toFixed(1)}× return on that spend).`, e.kinds.cac, 1.1);
  /* startup cost */
  const sc = clamp(100 - Math.log10(Math.max(100, e.startup)) * 22 + 22, 5, 98); add('cost', 'Cost to start', sc, `About ${money(e.startup)} to launch (typical range ${money(e.range[0])}–${money(e.range[1])}).`, e.kinds.startup, .8);
  /* margin */
  const mg = clamp(e.gmPct * 110 - 5 + (e.net > 0 ? 8 : -10), 5, 98); add('margin', 'Revenue & margin', mg, `${Math.round(e.gmPct * 100)}% gross margin; ${e.net >= 0 ? 'profitable' : 'loses'} ${money(Math.abs(e.net))} per customer after ads.`, e.kinds.cogs, 1.1);
  const W = sum(D, d => d.w), total = Math.round(sum(D, d => d.score * d.w) / W);
  const ev = sum(D, d => (d.kind === 'verified' ? 1 : d.kind === 'reported' ? .7 : .25) * d.w) / W;
  const v = total >= 72 ? ['Strong opportunity', 'ok', 'The numbers support moving forward. Validate the weakest areas below while you build.'] : total >= 55 ? ['Promising, with work to do', 'warn', 'There is a real opportunity here, but a few areas need sharpening before you spend heavily.'] : total >= 40 ? ['Risky as framed', 'warn', 'Narrow the audience or sharpen the angle before investing. See the biggest gaps below.'] : ['Rethink the angle', 'bad', 'As described this is tough. Try the idea generator or change the audience, price or model.'];
  return { total, dims: D, evidence: Math.round(ev * 100), verdict: v, weakest: [...D].sort((a, b) => a.score - b.score).slice(0, 3), market: m, econ: e, pricing: pr };
}
export const label = s => s >= 72 ? 'ok' : s >= 50 ? 'warn' : 'bad';

/* Plain-language next steps that raise evidence strength the most. */
export function validate(sc = score(), o = op()) {
  const T = [];
  if (!o.trend) T.push(['Run demand research', 'Replace the benchmark with real search-interest data (takes one minute).', 'demand']);
  if (!(o.competitors || []).length) T.push(['Map 5 competitors', 'Find who you would be up against and what they charge.', 'compete']);
  if ((o.pains || []).filter(p => p.url || p.src === 'verified').length < 3) T.push(['Collect 3 real customer quotes', 'Forum posts, reviews or conversations. Paste the link or quote.', 'pain']);
  if (!num((o.inputs || {}).cac)) T.push(['Run a $100–$300 ad test', 'Replaces the estimated cost-per-customer with your own number.', 'acq']);
  if (!(o.inputs || {}).angle) T.push(['Write your angle', 'One sentence: who it is for, the result, and why you.', 'diff']);
  if (!num((o.inputs || {}).buyers)) T.push(['Size your audience', 'Count real buyers in your area or platform (e.g. businesses in your city).', 'size']);
  return T.slice(0, 5);
}

export function save(res = score()) { mutate(s => { const h = s.opportunity.history; s.opportunity.score = { total: res.total, evidence: res.evidence, at: Date.now() }; if (!h.length || Date.now() - h[h.length - 1].at > 6e4) h.push({ at: Date.now(), total: res.total, evidence: res.evidence }); if (h.length > 40) h.shift(); }); }

/* ─────────── real data sources that work from a browser (no keys) ─────────── */
export async function wikiSuggest(q) {
  const r = await fetch(`https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(q)}&limit=6&namespace=0&format=json&origin=*`); const j = await r.json(); return (j[1] || []).map((t, i) => ({ title: t, url: j[3]?.[i] || '' }));
}
export async function wikiTrend(title) {
  const end = new Date(), start = new Date(end.getFullYear() - 2, end.getMonth(), 1), f = d => d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + '0100';
  const r = await fetch(`https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/${encodeURIComponent(title.replace(/ /g, '_'))}/monthly/${f(start)}/${f(end)}`);
  if (!r.ok) throw new Error('No page-view data for that topic. Try a broader topic name.');
  const j = await r.json(); return (j.items || []).map(x => ({ m: String(x.timestamp).slice(0, 6), v: x.views }));
}
/* Local competitor counts from OpenStreetMap (free, permitted). Returns named businesses with websites/phones when mapped. */
export async function osmSearch(place, kind) {
  const g = await (await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(place)}`)).json();
  if (!g[0]) throw new Error('Could not find that place. Try “City, State”.');
  const [s, n, w, e] = g[0].boundingbox.map(Number), tag = OSM_KINDS[kind] || OSM_KINDS.generic(kind);
  const q = `[out:json][timeout:25];(nwr${tag}(${s},${w},${n},${e}););out center 80 tags;`;
  const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: 'data=' + encodeURIComponent(q) }); if (!r.ok) throw new Error('The map service is busy. Try again in a minute.');
  const j = await r.json();
  return { place: g[0].display_name, bbox: [s, w, n, e], items: (j.elements || []).filter(x => x.tags?.name).map(x => ({ name: x.tags.name, website: x.tags.website || x.tags['contact:website'] || '', phone: x.tags.phone || x.tags['contact:phone'] || '', email: x.tags.email || x.tags['contact:email'] || '', address: [x.tags['addr:housenumber'], x.tags['addr:street'], x.tags['addr:city']].filter(Boolean).join(' '), lat: x.lat || x.center?.lat, lon: x.lon || x.center?.lon, kind: x.tags.shop || x.tags.amenity || x.tags.craft || x.tags.office || x.tags.leisure || '', osm: x.type + '/' + x.id })) };
}
export const OSM_KINDS = {
  restaurant: '["amenity"~"restaurant|cafe|fast_food"]', dentist: '["amenity"="dentist"]', gym: '["leisure"="fitness_centre"]', salon: '["shop"~"hairdresser|beauty"]', realestate: '["office"="estate_agent"]', lawyer: '["office"="lawyer"]', accountant: '["office"="accountant"]', plumber: '["craft"="plumber"]', electrician: '["craft"="electrician"]', hvac: '["craft"="hvac"]', roofer: '["craft"="roofer"]', contractor: '["craft"~"builder|carpenter|painter"]', auto: '["shop"~"car_repair|car"]', vet: '["amenity"="veterinary"]', clinic: '["amenity"~"clinic|doctors"]', chiropractor: '["healthcare"~"chiropractor|physiotherapist"]', insurance: '["office"="insurance"]', photographer: '["craft"="photographer"]', marketing: '["office"~"advertising_agency|marketing"]', cleaning: '["shop"="dry_cleaning"]', school: '["amenity"~"school|college|language_school"]', retail: '["shop"]',
  generic: k => `["name"~"${String(k).replace(/[^\w ]/g, '').split(/\s+/).filter(Boolean).slice(0, 2).join('|')}",i]`,
};
export const LOCAL_KINDS = Object.keys(OSM_KINDS).filter(k => k !== 'generic');

/* Idea generator without AI: rank the niche library against skills, interests, capital and hours. */
export function matchIdeas({ skills = '', interests = '', capital = 1000, hours = 10 } = {}) {
  const words = (skills + ' ' + interests).toLowerCase().split(/[^a-z]+/).filter(w => w.length > 3);
  const out = Object.entries(NICHES).filter(([k]) => k !== 'custom').map(([k, n]) => {
    const b = BENCH[k] || BENCH.custom, hay = [n.label, n.aud, n.out, n.mech, ...(n.pains || [])].join(' ').toLowerCase(); let s = 40;
    words.forEach(w => { if (hay.includes(w)) s += 9; });
    s += capital >= b.startup[1] ? 18 : capital >= b.startup[0] ? 10 : -12 + capital / b.startup[0] * 10; s += hours >= 20 ? 6 : hours < 8 ? (['local', 'ecom'].includes(k) ? -10 : 2) : 0; s += (100 - b.sat) / 8 + b.trend / 12;
    return { niche: k, label: n.label, icon: n.icon, fit: Math.round(clamp(s, 10, 98)), why: `${n.label}: ${n.out}. Typical startup cost ${money(b.startup[0])}–${money(b.startup[1])}.`, audience: n.aud, price: n.price, offer: n.offer || n.label };
  });
  return out.sort((a, b) => b.fit - a.fit).slice(0, 6);
}
export const newItem = (kind, d) => ({ id: uid(kind[0]), ...d });
