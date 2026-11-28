import { db } from '../core/store.js';
import { DAY, startOfDay, num } from '../core/util.js';
import { adTotals, stageOf } from './crm.js';

export const offerScore = o => { const s = o.scores || {}; return Math.round(((+s.dream || 5) + (+s.likelihood || 5) + (11 - (+s.time || 5)) + (11 - (+s.effort || 5))) / 4 * 10) / 10; };
export const allEntries = (since = 0) => db().campaigns.flatMap(c => (c.entries || []).map(e => ({ ...e, campaignId: c.id }))).filter(e => new Date(e.date).getTime() >= since);
const dayKey = t => new Date(t).toISOString().slice(0, 10);
export function daily(days, pred) {
  const out = [], base = startOfDay() - (days - 1) * DAY; const map = {};
  for (let i = 0; i < days; i++) { const t = base + i * DAY; map[new Date(t).toDateString()] = i; out.push(0); }
  return { add(t) { const i = map[new Date(t).toDateString()]; if (i != null) out[i]++; }, out, labels: Array.from({ length: days }, (_, i) => new Date(base + i * DAY).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })) };
}
export function overview(days = 30) {
  const s = db(), since = startOfDay() - (days - 1) * DAY, prev = since - days * DAY;
  const leads = s.contacts.filter(c => c.created >= since), leadsPrev = s.contacts.filter(c => c.created >= prev && c.created < since);
  const d = daily(days); s.contacts.forEach(c => d.add(c.created));
  const won = s.deals.filter(x => x.stage === 'won' && (x.closed || x.created) >= since), wonPrev = s.deals.filter(x => x.stage === 'won' && (x.closed || x.created) >= prev && (x.closed || x.created) < since);
  const open = s.deals.filter(x => !['won', 'lost'].includes(x.stage)), pipeline = open.reduce((t, x) => t + num(x.value), 0), weighted = open.reduce((t, x) => t + num(x.value) * (stageOf(x.stage).p || 0), 0);
  const ads = adTotals(allEntries(since)), adsPrev = adTotals(allEntries(prev).filter(e => new Date(e.date).getTime() < since));
  const views = s.events.filter(e => e.type === 'view' && e.t >= since).length;
  const booked = s.deals.filter(x => ['booked', 'showed', 'proposal', 'won'].includes(x.stage) && x.created >= since).length;
  return { since, days, leads: leads.length, leadsPrev: leadsPrev.length, series: d, revenue: won.reduce((t, x) => t + num(x.value), 0), revenuePrev: wonPrev.reduce((t, x) => t + num(x.value), 0), wonN: won.length, pipeline, weighted, openN: open.length, ads, adsPrev, views, booked, appts: s.appointments.filter(a => a.start >= Date.now() && a.status !== 'cancelled').length };
}
export const delta = (a, b) => b ? (a - b) / b * 100 : (a ? 100 : 0);
export const deltaHtml = (a, b, inv = false) => { const d = delta(a, b); if (!isFinite(d) || (!a && !b)) return '<span class="mut2">—</span>'; const good = inv ? d <= 0 : d >= 0; return `<span class="d ${good ? 'up' : 'dn'}">${d >= 0 ? '▲' : '▼'} ${Math.abs(d).toFixed(0)}% vs prev</span>`; };

/* diagnose a set of ad totals against rule-of-thumb benchmarks */
export function diagnose(t) {
  const out = [];
  if (!t.spend) return [{ lvl: 'info', title: 'No spend logged yet', text: 'Log your daily stats to unlock automatic diagnosis.' }];
  if (t.impr > 1500) {
    if (t.ctr < .7) out.push({ lvl: 'bad', title: 'Low click-through rate (' + t.ctr.toFixed(2) + '%)', text: 'People see the ad but don’t care. Test new hooks/angles and creative formats — the first 3 seconds / first line matter most. Aim for 1%+.' });
    else if (t.ctr >= 1.2) out.push({ lvl: 'ok', title: 'Strong CTR (' + t.ctr.toFixed(2) + '%)', text: 'Your creative is earning attention. Keep the winning angle and make variations of it.' });
  }
  if (t.cpm > 35) out.push({ lvl: 'warn', title: 'High CPM ($' + t.cpm.toFixed(0) + ')', text: 'Audience may be too narrow or ads are low-quality score. Broaden targeting and refresh creative.' });
  if (t.clicks > 80 && t.lpcr < 8) out.push({ lvl: 'bad', title: 'Clicks aren’t becoming leads (' + t.lpcr.toFixed(1) + '%)', text: 'Problem is after the click: slow page, message mismatch with the ad, weak offer or too many form fields. Healthy opt-in pages convert 20–40%; applications 8–20%.' });
  else if (t.clicks > 80 && t.lpcr >= 20) out.push({ lvl: 'ok', title: 'Page converting well (' + t.lpcr.toFixed(1) + '%)', text: 'Your landing page is doing its job — scale traffic.' });
  if (t.leads >= 15 && t.calls / t.leads < .1) out.push({ lvl: 'warn', title: 'Few leads become calls (' + (t.calls / t.leads * 100).toFixed(0) + '%)', text: 'Speed-to-lead and follow-up are your lever. Call within 5 minutes, text instantly, and use the Dialer.' });
  if (t.calls >= 8 && t.close < 12) out.push({ lvl: 'warn', title: 'Low close rate (' + t.close.toFixed(0) + '%)', text: 'Calls aren’t closing. Review qualification, the script and your offer clarity/price. 15–40% is a common range.' });
  if (t.sales && t.roas >= 2) out.push({ lvl: 'ok', title: 'Profitable: ' + t.roas.toFixed(1) + 'x ROAS', text: 'Revenue is more than 2× spend. Scale budget ~20% every 2–3 days and keep an eye on CPA.' });
  else if (t.sales && t.roas < 1) out.push({ lvl: 'warn', title: 'ROAS under 1 (' + t.roas.toFixed(2) + 'x)', text: 'You’re paying more than you earn on the front end. Fix the weakest funnel step, raise price/AOV, or add a backend offer before scaling.' });
  if (!out.length) out.push({ lvl: 'info', title: 'Keep collecting data', text: 'Not enough volume for a confident diagnosis yet. Aim for 1,000+ impressions per ad and 100+ clicks before deciding.' });
  return out;
}
