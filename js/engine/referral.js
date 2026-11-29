import { db, save, log } from '../core/store.js';
import { uid } from '../core/util.js';
import { addHook } from './delivery.js';
import { contactById } from './crm.js';

export const R = () => db().referral;
export const codeFor = name => (String(name || 'friend').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8) || 'ref') + Math.random().toString(36).slice(2, 5);
export const commission = (prog, value) => !prog ? 0 : prog.type === 'flat' ? +prog.value || 0 : Math.round((+value || 0) * (+prog.value || 0)) / 100;
export const linkFor = (partner, base) => { const u = base || db().settings.bookingUrl || ''; if (!u) return ''; return u + (u.includes('?') ? '&' : '?') + 'ref=' + partner.code; };
export const stats = p => { const rs = R().referrals.filter(r => r.partnerId === p.id); return { clicks: p.clicks || 0, leads: rs.length + (p.leads || 0), won: rs.filter(r => r.status !== 'rejected').length, revenue: rs.reduce((a, r) => a + (r.value || 0), 0), owed: rs.filter(r => r.status === 'approved').reduce((a, r) => a + r.commission, 0), pending: rs.filter(r => r.status === 'pending').reduce((a, r) => a + r.commission, 0), paid: R().payouts.filter(x => x.partnerId === p.id).reduce((a, x) => a + x.amount, 0) }; };
export function installReferralHooks() {
  if (installReferralHooks.on) return; installReferralHooks.on = true;
  addHook('dealWon', d => {
    const c = contactById(d.contactId), code = c?.utm?.ref || c?.fields?.ref; if (!code) return;
    const p = R().partners.find(x => x.code === code); if (!p || p.contactId === d.contactId) return;
    if (R().referrals.some(r => r.dealId === d.id)) return;
    const prog = R().programs.find(x => x.id === p.programId) || R().programs[0], amt = commission(prog, d.value);
    R().referrals.unshift({ id: uid('rf'), partnerId: p.id, contactId: d.contactId, dealId: d.id, value: d.value || 0, commission: amt, status: 'pending', at: Date.now() });
    log(d.contactId, 'note', `Referred by ${p.name} (${code}). Commission ${amt}`);
  });
}
