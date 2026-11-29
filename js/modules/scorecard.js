import { $, $$, on, ic } from '../core/dom.js';
import { db, mutate, flush } from '../core/store.js';
import { pageHead, esc, toast, modal, empty, badge, fld, inp, sel, txa, tabsBar, help, progress, formData } from '../core/ui.js';
import { num, uid, fmt } from '../core/util.js';
import { NICHES } from '../data/niches.js';
import * as O from '../engine/opportunity.js';
import { ai, aiJSON, aiReady, bizContext } from '../core/ai.js';
import { hub, hubCap } from '../core/hub.js';
import { spark } from '../core/charts.js';
const sparkline = (d, w = 260, h = 36) => spark(d, '#7c5cff', w, h);

/* Opportunity Scorecard: shown after onboarding (short overview) and available any time from Settings → Launch setup.
   Honest by design: every number says where it came from and how much to trust it. */
const TABS = [['overview', 'Scorecard', 'award'], ['ideas', 'Idea finder', 'bulb'], ['market', 'Market & demand', 'chart'], ['competitors', 'Competitors', 'scale'], ['customers', 'Customer pains', 'users'], ['economics', 'Costs & profit', 'dollar'], ['validate', 'Validate', 'check']];
const tone = s => O.label(s) === 'ok' ? 'var(--ok)' : O.label(s) === 'warn' ? 'var(--warn)' : 'var(--bad)';
const srcBadge = k => { const [t, c] = O.srcInfo(k); return `<span class="badge ${c} sc-src" title="${k === 'estimate' ? 'A benchmark or AI estimate. Validate it.' : k === 'verified' ? 'Measured from real data.' : 'You entered this.'}">${t}</span>`; };
const bar = (s, k) => `<div class="sc-bar"><i style="width:${s}%;background:${tone(s)}"></i></div>`;

export default function scorecard(root, { query, go }) {
  let tab = query.tab || 'overview'; const welcome = !!query.welcome;
  const o = () => db().opportunity;
  const prof = () => db().profile;
  const draw = () => {
    const res = O.score(); O.save(res);
    root.innerHTML = pageHead('Opportunity Scorecard', 'Is this idea worth building? Every score shows its evidence, so you know what is proven and what still needs checking.', welcome ? `<button class="btn pri" id="cont">Continue to my roadmap ${ic('arrowR', 16)}</button>` : `<a class="btn" href="#/settings/setup">${ic('settings', 16)} Business details</a>`) +
      (welcome ? help('<b>Here is a first read on your idea.</b> It uses benchmarks for your type of business, so treat it as a starting point. The Validate tab shows the quickest ways to turn estimates into real evidence. You can come back any time from Start → Opportunity Scorecard.', 'ok') : '') +
      `<div class="tabs sc-tabs">${TABS.map(([id, l, i]) => `<button class="tab ${tab === id ? 'on' : ''}" data-tab="${id}">${ic(i, 16)}${l}</button>`).join('')}</div><div id="tb">${panes[tab](res)}</div>`;
    const c = $('#cont', root); if (c) c.onclick = () => go('/roadmap');
  };
  const refresh = () => { draw(); };

  /* ───────── overview ───────── */
  const panes = {};
  panes.overview = res => {
    const s = res.total, v = res.verdict; const h = o().history;
    return `<div class="sc-hero card pad"><div class="sc-ring" style="--p:${s};--c:${tone(s)}"><b>${s}</b><span>/100</span></div><div class="sc-hero-t"><div class="row" style="gap:8px;flex-wrap:wrap">${badge(v[0], v[1])}<span class="badge" title="How much of this score rests on verified or reported data instead of estimates">Evidence strength ${res.evidence}%</span></div>
      <h2 style="margin:8px 0 4px">${esc(prof().idea || db().brand.name || 'Your business idea')}</h2><p class="mut">${v[2]}</p>
      <div class="sc-ev"><div class="row jb xs mut"><span>Evidence strength</span><span>${res.evidence < 40 ? 'Mostly estimates' : res.evidence < 70 ? 'Partly verified' : 'Well supported'}</span></div>${progress(res.evidence)}</div></div></div>
      <div class="sc-grid mt16">${res.dims.map(d => `<div class="card pad sc-dim" data-go="${({ demand: 'market', size: 'market', compete: 'competitors', diff: 'competitors', pain: 'customers', acq: 'economics', cost: 'economics', margin: 'economics' })[d.id]}"><div class="row jb"><b>${d.label}</b><b style="color:${tone(d.score)}">${d.score}</b></div>${bar(d.score)}<p class="sm mut" style="margin:8px 0">${esc(d.why)}</p>${srcBadge(d.kind)}</div>`).join('')}</div>
      <div class="sc-two mt16"><div class="card pad"><h3>Biggest gaps to fix first</h3>${res.weakest.map(d => `<div class="sc-gap"><span class="x-score ${O.label(d.score)}">${d.score}</span><div><b>${d.label}</b><div class="sm mut">${esc(d.why)}</div></div></div>`).join('')}</div>
      <div class="card pad"><h3>Market snapshot</h3><div class="sc-ts"><div><small>TAM</small><b>${O.money(res.market.tam)}</b></div><div><small>SAM</small><b>${O.money(res.market.sam)}</b></div><div><small>SOM · year 1</small><b>${O.money(res.market.som)}</b></div></div><p class="xs mut">${esc(res.market.note)}</p>${h.length > 1 ? `<div class="mt16"><small class="mut">Score over time</small>${sparkline ? sparkline(h.map(x => x.total), 260, 36) : ''}</div>` : ''}</div></div>`;
  };

  /* ───────── idea finder ───────── */
  panes.ideas = () => {
    const i = o().inputs, ideas = o().ideas || [];
    return `<div class="card pad"><h3>Find a business that fits you</h3><p class="mut sm mb16">Tell us what you are good at and what you can invest. We rank business models against your answers${aiReady() ? ', then the AI adds custom ideas' : ''}.</p><form id="gen" class="frm">${fld('Your skills', inp('skills', i.skills || '', 'placeholder="e.g. sales, writing, trading, design, plumbing"'))}${fld('Interests', inp('interests', i.interests || '', 'placeholder="e.g. fitness, real estate, AI, pets"'))}<div class="frm c2">${fld('Money you can invest ($)', inp('capital', i.capital ?? 1000, 'type="number"'))}${fld('Hours per week', inp('hours', i.hours ?? 10, 'type="number"'))}</div><button class="btn pri lg">${ic('bulb', 16)} Find ideas</button></form></div>
      ${ideas.length ? `<div class="sc-grid mt16">${ideas.map((d, n) => `<div class="card pad col" style="gap:8px"><div class="row jb"><b>${esc(d.label)}</b><span class="x-score ${O.label(d.fit)}">${d.fit}% fit</span></div><p class="sm mut">${esc(d.why)}</p>${d.audience ? `<div class="xs mut">For: ${esc(d.audience)}${d.price ? ' · from $' + d.price : ''}</div>` : ''}<button class="btn sm pri" data-use="${n}">Use this idea</button></div>`).join('')}</div>` : ''}`;
  };

  /* ───────── market & demand ───────── */
  panes.market = res => {
    const i = o().inputs, m = res.market, t = o().trend;
    const row = (k, l, v, kind, hint) => `<div class="sc-in">${fld(l, inp(k, i[k] ?? '', `type="number" placeholder="${v}"`), hint)}${srcBadge(kind)}</div>`;
    return `<div class="sc-two"><div class="card pad"><h3>Market size: TAM · SAM · SOM</h3><div class="sc-funnel"><div style="--w:100%"><b>${O.money(m.tam)}</b><span>TAM: everyone who could buy</span></div><div style="--w:62%"><b>${O.money(m.sam)}</b><span>SAM: the part you can serve</span></div><div style="--w:34%"><b>${O.money(m.som)}</b><span>SOM: realistic in year one</span></div></div><p class="sm mut">${esc(m.note)}</p></div>
      <form class="card pad frm" id="mk"><h3>Your assumptions</h3><p class="xs mut">Leave blank to use the benchmark. Replace with real numbers to raise your evidence strength.</p>${row('buyers', 'Potential buyers (number of people or businesses)', O.count(m.buyers), m.kinds.buyers, 'Count real ones: e.g. businesses of your type in your city.')}${row('spend', 'Average spend per buyer per year ($)', m.spend, m.kinds.spend)}${row('geoShare', 'Share you can reach (%)', Math.round(m.geo * 100), m.kinds.geo, 'e.g. one city is 1–3% of a country.')}${row('segShare', 'Share matching your exact customer (%)', Math.round(m.seg * 100), m.kinds.seg)}${row('adBudget', 'Monthly marketing budget ($)', m.budget, 'reported')}<button class="btn pri">Update market size</button></form></div>
      <div class="card pad mt16"><h3>Demand & trend research</h3><p class="mut sm">Real interest over the last two years from public Wikipedia page-views, a free, keyless proxy for search interest. Pick the topic your customers care about.</p><form id="tr" class="row" style="gap:8px;flex-wrap:wrap"><input class="inp" name="q" style="flex:1;min-width:200px" placeholder="e.g. prop trading, teeth whitening, meal prep" value="${esc(t?.query || prof().idea?.slice(0, 40) || '')}"><button class="btn pri">${ic('search', 16)} Search topics</button></form><div id="tops" class="row wrap mt16" style="gap:8px"></div>
      ${t ? `<div class="mt16"><div class="row jb"><b>${esc(t.topic)}</b><span>${srcBadge('verified')}</span></div>${sparkline ? sparkline(t.points, 640, 90) : ''}<div class="row jb xs mut"><span>${t.start}</span><span>${t.end}</span></div></div>` : ''}</div>`;
  };

  /* ───────── competitors ───────── */
  panes.competitors = res => {
    const cs = o().competitors || [], pr = res.pricing, hubPlaces = hubCap('places');
    return `<div class="card pad"><h3>Discover competitors</h3><p class="mut sm mb16">${hubPlaces ? 'Using Google Places through your Hub, plus free OpenStreetMap data.' : 'Uses free OpenStreetMap data for local businesses. Connect your Hub with a Places key for richer results with ratings.'} For online competitors, add them by hand or ask the AI for suggestions to verify.</p>
      <form id="cf" class="row wrap" style="gap:8px"><select class="inp" name="kind" style="max-width:190px">${O.LOCAL_KINDS.map(k => `<option>${k}</option>`).join('')}</select><input class="inp" name="place" style="flex:1;min-width:180px" placeholder="City, State (e.g. Austin, TX)" value="${esc(o().inputs.place || '')}"><button class="btn pri">${ic('search', 16)} Find nearby</button><button class="btn" type="button" id="cai" ${aiReady() ? '' : 'disabled title="Add an AI key in Settings to use this"'}>${ic('sparkles', 16)} Suggest online competitors</button><button class="btn" type="button" id="cadd">${ic('plus', 16)} Add by hand</button></form><div id="cres" class="mt16"></div></div>
      ${pr ? `<div class="card pad mt16"><h3>Pricing analysis</h3><div class="sc-ts"><div><small>Lowest</small><b>$${fmt.n ? fmt.n(pr.min) : pr.min}</b></div><div><small>Median</small><b>$${pr.med}</b></div><div><small>Highest</small><b>$${pr.max}</b></div><div><small>You</small><b>$${pr.mine || '—'}</b></div></div><p class="sm">Your price is <b>${pr.pos}</b> (${pr.n} competitors priced). ${pr.pos.includes('below') ? 'Consider whether you are leaving money on the table, since low price signals low quality in many markets.' : pr.pos.includes('above') ? 'You will need strong proof and a clear reason you are worth more.' : 'Compete on outcome, proof and guarantee rather than price.'}</p></div>` : ''}
      <div class="card pad mt16"><div class="row jb"><h3>Comparison (${cs.length})</h3></div>${cs.length ? `<div class="sc-tbl"><table class="tbl"><thead><tr><th>Competitor</th><th>Price</th><th>Positioning</th><th>Strength</th><th>Weakness (your opening)</th><th></th></tr></thead><tbody>${cs.map(c => `<tr><td><b>${esc(c.name)}</b>${c.website ? `<div class="xs"><a href="${esc(c.website)}" target="_blank" rel="noopener">${esc(c.website.replace(/^https?:\/\//, '').slice(0, 28))}</a></div>` : ''}<div class="xs mut">${esc(c.where || '')}${c.rating ? ` · ★ ${c.rating} (${c.reviews || 0})` : ''}</div></td><td>${c.price ? '$' + esc(c.price) : '—'}</td><td class="sm">${esc(c.position || '')}</td><td class="sm">${esc(c.strength || '')}</td><td class="sm">${esc(c.weak || '')}</td><td><button class="btn sm ghost" data-ce="${c.id}">${ic('edit', 14)}</button></td></tr>`).join('')}</tbody></table></div>` : empty('scale', 'No competitors yet', 'Use “Find nearby” for local businesses or add the online companies your customers also consider.')}</div>`;
  };

  /* ───────── customer pains ───────── */
  panes.customers = () => {
    const ps = o().pains || [], fromCrm = db().contacts.filter(c => c.fields && Object.keys(c.fields).length).length;
    return `<div class="card pad"><h3>What customers struggle with</h3><p class="mut sm mb16">Real customer language is the strongest evidence you can collect. Add quotes from reviews, forums, calls or surveys. Pains with a link or quote count as verified.</p><div class="row wrap" style="gap:8px"><button class="btn pri" id="padd">${ic('plus', 16)} Add a pain point</button><button class="btn" id="pai" ${aiReady() ? '' : 'disabled title="Add an AI key in Settings to use this"'}>${ic('sparkles', 16)} Suggest likely pains</button><button class="btn" id="ppull">${ic('download', 16)} Pull from my form answers${fromCrm ? ` (${fromCrm})` : ''}</button></div></div>
      <div class="col mt16" style="gap:10px">${ps.length ? ps.map(p => `<div class="card pad row jb" style="gap:12px"><div style="min-width:0"><b>${esc(p.pain)}</b>${p.quote ? `<div class="sm mut" style="margin-top:4px">“${esc(p.quote)}”</div>` : ''}<div class="row wrap xs" style="gap:8px;margin-top:6px">${srcBadge(p.url || p.src === 'verified' ? 'verified' : p.src === 'ai' ? 'estimate' : 'reported')}${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">source</a>` : ''}<span class="mut">Intensity ${p.sev || 3}/5</span></div></div><button class="btn sm ghost" data-pd="${p.id}">${ic('trash', 14)}</button></div>`).join('') : empty('users', 'No pain points yet', 'Add what your customers complain about in their own words.')}</div>`;
  };

  /* ───────── economics ───────── */
  panes.economics = res => {
    const e = res.econ, i = o().inputs; const items = O.startupItems(prof().niche), tot = items.reduce((t, x) => t + x[1], 0);
    return `<div class="sc-two"><div class="card pad"><h3>Per-customer economics</h3><div class="sc-ts"><div><small>Price</small><b>${O.money(e.price)}</b></div><div><small>Gross profit</small><b>${O.money(e.gm)}</b></div><div><small>Cost to win</small><b>${O.money(e.cac)}</b></div><div><small>Net</small><b style="color:${e.net >= 0 ? 'var(--ok)' : 'var(--bad)'}">${e.net >= 0 ? '' : '-'}${O.money(Math.abs(e.net))}</b></div></div>
      <p class="sm">${e.ltvCac >= 3 ? 'Healthy: each ad dollar returns ' + e.ltvCac.toFixed(1) + '×.' : e.ltvCac >= 1.5 ? 'Workable but thin: ' + e.ltvCac.toFixed(1) + '× return on ad spend. Raise price, add an upsell or cut costs.' : 'Not yet viable at this cost to win a customer. Fix the offer, price or targeting first.'}</p>
      <p class="sm">To reach your <b>${O.money(e.goal)}/month</b> goal you need about <b>${e.custForGoal}</b> customers a month${e.breakeven ? `; you break even on startup costs after about <b>${e.breakeven}</b> customers.` : '.'}</p></div>
      <form class="card pad frm" id="ec"><h3>Your numbers</h3><p class="xs mut">Replace estimates with real numbers when you have them.</p><div class="sc-in">${fld('Cost to acquire a customer ($)', inp('cac', i.cac ?? '', `type="number" placeholder="${Math.round(e.cac)}"`))}${srcBadge(e.kinds.cac)}</div><div class="sc-in">${fld('Cost of delivering one sale (% of price)', inp('cogs', i.cogs ?? '', `type="number" placeholder="${Math.round(e.cogs * 100)}"`))}${srcBadge(e.kinds.cogs)}</div><div class="sc-in">${fld('Startup cost ($)', inp('startup', i.startup ?? '', `type="number" placeholder="${e.startup}"`))}${srcBadge(e.kinds.startup)}</div>${fld('Monthly fixed costs ($)', inp('fixed', i.fixed ?? '', 'type="number" placeholder="300"'))}<button class="btn pri">Update</button></form></div>
      <div class="card pad mt16"><h3>Startup cost estimate</h3>${items.map(([l, v]) => `<div class="row jb sm" style="padding:6px 0;border-bottom:1px solid var(--line)"><span>${l}</span><b>${O.money(v)}</b></div>`).join('')}<div class="row jb" style="padding-top:10px"><b>Typical total</b><b>${O.money(tot)}</b></div><p class="xs mut mt8">Typical range for this kind of business: ${O.money(e.range[0])}–${O.money(e.range[1])}. These are planning estimates, not quotes.</p></div>`;
  };

  /* ───────── validate ───────── */
  panes.validate = res => {
    const T = O.validate(res), i = o().inputs;
    return `<div class="card pad"><h3>Make your score evidence-backed</h3><p class="mut sm mb16">Each step replaces an estimate with real data. Evidence strength is <b>${res.evidence}%</b> now.</p>${T.length ? T.map(([t, d, k]) => `<div class="sc-gap"><span class="ico-tile">${ic('check', 18)}</span><div style="flex:1"><b>${t}</b><div class="sm mut">${d}</div></div><button class="btn sm" data-val="${k}">Do it</button></div>`).join('') : help('Everything has real evidence behind it. Revisit as your data changes.', 'ok')}</div>
      <form class="card pad frm mt16" id="an"><h3>Your angle</h3>${fld('Who it is for, the result, and why you', txa('angle', i.angle || '', 3, 'placeholder="I help [who] get [result] in [time] without [pain], because [why me]."'))}${fld('Proof you already have (results, testimonials, credentials)', txa('proof', i.proof || '', 2))}${fld('What competitors cannot copy', txa('unique', i.unique || '', 2))}<button class="btn pri">Save</button></form>
      <div class="card pad mt16 row jb wrap" style="gap:10px"><div><b>Ready to build?</b><div class="sm mut">Your roadmap walks you through the launch step by step.</div></div><a class="btn pri" href="#/roadmap">Open my roadmap ${ic('arrowR', 16)}</a></div>`;
  };

  /* ───────── events ───────── */
  const setInputs = d => { mutate(s => { Object.entries(d).forEach(([k, v]) => { s.opportunity.inputs[k] = v; }); }); refresh(); };
  const compForm = (c = {}) => { const m = modal({ title: c.id ? 'Edit competitor' : 'Add competitor', body: `<div class="frm" id="cfm">${fld('Name', inp('name', c.name || ''))}<div class="frm c2">${fld('Website', inp('website', c.website || ''))}${fld('Price of their main offer ($)', inp('price', c.price || ''))}</div>${fld('How they position themselves', inp('position', c.position || ''))}${fld('What they do well', inp('strength', c.strength || ''))}${fld('Where they are weak (your opening)', inp('weak', c.weak || ''))}</div>`, actions: [c.id ? { label: 'Delete', cls: 'ghost danger', onClick: () => { mutate(s => { s.opportunity.competitors = s.opportunity.competitors.filter(x => x.id !== c.id); }); m.close(); refresh(); } } : null, { label: 'Save', cls: 'pri', onClick: () => { const f = formData($('#cfm')); if (!f.name.trim()) { toast('Name required', 'err'); return false; } mutate(s => { const L = s.opportunity.competitors; if (c.id) Object.assign(L.find(x => x.id === c.id), f); else L.push({ id: uid('k'), src: 'reported', ...f }); }); m.close(); refresh(); } }].filter(Boolean) }); };
  const addComps = items => { let n = 0; mutate(s => { items.forEach(c => { if (!s.opportunity.competitors.some(x => x.name.toLowerCase() === c.name.toLowerCase())) { s.opportunity.competitors.push({ id: uid('k'), ...c }); n++; } }); }); toast(n + ' competitors added'); refresh(); };
  const showFound = (found, note) => { $('#cres').innerHTML = `<div class="row jb mb16"><b>${found.length} found</b><span class="xs mut">${note}</span></div><div class="sc-found">${found.slice(0, 40).map((c, n) => `<label class="sc-f"><input type="checkbox" data-f="${n}" ${n < 8 ? 'checked' : ''}><div><b>${esc(c.name)}</b><div class="xs mut">${esc(c.where || '')}${c.rating ? ` · ★ ${c.rating}` : ''}${c.website ? ' · ' + esc(c.website.replace(/^https?:\/\//, '').slice(0, 24)) : ''}</div></div></label>`).join('')}</div><button class="btn pri mt16" id="addsel">Add selected</button>`; $('#addsel').onclick = () => addComps($$('[data-f]:checked', root).map(x => found[+x.dataset.f])); };

  on(root, 'click', '[data-tab]', (e, t) => { tab = t.dataset.tab; draw(); });
  on(root, 'click', '[data-go]', (e, t) => { tab = t.dataset.go; draw(); window.scrollTo(0, 0); });
  on(root, 'click', '[data-val]', (e, t) => { tab = ({ demand: 'market', size: 'market', compete: 'competitors', pain: 'customers', acq: 'economics', diff: 'validate' })[t.dataset.val] || 'validate'; draw(); });
  on(root, 'submit', '#gen', async (e, f) => {
    e.preventDefault(); const d = formData(f); setInputsQuiet(d); const base = O.matchIdeas({ skills: d.skills, interests: d.interests, capital: num(d.capital), hours: num(d.hours) });
    let extra = []; if (aiReady()) { toast('Asking the AI for custom ideas…'); try { const r = await aiJSON(`Suggest 4 realistic, specific business ideas for someone with these skills: ${d.skills}; interests: ${d.interests}; investable capital: $${d.capital}; hours/week: ${d.hours}. Favor businesses that can start with low capital. Return JSON array: [{"label":"short name","why":"one sentence on why it fits and the first step","audience":"who buys","price":number,"fit":0-100}]`, { system: 'You are a practical small-business advisor. Be realistic. No income promises.' }); extra = (Array.isArray(r) ? r : []).map(x => ({ ...x, niche: 'custom', ai: true })).slice(0, 4); } catch (x) { toast(x.message, 'err'); } }
    mutate(s => { s.opportunity.ideas = [...extra, ...base]; }); refresh();
  });
  const setInputsQuiet = d => mutate(s => { Object.entries(d).forEach(([k, v]) => { s.opportunity.inputs[k] = v; }); });
  on(root, 'click', '[data-use]', (e, t) => { const d = o().ideas[+t.dataset.use], nn = NICHES[d.niche]; mutate(s => { s.profile.niche = d.niche; s.profile.idea = d.ai ? d.label + ': ' + d.why : (nn?.out || d.label); if (d.audience) s.profile.audience = d.audience; if (d.price) s.profile.price = d.price; s.opportunity.idea = d.label; }); toast('Idea selected. Scorecard updated'); tab = 'overview'; refresh(); });
  on(root, 'submit', '#mk', (e, f) => { e.preventDefault(); const d = formData(f); const out = {}; Object.entries(d).forEach(([k, v]) => { out[k] = v === '' ? '' : num(v); }); setInputs(out); toast('Market size updated'); });
  on(root, 'submit', '#ec', (e, f) => { e.preventDefault(); const d = formData(f), out = {}; Object.entries(d).forEach(([k, v]) => { out[k] = v === '' ? '' : num(v); }); setInputs(out); });
  on(root, 'submit', '#an', (e, f) => { e.preventDefault(); setInputs(formData(f)); toast('Saved'); });
  on(root, 'submit', '#tr', async (e, f) => {
    e.preventDefault(); const q = formData(f).q.trim(); if (!q) return; const box = $('#tops'); box.innerHTML = '<span class="mut sm">Searching…</span>';
    try { const L = await O.wikiSuggest(q); box.innerHTML = L.length ? L.map(x => `<button class="btn sm" data-topic="${esc(x.title)}" data-q="${esc(q)}">${esc(x.title)}</button>`).join('') : '<span class="mut sm">No matching topics. Try broader words.</span>'; } catch { box.innerHTML = '<span class="mut sm">Could not reach Wikipedia. Check your connection.</span>'; }
  });
  on(root, 'click', '[data-topic]', async (e, t) => { t.disabled = true; try { const pts = await O.wikiTrend(t.dataset.topic); mutate(s => { s.opportunity.trend = { topic: t.dataset.topic, query: t.dataset.q, points: pts.map(p => p.v), start: pts[0]?.m, end: pts[pts.length - 1]?.m, at: Date.now() }; }); toast('Demand data added'); refresh(); } catch (x) { toast(x.message, 'err'); t.disabled = false; } });
  on(root, 'submit', '#cf', async (e, f) => {
    e.preventDefault(); const d = formData(f); if (!d.place.trim()) { toast('Enter a city', 'err'); return; } setInputsQuiet({ place: d.place }); $('#cres').innerHTML = '<span class="mut sm">Searching nearby businesses…</span>';
    try {
      let found = [], note = 'from OpenStreetMap';
      if (hubCap('places')) { try { const r = await hub.call('places.search', { query: `${d.kind} in ${d.place}` }); found = (r.places || []).map(p => ({ name: p.displayName?.text || '', where: p.formattedAddress || '', website: p.websiteUri || '', rating: p.rating, reviews: p.userRatingCount, src: 'verified' })); note = 'from Google Places'; } catch (x) { note = 'Places unavailable (' + x.message + '); showing OpenStreetMap'; } }
      if (!found.length) { const r = await O.osmSearch(d.place, d.kind); found = r.items.map(x => ({ name: x.name, where: x.address || r.place.split(',')[0], website: x.website, src: 'verified' })); }
      if (!found.length) { $('#cres').innerHTML = help('No mapped businesses found. That area may be thinly mapped. Add competitors by hand.', 'warn'); return; }
      showFound(found, note);
    } catch (x) { $('#cres').innerHTML = help(esc(x.message), 'warn'); }
  });
  on(root, 'click', '#cai', async () => {
    $('#cres').innerHTML = '<span class="mut sm">Thinking…</span>';
    try { const r = await aiJSON(`${bizContext()}\nList 6 real, well-known competitors or close alternatives for this business. Only include companies you are confident exist. JSON array: [{"name","website","price":number or null,"position":"how they position","strength","weak"}]`, { system: 'Be accurate. If unsure a company exists, leave it out. These are suggestions the user will verify.' });
      showFound((Array.isArray(r) ? r : []).map(c => ({ ...c, price: c.price || '', where: 'AI suggestion, verify before relying on it', src: 'ai' })), 'AI-suggested. Verify each one'); } catch (x) { $('#cres').innerHTML = help(esc(x.message), 'warn'); }
  });
  on(root, 'click', '#cadd', () => compForm()); on(root, 'click', '[data-ce]', (e, t) => compForm(o().competitors.find(x => x.id === t.dataset.ce)));
  on(root, 'click', '#padd', () => { const m = modal({ title: 'Add a pain point', body: `<div class="frm" id="pf">${fld('The problem', inp('pain', '', 'placeholder="e.g. Can\'t tell which contractors are reliable"'))}${fld('Their words (quote)', txa('quote', '', 2))}${fld('Link to where you found it (optional)', inp('url', '', 'placeholder="https://"'))}${fld('How painful is it?', sel('sev', [['5', '5: Urgent'], ['4', '4: Big'], ['3', '3: Moderate'], ['2', '2: Minor'], ['1', '1: Mild']], '3'))}</div>`, actions: [{ label: 'Add', cls: 'pri', onClick: () => { const f = formData($('#pf')); if (!f.pain.trim()) { toast('Describe the problem', 'err'); return false; } mutate(s => { s.opportunity.pains.push({ id: uid('p'), pain: f.pain, quote: f.quote, url: /^https?:\/\//.test(f.url) ? f.url : '', sev: +f.sev, src: f.url || f.quote ? 'verified' : 'reported' }); }); m.close(); refresh(); } }] }); });
  on(root, 'click', '[data-pd]', (e, t) => { mutate(s => { s.opportunity.pains = s.opportunity.pains.filter(x => x.id !== t.dataset.pd); }); refresh(); });
  on(root, 'click', '#pai', async () => { toast('Asking the AI…'); try { const r = await aiJSON(`${bizContext()}\nList 6 specific pain points this audience likely has, phrased like they would say them. JSON array: [{"pain":"","quote":"a plausible first-person phrasing","sev":1-5}]`, { system: 'These are hypotheses to validate, not facts.' }); mutate(s => { (Array.isArray(r) ? r : []).slice(0, 6).forEach(x => s.opportunity.pains.push({ id: uid('p'), pain: x.pain, quote: '', note: x.quote, sev: +x.sev || 3, src: 'ai' })); }); refresh(); toast('Added as hypotheses. Back them with real quotes'); } catch (x) { toast(x.message, 'err'); } });
  on(root, 'click', '#ppull', () => { const seen = new Set((o().pains || []).map(p => p.pain)); let n = 0; mutate(s => { s.contacts.forEach(c => Object.entries(c.fields || {}).forEach(([k, v]) => { if (/challenge|struggle|problem|biggest|obstacle|goal|why/i.test(k) && String(v).length > 12 && !seen.has(String(v).slice(0, 120))) { seen.add(String(v).slice(0, 120)); s.opportunity.pains.push({ id: uid('p'), pain: String(v).slice(0, 120), quote: String(v).slice(0, 300), sev: 3, src: 'verified' }); n++; } })); }); toast(n ? n + ' answers added from your forms' : 'No matching answers in your forms yet'); refresh(); });

  draw(); return () => { };
}
