import { db } from '../core/store.js';
import { kitVars, hooks as hookList } from '../data/kit.js';
import { adTotals } from './crm.js';
import { uid } from '../core/util.js';

export const PLATFORMS = [['instagram', 'Instagram'], ['tiktok', 'TikTok'], ['linkedin', 'LinkedIn'], ['youtube', 'YouTube'], ['facebook', 'Facebook'], ['x', 'X'], ['email', 'Email']];
const PILLARS = ['Educate', 'Proof', 'Story', 'Offer', 'Behind the scenes'];
/* A starting strategy built from the user's own profile. Channel mix depends on price point and experience. */
export function makeStrategy() {
  const k = kitVars(), p = db().profile, hi = k.price >= 1500, newbie = p.experience === 'beginner';
  const mix = hi ? { 'Direct outreach': 30, 'Paid ads': 30, 'Email': 20, 'Content': 20 } : newbie ? { 'Paid ads': 40, 'Email': 25, 'Content': 20, 'Direct outreach': 15 } : { 'Paid ads': 45, 'Email': 20, 'Content': 15, 'Direct outreach': 20 };
  return { made: Date.now(), headline: `Get ${k.aud} to ${k.out} with ${k.offer}`, positioning: `${k.biz} helps ${k.aud} ${k.out} using ${k.mech}. Lead with the pain "${k.pains[0]}", prove it works, then invite them to ${k.cta.toLowerCase()}.`, pillars: PILLARS.map((n, i) => ({ name: n, idea: [`Teach one thing ${k.aud} get wrong about ${k.out.split(' and ')[0]}`, `Show a result, number or before and after`, `Tell why you built ${k.biz} and what you learned`, `Make a clear offer: ${k.offer} for ${k.priceTxt}`, `Show how the work really gets done`][i] })), mix, steps: [`Week 1: publish your page, connect booking, turn on the welcome email chain`, `Week 2: post 4 times, DM 20 ideal prospects a day, start $10 to $20 a day in ads on one offer`, `Week 3: keep what gets leads, cut the rest, add a referral ask to every customer`, `Week 4: review the numbers, double the winner, write the next month's plan`], kpis: { leads: Math.round((p.goal / Math.max(1, k.price)) * 8), calls: Math.round((p.goal / Math.max(1, k.price)) * 3), sales: Math.round(p.goal / Math.max(1, k.price)) } };
}
export function makeCalendar(days = 14, platforms = ['instagram', 'linkedin', 'email'], start = Date.now()) {
  const k = kitVars(), H = hookList(k), out = []; let n = 0;
  for (let d = 0; d < days; d++) { const t = start + d * 864e5, dow = new Date(t).getDay(); if (dow === 0 || (dow === 6 && platforms.length < 3)) continue; const pf = platforms[d % platforms.length], pil = PILLARS[n % PILLARS.length]; out.push({ id: uid('cp'), date: t, platform: pf, pillar: pil, hook: H[n % H.length], status: 'idea', cta: pil === 'Offer' ? k.cta : 'Follow for more' }); n++; }
  return out;
}
export function repurpose(text, platform) {
  const t = String(text || '').replace(/\s+/g, ' ').trim(), sent = t.match(/[^.!?]+[.!?]+/g)?.map(x => x.trim()) || [t], k = kitVars();
  const first = sent[0] || t, cta = `\n\n${k.cta}: ${k.bookingUrl || '[your link]'}`;
  if (platform === 'x') { const parts = []; let cur = ''; sent.forEach(s => { if ((cur + ' ' + s).length > 250) { parts.push(cur); cur = s; } else cur = (cur + ' ' + s).trim(); }); if (cur) parts.push(cur); return parts.map((p, i) => `${i + 1}/${parts.length} ${p}`).join('\n\n') + '\n\n' + k.cta + ' ' + (k.bookingUrl || ''); }
  if (platform === 'linkedin') return first + '\n\n' + sent.slice(1, 6).map(s => '• ' + s).join('\n') + '\n\nWhat would you add?' + cta;
  if (platform === 'instagram') return first + '\n\n' + sent.slice(1, 4).join(' ') + cta + '\n\n#' + (k.aud.split(' ')[0] || 'business').replace(/\W/g, '').toLowerCase() + ' #smallbusiness #growth';
  if (platform === 'video') return `HOOK (0 to 3s): ${first}\nPOINT 1: ${sent[1] || ''}\nPOINT 2: ${sent[2] || ''}\nPOINT 3: ${sent[3] || ''}\nCTA: ${k.cta}. Link in bio.`;
  if (platform === 'email') return `Subject: ${first.slice(0, 60)}\n\nHi {{first_name}},\n\n${sent.slice(0, 5).join('\n\n')}\n\n${k.cta}: {{booking_link}}`;
  return t;
}
export function attribution() {
  const s = db(), by = {};
  s.contacts.forEach(c => { const src = (c.utm?.utm_source || c.source || 'Direct').toString().split(' / ')[0] || 'Direct', k = src.toLowerCase(); const r = by[k] ||= { src, leads: 0, won: 0, revenue: 0, camps: {} }; r.leads++; const camp = c.utm?.utm_campaign; if (camp) r.camps[camp] = (r.camps[camp] || 0) + 1; });
  s.deals.filter(d => d.stage === 'won').forEach(d => { const c = s.contacts.find(x => x.id === d.contactId); if (!c) return; const k = (c.utm?.utm_source || c.source || 'Direct').toString().split(' / ')[0].toLowerCase(); const r = by[k]; if (r) { r.won++; r.revenue += +d.value || 0; } });
  s.campaigns.forEach(c => { const t = adTotals(c.entries || []); const k = (c.platform || '').toLowerCase(); Object.values(by).forEach(r => { if (k && r.src.toLowerCase().includes(k.slice(0, 4))) r.spend = (r.spend || 0) + t.spend; }); });
  return Object.values(by).map(r => ({ ...r, cpl: r.spend && r.leads ? r.spend / r.leads : 0, cac: r.spend && r.won ? r.spend / r.won : 0, roas: r.spend ? r.revenue / r.spend : 0 })).sort((a, b) => b.revenue - a.revenue || b.leads - a.leads);
}
export function segments() {
  const s = db(), now = Date.now(), D = 864e5, C = s.contacts, ids = f => C.filter(f).map(c => c.id);
  return [['hot', 'Hot leads (score 60+)', ids(c => (c.score || 0) >= 60 && c.status !== 'customer')], ['booked', 'Booked, not yet a customer', ids(c => s.deals.some(d => d.contactId === c.id && ['booked', 'showed', 'proposal'].includes(d.stage)))], ['cold', 'No contact in 30+ days', ids(c => c.status !== 'customer' && (now - (c.lastContact || c.created)) > 30 * D)], ['customers', 'Customers', ids(c => c.status === 'customer')], ['new7', 'New in last 7 days', ids(c => now - c.created < 7 * D)], ['noemail', 'Missing email', ids(c => !c.email)]].map(([id, name, list]) => ({ id, name, ids: list }));
}
/* Recommendation engine: reads real numbers and returns the next best actions, each with a reason and a link. */
export function recommendations() {
  const s = db(), out = [], D = 864e5, now = Date.now(), add = (id, pri, title, why, href, cta) => { if (!(s.growth.dismissed || {})[id]) out.push({ id, pri, title, why, href, cta }); };
  const tot = adTotals(s.campaigns.flatMap(c => c.entries || [])), leads = s.contacts.filter(c => now - c.created < 14 * D);
  if (!s.pages.some(p => p.published)) add('pub', 1, 'Publish your first page', 'Nobody can become a lead until a page is live.', '#/sites', 'Open Websites');
  if (!s.settings.bookingUrl && !s.booking.published) add('book', 1, 'Add a booking link', 'Leads who can book instantly convert far better than leads who have to wait.', '#/booking', 'Set up booking');
  if (!(s.journeys || []).some(j => j.status === 'live')) add('camp', 2, 'Turn on your welcome email chain', 'New leads get nothing automatic right now. A welcome sequence follows up 24/7.', '#/campaigns', 'Open Campaigns');
  if (tot.spend > 100 && tot.leads === 0) add('nolead', 1, `$${Math.round(tot.spend)} spent and zero leads`, 'Pause the ads and check the page, the offer and the form before spending more.', '#/ads/campaigns', 'Review ads');
  if (tot.clicks > 80 && tot.leads && tot.leads / tot.clicks < .03) add('cvr', 2, 'Many clicks, few leads', `Only ${(tot.leads / tot.clicks * 100).toFixed(1)}% of clicks become leads. Test a shorter form and a stronger headline.`, '#/sites', 'Improve page');
  if (tot.leads >= 10 && tot.calls / Math.max(1, tot.leads) < .15) add('call', 2, 'Leads are not booking calls', 'Add a call-to-action on the thank-you page and a 5-minute follow-up text.', '#/messages', 'Write follow-up');
  const stale = s.contacts.filter(c => c.status === 'lead' && now - c.created > 2 * D && !c.lastContact).length; if (stale) add('stale', 1, `${stale} leads never contacted`, 'Speed to lead decides who wins. Contact them today.', '#/today', 'Open Today');
  if (!s.referral.programs.length && s.contacts.some(c => c.status === 'customer')) add('ref', 3, 'Ask customers for referrals', 'You have customers but no referral program. It is your cheapest source of leads.', '#/referrals', 'Create program');
  if (!s.growth.calendar.length) add('cal', 3, 'Plan two weeks of content', 'A calendar removes the daily "what do I post" decision.', '#/growth?tab=calendar', 'Make calendar');
  if (!s.opportunity.done) add('opp', 3, 'Run your Opportunity Scorecard', 'Check demand, competition and margin before putting more money in.', '#/scorecard', 'Open Scorecard');
  const top = attribution().filter(r => r.leads >= 5).sort((a, b) => b.won - a.won)[0]; if (top && top.won) add('top', 2, `Do more of: ${top.src}`, `${top.src} brought ${top.won} customers and $${Math.round(top.revenue)}. Put more time or budget there.`, '#/growth?tab=attribution', 'See attribution');
  if (leads.length === 0 && s.contacts.length) add('quiet', 2, 'No new leads in 14 days', 'Traffic has dried up. Start outreach today while ads are tested.', '#/prospecting', 'Find prospects');
  return out.sort((a, b) => a.pri - b.pri);
}
export const BUDGET_PRESETS = { 'Paid ads': .4, 'Email & SMS tools': .1, 'Content & creative': .2, 'Outreach tools': .15, 'Referral rewards': .1, 'Testing reserve': .05 };
