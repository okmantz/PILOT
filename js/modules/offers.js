import { $, $$, on, ic } from '../core/dom.js';
import { db, mutate } from '../core/store.js';
import { pageHead, esc, toast, modal, fld, inp, txa, sel, empty, confirmBox, badge, help } from '../core/ui.js';
import { uid, fmt, num } from '../core/util.js';
import { offerScore } from '../engine/metrics.js';
import { kitVars, offerFrom, createPage } from '../data/kit.js';

export default function view(root, { go }) {
  let cur = null;
  const tips = () => { const o2 = db().offers.find(x => x.id === cur), t = []; if (+o2.scores.likelihood < 7) t.push('Raise believability: add proof, a named mechanism, case studies or a guarantee.'); if (+o2.scores.time > 6) t.push('Shorten time-to-first-result: add a fast-start bonus or quick-win module.'); if (+o2.scores.effort > 6) t.push('Reduce effort: templates, done-with-you calls, checklists, automation.'); if (+o2.scores.dream < 7) t.push('Sharpen the dream outcome: promise something more specific and more valuable.'); if (!o2.link) t.push('Add a checkout link — no link, no revenue.'); $('#tips').innerHTML = t.length ? `<div class="callout"><span>${ic('sparkles', 18)}</span><div class="sm"><b>How to improve this offer</b><ul style="margin:6px 0 0;padding-left:18px">${t.map(x => `<li>${x}</li>`).join('')}</ul></div></div>` : help('This is a strong offer. Next: put it on a page and test it with real traffic.', 'ok'); const v = offerScore(o2), b = $('#scv'); b.textContent = v + '/10'; b.className = 'badge ' + (v >= 7 ? 'ok' : v >= 5 ? 'warn' : 'bad'); };

  const list = () => {
    const s = db(); cur = null;
    root.innerHTML = pageHead('Offers', 'Your offer matters more than your funnel, your ads or your design. Build it, score it, improve it.', `<button class="btn pri" id="new">${ic('plus', 16)} New offer</button>`) + (s.offers.length ? `<div class="grid gauto">${s.offers.map(o => { const sc = offerScore(o); return `<div class="card pad hov" data-o="${o.id}"><div class="row jb"><b style="font-size:17px">${esc(o.name)}</b>${badge(sc + '/10', sc >= 7 ? 'ok' : sc >= 5 ? 'warn' : 'bad')}</div><p class="sm mut mt8">${esc(o.promise)}</p><div class="row jb mt16"><span class="b" style="font-size:22px">${o.price ? fmt.money(o.price) : 'Free'}</span><span class="xs mut">${o.link ? '🔗 checkout linked' : 'no checkout link yet'}</span></div></div>`; }).join('')}</div>` : empty('dollar', 'No offers yet', 'Create your first offer — PILOT pre-fills a strong starting point for your business type.', `<button class="btn pri" id="new2">${ic('sparkles', 16)} Generate my offer</button>`));
  };
  const edit = id => {
    const s = db(), o = s.offers.find(x => x.id === id); if (!o) return list(); cur = id;
    const sc = offerScore(o), total = (o.stack || []).reduce((t, x) => t + num(x.value), 0) + (o.bonuses || []).reduce((t, x) => t + num(x.value), 0);
    const sl = (k, l, hint) => `<label class="fld"><span>${l}: <b data-sv="${k}">${o.scores[k]}</b>/10</span><input type="range" min="1" max="10" value="${o.scores[k]}" data-sc="${k}"><small>${hint}</small></label>`;
    const items = (key, title) => `<div class="fld"><span>${title}</span><div class="col" style="gap:8px">${(o[key] || []).map((x, i) => `<div class="row"><input class="inp" data-it="${key}.${i}.name" value="${esc(x.name)}" placeholder="Item"><input class="inp" style="max-width:110px" data-it="${key}.${i}.value" value="${esc(x.value)}" type="number" placeholder="$ value"><button class="icb" data-rm="${key}.${i}">${ic('x', 16)}</button></div>`).join('')}<button class="btn sm ghost" data-add="${key}">${ic('plus', 14)} Add</button></div></div>`;
    root.innerHTML = pageHead(`<span class="mut" style="cursor:pointer" id="bk">Offers /</span> ${esc(o.name)}`, '', `<button class="btn" id="mk">${ic('globe', 16)} Make sales page</button><button class="btn danger" id="del">${ic('trash', 16)} Delete</button>`) + `<div class="grid g2"><div class="card pad"><div class="frm" id="of">
      ${fld('Offer name', inp('name', o.name))}${fld('The promise (specific result, for whom, how fast)', txa('promise', o.promise, 2))}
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
    $('#mk').onclick = () => { const p = createPage('sales', o.name + ' — Sales page'); toast('Sales page created'); go('/sites/' + p.id); };
  };
  const add = () => { const o = offerFrom(kitVars()); mutate(s => s.offers.push(o)); edit(o.id); toast('Offer generated — make it yours'); };
on(root, 'input', '#of [name]', e => { const el = e.target; mutate(s => { s.offers.find(x => x.id === cur)[el.name] = el.type === 'number' ? +el.value : el.value; }); });
on(root, 'change', '#of [name=price]', () => edit(cur));
on(root, 'input', '[data-sc]', (e, t) => { mutate(s => { s.offers.find(x => x.id === cur).scores[t.dataset.sc] = +t.value; }); $(`[data-sv=${t.dataset.sc}]`).textContent = t.value; tips(); });
on(root, 'input', '[data-it]', (e, t) => { const [k, i, f] = t.dataset.it.split('.'); mutate(s => { s.offers.find(x => x.id === cur)[k][+i][f] = f === 'value' ? +t.value : t.value; }); });
on(root, 'change', '[data-it]', () => edit(cur));
on(root, 'click', '[data-add]', (e, t) => { mutate(s => s.offers.find(x => x.id === cur)[t.dataset.add].push({ name: '', value: 0 })); edit(cur); });
on(root, 'click', '[data-rm]', (e, t) => { const [k, i] = t.dataset.rm.split('.'); mutate(s => s.offers.find(x => x.id === cur)[k].splice(+i, 1)); edit(cur); });
  list();
  on(root, 'click', '#new,#new2', add); on(root, 'click', '[data-o]', (e, t) => edit(t.dataset.o));
}
