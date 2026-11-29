import { $, $$, on, ic } from '../core/dom.js';
import { db, mutate } from '../core/store.js';
import { esc, toast, sel, badge } from '../core/ui.js';
import { uid, copy, download, toCSV, slug, DAY, fmt } from '../core/util.js';
import { kitVars } from '../data/kit.js';
import { ai, aiReady, COPY_SYS } from '../core/ai.js';
import { addTask } from '../engine/crm.js';
import { pageHtml, siteBase, exportCtx } from './publish.js';
import * as FX from '../engine/seofix.js';
import { coreOffer } from '../core/store.js';
import * as S from '../engine/seo.js';

/* Research → Angles & keywords → SEO studio. One place for keywords, briefs, on-page checks, schema, paid search and a content plan. */
const TABS = [['explore', 'Keyword explorer', 'search'], ['brief', 'Content brief', 'file'], ['onpage', 'On-page checker', 'check'], ['audit', 'Site audit', 'shield'], ['xray', 'Competitor X-ray', 'target'], ['schema', 'Schema & sitemap', 'code'], ['ads', 'Paid search', 'megaphone'], ['plan', 'Content plan', 'calendar']];
const ui = { tab: 'explore', seed: '', rows: [], live: null, busy: false, filter: 'all', view: 'list', brief: null, ai: '', op: { kw: '', title: '', desc: '', h1: '', body: '', pageId: '', facts: null }, xr: { url: '', data: null, err: '' }, sc: { type: 'Organization', d: {} }, ads: { heads: [], descs: [] }, weeks: 8 };
const seo = () => { const s = db(); s.seo = s.seo || {}; s.seo.keywords ||= []; s.seo.briefs ||= []; s.seo.plan ||= []; s.seo.pagekw ||= {}; return s.seo; };
const ctx = () => { const k = kitVars(), p = db().profile; return { k, terms: [...(k.kw || []), p.audience, p.outcome, k.biz].filter(Boolean).flatMap(S.content) }; };
const meter = n => { const [l, t] = S.fitLabel(n); return `<span class="seo-fit ${t}"><i style="width:${n}%"></i></span><b class="seo-fn">${n}</b><span class="xs mut">${l}</span>`; };
const scoreRing = (n, size = 92) => { const c = n >= 80 ? 'var(--ok)' : n >= 55 ? 'var(--warn)' : 'var(--bad)', r = 40, L = 2 * Math.PI * r; return `<svg class="seo-ring" width="${size}" height="${size}" viewBox="0 0 100 100"><circle cx="50" cy="50" r="${r}" fill="none" stroke="var(--line)" stroke-width="9"/><circle cx="50" cy="50" r="${r}" fill="none" stroke="${c}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${(L * n / 100).toFixed(1)} ${L}" transform="rotate(-90 50 50)"/><text x="50" y="57" text-anchor="middle" font-size="26" font-weight="800" fill="currentColor">${n}</text></svg>`; };
const lvlIc = l => l === 'ok' ? `<span class="seo-dot ok">${ic('check', 12)}</span>` : l === 'warn' ? `<span class="seo-dot warn">!</span>` : `<span class="seo-dot bad">${ic('x', 12)}</span>`;
const checksHtml = r => `<div class="seo-checks">${r.checks.map(c => `<div class="seo-chk ${c.lvl}">${lvlIc(c.lvl)}<div><b class="sm">${esc(c.label)}</b>${c.tip ? `<div class="xs mut">${esc(c.tip)}</div>` : ''}</div></div>`).join('')}</div>`;
const pages = () => db().pages.filter(p => p.type !== 'thanks');
/* ---------- one-click fixes ---------- */
const fixCtx = p => ({ brand: db().brand, kw: seo().pagekw[p.id] || ui.op.kw || '', k: kitVars(), library: db().library, base: (() => { try { return siteBase(); } catch { return ''; } })(), offer: coreOffer(db())?.name || '', html: pageHtml(p), render: exportCtx() });
const fixesOf = pid => { const p = db().pages.find(x => x.id === pid); if (!p) return []; try { return FX.plan(p, fixCtx(p)); } catch (e) { console.warn(e); return []; } };
const fixCard = (f, n) => {
  const head = `<div class="fx-h"><div><b>${esc(f.label)}</b><div class="xs mut">${esc(f.why || '')}</div></div></div>`;
  if (f.kind === 'manual') return `<div class="fx">${head}</div><p class="sm mut" style="margin:6px 0 0">${esc(f.why)}</p></div>`;
  if (f.kind === 'alt') return `<div class="fx" data-fx="${n}">${head}<button class="btn pri sm" data-fx-apply="${n}">Apply all</button></div><div class="fx-alts">${f.items.map((it, i) => `<div class="fx-alt">${it.src && !it.src.startsWith('data:') || it.src ? `<img src="${esc(it.src)}" alt="">` : '<span></span>'}<div style="flex:1"><input class="inp" data-alt="${n}:${i}" value="${esc(it.options[0] || '')}" placeholder="Describe this image"><div class="row wrap" style="gap:4px;margin-top:4px">${it.options.slice(1).map(o => `<button class="chip" data-alt-pick="${n}:${i}" data-v="${esc(o)}">${esc(o.length > 38 ? o.slice(0, 36) + '…' : o)}</button>`).join('')}</div></div></div>`).join('')}</div></div>`;
  if (f.kind === 'block') return `<div class="fx" data-fx="${n}">${head}<button class="btn pri sm" data-fx-apply="${n}">Add it</button></div><p class="sm mut" style="margin:6px 0 0">${esc(f.preview.length > 220 ? f.preview.slice(0, 218) + '…' : f.preview)}</p></div>`;
  if (f.kind === 'flag') return `<div class="fx" data-fx="${n}">${head}<button class="btn pri sm" data-fx-apply="${n}">Turn on</button></div></div>`;
  if (!f.options.length) return `<div class="fx">${head}</div><p class="sm mut" style="margin:6px 0 0">${esc(f.hint || '')}</p></div>`;
  return `<div class="fx" data-fx="${n}">${head}<button class="btn pri sm" data-fx-apply="${n}">Apply</button></div><div class="fx-opts">${f.options.map((o, i) => `<label class="fx-o"><input type="radio" name="fx${n}" value="${i}" ${i ? '' : 'checked'}><span>${esc(o)}${f.max ? ` <small class="mut">${o.length}/${f.max}</small>` : ''}</span></label>`).join('')}${f.kind === 'text' ? `<input class="inp" data-fx-custom="${n}" placeholder="Or write your own…" maxlength="${f.max || 200}">` : ''}</div></div>`;
};
function fixPanel(pid) {
  const fx = FX.fixable(fixesOf(pid)), all = fixesOf(pid), snap = seo().undo?.[pid], man = all.filter(f => f.kind === 'manual');
  if (!all.length) return `<div class="card pad mt16 fx-ok">${ic('check', 20)} <div><b>Nothing left to fix on this page</b><div class="xs mut">Republish to make your latest changes live.</div></div>${snap ? `<button class="btn sm ghost" data-fx-undo="${pid}">Undo last auto-fix</button>` : ''}</div>`;
  ui.fx = all;
  return `<div class="card pad mt16 fx-box"><div class="row jb wrap" style="gap:10px"><div><h3>Fix it for me</h3><div class="sm mut">${fx.length} issue${fx.length === 1 ? '' : 's'} PILOT can fix in one click. Pick a suggestion, or fix everything at once.</div></div><div class="row" style="gap:8px">${snap ? `<button class="btn ghost sm" data-fx-undo="${pid}">Undo</button>` : ''}${fx.length ? `<button class="btn pri" data-fx-all="${pid}">${ic('sparkles', 16)} Fix all ${fx.length}</button>` : ''}</div></div><div class="fx-list mt16">${all.map((f, n) => `<div class="fxc">${fixCard(f, n)}`).join('')}</div></div>`;
}
function autoFix(pid) {
  const p = db().pages.find(x => x.id === pid); if (!p) return 0; const fx = FX.fixable(fixesOf(pid)); if (!fx.length) return 0;
  mutate(s => { const pg = s.pages.find(x => x.id === pid); s.seo.undo = s.seo.undo || {}; s.seo.undo[pid] = FX.snapshot(pg); fx.forEach(f => FX.apply(pg, f, f.options?.[0])); });
  return fx.length;
}
const origin = () => { try { const b = siteBase(); return /\/\/(\.|\/|$)/.test(b) || !b ? 'https://yourdomain.com' : b.replace(/\/+$/, ''); } catch { return 'https://yourdomain.com'; } };

/* ---------- tabs ---------- */
function explore() {
  const sv = seo().keywords, have = new Set(sv.map(x => x.kw)), rows = ui.rows.filter(r => ui.filter === 'all' || r.intent === ui.filter);
  const row = r => `<div class="seo-row"><label class="seo-chkbox"><input type="checkbox" data-sv="${esc(r.kw)}" ${have.has(r.kw) ? 'checked' : ''}></label><div class="seo-kw"><b>${esc(r.kw)}</b><div class="xs mut">${esc(S.INTENT_META[r.intent].use)}</div></div>${badge(S.INTENT_META[r.intent].label, S.INTENT_META[r.intent].tone)}<div class="seo-fitwrap">${meter(r.fit)}</div><button class="btn sm ghost" data-brief="${esc(r.kw)}">${ic('file', 13)} Brief</button></div>`;
  const list = ui.view === 'cluster' ? S.cluster(rows.map(r => r.kw)).map(g => `<div class="seo-grp"><div class="up mb8">${esc(g.name)} · ${g.items.length}</div>${g.items.map(k => row(ui.rows.find(r => r.kw === k))).join('')}</div>`).join('') : rows.map(row).join('');
  return `<div class="seo-bar"><input class="inp" id="seo-seed" placeholder="Enter a topic, service or product (e.g. “prop firm evaluation”)" value="${esc(ui.seed)}"><button class="btn pri" id="seo-go" ${ui.busy ? 'disabled' : ''}>${ic('search', 15)} ${ui.busy ? 'Finding…' : 'Find keywords'}</button></div>
  <p class="xs mut mt8">Pulls live suggestions when your browser allows it, then adds question, comparison and buyer-intent variations. ${ui.live === false ? '<b>Live suggestions were blocked by the browser, so these are generated variations.</b>' : ui.live ? 'Live suggestions included.' : ''} The score is how good a target the phrase is for a new site (intent, specificity, relevance). It is not search volume. Check volume in Google Keyword Planner or Search Console.</p>
  ${ui.rows.length ? `<div class="row jb wrap mt16" style="gap:10px"><div class="seg">${[['all', 'All'], ['transactional', 'Buy'], ['commercial', 'Compare'], ['informational', 'Learn']].map(([v, l]) => `<button data-sf="${v}" class="${ui.filter === v ? 'on' : ''}">${l}</button>`).join('')}</div><div class="row" style="gap:8px"><div class="seg"><button data-sview="list" class="${ui.view === 'list' ? 'on' : ''}">List</button><button data-sview="cluster" class="${ui.view === 'cluster' ? 'on' : ''}">Clusters</button></div><button class="btn sm" id="seo-top">${ic('plus', 13)} Save top 10</button></div></div><div class="seo-list mt12">${list || '<p class="sm mut pad">Nothing in this filter.</p>'}</div>` : `<div class="seo-empty">${ic('search', 28)}<b>Start with one phrase</b><span class="sm mut">Your customers’ problem, your service, or a competitor. You will get dozens of ideas sorted by how worth targeting they are.</span></div>`}
  ${sv.length ? `<div class="mt24"><div class="row jb mb8"><div class="up">Saved keywords (${sv.length})</div><span class="row" style="gap:6px"><button class="btn sm ghost" id="seo-csv">${ic('download', 13)} CSV</button><button class="btn sm ghost" id="seo-clr">Clear</button></span></div><div class="row wrap" style="gap:6px">${sv.map(x => `<span class="chip on">${esc(x.kw)} <button class="icb" data-rm="${x.id}" style="width:18px;height:18px">${ic('x', 12)}</button></span>`).join('')}</div></div>` : ''}`;
}
function briefTab() {
  const b = ui.brief, sv = seo().keywords;
  return `<div class="seo-bar"><input class="inp" id="seo-bk" list="seo-dl" placeholder="Target keyword for the page or post" value="${esc(b?.kw || '')}"><datalist id="seo-dl">${sv.map(x => `<option value="${esc(x.kw)}">`).join('')}</datalist><button class="btn pri" id="seo-mkb">${ic('wand', 15)} Build brief</button></div>
  ${b ? `<div class="grid g2 mt16"><div class="card pad"><div class="row jb mb8"><h3>Plan</h3>${badge(S.INTENT_META[b.intent].label + ' intent', S.INTENT_META[b.intent].tone)}</div><p class="sm"><b>Format:</b> ${esc(b.format)}</p><p class="sm mt8"><b>Length:</b> ${b.words} words</p><div class="hr"></div><div class="up mb8">Title options</div>${b.titles.map(t => `<div class="seo-opt"><span>${esc(t)}</span><small class="${t.length > 60 ? 'bad' : ''}">${t.length}</small><button class="icb" data-cp="${esc(t)}">${ic('copy', 14)}</button></div>`).join('')}<div class="up mt16 mb8">Meta description options</div>${b.metas.map(t => `<div class="seo-opt"><span>${esc(t)}</span><small>${t.length}</small><button class="icb" data-cp="${esc(t)}">${ic('copy', 14)}</button></div>`).join('')}</div>
  <div class="card pad"><h3 class="mb8">Outline</h3><div class="seo-h1"><span>H1</span>${esc(b.h1)}</div>${b.h2.map((h, i) => `<div class="seo-h2"><span>H2</span>${esc(h)}</div>`).join('')}<div class="up mt16 mb8">FAQ (H3 + FAQ schema)</div>${b.faqs.map(f => `<div class="seo-h2 h3"><span>H3</span>${esc(f)}</div>`).join('')}</div></div>
  <div class="grid g2 mt16"><div class="card pad"><h3 class="mb8">Related phrases to work in</h3><div class="row wrap" style="gap:6px">${b.related.map(r => `<span class="chip">${esc(r)}</span>`).join('')}</div><div class="hr"></div><h4 class="mb8">Writing rules</h4><ul class="seo-rules">${b.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul></div>
  <div class="card pad"><h3 class="mb8">Draft it</h3><p class="sm mut mb16">Copy the full brief to hand to a writer, or have AI write a first draft you then edit and make your own.</p><div class="row wrap" style="gap:8px"><button class="btn" id="seo-cpb">${ic('copy', 14)} Copy brief</button><button class="btn" id="seo-dlb">${ic('download', 14)} Download .txt</button><button class="btn" id="seo-plan1">${ic('calendar', 14)} Add to content plan</button><button class="btn pri" id="seo-ai" ${aiReady() ? '' : 'disabled title="Add an AI key in Settings"'}>${ic('sparkles', 14)} Draft with AI</button></div>${aiReady() ? '' : '<p class="xs mut mt8">AI drafting is optional. Add a key in Settings → Integrations.</p>'}${ui.ai ? `<textarea class="inp mt16" id="seo-aiout" rows="14">${esc(ui.ai)}</textarea><div class="row mt8" style="gap:8px"><button class="btn sm" data-cp-id="seo-aiout">${ic('copy', 13)} Copy</button><button class="btn sm ghost" id="seo-op">Check it in the On-page checker</button></div>` : ''}</div></div>` : '<div class="seo-empty">' + ic('file', 28) + '<b>Get a ready-to-write brief</b><span class="sm mut">Title and meta options, a full outline, FAQs, related phrases and the rules to follow. Pick a keyword above or type one.</span></div>'}`;
}
function serp(title, desc, url) { const t = title || 'Your page title shows here', d = desc || 'Your meta description shows here. Write something that makes searchers want to click.'; return `<div class="seo-serp"><div class="seo-serp-u">${esc(url || origin())}</div><div class="seo-serp-t">${esc(t.length > 60 ? t.slice(0, 58) + '…' : t)}</div><div class="seo-serp-d">${esc(d.length > 160 ? d.slice(0, 157) + '…' : d)}</div></div>`; }
function onpageResult() {
  const o = ui.op, f = o.facts || {}, p = { ...f, title: o.title, desc: o.desc, h1: o.h1 ? [o.h1] : f.h1 || [], h2: f.h2 || [], text: o.body || f.text || '', og: f.og, links: f.links }, r = S.analyze(p, o.kw), tt = S.topTerms(p.text, 8), d = o.kw ? S.density(p.text, o.kw) : null;
  return `<div class="row" style="gap:18px;align-items:center">${scoreRing(r.score)}<div><b>${r.score >= 80 ? 'Strong' : r.score >= 55 ? 'Decent. A few fixes will help' : 'Needs work'}</b><div class="xs mut">${r.words} words · ${esc(r.readability.label)}${d ? ` · “${esc(o.kw)}” ×${d.count} (${d.pct}%)` : ''}</div></div></div>${serp(o.title, o.desc)}${checksHtml(r)}${tt.words.length ? `<div class="up mt16 mb8">Most-used words</div><div class="row wrap" style="gap:6px">${tt.words.map(([w, n]) => `<span class="chip">${esc(w)} <b>${n}</b></span>`).join('')}</div>` : ''}`;
}
function onpage() {
  const o = ui.op, ps = pages();
  return `<div class="grid g2"><div class="card pad"><div class="row jb mb8"><h3>Your page</h3></div><div class="row" style="gap:8px"><select class="inp" id="op-page"><option value="">Pick one of your pages…</option>${ps.map(p => `<option value="${p.id}" ${o.pageId === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select><button class="btn" id="op-load">Load</button></div><p class="xs mut mt8">Or paste your own title, description and copy below. Works for any page, blog post or email landing page.</p>
  <label class="fld mt16"><span>Target keyword</span><input class="inp" id="op-kw" value="${esc(o.kw)}" placeholder="the phrase you want this page to rank for"></label>
  <label class="fld"><span>Page title <small class="mut" id="op-tl">${o.title.length}/60</small></span><input class="inp" id="op-title" value="${esc(o.title)}"></label>
  <label class="fld"><span>Meta description <small class="mut" id="op-dl">${o.desc.length}/160</small></span><textarea class="inp" id="op-desc" rows="2">${esc(o.desc)}</textarea></label>
  <label class="fld"><span>H1 headline</span><input class="inp" id="op-h1" value="${esc(o.h1)}"></label>
  <label class="fld"><span>Page copy</span><textarea class="inp" id="op-body" rows="12" placeholder="Paste the text of your page or article">${esc(o.body)}</textarea></label>
  ${o.pageId ? `<div class="row" style="gap:8px"><button class="btn pri" id="op-apply">${ic('check', 14)} Save title and description to this page</button></div>` : ''}${o.kw && !o.title ? `<div class="row mt8" style="gap:8px"><button class="btn sm ghost" id="op-ideas">Suggest title and description</button></div>` : ''}</div>
  <div class="card pad" id="op-res">${onpageResult()}</div></div>${o.pageId ? `<div id="fx-box">${fixPanel(o.pageId)}</div>` : ''}`;
}
function auditRows() {
  const pk = seo().pagekw;
  return pages().map(p => { let r = null; try { const f = S.parseHtml(pageHtml(p)); r = { f, a: S.analyze(f, pk[p.id] || '') }; } catch { /* skip */ } return { p, r }; });
}
function audit() {
  const rows = auditRows(), pk = seo().pagekw;
  if (!rows.length) return `<div class="seo-empty">${ic('shield', 28)}<b>No pages yet</b><span class="sm mut">Build a page in Websites or Funnels, then audit it here.</span></div>`;
  const avg = Math.round(rows.reduce((t, x) => t + (x.r?.a.score || 0), 0) / rows.length), issues = rows.reduce((t, x) => t + (x.r?.a.checks.filter(c => c.lvl !== 'ok').length || 0), 0);
  return `<div class="row" style="gap:18px;align-items:center;margin-bottom:16px">${scoreRing(avg, 84)}<div><b>Site health: ${avg}/100</b><div class="xs mut">${rows.length} page${rows.length > 1 ? 's' : ''} · ${issues} thing${issues === 1 ? '' : 's'} to improve</div></div>${issues ? `<button class="btn pri" id="fx-allpages" style="margin-left:auto">${ic('sparkles', 16)} Auto-fix every page</button>` : ''}</div>
  <div class="seo-list">${rows.map(({ p, r }) => `<div class="seo-aud"><div class="seo-aud-h"><div style="min-width:0"><b class="ell">${esc(p.name)}</b><div class="xs mut ell">/${esc(p.slug || '')}</div></div><input class="inp seo-aud-k" data-pk="${p.id}" placeholder="target keyword" value="${esc(pk[p.id] || '')}"><span class="seo-aud-s">${r ? scoreRing(r.a.score, 48) : '–'}</span><button class="btn sm pri" data-autofix="${p.id}" title="Apply the best suggestion for every issue">${ic('sparkles', 14)} Auto-fix</button><button class="btn sm" data-fix="${p.id}">Review</button></div>${r ? `<div class="seo-aud-i">${r.a.checks.filter(c => c.lvl !== 'ok').slice(0, 3).map(c => `<span class="seo-iss ${c.lvl}">${esc(c.label)}</span>`).join('') || '<span class="seo-iss ok">All good</span>'}</div>` : ''}</div>`).join('')}</div>`;
}
function xray() {
  const x = ui.xr, d = x.data;
  return `<div class="seo-bar"><input class="inp" id="xr-url" placeholder="https://competitor.com/their-best-page" value="${esc(x.url)}"><button class="btn pri" id="xr-go">${ic('target', 15)} X-ray page</button></div><p class="xs mut mt8">Reads a competitor’s public page and shows how it is built: headings, length, readability and the words they lean on. Use it to find what you should cover better. Never copy their text.</p>
  ${x.err ? `<div class="seo-note bad">${esc(x.err)}</div>` : ''}${d ? `<div class="grid g2 mt16"><div class="card pad"><h3 class="mb8">At a glance</h3><div class="seo-stats"><div><b>${d.words}</b><span>words</span></div><div><b>${d.heads.length}</b><span>headings</span></div><div><b>${d.rd.score}</b><span>readability</span></div></div><div class="up mt16 mb8">Structure</div>${d.heads.slice(0, 24).map(h => `<div class="seo-h2 ${h.l === 1 ? '' : h.l === 2 ? '' : 'h3'}"><span>H${h.l}</span>${esc(h.t)}</div>`).join('') || '<p class="sm mut">No headings found.</p>'}</div>
  <div class="card pad"><h3 class="mb8">Words they use most</h3><div class="row wrap" style="gap:6px">${d.tt.words.map(([w, n]) => `<span class="chip">${esc(w)} <b>${n}</b></span>`).join('')}</div>${d.tt.phrases.length ? `<div class="up mt16 mb8">Repeated phrases</div><div class="row wrap" style="gap:6px">${d.tt.phrases.map(([w, n]) => `<span class="chip on">${esc(w)} <b>${n}</b></span>`).join('')}</div>` : ''}<div class="hr"></div><h4 class="mb8">How to beat it</h4><ul class="seo-rules"><li>Cover everything in their headings, then add 2–3 sections they miss.</li><li>${d.words < 900 ? 'Their page is short. A deeper page can win.' : 'Their page is long. Win with clearer structure and a faster answer up top.'}</li><li>${d.rd.score < 55 ? 'Their copy is hard to read. Write simpler.' : 'Their copy is easy to read. Match that, then add proof they lack.'}</li><li>Add real results, screenshots or a case study. Competitors rarely do.</li></ul><button class="btn mt16" id="xr-use">${ic('wand', 14)} Build a brief from this</button></div></div>` : ''}`;
}
const SCH = [['Organization', 'Business (any)'], ['LocalBusiness', 'Local business'], ['Service', 'Service'], ['Product', 'Product / offer'], ['Course', 'Course / program'], ['Article', 'Blog article'], ['VideoObject', 'Video (VSL)'], ['FAQPage', 'FAQ page']];
function schemaDefaults() {
  const s = db(), b = s.settings.business || {}, so = s.settings.social || {}, k = kitVars(), o = s.offers[0];
  return { name: s.brand.name || '', url: origin(), logo: s.brand.logo?.startsWith?.('http') ? s.brand.logo : '', email: b.email || '', phone: b.phone || '', address: b.address || '', hours: b.hours || '', sameAs: Object.values(so).filter(v => /^https?:/i.test(v || '')).join('\n'), pname: o?.name || '', pdesc: o?.promise || k.out || '', pprice: o?.price || '', currency: 'USD', area: '', author: '', date: '', video: '', logo2: '', faqs: S.brief('x', k).faqs.slice(0, 0), faqText: '' };
}
function schemaTab() {
  const t = ui.sc.type, d = { ...schemaDefaults(), ...ui.sc.d }, f = (id, label, ph = '', tag = 'input') => `<label class="fld"><span>${label}</span>${tag === 'ta' ? `<textarea class="inp" data-sc="${id}" rows="3" placeholder="${esc(ph)}">${esc(d[id])}</textarea>` : `<input class="inp" data-sc="${id}" value="${esc(d[id])}" placeholder="${esc(ph)}">`}</label>`;
  const faqs = String(d.faqText || '').split('\n').map(l => l.split('|')).filter(x => x[0]?.trim() && x[1]?.trim()).map(x => ({ q: x[0].trim(), a: x[1].trim() }));
  const json = S.schema(t, { ...d, sameAs: String(d.sameAs).split('\n').map(x => x.trim()).filter(Boolean), faqs }), base = origin(), paths = pages().map(p => (p.slug ? p.slug + '.html' : '')).filter(Boolean);
  return `<div class="grid g2"><div class="card pad"><h3 class="mb8">Structured data (JSON-LD)</h3><p class="sm mut mb16">Helps Google understand your business and can unlock rich results (stars, FAQs, prices). Pick a type and fill it in. It is prefilled from your Settings.</p><label class="fld"><span>Type</span><select class="inp" id="sc-type">${SCH.map(([v, l]) => `<option value="${v}" ${v === t ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
  ${f('name', 'Business name')}${f('url', 'Website URL')}${['Organization', 'LocalBusiness'].includes(t) ? f('logo', 'Logo URL (https)') + f('email', 'Email') + f('phone', 'Phone') : ''}${t === 'LocalBusiness' ? f('address', 'Street address') + f('hours', 'Opening hours', 'Mo-Fr 09:00-17:00') : ''}${['Organization', 'LocalBusiness'].includes(t) ? f('sameAs', 'Social profile links (one per line)', '', 'ta') : ''}
  ${['Product', 'Course', 'Service', 'Article', 'VideoObject'].includes(t) ? f('pname', t === 'Article' ? 'Headline' : 'Name') + f('pdesc', 'Description', '', 'ta') : ''}${['Product', 'Service'].includes(t) ? f('pprice', 'Price') + f('currency', 'Currency (USD)') : ''}${t === 'Service' ? f('area', 'Area served') : ''}${t === 'Article' ? f('author', 'Author') + f('logo', 'Image URL') : ''}${t === 'VideoObject' ? f('video', 'Video file URL') + f('logo', 'Thumbnail URL') : ''}${t === 'FAQPage' ? f('faqText', 'Questions, one per line: Question | Answer', 'How long does it take? | Most people see results in 30 days.', 'ta') : ''}</div>
  <div class="col" style="gap:16px"><div class="card pad"><div class="row jb mb8"><h4>Your code</h4><button class="btn sm" id="sc-copy">${ic('copy', 13)} Copy tag</button></div><textarea class="inp code" rows="14" readonly id="sc-out">${esc(S.schemaTag(json))}</textarea><p class="xs mut mt8">Paste inside the <code>&lt;head&gt;</code> of your page (Settings on your host, or the page’s custom-code area). Test at search.google.com/test/rich-results.</p></div>
  <div class="card pad"><h4 class="mb8">Sitemap and robots.txt</h4><p class="sm mut mb16">Upload both to the root of your site, then submit the sitemap in Google Search Console.</p><div class="row wrap" style="gap:8px"><button class="btn" id="sm-dl">${ic('download', 14)} sitemap.xml</button><button class="btn" id="rb-dl">${ic('download', 14)} robots.txt</button></div><p class="xs mut mt8">${paths.length} page${paths.length === 1 ? '' : 's'} from <b>${esc(base)}</b>. ${paths.length ? '' : 'Add pages first.'}</p></div></div></div>`;
}
function adsTab() {
  const sv = seo().keywords.map(x => x.kw), k = kitVars(), a = ui.ads;
  if (!a.heads.length) { a.heads = [k.biz, `${k.cta}`, 'Free Guide Inside', 'Trusted by Real Clients', 'See How It Works', 'Start Today', 'Proven Step-By-Step Plan', 'Book Your Free Call'].map(x => S.trunc(String(x), 30)); a.descs = [S.trunc(`${String(k.out || '').replace(/\.$/, '')}. Clear plan, real support.`, 90), 'See exactly how it works and what to expect. No pressure.', 'Join people already getting results. Start with the free guide.'].map(x => S.trunc(x, 90)); }
  const mt = S.matchTypes(sv), issues = S.rsaCheck(a.heads, a.descs);
  return `<div class="grid g2"><div class="card pad"><h3 class="mb8">Keywords for Google Ads</h3>${sv.length ? `<p class="sm mut mb16">From your saved keywords. Start with phrase and exact match. Add broad later once you have conversions.</p><div class="seg mb8" id="mt-seg">${['phrase', 'exact', 'broad'].map(m => `<button data-mt="${m}" class="${(ui.mt || 'phrase') === m ? 'on' : ''}">${m[0].toUpperCase() + m.slice(1)}</button>`).join('')}</div><textarea class="inp code" rows="8" readonly id="mt-out">${esc(mt[ui.mt || 'phrase'].join('\n'))}</textarea><button class="btn sm mt8" data-cp-id="mt-out">${ic('copy', 13)} Copy list</button>` : '<p class="sm mut">Save keywords in the explorer first.</p>'}<div class="hr"></div><h4 class="mb8">Negative keywords</h4><p class="xs mut mb8">Add these so you stop paying for the wrong clicks.</p><textarea class="inp code" rows="5" readonly id="neg-out">${esc(S.NEGATIVES.universal.map(n => `-${n}`).join('\n'))}</textarea><button class="btn sm mt8" data-cp-id="neg-out">${ic('copy', 13)} Copy negatives</button></div>
  <div class="card pad"><h3 class="mb8">Responsive search ad</h3><p class="sm mut mb16">Google mixes your headlines and descriptions. Write many, each different. Limits: 30 and 90 characters.</p>${a.heads.map((h, i) => `<div class="seo-cnt"><input class="inp" data-ah="${i}" value="${esc(h)}" placeholder="Headline ${i + 1}"><small class="${h.length > 30 ? 'bad' : ''}">${h.length}/30</small></div>`).join('')}<button class="btn sm ghost mb16" id="ah-add">${ic('plus', 13)} Headline</button>${a.descs.map((h, i) => `<div class="seo-cnt"><textarea class="inp" data-ad="${i}" rows="2">${esc(h)}</textarea><small class="${h.length > 90 ? 'bad' : ''}">${h.length}/90</small></div>`).join('')}${issues.length ? `<div class="mt8">${issues.map(([l, t]) => `<div class="seo-note ${l}">${esc(t)}</div>`).join('')}</div>` : '<div class="seo-note ok">Looks good.</div>'}<button class="btn mt8" id="ad-copy">${ic('copy', 14)} Copy ad text</button></div></div>`;
}
function planTab() {
  const sv = seo().keywords, pl = S.plan(sv, ui.weeks);
  return `<div class="row jb wrap mb16" style="gap:10px"><div><h3>Content plan</h3><p class="sm mut">Two pieces a week, ordered by how worth targeting each keyword is. Consistency beats volume.</p></div><label class="fld" style="margin:0;min-width:140px"><span>Weeks</span><select class="inp" id="pl-w">${[4, 8, 12].map(n => `<option ${n === ui.weeks ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
  ${pl.length ? `<div class="seo-list">${pl.map(r => `<div class="seo-row"><span class="seo-wk">W${r.week}</span><div class="seo-kw"><b>${esc(r.kw)}</b><div class="xs mut">${esc(r.format)} · /${esc(r.slug)} · ${fmt.date ? fmt.date(r.at) : new Date(r.at).toLocaleDateString()}</div></div>${badge(S.INTENT_META[r.intent].label, S.INTENT_META[r.intent].tone)}<button class="btn sm ghost" data-brief="${esc(r.kw)}">${ic('file', 13)} Brief</button></div>`).join('')}</div><div class="row mt16" style="gap:8px"><button class="btn pri" id="pl-tasks">${ic('check', 14)} Add all to my tasks</button><button class="btn" id="pl-csv">${ic('download', 14)} Export CSV</button></div>` : `<div class="seo-empty">${ic('calendar', 28)}<b>Save some keywords first</b><span class="sm mut">Use the explorer, then come back for an instant publishing schedule.</span></div>`}`;
}
const BODY = { explore, brief: briefTab, onpage, audit, xray, schema: schemaTab, ads: adsTab, plan: planTab };

export const openSeoTab = t => { if (BODY[t]) ui.tab = t; };
export function seoHtml() { return `<section class="card pad seo mb16"><div class="seo-head"><div><span class="eyebrow">SEO studio</span><h3>Get found, get clicks, get leads</h3></div><div class="seo-steps xs mut">Find keywords → write the brief → check the page → publish → track</div></div><div class="seo-tabs" id="seo-tabs"></div><div id="seo-body" class="mt16"></div></section>`; }

export function bindSeo(root) {
  const tabs = $('#seo-tabs', root), box = $('#seo-body', root); if (!box) return;
  const draw = () => { tabs.innerHTML = TABS.map(([id, l, i]) => `<button data-st="${id}" class="${ui.tab === id ? 'on' : ''}">${ic(i, 14)} ${l}</button>`).join(''); box.innerHTML = BODY[ui.tab](); };
  const go = (t) => { ui.tab = t; draw(); };
  const reOp = () => { const r = $('#op-res', box); if (r) r.innerHTML = onpageResult(); const a = $('#op-tl', box), b = $('#op-dl', box); if (a) a.textContent = ui.op.title.length + '/60'; if (b) b.textContent = ui.op.desc.length + '/160'; };
  const save = (kw, intent, fitv) => mutate(s => { const q = (s.seo = s.seo || { keywords: [], briefs: [], plan: [], pagekw: {} }); q.keywords = q.keywords || []; if (!q.keywords.some(x => x.kw === kw)) q.keywords.push({ id: uid('sk'), kw, intent, fit: fitv, created: Date.now() }); });
  const mkBrief = kw => { kw = String(kw || '').trim(); if (!kw) return toast('Enter a keyword first', 'warn'); const rel = ui.rows.filter(r => r.kw !== kw).map(r => r.kw).slice(0, 6); ui.brief = S.brief(kw, ctx().k, rel); ui.ai = ''; };
  on(tabs, 'click', '[data-st]', (e, t) => go(t.dataset.st));
  on(box, 'click', '[data-brief]', (e, t) => { mkBrief(t.dataset.brief); go('brief'); });
  on(box, 'click', '[data-cp]', async (e, t) => { await copy(t.dataset.cp); toast('Copied'); });
  on(box, 'click', '[data-cp-id]', async (e, t) => { await copy($('#' + t.dataset.cpId, box).value); toast('Copied'); });
  /* explorer */
  on(box, 'click', '#seo-go', async () => {
    const q = $('#seo-seed', box).value.trim(); if (!q) return toast('Type a topic first', 'warn'); ui.seed = q; ui.busy = true; draw();
    const live = await S.suggest(q), more = await Promise.all(live.live ? ['best', 'how to', 'cost'].map(m => S.suggest(m + ' ' + q).then(r => r.list).catch(() => [])) : []);
    const all = [...new Set([q.toLowerCase(), ...live.list.map(x => x.toLowerCase()), ...more.flat().map(x => x.toLowerCase()), ...S.expand(q)])].filter(x => S.wc(x) <= 9), c = ctx();
    ui.live = live.live; ui.rows = all.map(kw => ({ kw, intent: S.intentOf(kw), fit: S.fit(kw, { terms: c.terms }) })).sort((a, b) => b.fit - a.fit); ui.busy = false; ui.filter = 'all'; draw();
  });
  on(box, 'keydown', '#seo-seed', e => { if (e.key === 'Enter') $('#seo-go', box).click(); });
  on(box, 'click', '[data-sf]', (e, t) => { ui.filter = t.dataset.sf; draw(); });
  on(box, 'click', '[data-sview]', (e, t) => { ui.view = t.dataset.sview; draw(); });
  on(box, 'change', '[data-sv]', (e, t) => { const r = ui.rows.find(x => x.kw === t.dataset.sv); if (t.checked) save(r.kw, r.intent, r.fit); else mutate(s => { s.seo.keywords = s.seo.keywords.filter(x => x.kw !== r.kw); }); draw(); });
  on(box, 'click', '#seo-top', () => { ui.rows.filter(r => ui.filter === 'all' || r.intent === ui.filter).slice(0, 10).forEach(r => save(r.kw, r.intent, r.fit)); toast('Top 10 saved'); draw(); });
  on(box, 'click', '[data-rm]', (e, t) => { mutate(s => { s.seo.keywords = s.seo.keywords.filter(x => x.id !== t.dataset.rm); }); draw(); });
  on(box, 'click', '#seo-clr', () => { mutate(s => { s.seo.keywords = []; }); draw(); });
  on(box, 'click', '#seo-csv', () => download('keywords.csv', toCSV([['keyword', 'intent', 'fit score'], ...seo().keywords.map(x => [x.kw, x.intent, x.fit])]), 'text/csv'));
  /* brief */
  on(box, 'click', '#seo-mkb', () => { mkBrief($('#seo-bk', box).value); draw(); });
  on(box, 'click', '#seo-cpb', async () => { await copy(S.briefText(ui.brief)); toast('Brief copied'); });
  on(box, 'click', '#seo-dlb', () => download(slug(ui.brief.kw) + '-brief.txt', S.briefText(ui.brief)));
  on(box, 'click', '#seo-plan1', () => { const b = ui.brief; mutate(s => { const q = s.seo; if (!q.keywords.some(x => x.kw === b.kw)) q.keywords.push({ id: uid('sk'), kw: b.kw, intent: b.intent, fit: S.fit(b.kw, { terms: ctx().terms }), created: Date.now() }); }); toast('Added to your content plan'); });
  on(box, 'click', '#seo-ai', async (e, t) => {
    const b = ui.brief; t.disabled = true; t.textContent = 'Writing…';
    try { ui.ai = await ai(`Write a first draft of a ${b.format.toLowerCase()} targeting the keyword "${b.kw}".\nUse this H1: ${b.h1}\nUse these H2 sections in order:\n${b.h2.map(h => '- ' + h).join('\n')}\nEnd with an FAQ answering:\n${b.faqs.map(f => '- ' + f).join('\n')}\nRules: plain language, short paragraphs, specific examples, no hype, no income or result guarantees. Mention "${b.kw}" naturally in the first 100 words. Target ${b.words} words. Finish with one clear call to action.`, { system: COPY_SYS(), max: 2400 }); } catch (err) { toast(err.message || 'AI failed', 'bad'); }
    draw();
  });
  on(box, 'click', '#seo-op', () => { ui.op.kw = ui.brief.kw; ui.op.body = ui.ai; ui.op.h1 = ui.brief.h1; ui.op.pageId = ''; ui.op.facts = null; go('onpage'); });
  /* on-page */
  const op = ui.op;
  on(box, 'input', '#op-kw', (e, t) => { op.kw = t.value; reOp(); });
  on(box, 'input', '#op-title', (e, t) => { op.title = t.value; reOp(); });
  on(box, 'input', '#op-desc', (e, t) => { op.desc = t.value; reOp(); });
  on(box, 'input', '#op-h1', (e, t) => { op.h1 = t.value; reOp(); });
  on(box, 'input', '#op-body', (e, t) => { op.body = t.value; reOp(); });
  const loadPage = id => { const p = db().pages.find(x => x.id === id); if (!p) return; const f = S.parseHtml(pageHtml(p)); Object.assign(op, { pageId: id, facts: f, title: f.title, desc: f.desc, h1: f.h1[0] || '', body: f.text, kw: seo().pagekw[id] || op.kw }); };
  on(box, 'click', '#op-load', () => { const id = $('#op-page', box).value; if (!id) return toast('Pick a page', 'warn'); loadPage(id); draw(); });
  on(box, 'click', '#op-apply', () => { mutate(s => { const p = s.pages.find(x => x.id === op.pageId); if (p) { p.settings = p.settings || {}; p.settings.title = op.title; p.settings.desc = op.desc; } if (op.kw) s.seo.pagekw[op.pageId] = op.kw; }); toast('Saved to your page. Republish to make it live.'); });
  on(box, 'click', '#op-ideas', () => { const k = ctx().k; op.title = S.titleIdeas(op.kw, k)[0]; op.desc = S.metaIdeas(op.kw, k)[0]; draw(); });
  /* one-click fixes */
  const afterFix = () => { if (ui.op.pageId) loadPage(ui.op.pageId); draw(); };
  on(box, 'click', '[data-fx-apply]', (e, t) => { const n = +t.dataset.fxApply, f = ui.fx[n], pid = ui.op.pageId; if (!f) return; let choice;
    if (f.kind === 'alt') { f.picked = {}; f.items.forEach((it, i) => { const v = $(`[data-alt="${n}:${i}"]`, box)?.value.trim(); if (v) f.picked[i] = v; }); }
    else if (f.kind === 'text' || f.kind === 'choice') { const c = $(`[data-fx-custom="${n}"]`, box)?.value.trim(), r = $(`input[name=fx${n}]:checked`, box); choice = c || f.options[+(r?.value || 0)]; }
    mutate(s => { const pg = s.pages.find(x => x.id === pid); s.seo.undo = s.seo.undo || {}; s.seo.undo[pid] = FX.snapshot(pg); FX.apply(pg, f, choice); }); toast('Fixed. Republish to make it live.'); afterFix(); });
  on(box, 'click', '[data-alt-pick]', (e, t) => { const i = $(`[data-alt="${t.dataset.altPick}"]`, box); if (i) i.value = t.dataset.v; });
  on(box, 'click', '[data-fx-all]', (e, t) => { const n = autoFix(t.dataset.fxAll); toast(n ? `${n} fixes applied. Republish to make them live. You can undo.` : 'Nothing to fix'); afterFix(); });
  on(box, 'click', '[data-fx-undo]', (e, t) => { const pid = t.dataset.fxUndo, snap = seo().undo?.[pid]; if (!snap) return; mutate(s => { FX.restore(s.pages.find(x => x.id === pid), snap); delete s.seo.undo[pid]; }); toast('Undone'); afterFix(); });
  on(box, 'click', '[data-autofix]', (e, t) => { const n = autoFix(t.dataset.autofix); toast(n ? `${n} fixes applied to this page. Republish to make them live.` : 'Nothing to fix on this page'); draw(); });
  on(box, 'click', '#fx-allpages', () => { let n = 0, pg = 0; pages().forEach(p => { const k = autoFix(p.id); if (k) { n += k; pg++; } }); toast(n ? `${n} fixes applied across ${pg} pages. Republish to make them live.` : 'Nothing to fix'); draw(); });
  /* audit */
  on(box, 'change', '[data-pk]', (e, t) => { mutate(s => { s.seo.pagekw[t.dataset.pk] = t.value.trim(); }); draw(); });
  on(box, 'click', '[data-fix]', (e, t) => { loadPage(t.dataset.fix); go('onpage'); });
  /* x-ray */
  on(box, 'click', '#xr-go', async (e, t) => {
    let u = $('#xr-url', box).value.trim(); if (!u) return; if (!/^https?:/i.test(u)) u = 'https://' + u; ui.xr = { url: u, data: null, err: '' }; t.disabled = true; t.textContent = 'Reading…';
    try { const r = await fetch('https://r.jina.ai/' + u, { headers: { Accept: 'text/plain' } }); if (!r.ok) throw 0; const md = await r.text(), heads = [...md.matchAll(/^(#{1,4})\s+(.+)$/gm)].map(m => ({ l: m[1].length, t: m[2].replace(/[*_`\[\]]/g, '').replace(/\(http[^)]*\)/g, '').trim() })).filter(h => h.t), text = md.replace(/^#{1,6}\s.*$/gm, ' ').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`>#|]/g, ' ');
      ui.xr.data = { words: S.wc(text), heads, rd: S.readability(text), tt: S.topTerms(text, 16) }; } catch { ui.xr.err = 'Could not read that page. Some sites block this, or the address is wrong. Try another competitor page.'; }
    draw();
  });
  on(box, 'click', '#xr-use', () => { const h = ui.xr.data.tt.phrases[0]?.[0] || ui.xr.data.tt.words[0]?.[0] || ''; mkBrief(h); go('brief'); });
  /* schema */
  on(box, 'change', '#sc-type', (e, t) => { ui.sc.type = t.value; draw(); });
  on(box, 'input', '[data-sc]', (e, t) => { ui.sc.d[t.dataset.sc] = t.value; const d = { ...schemaDefaults(), ...ui.sc.d }, faqs = String(d.faqText || '').split('\n').map(l => l.split('|')).filter(x => x[0]?.trim() && x[1]?.trim()).map(x => ({ q: x[0].trim(), a: x[1].trim() })); $('#sc-out', box).value = S.schemaTag(S.schema(ui.sc.type, { ...d, sameAs: String(d.sameAs).split('\n').map(x => x.trim()).filter(Boolean), faqs })); });
  on(box, 'click', '#sc-copy', async () => { await copy($('#sc-out', box).value); toast('Copied. Paste it in your page head.'); });
  on(box, 'click', '#sm-dl', () => { const ps = pages().filter(p => p.slug).map(p => p.slug + '.html'); download('sitemap.xml', S.sitemap(origin(), ['', ...ps]), 'application/xml'); });
  on(box, 'click', '#rb-dl', () => download('robots.txt', S.robots(origin())));
  /* paid search */
  on(box, 'click', '[data-mt]', (e, t) => { ui.mt = t.dataset.mt; draw(); });
  on(box, 'input', '[data-ah]', (e, t) => { ui.ads.heads[+t.dataset.ah] = t.value; const s = t.nextElementSibling; s.textContent = t.value.length + '/30'; s.className = t.value.length > 30 ? 'bad' : ''; });
  on(box, 'input', '[data-ad]', (e, t) => { ui.ads.descs[+t.dataset.ad] = t.value; const s = t.nextElementSibling; s.textContent = t.value.length + '/90'; s.className = t.value.length > 90 ? 'bad' : ''; });
  on(box, 'click', '#ah-add', () => { ui.ads.heads.push(''); draw(); });
  on(box, 'click', '#ad-copy', async () => { await copy('HEADLINES\n' + ui.ads.heads.filter(Boolean).join('\n') + '\n\nDESCRIPTIONS\n' + ui.ads.descs.filter(Boolean).join('\n')); toast('Ad text copied'); });
  /* plan */
  on(box, 'change', '#pl-w', (e, t) => { ui.weeks = +t.value; draw(); });
  on(box, 'click', '#pl-tasks', () => { S.plan(seo().keywords, ui.weeks).forEach(r => addTask({ title: `Publish: ${r.kw} (${r.format})`, due: r.at })); toast('Added to your tasks'); });
  on(box, 'click', '#pl-csv', () => download('content-plan.csv', toCSV([['week', 'publish date', 'keyword', 'format', 'intent', 'slug'], ...S.plan(seo().keywords, ui.weeks).map(r => [r.week, new Date(r.at).toISOString().slice(0, 10), r.kw, r.format, r.intent, r.slug])]), 'text/csv'));
  void DAY; void $$;
  draw();
}
