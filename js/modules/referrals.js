import { $, on, ic } from '../core/dom.js';
import { db, mutate } from '../core/store.js';
import { pageHead, esc, toast, badge, help, confirmBox } from '../core/ui.js';
import { uid, copy, download, toCSV } from '../core/util.js';
import { kpis, tabs, formModal, day, money, guide, table } from '../core/ui2.js';
import { contactById, fullName } from '../engine/crm.js';
import * as RF from '../engine/referral.js';
import { siteBase } from './publish.js';
import { ghConnected } from './githubwizard.js';

const TYPES = [['customer', 'Customer referrer'], ['affiliate', 'Affiliate'], ['influencer', 'Influencer / creator'], ['partner', 'Business partner']];
export default function referrals(root, { query }) {
  let tab = query.tab || 'program';
  const R = RF.R, base = () => db().settings.bookingUrl || (db().pages.find(p => p.published)?.published?.url) || '';
  const draw = () => {
    const rs = R().referrals, rev = rs.reduce((a, r) => a + r.value, 0), owed = rs.filter(r => r.status === 'approved').reduce((a, r) => a + r.commission, 0);
    root.innerHTML = pageHead('Referrals & Affiliates', 'Turn customers, partners and creators into a sales team that only gets paid when you get paid.') +
      kpis([['Partners', R().partners.length], ['Referred deals won', rs.length, money(rev) + ' revenue'], ['Commission owed', money(owed), 'Approved, unpaid', owed ? 'warn' : ''], ['Paid out', money(R().payouts.reduce((a, x) => a + x.amount, 0))]]) +
      tabs([['program', '1 · Program', 'gift'], ['partners', '2 · Partners', 'users'], ['results', '3 · Results', 'trophy'], ['pay', '4 · Payouts', 'wallet'], ['kit', 'Share kit', 'send']], tab) + pane();
  };
  const pane = () => ({ program, partners, results, pay, kit }[tab])();
  function program() {
    const L = R().programs; return (L.length ? '' : guide('Set your reward', 'Pick something you can afford on every sale. Most businesses pay 10 to 20 percent, or a flat amount like $50. Rewards are only owed when the referred person becomes a paying customer.')) +
      `<div class="row jb mb16 mt16"><div class="sm mut">Your referral offers.</div><button class="btn pri" id="newprog">${ic('plus', 16)} ${L.length ? 'New program' : 'Create my program'}</button></div>` + table([{ h: 'Program', v: r => `<b>${esc(r.name)}</b><div class="xs mut">${esc(r.terms || '')}</div>` }, { h: 'Reward', v: r => r.type === 'flat' ? money(r.value) + ' per sale' : r.value + '% of sale' }, { h: 'Partners', v: r => R().partners.filter(p => p.programId === r.id).length }, { h: '', v: r => `<button class="btn sm ghost" data-ep="${r.id}">Edit</button>` }], L, { empty: 'No program yet.' });
  }
  function partners() {
    return `<div class="row jb mb16"><div class="sm mut">Each partner gets a personal link. Anyone who books or buys through it is tracked to them.</div><button class="btn pri" id="newpt">${ic('plus', 16)} Add partner</button></div>` + (base() ? '' : help('Publish a page or your booking link first, then each partner link points there.', 'warn')) +
      table([{ h: 'Partner', v: r => `<b>${esc(r.name)}</b><div class="xs mut">${esc((TYPES.find(t => t[0] === r.type) || [, ''])[1])}${r.platform ? ' · ' + esc(r.platform) : ''}</div>` }, { h: 'Clicks', v: r => RF.stats(r).clicks }, { h: 'Won', v: r => RF.stats(r).won }, { h: 'Revenue', r: 1, v: r => money(RF.stats(r).revenue) }, { h: '', v: r => `<div class="row" style="gap:6px"><button class="btn sm" data-cl="${r.id}">${ic('copy', 14)} Link</button><button class="btn sm ghost" data-ept="${r.id}">Edit</button></div>` }], R().partners, { empty: 'Add your first partner. Start with your 3 happiest customers.' });
  }
  function results() {
    const rs = R().referrals, per = R().partners.map(p => ({ p, ...RF.stats(p) })).sort((a, b) => b.revenue - a.revenue), inf = R().partners.filter(p => p.cost);
    return `<div class="card pad"><h3>Leaderboard</h3>${per.length ? per.map(x => `<div class="row jb" style="padding:8px 0;border-bottom:1px solid var(--line)"><span>${esc(x.p.name)}</span><span class="sm mut">${x.clicks} clicks · ${x.won} won · <b>${money(x.revenue)}</b></span></div>`).join('') : '<p class="sm mut">No partners yet.</p>'}</div>` +
      (inf.length ? `<div class="card pad mt16"><h3>Creator ROI</h3>${inf.map(p => { const s = RF.stats(p), roi = p.cost ? Math.round((s.revenue - p.cost - s.pending - s.owed - s.paid) / p.cost * 100) : 0; return `<div class="row jb" style="padding:6px 0"><span>${esc(p.name)} <span class="xs mut">(paid ${money(p.cost)})</span></span><b style="color:var(--${roi >= 0 ? 'ok' : 'bad'})">${roi}% ROI</b></div>`; }).join('')}<p class="xs mut">Revenue from referred wins minus the flat fee and commissions.</p></div>` : '') +
      `<div class="card pad mt16"><h3>Referred deals</h3>${table([{ h: 'When', v: r => day(r.at) }, { h: 'Referred by', v: r => esc((R().partners.find(p => p.id === r.partnerId) || {}).name || '') }, { h: 'Client', v: r => esc(fullName(contactById(r.contactId) || {})) }, { h: 'Sale', r: 1, v: r => money(r.value) }, { h: 'Commission', r: 1, v: r => money(r.commission) }, { h: 'Status', v: r => badge(r.status, r.status === 'paid' ? 'ok' : r.status === 'approved' ? 'warn' : '') }, { h: '', v: r => r.status === 'pending' ? `<button class="btn sm pri" data-ap="${r.id}">Approve</button>` : '' }], rs, { empty: 'When a referred lead becomes a won deal, it appears here with the commission.' })}</div>`;
  }
  function pay() {
    const owing = R().partners.map(p => ({ p, ...RF.stats(p) })).filter(x => x.owed - 0 > 0);
    return `<div class="card pad"><h3>Ready to pay</h3>${owing.length ? owing.map(x => `<div class="row jb wrap" style="padding:8px 0;border-bottom:1px solid var(--line);gap:8px"><span><b>${esc(x.p.name)}</b><div class="xs mut">${esc(x.p.payoutEmail || 'No payout email')}</div></span><span class="row" style="gap:8px"><b>${money(x.owed)}</b><button class="btn sm pri" data-pay="${x.p.id}">Mark paid</button></span></div>`).join('') : '<p class="sm mut">Nothing to pay. Approve referred deals first.</p>'}<p class="xs mut mt8">PILOT tracks what you owe. Send the money yourself (PayPal, bank, Wise), then mark it paid. It is added to your Finance transactions.</p></div><div class="row mt16"><button class="btn" id="expP">${ic('download', 16)} Export payouts CSV</button></div>`;
  }
  function kit() {
    const prog = R().programs[0], r = prog ? (prog.type === 'flat' ? money(prog.value) : prog.value + '%') : '[reward]', n = db().brand.name || 'us';
    const msgs = [['Ask a happy customer (text)', `Hey [name], so glad it is going well! If you know anyone who could use ${n}, send them my way. I will give you ${r} when they become a client. Your link: [your link]`], ['Email to your list', `Subject: Get paid for introductions\n\nHi {{first_name}},\n\nMany of our best clients come from people like you. If you refer someone to ${n} and they become a client, we will pay you ${r}. Your personal link: [your link]\n\nThank you!`], ['Post for creators', `I partner with ${n}. Use my link to get started: [your link]. Tell them I sent you.`]];
    return help('Copy, paste your partner link, send. Referrals convert best when you ask right after a win.') + msgs.map(([t, b]) => `<div class="card pad mt16"><div class="row jb"><b>${t}</b><button class="btn sm" data-cm="${esc(b)}">${ic('copy', 14)} Copy</button></div><pre style="white-space:pre-wrap;font:inherit;margin:8px 0 0" class="sm mut">${esc(b)}</pre></div>`).join('');
  }
  const progForm = (p = {}) => formModal({ title: 'Referral program', values: p, fields: [{ k: 'name', l: 'Program name', req: true, d: 'Refer a friend' }, { k: 'type', l: 'Reward type', t: 'select', o: [['percent', 'Percent of sale'], ['flat', 'Flat amount']], d: 'percent', half: true }, { k: 'value', l: 'Reward (% or $)', t: 'number', req: true, d: 15, half: true }, { k: 'terms', l: 'Short terms', t: 'area', rows: 2, d: 'Paid after the referred client pays in full. No self-referrals.' }], onSave: d => { mutate(s => { if (p.id) Object.assign(s.referral.programs.find(x => x.id === p.id), d); else s.referral.programs.push({ id: uid('pg'), ...d }); }); draw(); }, del: p.id ? async () => { mutate(s => { s.referral.programs = s.referral.programs.filter(x => x.id !== p.id); }); draw(); } : null });
  const ptForm = (p = {}) => { if (!R().programs.length) { tab = 'program'; toast('Create a program first'); return draw(); } return formModal({ title: p.id ? 'Edit partner' : 'Add partner', values: p, fields: [{ k: 'name', l: 'Name', req: true }, { k: 'type', l: 'Type', t: 'select', o: TYPES, half: true }, { k: 'programId', l: 'Program', t: 'select', o: R().programs.map(x => [x.id, x.name]), half: true }, { k: 'payoutEmail', l: 'Payout email (PayPal etc.)' }, { k: 'platform', l: 'Platform / audience (creators)', ph: 'Instagram, 25k followers' }, { k: 'cost', l: 'Flat fee you paid them ($, creators)', t: 'number' }], onSave: d => { mutate(s => { if (p.id) Object.assign(s.referral.partners.find(x => x.id === p.id), d); else s.referral.partners.push({ id: uid('pt'), code: RF.codeFor(d.name), clicks: 0, ...d }); }); draw(); }, del: p.id ? async () => { mutate(s => { s.referral.partners = s.referral.partners.filter(x => x.id !== p.id); }); draw(); } : null }); };
  on(root, 'click', '[data-tab]', (e, t) => { tab = t.dataset.tab; draw(); });
  on(root, 'click', '#newprog', () => progForm()); on(root, 'click', '[data-ep]', (e, t) => progForm(R().programs.find(x => x.id === t.dataset.ep)));
  on(root, 'click', '#newpt', () => ptForm()); on(root, 'click', '[data-ept]', (e, t) => ptForm(R().partners.find(x => x.id === t.dataset.ept)));
  on(root, 'click', '[data-cl]', (e, t) => { const p = R().partners.find(x => x.id === t.dataset.cl), l = RF.linkFor(p, base()); if (!l) return toast('Publish a page or set your booking link first (Settings → Launch setup)', 'err'); copy(l).then(() => toast('Link copied: ' + l)); });
  on(root, 'click', '[data-cm]', (e, t) => copy(t.dataset.cm).then(() => toast('Copied')));
  on(root, 'click', '[data-ap]', (e, t) => { mutate(s => { s.referral.referrals.find(x => x.id === t.dataset.ap).status = 'approved'; }); draw(); });
  on(root, 'click', '[data-pay]', async (e, t) => { const id = t.dataset.pay, p = R().partners.find(x => x.id === id), st = RF.stats(p); if (!(await confirmBox(`Mark ${money(st.owed)} as paid to ${p.name}?`, { danger: false, yes: 'Mark paid' }))) return; mutate(s => { s.referral.referrals.filter(r => r.partnerId === id && r.status === 'approved').forEach(r => r.status = 'paid'); s.referral.payouts.push({ id: uid('po'), partnerId: id, amount: st.owed, at: Date.now() }); s.finance.ledger.unshift({ id: uid('l'), date: Date.now(), type: 'expense', amount: st.owed, category: 'Other', desc: 'Referral payout: ' + p.name, source: 'referral' }); }); toast('Recorded'); draw(); });
  on(root, 'click', '#expP', () => download('payouts.csv', toCSV([['partner', 'amount', 'date'], ...R().payouts.map(x => [(R().partners.find(p => p.id === x.partnerId) || {}).name, x.amount, new Date(x.at).toISOString().slice(0, 10)])]), 'text/csv'));
  draw();
}
