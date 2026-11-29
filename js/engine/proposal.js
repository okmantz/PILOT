import { db } from '../core/store.js';
import { esc } from '../core/util.js';
import { fillDoc, DOC_TEMPLATES } from '../data/doctemplates.js';

export const lineTotal = l => (+l.qty || 0) * (+l.price || 0);
export function totals(p, picked = null) {
  const items = p.items || [];
  const base = items.filter(l => !l.optional).reduce((a, l) => a + lineTotal(l), 0);
  const opt = items.filter(l => l.optional && (picked ? picked.includes(l.id) : l.picked)).reduce((a, l) => a + lineTotal(l), 0);
  const sub = base + opt, disc = p.discountPct ? sub * p.discountPct / 100 : 0, tax = (sub - disc) * (+p.taxPct || 0) / 100;
  return { base, sub, disc, tax, total: Math.round((sub - disc + tax) * 100) / 100, deposit: Math.round((sub - disc + tax) * (+p.depositPct || 0)) / 100 };
}
export function newProposal(type, c = {}) {
  const s = db(), t = DOC_TEMPLATES[type] || DOC_TEMPLATES.proposal;
  const v = vars({ client: c.name || 'Client', client_company: c.company || c.name || 'Client' });
  return { title: fillDoc(t.title, v), body: fillDoc(t.body, v) };
}
export const vars = (o = {}) => ({ business: db().brand.name || 'Our company', goal: '[Describe the client goal]', scope: '[Describe what you will deliver]', timeline: '[Start date, milestones, delivery date]', payment_terms: '50% deposit to start, 50% on delivery. Invoices are due within 7 days.', jurisdiction: '[your state or country]', ...o });
/* Render the document as HTML for the public signing page (and the preview). Optional lines become tick boxes. */
export function docHtml(p, { interactive = false } = {}) {
  const T = totals(p), cur = p.currency || 'USD', m = n => cur + ' ' + (Math.round(n * 100) / 100).toLocaleString(undefined, { minimumFractionDigits: 2 });
  const rows = (p.items || []).map(l => `<tr><td>${l.optional && interactive ? `<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-opt="${lineTotal(l)}" data-n="${esc(l.name)}" ${l.picked ? 'checked' : ''} style="width:auto;min-height:0"> ` : ''}<b>${esc(l.name)}</b>${l.optional ? ' <small>(optional)</small>' : ''}${l.optional && interactive ? '</label>' : ''}${l.desc ? `<div style="font-size:13px;color:#6b6b80">${esc(l.desc)}</div>` : ''}</td><td class="r">${+l.qty || 0}</td><td class="r">${m(+l.price || 0)}</td><td class="r">${m(lineTotal(l))}</td></tr>`).join('');
  const price = (p.items || []).length ? `<h2>Pricing</h2><table><thead><tr><th>Item</th><th class="r">Qty</th><th class="r">Price</th><th class="r">Total</th></tr></thead><tbody>${rows}</tbody></table>${p.discountPct ? `<p class="r">Discount (${p.discountPct}%): −${m(T.disc)}</p>` : ''}${p.taxPct ? `<p class="r">Tax (${p.taxPct}%): ${m(T.tax)}</p>` : ''}<p class="r tot" ${interactive ? 'data-base="' + T.base + '" data-disc="' + (p.discountPct || 0) + '" data-tax="' + (p.taxPct || 0) + '"' : ''}><span id="tot">${m(T.total)}</span></p>${p.depositPct ? `<p class="r" style="color:#6b6b80">Deposit due on signing: ${m(T.deposit)} (${p.depositPct}%)</p>` : ''}` : '';
  const sched = p.milestones?.length ? `<h2>Payment schedule</h2><table>${p.milestones.map(x => `<tr><td>${esc(x.name)}</td><td class="r">${x.pct}%</td></tr>`).join('')}</table>` : '';
  return `<div>${p.body || ''}</div>${price}${sched}`;
}
