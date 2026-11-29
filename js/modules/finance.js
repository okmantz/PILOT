import { $, on, ic } from '../core/dom.js';
import { db, mutate } from '../core/store.js';
import { pageHead, esc, toast, badge, help, confirmBox, pickFile, modal } from '../core/ui.js';
import { uid, copy, download } from '../core/util.js';
import { parseCSV, toCSV } from '../core/util.js';
import { kpis, tabs, formModal, day, money, guide, table, dateIn, dateOut, statusPill } from '../core/ui2.js';
import { hubCap } from '../core/hub.js';
import { hub } from '../core/hub.js';
import { contactById, fullName } from '../engine/crm.js';
import * as FN from '../engine/finance.js';
import { invoiceHtml, invoiceTotals, DESIGNS, standalone } from '../engine/docdesign.js';
import { suggestInvoiceLines, INVOICE_NOTES, invoiceDefaults } from '../data/suggest.js';

const D = 864e5;
const IST = { draft: ['Draft', ''], sent: ['Sent', 'info'], overdue: ['Overdue', 'bad'], paid: ['Paid', 'ok'], void: ['Void', ''] };
const cOpts = () => [['', 'No contact'], ...db().contacts.slice(0, 400).map(c => [c.id, fullName(c)])];

export default function finance(root, { parts, query }) {
  let tab = parts[0] || query.tab || 'overview';
  const F = () => db().finance;
  const draw = () => {
    root.innerHTML = pageHead('Finance', 'Your real numbers: money in, money out, who owes you, and what is coming. Estimates are always labeled.', `<button class="btn pri" id="addtx">${ic('plus', 16)} Add transaction</button>`) +
      tabs([['overview', 'Overview', 'chart'], ['invoices', 'Invoices', 'receipt'], ['bills', 'Bills', 'file'], ['ledger', 'Transactions', 'wallet'], ['forecast', 'Cash forecast', 'trend'], ['plan', 'Budget & goals', 'target']], tab) + `<div id="tb">${P[tab]()}</div>`;
  };
  const note = t => `<p class="xs mut" style="margin-top:10px">${t}</p>`;
  const P = {
    overview() {
      const now = Date.now(), d = new Date(), ms = new Date(d.getFullYear(), d.getMonth(), 1).getTime(), pm = new Date(d.getFullYear(), d.getMonth() - 1, 1).getTime(), cur = FN.pnl(ms, now + D), prev = FN.pnl(pm, ms), tax = FN.taxEstimate(), mr = FN.mrr();
      const trend = Array.from({ length: 6 }, (_, i) => { const a = new Date(d.getFullYear(), d.getMonth() - 5 + i, 1).getTime(), b = new Date(d.getFullYear(), d.getMonth() - 4 + i, 1).getTime(), p = FN.pnl(a, b); return { l: new Date(a).toLocaleDateString(undefined, { month: 'short' }), ...p }; }), mx = Math.max(1, ...trend.map(t => Math.max(t.inc, t.exp)));
      return (F().ledger.length || F().invoices.length ? '' : guide('Start here', 'Add your first invoice or transaction. Import your bank or Stripe CSV on the Transactions tab. Nothing is estimated from thin air: the cards show only what you recorded.')) +
        kpis([['Cash on hand', money(FN.cash()), 'Start balance + recorded activity'], ['This month in', money(cur.inc), prev.inc ? Math.round((cur.inc - prev.inc) / prev.inc * 100) + '% vs last month' : ''], ['This month out', money(cur.exp)], ['Profit this month', money(cur.net), cur.inc ? Math.round(cur.margin) + '% margin' : '', cur.net >= 0 ? 'ok' : 'bad']]) +
        kpis([['Owed to you (A/R)', money(FN.ar()), F().invoices.filter(i => FN.invStatus(i) === 'overdue').length + ' overdue'], ['You owe (A/P)', money(FN.ap())], ['MRR', money(mr), 'ARR ' + money(mr * 12)], ['Tax set-aside (estimate)', money(tax.setAside), `${tax.rate}% of year-to-date profit`]]) +
        `<div class="card pad mt16"><h3>Last 6 months</h3><div style="display:flex;gap:10px;align-items:flex-end;height:150px;margin-top:12px">${trend.map(t => `<div style="flex:1;text-align:center"><div style="display:flex;gap:3px;align-items:flex-end;height:120px;justify-content:center"><i title="In" style="width:40%;background:var(--ok);height:${Math.round(t.inc / mx * 100)}%;border-radius:4px 4px 0 0"></i><i title="Out" style="width:40%;background:var(--bad);height:${Math.round(t.exp / mx * 100)}%;border-radius:4px 4px 0 0"></i></div><div class="xs mut">${t.l}</div></div>`).join('')}</div><p class="xs mut">Green is money in, red is money out.</p></div>
        <div class="card pad mt16"><h3>P&amp;L this month</h3>${pnlRows(cur)}</div>` + note('Everything above comes from transactions you recorded or imported. Taxes are a rough planning figure, not tax advice. Ask an accountant for the real number.');
    },
    invoices() {
      const L = F().invoices.slice().sort((a, b) => b.issued - a.issued);
      return `<div class="row jb wrap mb16" style="gap:8px"><div class="sm mut">Invoices with a pay button. Mark paid by hand or pull Stripe payments in automatically.</div><div class="row" style="gap:8px">${hubCap('stripe') ? '<button class="btn" id="stsync">Sync Stripe payments</button>' : ''}<button class="btn pri" id="newinv">${ic('plus', 16)} New invoice</button></div></div>` +
        (hubCap('stripe') ? '' : help('Want a Pay now link on each invoice? Connect Stripe in your Hub (Settings → Hub). Until then you can paste any payment link (PayPal, Stripe, Wise) into the invoice yourself.')) +
        table([{ h: 'Invoice', v: r => `<b>${esc(r.no)}</b><div class="xs mut">${(() => { const c = contactById(r.contactId); return c ? esc(fullName(c)) : ''; })()}</div>` }, { h: 'Status', v: r => statusPill(FN.invStatus(r), IST) }, { h: 'Due', v: r => day(r.due) }, { h: 'Total', r: 1, v: r => money(r.total) }, { h: '', v: r => `<div class="row" style="gap:6px;justify-content:flex-end">${r.status === 'sent' || r.status === 'draft' ? `<button class="btn sm" data-paid="${r.id}">Mark paid</button>` : ''}<button class="btn sm ghost" data-iview="${r.id}">View</button><button class="btn sm ghost" data-inv="${r.id}">Edit</button></div>` }], L);
    },
    bills() {
      const L = F().bills.slice().sort((a, b) => a.due - b.due);
      return `<div class="row jb mb16"><div class="sm mut">Money you owe vendors, contractors and software.</div><button class="btn pri" id="newbill">${ic('plus', 16)} New bill</button></div>` + table([{ h: 'Vendor', v: r => `<b>${esc(r.vendor)}</b><div class="xs mut">${esc(r.category || '')}</div>` }, { h: 'Due', v: r => day(r.due) }, { h: 'Status', v: r => badge(r.status === 'paid' ? 'Paid' : r.due < Date.now() ? 'Overdue' : 'Open', r.status === 'paid' ? 'ok' : r.due < Date.now() ? 'bad' : '') }, { h: 'Amount', r: 1, v: r => money(r.amount) }, { h: '', v: r => `<div class="row" style="gap:6px;justify-content:flex-end">${r.status !== 'paid' ? `<button class="btn sm" data-bpaid="${r.id}">Mark paid</button>` : ''}<button class="btn sm ghost" data-bed="${r.id}">Edit</button></div>` }], L);
    },
    ledger() {
      const L = F().ledger.slice().sort((a, b) => b.date - a.date).slice(0, 300);
      return `<div class="row jb wrap mb16" style="gap:8px"><div class="sm mut">Every dollar in and out. Import your bank, Stripe, QuickBooks or Xero export as CSV. Duplicates are skipped.</div><div class="row" style="gap:8px"><button class="btn" id="imp">${ic('upload', 16)} Import CSV</button><button class="btn" id="exp">${ic('download', 16)} Export CSV</button></div></div>` +
        table([{ h: 'Date', v: r => day(r.date) }, { h: 'Description', v: r => `${esc(r.desc || '')}<div class="xs mut">${esc(r.category || '')} · ${esc(r.source || 'manual')}</div>` }, { h: 'Amount', r: 1, v: r => `<b style="color:var(--${r.type === 'income' ? 'ok' : 'bad'})">${r.type === 'income' ? '+' : '−'}${money(r.amount)}</b>` }, { h: '', v: r => `<button class="btn sm ghost" data-tx="${r.id}">Edit</button>` }], L, { empty: 'No transactions yet.' }) + note('Showing the latest 300. Reconciling: imported rows that match an existing date, amount and description are skipped, so you can re-import safely. Estimates are never mixed in here.');
    },
    forecast() {
      const f = FN.forecast(90), mx = Math.max(1, ...f.points.map(p => Math.abs(p.bal)));
      return `<div class="card pad warnc"><b>This is an estimate.</b><div class="sm mut">It starts with your real cash, adds open invoices on their due date plus your average ${f.lateAvg} days late, adds subscriptions renewing monthly, subtracts bills on their due dates, and subtracts your 90-day average of other spending (${money(f.dailyOther * 30)}/month).</div></div>` +
        kpis([['In 30 days', money(f.d30), '', f.d30 < 0 ? 'bad' : ''], ['In 60 days', money(f.d60), '', f.d60 < 0 ? 'bad' : ''], ['In 90 days', money(f.d90), '', f.d90 < 0 ? 'bad' : ''], ['Lowest point', money(f.low), f.low < 0 ? 'Cash goes negative. Collect invoices sooner.' : 'Stays positive', f.low < 0 ? 'bad' : 'ok']]) +
        `<div class="card pad mt16"><h3>Projected cash by week</h3><div style="display:flex;gap:4px;align-items:flex-end;height:140px;margin-top:10px">${f.points.map(p => `<i title="Day ${p.d}: ${money(p.bal)}" style="flex:1;border-radius:3px 3px 0 0;background:${p.bal < 0 ? 'var(--bad)' : 'var(--brand)'};height:${Math.max(3, Math.round(Math.abs(p.bal) / mx * 100))}%"></i>`).join('')}</div></div>`;
    },
    plan() {
      const d = new Date(), ms = new Date(d.getFullYear(), d.getMonth(), 1).getTime(), cur = FN.pnl(ms, Date.now() + D), cats = FN.EXP_CATS, B = F().budgets, G = F().goals, tax = FN.taxEstimate();
      return `<div class="card pad"><h3>Monthly budget</h3><p class="sm mut">Set a limit per category. Bars show this month so far.</p>${cats.map(c => { const spent = cur.by['expense:' + c] || 0, lim = +B[c] || 0, pct = lim ? Math.min(100, Math.round(spent / lim * 100)) : 0; return `<div style="padding:8px 0;border-bottom:1px solid var(--line)"><div class="row jb wrap" style="gap:8px"><span>${c}</span><span class="row" style="gap:8px"><span class="sm mut">${money(spent)} of</span><input class="inp" type="number" data-bud="${c}" value="${lim || ''}" placeholder="0" style="width:100px"></span></div>${lim ? `<div class="prog mt8"><i style="width:${pct}%;${spent > lim ? 'background:var(--bad)' : ''}"></i></div>` : ''}</div>`; }).join('')}</div>
      <div class="card pad mt16"><h3>Tax set-aside (estimate)</h3><div class="row wrap" style="gap:10px;align-items:center"><label class="sm">Rate %</label><input class="inp" type="number" id="taxr" value="${F().taxRate}" style="width:90px"><span class="sm mut">Year-to-date profit ${money(tax.ytdNet)} → set aside about <b>${money(tax.setAside)}</b></span></div><p class="xs mut mt8">A planning figure only. Self-employment and income tax depend on your country and situation.</p><div class="row wrap mt8" style="gap:10px;align-items:center"><label class="sm">Starting cash balance</label><input class="inp" type="number" id="startc" value="${F().startCash || 0}" style="width:130px"></div></div>
      <div class="card pad mt16"><div class="row jb"><h3>Goals</h3><button class="btn sm" id="addgoal">${ic('plus', 14)} Add goal</button></div>${G.length ? G.map(g => { const v = g.metric === 'mrr' ? FN.mrr() : g.metric === 'profit' ? cur.net : g.metric === 'cash' ? FN.cash() : cur.inc; return `<div style="padding:10px 0;border-bottom:1px solid var(--line)"><div class="row jb"><b>${esc(g.name)}</b><span class="sm mut">${money(v)} / ${money(g.target)}</span></div><div class="prog mt8"><i style="width:${Math.min(100, Math.round(v / Math.max(1, g.target) * 100))}%"></i></div><button class="btn sm ghost mt8" data-delg="${g.id}">Remove</button></div>`; }).join('') : '<p class="sm mut">Example: "Reach $10k MRR" or "Make $20k this month".</p>'}</div>`;
    },
  };
  const pnlRows = p => { const rows = Object.entries(p.by).sort(); return `<table class="tbl"><tbody>${rows.filter(([k]) => k.startsWith('income')).map(([k, v]) => `<tr><td>${k.split(':')[1]}</td><td style="text-align:right">${money(v)}</td></tr>`).join('')}<tr><td><b>Total income</b></td><td style="text-align:right"><b>${money(p.inc)}</b></td></tr>${rows.filter(([k]) => k.startsWith('expense')).map(([k, v]) => `<tr><td>${k.split(':')[1]}</td><td style="text-align:right">−${money(v)}</td></tr>`).join('')}<tr><td><b>Total expenses</b></td><td style="text-align:right"><b>−${money(p.exp)}</b></td></tr><tr><td><b>Net profit</b></td><td style="text-align:right"><b>${money(p.net)}</b></td></tr></tbody></table>`; };

  const txForm = (t = {}) => formModal({ title: t.id ? 'Edit transaction' : 'Add transaction', values: { date: Date.now(), type: 'expense', ...t },
    fields: [{ k: 'type', l: 'Money in or out?', t: 'select', o: [['income', 'Money in'], ['expense', 'Money out']], half: true }, { k: 'amount', l: 'Amount', t: 'number', req: true, half: true }, { k: 'desc', l: 'What was it?', req: true }, { k: 'date', l: 'Date', t: 'date', half: true }, { k: 'category', l: 'Category', t: 'select', o: [...FN.INC_CATS, ...FN.EXP_CATS.filter(x => !FN.INC_CATS.includes(x))].map(x => [x, x]), half: true }, { k: 'contactId', l: 'Contact (optional)', t: 'select', o: cOpts() }],
    onSave: d => { d.amount = Math.abs(+d.amount); mutate(s => { if (t.id) Object.assign(s.finance.ledger.find(x => x.id === t.id), d); else s.finance.ledger.unshift({ id: uid('l'), source: 'manual', ...d, date: d.date || Date.now() }); }); draw(); },
    del: t.id ? async () => { mutate(s => { s.finance.ledger = s.finance.ledger.filter(x => x.id !== t.id); }); draw(); } : null });
  const invHtml = inv => { const c = contactById(inv.contactId) || {}, b = db().settings.business || {}, br = db().brand || {}; return invoiceHtml(inv, { brand: br, business: { name: br.name || b.name, email: b.email || br.email, phone: b.phone || br.phone, address: b.address, website: b.website || br.website }, client: { name: c.name ? fullName(c) : '', company: c.company, email: c.email } }); };
  const invView = id => {
    const inv = F().invoices.find(x => x.id === id); if (!inv) return; const c = contactById(inv.contactId) || {}, pg = () => standalone(invHtml(inv), 'Invoice ' + inv.no);
    modal({ title: 'Invoice ' + esc(inv.no), size: 'xl', body: `<div class="dz-prev"><div class="dz-sheet">${invHtml(inv)}</div></div>`, actions: [
      { label: 'Print / save PDF', onClick: () => { const w = window.open('', '_blank'); if (!w) { toast('Allow pop-ups to print', 'err'); return false; } w.document.write(pg()); w.document.close(); setTimeout(() => w.print(), 500); return false; } },
      { label: 'Download HTML', onClick: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([pg()], { type: 'text/html' })); a.download = inv.no + '.html'; a.click(); return false; } },
      { label: 'Email it', onClick: () => { const T = invoiceTotals(inv), body = `Hi ${c.name || ''},\n\nHere is invoice ${inv.no} for ${money(T.total)}, due ${day(inv.due)}.\n${inv.payUrl ? '\nPay online: ' + inv.payUrl + '\n' : ''}\nThank you,\n${db().brand.name || ''}`; location.href = `mailto:${encodeURIComponent(c.email || '')}?subject=${encodeURIComponent('Invoice ' + inv.no)}&body=${encodeURIComponent(body)}`; return false; } },
      { label: 'Close', cls: 'pri' }] });
  };
  const invForm = (i = {}) => {
    const dflt = invoiceDefaults(), sug = suggestInvoiceLines(), items = i.items?.length ? i.items : sug.slice(0, 1).map(x => ({ ...x }));
    const NOTE_OPTS = [...new Set([i.notes, ...INVOICE_NOTES].filter(Boolean))];
    return formModal({ title: i.id ? 'Invoice ' + i.no : 'New invoice', size: 'lg', values: { notes: dflt.notes, terms: dflt.terms, design: 'executive', discountPct: 0, taxPct: 0, ...i, issued: i.issued || Date.now(), due: i.due || Date.now() + 14 * D, itemsTxt: items.map(x => `${x.name} | ${x.qty} | ${x.price}`).join('\n') },
      fields: [{ k: 'contactId', l: 'Client', t: 'select', o: cOpts(), req: true }, { k: 'issued', l: 'Issue date', t: 'date', half: true }, { k: 'due', l: 'Due date', t: 'date', half: true },
        { k: 'itemsTxt', l: 'Line items (one per line: description | quantity | price)', t: 'area', rows: 4, hint: 'Suggested from your offers. Quick add: ' + sug.slice(0, 5).map(x => x.name).join(', ') + '. Edit freely.' },
        { k: 'discountPct', l: 'Discount %', t: 'number', half: true }, { k: 'taxPct', l: 'Tax %', t: 'number', half: true },
        { k: 'design', l: 'Invoice design', t: 'select', o: DESIGNS.map(d => [d.id, d.name + ' · ' + d.tag]), half: true }, { k: 'terms', l: 'Payment terms', t: 'select', o: ['Due on receipt', 'Net 7', 'Net 14', 'Net 15', 'Net 30'].map(x => [x, x]), half: true },
        { k: 'payUrl', l: 'Payment link', ph: 'Auto-created if Stripe is connected, or paste PayPal / Stripe / Wise', hint: 'Shows as a Pay now button on the invoice and in the client portal.' },
        { k: 'notes', l: 'Notes to client', t: 'select', o: NOTE_OPTS.map(x => [x, x.length > 90 ? x.slice(0, 88) + '…' : x]) }, { k: 'payInstructions', l: 'How to pay (optional)', t: 'area', rows: 2, ph: 'Bank transfer details, PayPal email, cheque payee…' },
        { k: 'status', l: 'Status', t: 'select', o: [['draft', 'Draft'], ['sent', 'Sent'], ['paid', 'Paid'], ['void', 'Void']], d: 'sent' }],
      onSave: async d => {
        const it = String(d.itemsTxt || '').split('\n').map(l => l.split('|').map(x => x.trim())).filter(a => a[0]).map(a => ({ name: a[0], qty: +a[1] || 1, price: +a[2] || 0 })); if (!it.length) { toast('Add at least one line', 'err'); return false; }
        d.discountPct = Math.max(0, Math.min(100, +d.discountPct || 0)); d.taxPct = Math.max(0, +d.taxPct || 0);
        const total = invoiceTotals({ items: it, discountPct: d.discountPct, taxPct: d.taxPct }).total; delete d.itemsTxt; let id = i.id || uid('iv'), no = i.no || FN.nextInvoiceNo();
        if (!d.payUrl && hubCap('stripe') && total > 0 && d.status === 'sent') { try { const r = await hub.call('stripe.link', { amount: total, name: 'Invoice ' + no, ref: id, currency: 'usd' }); d.payUrl = r.url; } catch (x) { toast('Saved without a pay link: ' + x.message, 'err'); } }
        mutate(s => { const f = s.finance; let inv = f.invoices.find(x => x.id === id); if (!inv) { inv = { id, no, created: Date.now() }; f.invoices.push(inv); } Object.assign(inv, d, { items: it, total }); if (d.status === 'paid') { inv.status = 'sent'; FN.recordPayment(inv, { date: Date.now() }); } }); draw();
        setTimeout(() => invView(id), 50);
      } });
  };
  const billForm = (b = {}) => formModal({ title: b.id ? 'Edit bill' : 'New bill', values: { due: Date.now() + 14 * D, ...b }, fields: [{ k: 'vendor', l: 'Vendor', req: true }, { k: 'amount', l: 'Amount', t: 'number', req: true, half: true }, { k: 'due', l: 'Due date', t: 'date', half: true }, { k: 'category', l: 'Category', t: 'select', o: FN.EXP_CATS.map(x => [x, x]) }],
    onSave: d => { d.amount = Math.abs(+d.amount); mutate(s => { if (b.id) Object.assign(s.finance.bills.find(x => x.id === b.id), d); else s.finance.bills.push({ id: uid('b'), status: 'open', ...d }); }); draw(); }, del: b.id ? async () => { mutate(s => { s.finance.bills = s.finance.bills.filter(x => x.id !== b.id); }); draw(); } : null });

  on(root, 'click', '[data-tab]', (e, t) => { tab = t.dataset.tab; draw(); });
  on(root, 'click', '#addtx', () => txForm());
  on(root, 'click', '[data-tx]', (e, t) => txForm(F().ledger.find(x => x.id === t.dataset.tx)));
  on(root, 'click', '#newinv', () => invForm()); on(root, 'click', '[data-iview]', (e, t) => invView(t.dataset.iview)); on(root, 'click', '[data-inv]', (e, t) => invForm(F().invoices.find(x => x.id === t.dataset.inv)));
  on(root, 'click', '[data-paid]', (e, t) => { mutate(s => FN.recordPayment(s.finance.invoices.find(x => x.id === t.dataset.paid))); toast('Marked paid and added to transactions'); draw(); });
  on(root, 'click', '#newbill', () => billForm()); on(root, 'click', '[data-bed]', (e, t) => billForm(F().bills.find(x => x.id === t.dataset.bed)));
  on(root, 'click', '[data-bpaid]', (e, t) => { mutate(s => { const b = s.finance.bills.find(x => x.id === t.dataset.bpaid); b.status = 'paid'; const id = uid('l'); b.ledgerId = id; s.finance.ledger.unshift({ id, date: Date.now(), type: 'expense', amount: b.amount, category: b.category || 'Other', desc: b.vendor, source: 'manual', billId: b.id }); }); draw(); });
  on(root, 'change', '[data-bud]', (e, t) => mutate(s => { s.finance.budgets[t.dataset.bud] = +t.value || 0; }));
  on(root, 'change', '#taxr', (e, t) => { mutate(s => { s.finance.taxRate = +t.value || 0; }); draw(); }); on(root, 'change', '#startc', (e, t) => { mutate(s => { s.finance.startCash = +t.value || 0; }); });
  on(root, 'click', '#addgoal', () => formModal({ title: 'New goal', fields: [{ k: 'name', l: 'Goal', req: true, ph: 'Reach $10k MRR' }, { k: 'metric', l: 'Measured by', t: 'select', o: [['income', 'Income this month'], ['profit', 'Profit this month'], ['mrr', 'Monthly recurring revenue'], ['cash', 'Cash on hand']] }, { k: 'target', l: 'Target ($)', t: 'number', req: true }], onSave: d => { mutate(s => s.finance.goals.push({ id: uid('g'), ...d })); draw(); } }));
  on(root, 'click', '[data-delg]', (e, t) => { mutate(s => { s.finance.goals = s.finance.goals.filter(x => x.id !== t.dataset.delg); }); draw(); });
  on(root, 'click', '#exp', () => download('transactions.csv', toCSV([['date', 'type', 'amount', 'category', 'description', 'source'], ...F().ledger.map(x => [dateIn(x.date), x.type, x.amount, x.category, x.desc, x.source])]), 'text/csv'));
  on(root, 'click', '#imp', async () => {
    const f = await pickFile('.csv,text/csv'); if (!f) return; const rows = parseCSV(await f.text()); if (rows.length < 2) return toast('That file looks empty', 'err');
    const H = rows[0].map(h => h.toLowerCase().trim()), ix = n => H.findIndex(h => n.some(k => h.includes(k))), iD = ix(['date']), iA = ix(['amount']), iDb = ix(['debit', 'withdraw']), iCr = ix(['credit', 'deposit']), iS = ix(['desc', 'memo', 'name', 'payee', 'detail']), iC = ix(['categ']);
    if (iD < 0 || (iA < 0 && iDb < 0 && iCr < 0)) return toast('I need a Date column and an Amount (or Debit/Credit) column', 'err');
    let added = 0, skip = 0; const key = x => dateIn(x.date) + '|' + Math.round(x.amount * 100) + '|' + String(x.desc || '').toLowerCase().slice(0, 30);
    mutate(s => { const seen = new Set(s.finance.ledger.map(key)); rows.slice(1).forEach(r => { const t = Date.parse(r[iD]); if (!t) return; let a = iA >= 0 ? parseFloat(String(r[iA]).replace(/[^0-9.\-()]/g, '').replace(/^\((.*)\)$/, '-$1')) : (parseFloat(r[iCr]) || 0) - (parseFloat(r[iDb]) || 0); if (!a) return; const x = { id: uid('l'), date: t, type: a >= 0 ? 'income' : 'expense', amount: Math.abs(a), category: (iC >= 0 && r[iC]) || (a >= 0 ? 'Sales' : 'Other'), desc: iS >= 0 ? r[iS] : 'Imported', source: 'csv' }; if (seen.has(key(x))) { skip++; return; } seen.add(key(x)); s.finance.ledger.push(x); added++; }); });
    toast(`${added} imported, ${skip} duplicates skipped`); draw();
  });
  on(root, 'click', '#stsync', async (e, t) => {
    t.disabled = true; t.textContent = 'Syncing…';
    try { const r = await hub.call('stripe.sync', { since: Date.now() - 45 * D }); let n = 0; mutate(s => { const f = s.finance; (r.charges || []).filter(c => c.paid && c.status === 'succeeded').forEach(c => { if (f.ledger.some(x => x.ref === c.id)) return; const inv = f.invoices.find(i => i.id === c.ref); if (inv && inv.status !== 'paid') { FN.recordPayment(inv, { date: c.created, source: 'stripe', ref: c.id }); n++; } else if (!inv) { f.ledger.unshift({ id: uid('l'), date: c.created, type: 'income', amount: c.amount - (c.refunded || 0), category: 'Sales', desc: c.desc || 'Stripe payment', source: 'stripe', ref: c.id }); n++; } }); }); toast(n + ' payments added'); } catch (x) { toast(x.message, 'err'); }
    draw();
  });
  draw();
  if (query.new) setTimeout(() => { if (!$('#newinv', root)) { tab = 'invoices'; draw(); } $('#newinv', root)?.click(); }, 0);
}
