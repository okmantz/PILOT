import { $, $$, on, ic } from '../core/dom.js';
import { db, mutate } from '../core/store.js';
import { pageHead, esc, toast, modal, fld, inp, txa, sel, empty, confirmBox, badge, help } from '../core/ui.js';
import { uid, fmt, num } from '../core/util.js';
import { offerScore } from '../engine/metrics.js';
import { kitVars, offerFrom, createPage, TIERS, tierOf } from '../data/kit.js';

export default function view(root, { go, query }) {
  let cur = null;
  const tips = () => { const o2 = db().offers.find(x => x.id === cur), t = []; if (+o2.scores.likelihood < 7) t.push('Raise believability: add proof, a named mechanism, case studies or a guarantee.'); if (+o2.scores.time > 6) t.push('Shorten time-to-first-result: add a fast-start bonus or quick-win module.'); if (+o2.scores.effort > 6) t.push('Reduce effort: templates, done-with-you calls, checklists, automation.'); if (+o2.scores.dream < 7) t.push('Sharpen the dream outcome: promise something more specific and more valuable.'); if (!o2.link) t.push('Add a checkout link — no link, no revenue.'); $('#tips').innerHTML = t.length ? `<div class="callout"><span>${ic('sparkles', 18)}</span><div class="sm"><b>How to improve this offer</b><ul style="margin:6px 0 0;padding-left:18px">${t.map(x => `<li>${x}</li>`).join('')}</ul></div></div>` : help('This is a strong offer. Next: put it on a page and test it with real traffic.', 'ok'); const v = offerScore(o2), b = $('#scv'); b.textContent = v + '/10'; b.className = 'badge ' + (v >= 7 ? 'ok' : v >= 5 ? 'warn' : 'bad'); };

  const rates = () => ({ entry: 5, core: 20, upsell: 15, ...(db().ladderRates || {}) });
  const ladderMath = () => {
    const s = db(), r = rates(), by = t => s.offers.filter(o => (o.tier || 'core') === t), px = t => by(t).length ? Math.max(...by(t).map(o => +o.price || 0)) : 0, leads = 100;
    const entryN = by('entry').length ? leads * r.entry / 100 : 0, coreN = by('core').length ? (by('entry').length ? entryN : leads) * r.core / 100 : 0, upN = by('upsell').length ? coreN * r.upsell / 100 : 0;
    const rev = entryN * px('entry') + coreN * px('core') + upN * px('upsell');
    return `<div class="card pad mt16"><div class="row jb wrap mb16" style="gap:10px"><div><h3>Ladder math</h3><p class="sm mut">What 100 new leads could be worth. Adjust the rates to your real numbers as data comes in.</p></div><div class="lm-total"><span class="xs mut">Revenue per 100 leads</span><b>${fmt.money(Math.round(rev))}</b><span class="xs mut">${fmt.money(Math.round(rev / leads))} per lead</span></div></div>
      <div class="grid g3">${[['entry', 'Lead → entry offer', 'Share of leads who buy the small offer'], ['core', by('entry').length ? 'Entry buyer → core' : 'Lead → core', 'Share who buy the main offer'], ['upsell', 'Core buyer → upsell', 'Share who take the upgrade']].map(([k, l, h]) => `<label class="fld"><span>${l}: <b data-lv="${k}">${r[k]}</b>%</span><input type="range" min="0" max="${k === 'entry' ? 30 : 60}" value="${r[k]}" data-lr="${k}"><small>${h}</small></label>`).join('')}</div></div>`;
  };
  const list = () => {
    const s = db(); cur = null;
    root.innerHTML = pageHead('Offers & ladder', 'Customers rarely buy the biggest thing first. A ladder gives every visitor a next step: a free win, a small purchase, your main offer, then an upgrade.', `<button class="btn pri" id="new">${ic('plus', 16)} New offer</button>`) +
      `<div class="lad">${TIERS.map((t, i) => { const os = s.offers.filter(o => (o.tier || 'core') === t.id); return `<div class="lad-col" style="--tc:${t.color}"><div class="lad-h"><span class="lad-ic">${ic(t.icon, 16)}</span><div><b>${t.name}</b><div class="xs mut">${t.range}</div></div>${i < 3 ? `<span class="lad-ar">${ic('chevR', 16)}</span>` : ''}</div><p class="xs mut lad-d">${t.desc}</p>${os.map(o => { const sc = offerScore(o); return `<div class="card pad hov lad-o" data-o="${o.id}"><div class="row jb" style="gap:8px"><b class="ell">${esc(o.name)}</b>${t.id !== 'freebie' ? badge(sc + '/10', sc >= 7 ? 'ok' : sc >= 5 ? 'warn' : 'bad') : ''}</div><p class="xs mut mt8 lad-p">${esc(o.promise)}</p><div class="row jb mt8"><span class="b" style="font-size:18px">${o.price ? fmt.money(o.price) : 'Free'}</span><span class="xs mut">${o.link ? 'Link set' : 'No link yet'}</span></div></div>`; }).join('')}<button class="lad-add" data-addt="${t.id}">${ic('plus', 15)} ${os.length ? 'Add another' : 'Create ' + t.name.toLowerCase()}</button></div>`; }).join('')}</div>` + ladderMath();
  };
  const edit = id => {
    const s = db(), o = s.offers.find(x => x.id === id); if (!o) return list(); cur = id;
    const sc = offerScore(o), total = (o.stack || []).reduce((t, x) => t + num(x.value), 0) + (o.bonuses || []).reduce((t, x) => t + num(x.value), 0);
    const sl = (k, l, hint) => `<label class="fld"><span>${l}: <b data-sv="${k}">${o.scores[k]}</b>/10</span><input type="range" min="1" max="10" value="${o.scores[k]}" data-sc="${k}"><small>${hint}</small></label>`;
    const items = (key, title) => `<div class="fld"><span>${title}</span><div class="col" style="gap:8px">${(o[key] || []).map((x, i) => `<div class="row"><input class="inp" data-it="${key}.${i}.name" value="${esc(x.name)}" placeholder="Item"><input class="inp" style="max-width:110px" data-it="${key}.${i}.value" value="${esc(x.value)}" type="number" placeholder="$ value"><button class="icb" data-rm="${key}.${i}">${ic('x', 16)}</button></div>`).join('')}<button class="btn sm ghost" data-add="${key}">${ic('plus', 14)} Add</button></div></div>`;
    root.innerHTML = pageHead(`<span class="mut" style="cursor:pointer" id="bk">Offers /</span> ${esc(o.name)}`, '', `<button class="btn" id="mk">${ic('globe', 16)} ${(o.tier || 'core') === 'freebie' ? 'Make opt-in page' : 'Make sales page'}</button><button class="btn danger" id="del">${ic('trash', 16)} Delete</button>`) + `<div class="grid g2"><div class="card pad"><div class="frm" id="of">
      ${fld('Where it sits in your ladder', sel('tier', TIERS.map(t => [t.id, t.name + ' · ' + t.short]), o.tier || 'core'))}${fld('Offer name', inp('name', o.name))}${fld('The promise (specific result, for whom, how fast)', txa('promise', o.promise, 2))}
      <div class="frm c2">${fld('Price ($, 0 = free)', inp('price', o.price, 'type="number"'))}${fld('Payment type', sel('payType', ['one-time', 'monthly', 'payment plan', 'free / lead'], o.payType))}</div>
      ${fld('Checkout / payment link', inp('link', o.link, 'placeholder="https://buy.stripe.com/…"'), 'Stripe Payment Link, PayPal, Whop, Gumroad, Shopify — anything that takes payment.')}
      ${items('stack', 'What’s included (value stack)')}${items('bonuses', 'Bonuses')}
      ${fld('Guarantee', txa('guarantee', o.guarantee, 2))}${fld('Scarcity / urgency (real only)', inp('scarcity', o.scarcity, 'placeholder="e.g. 10 new clients per month"'))}</div></div>
    <div class="col"><div class="card pad"><div class="row jb mb16"><h3>Offer strength</h3><span class="badge ${sc >= 7 ? 'ok' : sc >= 5 ? 'warn' : 'bad'}" style="font-size:15px" id="scv">${sc}/10</span></div>
      <div class="frm">${sl('dream', 'Dream outcome', 'How desirable is the result? 10 = life-changing.')}${sl('likelihood', 'Likelihood of success', 'How believable is it? Add proof & mechanism to raise this.')}${sl('time', 'Time delay', 'How long until they see results? 1 = instant, 10 = years.')}${sl('effort', 'Effort & sacrifice', 'How hard is it for them? 1 = effortless (done-for-you).')}</div>
      <div id="tips" class="mt16"></div></div>
    <div class="card pad"><h3 class="mb16">Offer preview</h3><div style="border:1px solid var(--line2);border-radius:16px;padding:22px;background:var(--bg2)"><div class="up">${esc(o.audience)}</div><h2 style="margin:8px 0">${esc(o.name)}</h2><p class="mut">${esc(o.promise)}</p><div class="hr"></div>${[...(o.stack || []).map(x => ['✓', x]), ...(o.bonuses || []).map(x => ['🎁', x])].map(([i, x]) => `<div class="row jb sm" style="padding:5px 0"><span>${i} ${esc(x.name)}</span><span class="mut">${fmt.money(num(x.value))}</span></div>`).join('')}<div class="hr"></div><div class="row jb"><span class="mut">Total value</span><s class="mut">${fmt.money(total)}</s></div><div class="row jb"><b>Your price today</b><b style="font-size:26px" class="grad-t">${o.price ? fmt.money(o.price) : 'Free'}</b></div><p class="xs mut mt8">🛡 ${esc(o.guarantee)}</p></div></div></div></div>`;
    tips();
    $('#bk').onclick = list; $('#del').onclick = async () => { if (await confirmBox('Delete this offer?', { yes: 'Delete' })) { mutate(s => { s.offers = s.offers.filter(x => x.id !== id); }); list(); } };
    $('#mk').onclick = () => { const free = (o.tier || 'core') === 'freebie', p = createPage(free ? 'optin' : 'sales', o.name + (free ? ' — Opt-in page' : ' — Sales page')); toast(free ? 'Opt-in page created' : 'Sales page created'); go('/sites/' + p.id); };
  };
  const add = (tier = 'core') => { const o = offerFrom(kitVars(), tier); mutate(s => s.offers.push(o)); edit(o.id); toast(tierOf(o).name + ' generated. Make it yours.'); };
on(root, 'input', '#of [name]', e => { const el = e.target; mutate(s => { s.offers.find(x => x.id === cur)[el.name] = el.type === 'number' ? +el.value : el.value; }); });
on(root, 'change', '#of [name=price], #of [name=tier]', () => edit(cur));
on(root, 'input', '[data-sc]', (e, t) => { mutate(s => { s.offers.find(x => x.id === cur).scores[t.dataset.sc] = +t.value; }); $(`[data-sv=${t.dataset.sc}]`).textContent = t.value; tips(); });
on(root, 'input', '[data-it]', (e, t) => { const [k, i, f] = t.dataset.it.split('.'); mutate(s => { s.offers.find(x => x.id === cur)[k][+i][f] = f === 'value' ? +t.value : t.value; }); });
on(root, 'change', '[data-it]', () => edit(cur));
on(root, 'click', '[data-add]', (e, t) => { mutate(s => s.offers.find(x => x.id === cur)[t.dataset.add].push({ name: '', value: 0 })); edit(cur); });
on(root, 'click', '[data-rm]', (e, t) => { const [k, i] = t.dataset.rm.split('.'); mutate(s => s.offers.find(x => x.id === cur)[k].splice(+i, 1)); edit(cur); });
  const addPick = () => { const m = modal({ title: 'What kind of offer?', body: `<div class="col" style="gap:10px">${TIERS.map(t => `<button class="card pad hov" data-pt="${t.id}" style="text-align:left;border-left:3px solid ${t.color}"><b>${t.name}</b> <span class="mut xs">· ${t.range}</span><div class="sm mut mt8">${t.desc}</div></button>`).join('')}</div>`, actions: [{ label: 'Cancel', cls: 'ghost' }] }); m.el.addEventListener('click', e => { const b = e.target.closest('[data-pt]'); if (b) { m.close(); add(b.dataset.pt); } }); };
  const qt = query && query.tier; if (qt && TIERS.some(t => t.id === qt)) { const has = db().offers.some(o => (o.tier || 'core') === qt); if (has) list(); else add(qt); } else list();
  on(root, 'click', '#new,#new2', () => addPick()); on(root, 'click', '[data-addt]', (e, t) => add(t.dataset.addt)); on(root, 'input', '[data-lr]', (e, t) => { mutate(s => { s.ladderRates = { ...rates(), [t.dataset.lr]: +t.value }; }); $(`[data-lv=${t.dataset.lr}]`).textContent = t.value; });
  on(root, 'change', '[data-lr]', () => list()); on(root, 'click', '[data-o]', (e, t) => edit(t.dataset.o));
}
