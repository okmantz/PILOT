import { db, hooks } from '../core/store.js';
const D = 864e5, mStart = (t = Date.now()) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); };
export const F = () => db().finance;
export const inRange = (a, b) => F().ledger.filter(x => x.date >= a && x.date < b);
export const sum = (L, t) => L.filter(x => !t || x.type === t).reduce((a, x) => a + (+x.amount || 0), 0);
export const cash = () => (+F().startCash || 0) + sum(F().ledger, 'income') - sum(F().ledger, 'expense');
export const openInvoices = () => F().invoices.filter(i => ['sent', 'overdue'].includes(i.status === 'sent' && i.due < Date.now() ? 'overdue' : i.status));
export const invStatus = i => i.status === 'sent' && i.due && i.due < Date.now() ? 'overdue' : i.status;
export const ar = () => F().invoices.filter(i => ['sent'].includes(i.status)).reduce((a, i) => a + i.total, 0);
export const ap = () => F().bills.filter(b => b.status !== 'paid').reduce((a, b) => a + b.amount, 0);
export function mrr() {
  const s = db(), plans = s.subs.plans;
  return s.subs.subscribers.filter(x => x.status === 'active' || x.status === 'past_due').reduce((a, x) => { const p = plans.find(y => y.id === x.planId); if (!p) return a; return a + (p.interval === 'year' ? p.price / 12 : p.interval === 'week' ? p.price * 4.33 : p.price) * (x.qty || 1); }, 0);
}
export function pnl(from, to) {
  const L = inRange(from, to), by = {}; L.forEach(x => { const k = x.type + ':' + (x.category || 'Other'); by[k] = (by[k] || 0) + x.amount; });
  const inc = sum(L, 'income'), exp = sum(L, 'expense'); return { inc, exp, net: inc - exp, margin: inc ? (inc - exp) / inc * 100 : 0, by };
}
/* 30/60/90-day cash forecast. Everything here is an ESTIMATE built from your own records:
   open invoices land on their due date plus your average days late, subscriptions renew monthly,
   bills hit on their due date, and other costs follow the trailing 90-day average of expenses not tied to a bill. */
export function forecast(days = 90) {
  const f = F(), now = Date.now(), lateAvg = avgDaysLate(), out = [];
  const past = inRange(now - 90 * D, now), bills = new Set(f.bills.map(b => b.ledgerId).filter(Boolean));
  const dailyOther = sum(past.filter(x => x.type === 'expense' && !bills.has(x.id) && !x.billId), 'expense') / 90;
  const m = mrr(); let bal = cash(); const events = [];
  f.invoices.filter(i => i.status === 'sent').forEach(i => events.push({ t: Math.max(now, (i.due || now) + lateAvg * D), amt: i.total, label: 'Invoice ' + i.no }));
  f.bills.filter(b => b.status !== 'paid').forEach(b => events.push({ t: Math.max(now, b.due || now), amt: -b.amount, label: b.vendor }));
  if (m > 0) for (let k = 1; k * 30 <= days; k++) events.push({ t: now + k * 30 * D, amt: m, label: 'Subscriptions (estimate)' });
  for (let d = 1; d <= days; d++) {
    const t0 = now + (d - 1) * D, t1 = now + d * D, ev = events.filter(e => e.t >= t0 && e.t < t1); bal += ev.reduce((a, e) => a + e.amt, 0) - dailyOther; if (d % 7 === 0 || d === days) out.push({ d, bal });
  }
  const at = n => (out.find(o => o.d >= n) || out[out.length - 1] || { bal }).bal;
  return { points: out, d30: at(30), d60: at(60), d90: at(90), dailyOther, lateAvg, mrr: m, low: Math.min(...out.map(o => o.bal), bal) };
}
export function avgDaysLate() { const p = F().invoices.filter(i => i.status === 'paid' && i.paidAt && i.due); if (!p.length) return 0; return Math.max(0, Math.round(p.reduce((a, i) => a + (i.paidAt - i.due) / D, 0) / p.length)); }
export function taxEstimate() {
  const y = new Date().getFullYear(), p = pnl(new Date(y, 0, 1).getTime(), Date.now()), rate = (+F().taxRate || 0) / 100; const due = Math.max(0, p.net) * rate;
  return { ytdNet: p.net, rate: F().taxRate, setAside: due, quarterly: due / Math.max(1, Math.ceil((new Date().getMonth() + 1) / 3)) };
}
export const nextInvoiceNo = () => { const n = F().invoices.map(i => parseInt(String(i.no).replace(/\D/g, ''), 10) || 0); return 'INV-' + String(Math.max(1000, ...n) + 1); };
export function recordPayment(inv, { date = Date.now(), source = 'manual', fee = 0, ref = '' } = {}) {
  const f = F(); if (inv.status === 'paid') return; inv.status = 'paid'; inv.paidAt = date;
  f.ledger.unshift({ id: 'l' + date + Math.random().toString(36).slice(2, 6), date, type: 'income', amount: inv.total, category: 'Sales', desc: 'Invoice ' + inv.no, contactId: inv.contactId, source, ref: ref || inv.id, invoiceId: inv.id });
  try { hooks.fire && inv.contactId && hooks.fire('invoice_paid', { contactId: inv.contactId, value: inv.id }); } catch { }
  if (fee) f.ledger.unshift({ id: 'l' + date + 'f' + Math.random().toString(36).slice(2, 4), date, type: 'expense', amount: fee, category: 'Payment fees', desc: 'Fee on ' + inv.no, source, ref });
}
export const EXP_CATS = ['Software', 'Advertising', 'Contractors', 'Payment fees', 'Office', 'Travel', 'Meals', 'Education', 'Taxes', 'Inventory / COGS', 'Other'];
export const INC_CATS = ['Sales', 'Services', 'Subscriptions', 'Affiliate', 'Other'];
