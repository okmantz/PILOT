import { db } from '../core/store.js';
import { fullName } from './crm.js';

const H = 36e5, D = 24 * H;
const OUT = new Set(['call', 'sms', 'email', 'dm']);
/* One recommendation per lead, with the reason spelled out. Rules run top to bottom and the first match wins. */
export function nextAction(c) {
  const s = db(), now = Date.now(), acts = s.activities.filter(a => a.contactId === c.id), last = acts[0];
  const deal = s.deals.find(d => d.contactId === c.id && !['won', 'lost'].includes(d.stage)), won = s.deals.some(d => d.contactId === c.id && d.stage === 'won');
  const text = acts.slice(0, 12).map(a => a.text || '').join(' ').toLowerCase(), tags = c.tags || [];
  const attempts = acts.filter(a => OUT.has(a.type) && !/reply|received|inbound/i.test(a.text || '')).length, replied = acts.some(a => a.type === 'reply' || /replied|inbound|received/i.test(a.text || ''));
  const prop = s.proposals.filter(p => p.contactId === c.id).sort((a, b) => b.updated - a.updated)[0], ap = s.appointments.filter(a => a.contactId === c.id), upcoming = ap.find(a => a.start > now && !/cancel/.test(a.status || '')), noshow = ap.find(a => a.status === 'noshow' && now - a.start < 7 * D);
  const idle = (now - (c.lastContact || last?.ts || c.created)) / D;
  const r = (key, label, why, urgency, act) => ({ key, label, why, urgency, act });
  if (c.dnc) return r('dnc', 'Do not contact', 'This person asked not to be contacted.', 0, null);
  if (won) { const ref = s.referral.programs.length; return r('won', ref ? 'Ask for a referral' : 'Check in and ask for a review', ref ? 'They are a happy customer and you have a referral program.' : 'Customers who just got results are the most likely to review you.', 1, { type: 'sms' }); }
  if (c.status === 'lost') return r('lost', 'Re-engage in 60 days', 'Marked lost. A gentle check-in later often reopens the door.', 0, null);
  if (noshow) return r('noshow', 'Send a no-show recovery message', `They missed their call on ${new Date(noshow.start).toLocaleDateString()}. Most no-shows rebook if you reach out within a day.`, 3, { type: 'sms' });
  if (prop && ['sent', 'viewed'].includes(prop.status) && (!prop.expires || prop.expires > now)) { const days = (now - (prop.sentAt || prop.updated)) / D; if (days >= 2) return r('proposal', 'Follow up on the proposal', `"${prop.title}" was sent ${Math.floor(days)} days ago and is not signed. A short check-in keeps it moving.`, 3, { type: 'email', href: '#/proposals/' + prop.id }); }
  if (/price|pricing|cost|how much|expensive|budget|afford/.test(text)) return r('pricing', 'Address the pricing question', 'Their recent messages mention price. Answer it with value, a payment plan or a guarantee.', 3, { type: 'call' });
  if (tags.includes('demo') || /demo|walkthrough|show me/.test(text) || c.fields?.demo) return r('demo', 'Schedule the demo', 'They asked to see it. Send your booking link now.', 3, { type: 'sms' });
  if (upcoming) return r('prep', 'Prepare for the upcoming call', `Call on ${new Date(upcoming.start).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' })}. Review their form answers and history.`, 2, { href: '#/contacts/' + c.id });
  if ((c.score || 0) >= 70 && idle >= 1) return r('hot', 'Prioritize: high intent', `High lead score (${c.score}) and no contact for ${Math.floor(idle)} day(s). Call today.`, 3, { type: 'call' });
  if (!replied && attempts >= 3) return r('nurture', 'Move to nurture', `${attempts} attempts and no reply. Put them on a low-frequency email chain instead of calling again.`, 1, { type: 'campaign' });
  if (!c.lastContact && now - c.created > H) return r('new', 'Contact now', `New lead ${Math.floor((now - c.created) / H)} hours ago. Responding in the first hour multiplies your odds.`, 3, { type: c.phone ? 'call' : 'email' });
  if (deal && deal.stage === 'showed') return r('showed', 'Send the proposal', 'They showed up to the call. Send the offer while it is fresh.', 2, { type: 'proposal' });
  if (idle >= 3 && c.status !== 'customer') return r('stale', 'Follow up', `No contact for ${Math.floor(idle)} days. Reference something from your last message.`, 2, { type: c.email ? 'email' : 'sms' });
  return r('ok', 'On track', 'No action needed right now.', 0, null);
}
export function nextActions(limit = 12) { return db().contacts.map(c => ({ c, a: nextAction(c) })).filter(x => x.a.urgency > 0).sort((a, b) => b.a.urgency - a.a.urgency || (b.c.score || 0) - (a.c.score || 0)).slice(0, limit); }
export const naHtml = (c, esc) => { const a = nextAction(c); if (!a.urgency) return ''; return `<div class="na na-${a.urgency}"><b>Next: ${esc(a.label)}</b><div class="xs">${esc(a.why)}</div></div>`; };
