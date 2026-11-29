import { db } from '../core/store.js';
import { fillDoc, DOC_TEMPLATES } from '../data/doctemplates.js';
import { docDefaults } from '../data/suggest.js';
import { proposalHtml } from './docdesign.js';

export const lineTotal = l => (+l.qty || 0) * (+l.price || 0);
export function totals(p, picked = null) {
  const items = p.items || [];
  const base = items.filter(l => !l.optional).reduce((a, l) => a + lineTotal(l), 0);
  const opt = items.filter(l => l.optional && (picked ? picked.includes(l.id) : l.picked)).reduce((a, l) => a + lineTotal(l), 0);
  const sub = base + opt, disc = p.discountPct ? sub * p.discountPct / 100 : 0, tax = (sub - disc) * (+p.taxPct || 0) / 100;
  return { base, sub, disc, tax, total: Math.round((sub - disc + tax) * 100) / 100, deposit: Math.round((sub - disc + tax) * (+p.depositPct || 0)) / 100 };
}
export const vars = (o = {}) => {
  let d = {};
  try { d = docDefaults(o); } catch { }
  return { business: db().brand.name || 'Our company', goal: '[Describe the client goal]', scope: '[Describe what you will deliver]', timeline: '[Start date, milestones, delivery date]', payment_terms: '50% deposit to start, 50% on delivery. Invoices are due within 7 days.', jurisdiction: '[your state or country]', start_date: new Date().toLocaleDateString(), contact_email: db().brand.email || db().settings?.business?.email || '[your email]', ...d, ...o };
};
/* Starter line items from your own offer, so the pricing table is never empty. */
export function starterItems(type, uid) {
  const v = vars(), n = v.offer || 'Service', price = parseInt(String(v.investment || '').replace(/[^0-9]/g, ''), 10) || 0;
  const mk = (name, desc, p, extra = {}) => ({ id: uid('l'), name, desc, qty: 1, price: p, ...extra });
  if (type === 'nda') return [];
  if (type === 'retainer') return [mk('Monthly retainer', 'Ongoing services as described, billed monthly', price || 1500)];
  return [mk(n, 'Core delivery as described in this document', price || 2500), mk('Priority support', 'Faster response times during the project', Math.round((price || 2500) * .15 / 50) * 50 || 250, { optional: true }), mk('Quick-start session', 'A 60-minute working session in week one', 150, { optional: true })];
}
export function newProposal(type, c = {}) {
  const t = DOC_TEMPLATES[type] || DOC_TEMPLATES.proposal, v = vars({ client: c.name || 'Client', client_company: c.company || c.name || 'Client' });
  return { title: fillDoc(t.title, v), subtitle: fillDoc(t.subtitle || '', v), body: fillDoc(t.body, v), deposit: t.deposit ?? 50 };
}
/* Render the document with its chosen design. Optional lines become tick boxes when interactive. */
export function docHtml(p, { interactive = false, design, contact = null } = {}) {
  const s = db(), T = totals(p);
  return proposalHtml(p, { design: design || p.design, brand: s.brand || {}, business: { name: s.brand?.name, email: s.brand?.email, phone: s.brand?.phone, website: s.brand?.website }, client: contact || {}, interactive, totals: T, editorial: ['contract', 'nda', 'retainer', 'coachagr', 'contractor', 'sales', 'sow'].includes(p.type) });
}
