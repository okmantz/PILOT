import { db, mutate, save, flush } from '../core/store.js';
import { uid, DAY } from '../core/util.js';
import { NICHES } from './niches.js';
import { generateLaunchKit } from './kit.js';

/* Sample workspace so every screen has data to explore. Safe to load into any account (adds, never deletes). */
export function loadDemo() {
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, ri = (a, b) => Math.floor(a + rnd() * (b - a + 1)), pk = a => a[Math.floor(rnd() * a.length)];
  mutate(s => {
    s.profile = { ...s.profile, onboarded: true, niche: 'trading', idea: 'Rules-based trading education that helps traders pass prop-firm evaluations and get funded.', audience: 'aspiring funded traders', outcome: 'pass a prop-firm evaluation and trade funded capital', price: 997, goal: 15000 };
    s.brand = { ...s.brand, name: 'Apex Trading Lab', tagline: 'Pass the evaluation. Keep the account.', color: '#7c5cff', accent: '#22d3ee', font: 'Inter', tone: 'Confident', mission: 'We teach rules-based, risk-first trading to people who want to get funded.' };
    s.settings.bookingUrl = s.settings.bookingUrl || '';
  });
  if (!db().funnels.length) generateLaunchKit();
  const s = db(), now = Date.now(), srcs = ['Meta Ads / Evaluation Checklist', 'Meta Ads / VSL', 'YouTube', 'Instagram', 'Referral', 'TikTok Ads', 'Cold outreach'], first = ['Jordan', 'Maya', 'Liam', 'Sofia', 'Noah', 'Ava', 'Ethan', 'Isla', 'Lucas', 'Mia', 'Mason', 'Zoe', 'Caleb', 'Nora', 'Owen', 'Leah', 'Ryan', 'Ella', 'Aiden', 'Chloe', 'Dylan', 'Grace', 'Tyler', 'Layla', 'Hunter', 'Ruby', 'Cole', 'Piper', 'Wyatt', 'Nina'], last = ['Reed', 'Patel', 'Nguyen', 'Garcia', 'Kim', 'Brooks', 'Silva', 'Evans', 'Cooper', 'Hayes', 'Morgan', 'Bell', 'Diaz', 'Foster', 'Price'];
  const page = s.pages.find(p => p.tpl === 'vsl'), opt = s.pages.find(p => p.tpl === 'optin') || s.pages.find(p => p.tpl === 'home'), fn = s.funnels[0], form = s.forms[0];
  mutate(st => {
    first.forEach((f, i) => {
      const created = now - ri(0, 29) * DAY - ri(0, 20) * 36e5, c = { id: uid('c'), name: `${f} ${pk(last)}`, email: `${f.toLowerCase()}${ri(10, 99)}@example.com`, phone: `(555) ${ri(200, 899)}-${ri(1000, 9999)}`, company: '', source: pk(srcs), tags: ['lead'], status: 'lead', score: ri(0, 9), notes: '', created, lastContact: rnd() > .4 ? created + ri(1, 3) * 36e5 : null, fields: {}, utm: {}, dnc: false };
      if (rnd() > .5) c.tags.push('qualified'); if (c.source.startsWith('Meta')) c.utm = { utm_source: 'facebook', utm_campaign: 'eval-checklist' };
      st.contacts.push(c); st.activities.push({ id: uid('a'), contactId: c.id, type: 'created', text: 'Contact created from ' + c.source, ts: created });
      const r = rnd(), stage = r < .28 ? 'new' : r < .5 ? 'contacted' : r < .66 ? 'booked' : r < .76 ? 'showed' : r < .84 ? 'proposal' : r < .94 ? 'won' : 'lost';
      st.deals.push({ id: uid('d'), contactId: c.id, title: c.name + ' — ' + (st.offers[0]?.name || 'Offer'), value: st.offers[0]?.price || 997, stage, created, closed: ['won', 'lost'].includes(stage) ? created + ri(2, 9) * DAY : null });
      if (stage === 'won') { c.status = 'customer'; c.tags.push('customer'); } else if (stage !== 'new') c.status = 'prospect';
      if (stage === 'booked') st.appointments.push({ id: uid('ap'), contactId: c.id, title: 'Strategy call — ' + c.name, start: now + ri(1, 9) * DAY + ri(9, 17) * 36e5, mins: 30, type: 'call', status: 'scheduled' });
    });
    for (let d = 29; d >= 0; d--) {
      const base = now - d * DAY, v = ri(40, 120) + (29 - d) * 2;
      for (let i = 0; i < Math.round(v / 4); i++) st.events.push({ t: base + ri(0, 80000000), type: 'view', pageId: page?.id, funnelId: fn?.id });
      for (let i = 0; i < Math.round(v / 14); i++) st.events.push({ t: base + ri(0, 80000000), type: 'lead', pageId: opt?.id, funnelId: fn?.id });
      for (let i = 0; i < Math.round(v / 6); i++) st.events.push({ t: base + ri(0, 80000000), type: 'view', pageId: opt?.id });
    }
    const cp = st.campaigns[0]; if (cp) { cp.status = 'active'; cp.entries = []; for (let d = 13; d >= 0; d--) { const spend = ri(40, 70), impr = spend * ri(55, 90), clicks = Math.round(impr * (0.011 + rnd() * .012)), leads = Math.round(clicks * (.18 + rnd() * .14)), calls = Math.round(leads * (.2 + rnd() * .1)), sales = rnd() > .62 ? 1 : 0; cp.entries.push({ id: uid('e'), date: new Date(now - d * DAY).toISOString().slice(0, 10), spend, impr, reach: Math.round(impr * .8), clicks, leads, calls, sales, revenue: sales * (st.offers[0]?.price || 997) }); } }
    for (let i = 0; i < 24; i++) { const c = pk(st.contacts); st.calls.push({ id: uid('ca'), contactId: c.id, outcome: pk(['no_answer', 'no_answer', 'voicemail', 'connected', 'connected', 'booked', 'not_interested']), dur: ri(5, 300), note: '', ts: now - ri(0, 12) * DAY - ri(0, 9) * 36e5, listId: '' }); }
    st.tasks.push({ id: uid('t'), title: 'Call back Jordan about the application', due: now - 36e5, done: false, contactId: st.contacts[0].id, type: 'call', created: now }, { id: uid('t'), title: 'Review this week’s ad stats and kill the weakest creative', due: now + DAY, done: false, contactId: '', type: 'todo', created: now });
    st.swipes.push({ id: uid('sw'), brand: 'Example competitor', url: '', platform: 'Meta', hook: 'Stop blowing evaluation accounts', angle: 'Pain / contrarian', notes: 'Runs 90+ days. Simple UGC-style video. CTA to free checklist.', days: 94, image: '', created: now }, { id: uid('sw'), brand: 'Another trader brand', url: '', platform: 'Meta', hook: 'My first payout in 21 days', angle: 'Proof / story', notes: 'Screenshots of payout + short story.', days: 41, image: '', created: now });
    st.competitors.push({ id: uid('co'), name: 'Sample Competitor', url: 'https://example.com', offer: 'Evaluation course', price: '$497', strengths: 'Big community, strong brand', weaknesses: 'No personal feedback, generic content', angle: 'Lifestyle', notes: '', created: now });
    st.roadmap.done.edit = true;
  });
  flush();
}
