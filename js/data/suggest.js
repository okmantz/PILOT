/* Suggestion engine: nothing in PILOT should start from a blank box.
   Everything here is derived from the business you set up (niche, audience, outcome, price, offers, brand), so each screen
   opens with ready-to-use, specific presets the user can accept, tweak or ignore.
   All suggestions are hypotheses written for the niche, not facts: the UI labels them as such. */
import { db, coreOffer } from '../core/store.js';
import { NICHES } from './niches.js';
import { kitVars } from './kit.js';

const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const nicheKey = () => (NICHES[db()?.profile?.niche] ? db().profile.niche : 'custom');
export const ctx = () => { const k = kitVars(), s = db(), o = coreOffer(s); return { k, s, o, niche: nicheKey(), biz: k.biz, aud: k.aud, out: k.out, offer: k.offer, price: k.price }; };

/* ───────────────────────── customer pain points ───────────────────────── */
/* [pain, how a customer would say it, severity 1-5] */
const PAINS = {
  trading: [
    ['Blowing evaluation accounts on one bad session', 'I passed phase one, then lost the whole account in a single day because I sized up.', 5],
    ['No repeatable edge: strategies work for two weeks, then stop', 'Every strategy I try works for a while and then falls apart. I can’t tell if it’s me or the strategy.', 5],
    ['Revenge trading after a loss', 'I took one loss, got angry and doubled my size to win it back. Account gone.', 5],
    ['Paying for evaluation reset after reset', 'I’ve paid for four resets this year. It’s costing more than I’ve ever made.', 4],
    ['Misunderstanding prop-firm drawdown and consistency rules', 'I didn’t realise the trailing drawdown follows unrealised profit. That’s how I failed.', 4],
    ['Buying courses with nothing to show for it', 'I’ve bought three courses and still don’t have a plan I can actually follow.', 4],
    ['Trading around a job and family', 'I only have an hour before work. I don’t know if a real strategy fits that window.', 3],
    ['No feedback or accountability on trades', 'Nobody reviews my trades, so I keep making the same mistakes.', 3],
  ],
  coaching: [
    ['Feeling stuck and unsure of the next move', 'I work hard but I honestly don’t know what to do next to move forward.', 5],
    ['Advice that doesn’t fit their situation', 'Everything I read is generic. None of it fits my actual life or business.', 4],
    ['Doing it all alone with no sounding board', 'I have no one to bounce decisions off. It gets lonely and slow.', 4],
    ['Starting strong and losing momentum', 'I get motivated for two weeks and then life gets in the way again.', 4],
    ['Unclear goals and priorities', 'I have ten goals and no idea which one actually matters.', 3],
    ['Worry that coaching won’t work for them', 'I’ve spent money on this kind of thing before and nothing changed.', 4],
    ['Not enough time to work on themselves', 'Between work and family I can’t find time to focus on this properly.', 3],
    ['Imposter syndrome holding them back', 'I know I could do more, but I second-guess myself before every big step.', 3],
  ],
  agency: [
    ['Feast-or-famine lead flow', 'One month we’re buried in leads and the next month it’s dead quiet.', 5],
    ['Past agencies that over-promised and under-delivered', 'We hired an agency before. Big promises, monthly reports full of vanity metrics, no customers.', 5],
    ['Ad spend with no clear return', 'We’re spending thousands on ads and I can’t tell what’s actually working.', 5],
    ['Slow follow-up losing hot leads', 'By the time we call back, the lead has already booked with someone else.', 4],
    ['A website that doesn’t convert', 'We get traffic but almost nobody fills out the form.', 4],
    ['No time to manage marketing themselves', 'I’m running the business. I can’t also learn Facebook ads and SEO.', 3],
    ['Reporting they can’t understand', 'The report is 20 pages of charts. I just want to know how many new customers we got.', 3],
    ['Too many disconnected tools', 'We have a CRM, a form tool, an email tool and none of them talk to each other.', 3],
  ],
  local: [
    ['Contractors who don’t show up', 'They said Tuesday morning. Nobody came, nobody called.', 5],
    ['Surprise costs after the quote', 'The final bill was way higher than the quote and they had no explanation.', 5],
    ['Not knowing who to trust', 'I can’t tell the good companies from the ones that will rip me off.', 4],
    ['Waiting days for a quote', 'I called three places and only one even got back to me, a week later.', 4],
    ['Messy work and no clean-up', 'They did the job but left the place a disaster.', 3],
    ['Poor communication during the job', 'I never knew who was coming or when. I had to chase for updates.', 3],
    ['Worry about licensing and insurance', 'I wasn’t sure they were insured. If something goes wrong, who pays?', 3],
    ['Emergencies at the worst time', 'It broke on a Sunday night and nobody would pick up the phone.', 4],
  ],
  ecom: [
    ['Cheap products that break quickly', 'I bought the cheap one and it fell apart in a month. Never again.', 5],
    ['Too many confusing options', 'There are 40 versions of the same thing. I can’t tell which one is actually good.', 3],
    ['Slow or unclear shipping', 'I ordered it two weeks ago and I have no idea where it is.', 4],
    ['Hard or expensive returns', 'Returning it costs more than the product. I just kept the thing I didn’t like.', 4],
    ['Fake or unreliable reviews', 'Every product has 5 stars. I don’t trust any of the reviews anymore.', 3],
    ['Products that look different in real life', 'It looked great online. In person it felt cheap and the colour was off.', 4],
    ['Hidden fees at checkout', 'The price was fine until shipping and fees showed up at the last step.', 3],
    ['Poor customer support', 'I emailed twice and never heard back.', 3],
  ],
  saas: [
    ['Manual busywork eating the week', 'My team spends hours every week copying data between spreadsheets.', 5],
    ['Tools that don’t talk to each other', 'We use six apps and none of them share data. Everything is duplicated.', 4],
    ['No visibility into what’s working', 'I can’t get a straight answer to “how are we doing?” without building a report by hand.', 4],
    ['Painful onboarding of new software', 'Every new tool takes weeks to set up and nobody ends up using it.', 4],
    ['Worry about data security', 'I’m not sure where our data lives or who can see it.', 3],
    ['Rising software costs', 'We’re paying for seats nobody uses and features we don’t need.', 3],
    ['Errors from manual processes', 'A typo in a spreadsheet cost us a client last quarter.', 4],
    ['Scaling without adding headcount', 'We’re growing, but I can’t hire fast enough to keep up with the admin.', 3],
  ],
  course: [
    ['Scattered free content with no path', 'I’ve watched hundreds of videos and I still don’t know what order to learn things in.', 5],
    ['Not knowing where to start', 'I want to learn this, but every guide assumes I already know the basics.', 4],
    ['Quitting halfway through courses', 'I buy courses and give up after the first two modules.', 4],
    ['No feedback on their work', 'I don’t know if what I’m making is any good because nobody reviews it.', 4],
    ['Overwhelm from too much information', 'The more I research, the more confused I get.', 3],
    ['Learning without real-world results', 'I’ve done all the tutorials but I can’t build anything on my own.', 4],
    ['Fear it’s too late or too hard', 'Everyone else seems to be way ahead of me.', 3],
    ['Not enough time to study', 'I can only study in short bursts. Most programs expect hours a day.', 3],
  ],
  realestate: [
    ['Not knowing what their home is worth', 'Zillow says one thing, my neighbour says another. I just want a real number.', 5],
    ['Confusing buying and selling process', 'There are so many steps and forms. I don’t know what happens when.', 4],
    ['Agents who disappear after signing', 'My last agent was great until the contract was signed, then I never heard from them.', 5],
    ['Missing out on new listings', 'Homes I want go under contract before I even see them.', 4],
    ['Fear of overpaying or underselling', 'I’m terrified of paying too much, or leaving money on the table when I sell.', 5],
    ['Hidden costs and closing fees', 'Nobody explained the closing costs until the last minute.', 3],
    ['Timing the market', 'Should I sell now, or wait? Everyone gives me a different answer.', 3],
    ['Juggling a sale and a purchase', 'I have to sell mine to buy the next one and I don’t know how to line that up.', 4],
  ],
  fitness: [
    ['Starting over every Monday', 'I start strong, miss a few days, and then give up and start over next week.', 5],
    ['No time to train', 'Between work and the kids I can’t find an hour for the gym.', 4],
    ['Confusing, conflicting advice', 'One person says low-carb, another says fasting. I don’t know who to believe.', 4],
    ['No accountability', 'When nobody is checking in, I skip the workout.', 4],
    ['Plateaus and no visible progress', 'I’ve been working out for months and the scale and mirror haven’t changed.', 4],
    ['Intimidation at the gym', 'I don’t know what I’m doing and I feel like everyone is watching me.', 3],
    ['Plans that ignore real life', 'Every plan assumes I have unlimited time and a perfect schedule.', 3],
    ['Low energy and motivation', 'I’m tired all the time and can’t find the motivation to start.', 3],
  ],
  custom: [],
};
const GENERIC_PAINS = [
  ['Not knowing where to start', 'I know I need to fix this, but I don’t know what the first step is.', 4],
  ['Wasting time and money on things that don’t work', 'I’ve already spent money trying to solve this and I’m not any closer.', 5],
  ['Inconsistent results', 'Sometimes it works, sometimes it doesn’t, and I can’t tell why.', 4],
  ['No clear plan or system', 'I’m doing a bit of everything with no real plan.', 4],
  ['No time to figure it out alone', 'I don’t have the hours to research this properly.', 3],
  ['Fear of choosing the wrong provider', 'How do I know who to trust? Everyone says they’re the best.', 4],
  ['Lack of support when things go wrong', 'When something breaks I’m on my own.', 3],
  ['Unclear pricing and hidden costs', 'I never know what it will really cost until it’s too late.', 3],
];
export function suggestPains() {
  const { k, niche, aud } = ctx(), base = (PAINS[niche] || []).slice();
  /* anything the niche pack lists that isn't already covered, phrased as a customer would say it */
  const extra = (k.pains || []).filter(p => !base.some(b => b[0].toLowerCase().includes(String(p).toLowerCase().slice(0, 14)))).map(p => [cap(p), `I keep running into ${p}. It’s costing me time and money.`, 4]);
  const list = [...base, ...extra];
  if (list.length < 8) list.push(...GENERIC_PAINS.filter(g => !list.some(l => l[0] === g[0])).slice(0, 8 - list.length));
  return list.slice(0, 10).map(([pain, quote, sev], i) => ({ id: 'sp' + i, pain, quote, sev, aud }));
}

/* ───────────────────────── ideal customers for outreach ───────────────────────── */
/* industries must be keys of INDUSTRIES in engine/prospect.js */
const ICPS = {
  trading: [
    { name: 'Trading communities & educators (partners)', who: 'Owners of Discord groups, YouTube channels and newsletters about futures and prop-firm trading.', why: 'One partner can send hundreds of aspiring funded traders. Pitch a revenue-share or affiliate deal.', industries: ['it', 'agency'], titles: ['founder', 'creator', 'community owner'], keywords: ['trading community', 'futures', 'prop firm', 'discord', 'youtube'], size: 'small', find: 'Import a CSV of channels and communities, or search local firms to start.' },
    { name: 'Financial advisors & accountants (referral partners)', who: 'Independent advisors and accountants whose clients ask about trading as a side income.', why: 'They want a trusted place to send curious clients. Offer a referral arrangement.', industries: ['accountant', 'insurance'], titles: ['partner', 'owner', 'principal'], keywords: ['financial planning', 'wealth', 'tax', 'investing'], size: 'small', find: 'Free map search works well for local firms.' },
    { name: 'Coworking spaces & business clubs', who: 'Coworking spaces and business meetups where side-income seekers gather.', why: 'Host a free workshop for members and collect warm leads.', industries: ['it', 'agency'], titles: ['community manager', 'owner'], keywords: ['coworking', 'meetup', 'entrepreneur'], size: 'small', find: 'Search local firms and ask about hosting a workshop.' },
    { name: 'Fintech & trading-tool companies', who: 'Charting, journaling and brokerage tools that serve retail traders.', why: 'Co-marketing and cross-promotion put you in front of ready buyers.', industries: ['it'], titles: ['founder', 'ceo', 'head of marketing'], keywords: ['trading software', 'charting', 'journal', 'broker'], size: 'any', find: 'Use CSV import or Apollo through your Hub for people-level search.' },
  ],
  coaching: [
    { name: 'Small-business owners who feel stuck', who: 'Owner-operators of local businesses working in the business, not on it.', why: 'High pain, can afford coaching, and easy to find locally.', industries: ['salon', 'gym', 'autorepair', 'restaurant'], titles: ['owner'], keywords: ['small business', 'owner', 'growth'], size: 'small', find: 'Free map search by industry and city.' },
    { name: 'Professional-service firms', who: 'Accountants, lawyers and agents who struggle to grow beyond referrals.', why: 'They value a plan and can invest in themselves.', industries: ['accountant', 'lawyer', 'realestate', 'insurance'], titles: ['partner', 'owner', 'broker'], keywords: ['firm', 'practice', 'growth'], size: 'small', find: 'Free map search works well.' },
    { name: 'Corporate teams & HR (group coaching)', who: 'Managers who buy coaching for their team or high-potential staff.', why: 'Bigger deals and repeat engagements.', industries: ['it', 'agency'], titles: ['hr manager', 'head of people', 'director'], keywords: ['leadership', 'team', 'training'], size: 'large', find: 'Import a CSV or use Apollo via your Hub.' },
    { name: 'Wellness & fitness studio owners', who: 'Studio owners who are great at the craft but need business clarity.', why: 'Emotional, motivated buyers who value personal guidance.', industries: ['gym', 'salon', 'doctors'], titles: ['owner', 'founder'], keywords: ['studio', 'wellness'], size: 'small', find: 'Free map search.' },
  ],
  agency: [
    { name: 'Dentists & medical practices', who: 'Dental and med-spa owners who want a steady flow of new patients.', why: 'High lifetime value per patient makes ad spend easy to justify.', industries: ['dentist', 'doctors', 'vet'], titles: ['owner', 'practice manager'], keywords: ['new patients', 'implants', 'cosmetic'], size: 'small', find: 'Free map search by city.' },
    { name: 'Home-service contractors', who: 'Roofers, HVAC, plumbers and electricians who live on inbound calls.', why: 'Every booked job is worth hundreds to thousands, and they feel missed calls.', industries: ['roofer', 'plumber', 'electrician', 'hvac', 'builder'], titles: ['owner'], keywords: ['estimates', 'leads', 'emergency'], size: 'small', find: 'Free map search by trade and city.' },
    { name: 'Real estate & mortgage professionals', who: 'Agents and brokers who need a consistent pipeline of buyers and sellers.', why: 'Commission-based, so one extra deal pays for months of service.', industries: ['realestate', 'insurance'], titles: ['broker', 'owner', 'agent'], keywords: ['listings', 'buyers', 'sellers'], size: 'small', find: 'Free map search.' },
    { name: 'Gyms, studios & salons', who: 'Local membership businesses that live on new sign-ups.', why: 'Clear before/after offers and easy-to-measure results.', industries: ['gym', 'salon'], titles: ['owner', 'general manager'], keywords: ['membership', 'free trial', 'new clients'], size: 'small', find: 'Free map search.' },
  ],
  local: [
    { name: 'Property managers & landlords', who: 'People who manage many properties and need a dependable repeat vendor.', why: 'One relationship becomes steady recurring work.', industries: ['realestate', 'builder'], titles: ['property manager', 'owner'], keywords: ['property management', 'rentals'], size: 'small', find: 'Free map search.' },
    { name: 'Real estate agents (referral partners)', who: 'Agents who need trusted vendors for buyers and sellers.', why: 'They refer you every time a client needs work.', industries: ['realestate'], titles: ['agent', 'broker'], keywords: ['realtor', 'listings'], size: 'small', find: 'Free map search.' },
    { name: 'Other trades (cross-referral)', who: 'Complementary trades whose customers also need your service.', why: 'Swap referrals with no ad spend.', industries: ['plumber', 'electrician', 'roofer', 'painter', 'hvac'], titles: ['owner'], keywords: ['contractor'], size: 'small', find: 'Free map search.' },
    { name: 'Small commercial buildings', who: 'Offices, restaurants and shops that need dependable maintenance.', why: 'Recurring contracts and higher-value jobs.', industries: ['restaurant', 'cafe', 'hotel'], titles: ['owner', 'general manager'], keywords: ['maintenance', 'commercial'], size: 'small', find: 'Free map search.' },
  ],
  ecom: [
    { name: 'Boutiques & specialty retailers (wholesale)', who: 'Independent stores that could stock your product.', why: 'Wholesale adds a second revenue channel.', industries: ['florist', 'jewelry', 'furniture', 'cafe'], titles: ['owner', 'buyer'], keywords: ['boutique', 'wholesale', 'gift'], size: 'small', find: 'Free map search by shop type.' },
    { name: 'Gyms, salons & spas (retail partners)', who: 'Local businesses that sell complementary products to their clients.', why: 'Built-in audience and easy shelf placement.', industries: ['gym', 'salon'], titles: ['owner'], keywords: ['retail', 'product'], size: 'small', find: 'Free map search.' },
    { name: 'Corporate gifting buyers', who: 'Offices and agencies that buy gifts in bulk.', why: 'Large orders with little acquisition cost.', industries: ['agency', 'it', 'realestate'], titles: ['office manager', 'owner'], keywords: ['corporate gifts', 'bulk'], size: 'any', find: 'Free map search or CSV import.' },
    { name: 'Hotels & stays (amenity partners)', who: 'Hotels and rentals that stock guest amenities.', why: 'Recurring bulk orders and brand exposure.', industries: ['hotel'], titles: ['general manager'], keywords: ['amenities', 'guest'], size: 'small', find: 'Free map search.' },
  ],
  saas: [
    { name: 'Marketing & web agencies (reseller)', who: 'Agencies that could resell or recommend your tool to clients.', why: 'One agency brings many seats.', industries: ['agency', 'it'], titles: ['founder', 'owner'], keywords: ['agency', 'clients', 'white label'], size: 'small', find: 'Free map search, then enrich.' },
    { name: 'Teams that run on spreadsheets', who: 'Small firms managing clients and projects in Excel.', why: 'The pain is obvious and the switch is easy to explain.', industries: ['accountant', 'lawyer', 'realestate', 'builder'], titles: ['owner', 'operations manager'], keywords: ['spreadsheet', 'workflow', 'automation'], size: 'small', find: 'Free map search.' },
    { name: 'IT firms & consultants (partners)', who: 'Consultants who recommend software to clients.', why: 'They influence many buying decisions.', industries: ['it'], titles: ['founder', 'ceo'], keywords: ['consulting', 'implementation'], size: 'small', find: 'Free map search or Apollo.' },
    { name: 'Fast-growing local businesses', who: 'Growing local firms that have outgrown their tools.', why: 'Budget and urgency, with a clear before/after.', industries: ['gym', 'dentist', 'autorepair', 'salon'], titles: ['owner', 'practice manager'], keywords: ['growing', 'booking', 'scheduling'], size: 'small', find: 'Free map search.' },
  ],
  course: [
    { name: 'Communities & membership businesses (partners)', who: 'Owners of audiences in your topic who might promote your course.', why: 'Affiliate partnerships reach buyers at no ad cost.', industries: ['it', 'agency'], titles: ['founder', 'creator'], keywords: ['community', 'newsletter', 'creator'], size: 'small', find: 'Use CSV import from creator lists.' },
    { name: 'Local schools, libraries & clubs', who: 'Organisations that run workshops and could host or recommend you.', why: 'Easy local credibility and email list growth.', industries: ['coworking', 'it'], titles: ['director', 'organiser'], keywords: ['workshop', 'class'], size: 'small', find: 'Free map search.' },
    { name: 'Employers who fund training', who: 'Small companies that pay for staff upskilling.', why: 'Corporate budgets are bigger than personal ones.', industries: ['it', 'agency', 'accountant'], titles: ['hr manager', 'owner'], keywords: ['training', 'upskill'], size: 'any', find: 'Free map search.' },
    { name: 'Coaches & consultants in the topic', who: 'Practitioners who want a ready-made curriculum for their clients.', why: 'Licensing or bulk seats.', industries: ['agency', 'it'], titles: ['founder', 'owner'], keywords: ['coach', 'consultant'], size: 'small', find: 'Free map search.' },
  ],
  realestate: [
    { name: 'Mortgage brokers & lenders (referral)', who: 'Lenders who see buyers before agents do.', why: 'Two-way referrals fill both pipelines.', industries: ['insurance', 'accountant'], titles: ['loan officer', 'owner'], keywords: ['mortgage', 'pre-approval'], size: 'small', find: 'Free map search.' },
    { name: 'Attorneys, accountants & financial planners', who: 'Professionals who meet clients going through life changes.', why: 'Divorce, estates and relocations create sellers.', industries: ['lawyer', 'accountant'], titles: ['partner', 'owner'], keywords: ['estate planning', 'divorce', 'relocation'], size: 'small', find: 'Free map search.' },
    { name: 'Home-service pros (referral)', who: 'Contractors, movers and stagers who touch every transaction.', why: 'They hear about moves first.', industries: ['builder', 'plumber', 'electrician', 'painter'], titles: ['owner'], keywords: ['contractor', 'moving'], size: 'small', find: 'Free map search.' },
    { name: 'Employers & relocation managers', who: 'Companies that relocate staff.', why: 'Steady buyer and renter flow.', industries: ['it', 'agency'], titles: ['hr manager', 'office manager'], keywords: ['relocation'], size: 'any', find: 'Free map search.' },
  ],
  fitness: [
    { name: 'Corporate wellness & offices', who: 'Offices that want a wellness benefit for staff.', why: 'Recurring group contracts.', industries: ['it', 'agency', 'accountant'], titles: ['hr manager', 'office manager', 'owner'], keywords: ['wellness', 'staff'], size: 'any', find: 'Free map search.' },
    { name: 'Physios, chiropractors & clinics (referral)', who: 'Clinics that send patients to coaches after treatment.', why: 'Warm, motivated referrals.', industries: ['doctors', 'physio'], titles: ['owner', 'practice manager'], keywords: ['rehab', 'physio'], size: 'small', find: 'Free map search.' },
    { name: 'Gyms & studios (partner programs)', who: 'Gyms that want add-on nutrition or coaching.', why: 'Shared audience, no ad spend.', industries: ['gym'], titles: ['owner', 'general manager'], keywords: ['membership', 'personal training'], size: 'small', find: 'Free map search.' },
    { name: 'Salons, spas & wellness shops', who: 'Wellness businesses whose clients are in a self-care mindset.', why: 'Natural cross-promotion.', industries: ['salon', 'spa'], titles: ['owner'], keywords: ['wellness', 'self-care'], size: 'small', find: 'Free map search.' },
  ],
  custom: [
    { name: 'Local business owners', who: 'Owner-operated local businesses in your area.', why: 'Easy to find, decision-makers answer their own phone.', industries: ['restaurant', 'salon', 'gym', 'autorepair'], titles: ['owner'], keywords: ['local', 'small business'], size: 'small', find: 'Free map search by industry and city.' },
    { name: 'Professional-service firms', who: 'Accountants, lawyers, agents and advisors.', why: 'Higher budgets and clear ROI conversations.', industries: ['accountant', 'lawyer', 'realestate', 'insurance'], titles: ['partner', 'owner'], keywords: ['firm', 'practice'], size: 'small', find: 'Free map search.' },
    { name: 'Health & wellness practices', who: 'Clinics, dentists and studios.', why: 'Strong lifetime value per client.', industries: ['dentist', 'doctors', 'vet', 'gym'], titles: ['owner', 'practice manager'], keywords: ['patients', 'clients'], size: 'small', find: 'Free map search.' },
    { name: 'Home & trade services', who: 'Contractors and trades.', why: 'Live on inbound enquiries, quick to decide.', industries: ['plumber', 'electrician', 'roofer', 'hvac', 'builder'], titles: ['owner'], keywords: ['contractor'], size: 'small', find: 'Free map search.' },
  ],
};
export function suggestICPs() {
  const { niche, aud, out, biz } = ctx(), list = ICPS[niche] || ICPS.custom;
  return list.map((x, i) => ({ id: 'icp' + i, ...x, pitch: `${biz} helps ${x.name.replace(/\s*\(.*\)/, '').toLowerCase()} ${niche === 'trading' ? 'grow with a partnership' : 'get ' + (out || 'better results')}.` }));
}
/* the sentence in the "what do you sell" box, so it never opens empty */
export function defaultOfferText() {
  const { k, niche, biz, offer, aud } = ctx(), first = suggestICPs()[0], addr = db().settings?.business?.address || '';
  const city = (addr.match(/,\s*([A-Za-z .]+),\s*[A-Z]{2}\b/) || [])[1] || '';
  return `${biz} offers ${offer} to ${first ? first.name.replace(/\s*\(.*\)/, '').toLowerCase() : aud}${city ? ' in ' + city : ''}, helping them ${k.out}.`;
}
export const METROS = ['New York, New York', 'Los Angeles, California', 'Chicago, Illinois', 'Houston, Texas', 'Phoenix, Arizona', 'Dallas, Texas', 'Austin, Texas', 'Miami, Florida', 'Atlanta, Georgia', 'Denver, Colorado', 'Seattle, Washington', 'Nashville, Tennessee'];
export function homeCity() { const a = db().settings?.business?.address || ''; const m = a.match(/([A-Za-z .]+),\s*([A-Z]{2})\b/); return m ? `${m[1].trim()}, ${m[2]}` : ''; }

/* ───────────────────────── meeting types ───────────────────────── */
const Qs = {
  intro: ['What would you like to cover on the call?', 'What is your website or social link?'],
  goal: ['What is the main result you want?', 'What have you already tried?', 'What would make this call a success for you?'],
};
const MEET = {
  trading: [
    { name: 'Free strategy call', mins: 30, where: 'meet', desc: 'We review your trading so far and map the fastest path to passing an evaluation.', questions: ['How long have you been trading?', 'Which prop firm or account size are you aiming for?', 'What has stopped you from passing so far?', 'How much can you commit to your education this month?'], rec: 1 },
    { name: 'Evaluation game plan', mins: 45, where: 'meet', desc: 'A focused session to build your rules, risk limits and daily routine for an evaluation.', questions: ['Which firm and rules are you trading under?', 'What is your current risk per trade?', 'Which markets and sessions do you trade?'], rec: 1 },
    { name: 'Trade review session', mins: 45, where: 'meet', desc: 'Bring your last 10 trades. We find the patterns that cost you money.', questions: ['Please share a link to your journal or trade screenshots.', 'What do you think went wrong?'] },
    { name: 'Quick intro call', mins: 15, where: 'phone', desc: 'Short chat to see whether the program fits you.', questions: Qs.intro, rec: 1 },
    { name: 'Funded trader check-in', mins: 20, where: 'meet', desc: 'For members: weekly accountability and plan adjustments.', questions: ['How did the week go?', 'What is your focus for next week?'] },
  ],
  coaching: [
    { name: 'Free discovery call', mins: 30, where: 'meet', desc: 'We talk about where you are, where you want to be and whether coaching is the right fit.', questions: Qs.goal, rec: 1 },
    { name: 'Clarity session', mins: 60, where: 'meet', desc: 'A deep, paid working session to get unstuck and leave with a clear 90-day plan.', questions: ['What decision or problem is on your mind?', 'What would you like to walk away with?'], rec: 1 },
    { name: 'Quick intro call', mins: 15, where: 'phone', desc: 'A short call to see if we are a good match.', questions: Qs.intro, rec: 1 },
    { name: 'Coaching session', mins: 45, where: 'meet', desc: 'A regular 1:1 session for current clients.', questions: ['What progress did you make since last time?', 'What do you want to focus on today?'] },
    { name: 'Group Q&A', mins: 60, where: 'zoom', desc: 'Open office hours for members.', questions: ['What question would you like answered?'] },
  ],
  agency: [
    { name: 'Free growth audit call', mins: 30, where: 'meet', desc: 'We review your ads, website and follow-up and show you where leads are leaking.', questions: ['What is your website?', 'What is your monthly marketing budget?', 'How many new customers do you want each month?', 'Which channels are you using now?'], rec: 1 },
    { name: 'Strategy call', mins: 45, where: 'meet', desc: 'A working session to plan the campaign, offer and next 90 days.', questions: ['What is your average customer worth?', 'What has worked or failed before?'], rec: 1 },
    { name: 'Quick intro call', mins: 15, where: 'phone', desc: 'A quick introduction to see if we are a fit.', questions: Qs.intro, rec: 1 },
    { name: 'Proposal walkthrough', mins: 30, where: 'meet', desc: 'We walk through the proposal, pricing and timeline and answer questions.', questions: ['Who else needs to be on the call?'] },
    { name: 'Client onboarding kickoff', mins: 60, where: 'meet', desc: 'Kick off the project: access, goals and timeline.', questions: ['Who is the main contact?', 'Any logins or assets we should know about?'] },
  ],
  local: [
    { name: 'Free on-site estimate', mins: 45, where: 'inperson', desc: 'We visit, measure up and give you a fixed written quote.', questions: ['What is the address?', 'What do you need done?', 'Do you have photos or a budget in mind?'], rec: 1 },
    { name: 'Phone consultation', mins: 15, where: 'phone', desc: 'Tell us about the job and we will give you a ballpark and next step.', questions: ['What do you need done?', 'When would you like it finished?'], rec: 1 },
    { name: 'Video walkthrough', mins: 20, where: 'meet', desc: 'Show us the job over video and get a quick quote without a visit.', questions: ['What is the address?', 'Please describe the problem.'], rec: 1 },
    { name: 'Emergency callback', mins: 15, where: 'phone', desc: 'Urgent issue? Book the earliest call and we will respond fast.', questions: ['What is happening right now?', 'Is anyone at risk?'] },
    { name: 'Project planning visit', mins: 60, where: 'inperson', desc: 'For larger jobs: scope, schedule and materials.', questions: ['What is your target start date?'] },
  ],
  ecom: [
    { name: 'Product consultation', mins: 15, where: 'meet', desc: 'Not sure which one is right for you? We help you choose in minutes.', questions: ['What will you use it for?', 'What is your budget?'], rec: 1 },
    { name: 'Wholesale enquiry call', mins: 30, where: 'meet', desc: 'For stores that want to stock the range.', questions: ['What is your store name and website?', 'Which products interest you?'], rec: 1 },
    { name: 'Gifting & bulk orders', mins: 20, where: 'phone', desc: 'Plan a corporate or event order.', questions: ['How many units?', 'When do you need them?'], rec: 1 },
    { name: 'Support call', mins: 15, where: 'phone', desc: 'Get help with an existing order.', questions: ['What is your order number?'] },
  ],
  saas: [
    { name: 'Product demo', mins: 30, where: 'meet', desc: 'A live walkthrough built around your use case.', questions: ['What tools do you use today?', 'How many people will use it?', 'What is the one problem you most want solved?'], rec: 1 },
    { name: 'Quick intro call', mins: 15, where: 'meet', desc: 'A quick call to see whether the product is a fit.', questions: Qs.intro, rec: 1 },
    { name: 'Onboarding session', mins: 45, where: 'meet', desc: 'Set up your account together and import your data.', questions: ['What data would you like to import?'], rec: 1 },
    { name: 'Technical Q&A', mins: 30, where: 'meet', desc: 'Security, integrations and API questions.', questions: ['What are your technical or security requirements?'] },
    { name: 'Success check-in', mins: 20, where: 'meet', desc: 'A regular review for current customers.', questions: ['What is working and what is not?'] },
  ],
  course: [
    { name: 'Student fit call', mins: 20, where: 'meet', desc: 'We check that the program is right for you and answer your questions.', questions: ['What is your experience level?', 'What result do you want from the course?'], rec: 1 },
    { name: 'Quick intro call', mins: 15, where: 'phone', desc: 'A short chat before you enrol.', questions: Qs.intro, rec: 1 },
    { name: 'Coaching add-on session', mins: 45, where: 'meet', desc: 'A 1:1 session to review your work and next steps.', questions: ['What would you like feedback on?'], rec: 1 },
    { name: 'Group Q&A', mins: 60, where: 'zoom', desc: 'Live office hours for students.', questions: ['What is your question?'] },
  ],
  realestate: [
    { name: 'Free home valuation consult', mins: 30, where: 'inperson', desc: 'We walk the property and give you a market-based valuation and selling plan.', questions: ['What is the property address?', 'When are you hoping to sell?', 'Have you made any upgrades recently?'], rec: 1 },
    { name: 'Buyer strategy session', mins: 45, where: 'meet', desc: 'Budget, areas, financing and how to win in this market.', questions: ['What is your budget and target area?', 'Are you pre-approved?'], rec: 1 },
    { name: 'Quick intro call', mins: 15, where: 'phone', desc: 'A short call to understand your plans.', questions: Qs.intro, rec: 1 },
    { name: 'Property showing', mins: 45, where: 'inperson', desc: 'See a home in person.', questions: ['Which property would you like to see?'] },
    { name: 'Listing appointment', mins: 60, where: 'inperson', desc: 'Pricing, marketing plan and timeline for your sale.', questions: ['What is your ideal sale date?'] },
  ],
  fitness: [
    { name: 'Free consultation', mins: 30, where: 'meet', desc: 'We discuss your goals, schedule and the best plan for you.', questions: ['What is your main goal?', 'How many days a week can you train?', 'Any injuries we should know about?'], rec: 1 },
    { name: 'Body & habit assessment', mins: 45, where: 'inperson', desc: 'A full assessment with a custom starting plan.', questions: ['What is your current routine?', 'What does a normal day of eating look like?'], rec: 1 },
    { name: 'Quick intro call', mins: 15, where: 'phone', desc: 'A short call to see if we are a match.', questions: Qs.intro, rec: 1 },
    { name: 'Check-in session', mins: 20, where: 'meet', desc: 'Weekly accountability for current clients.', questions: ['How did the week go?'] },
    { name: 'Free trial class', mins: 60, where: 'inperson', desc: 'Try a class with no obligation.', questions: ['Have you trained before?'] },
  ],
  custom: [
    { name: 'Free intro call', mins: 15, where: 'meet', desc: 'A quick chat to see if we are a fit.', questions: Qs.intro, rec: 1 },
    { name: 'Strategy call', mins: 30, where: 'meet', desc: 'We map out your goals and the best next step.', questions: Qs.goal, rec: 1 },
    { name: 'Deep-dive session', mins: 60, where: 'meet', desc: 'A focused working session on your biggest priority.', questions: ['What is the one thing you want solved?'] },
    { name: 'Follow-up call', mins: 20, where: 'phone', desc: 'A short follow-up after your first conversation.', questions: ['What questions came up since we last spoke?'], rec: 1 },
    { name: 'Client check-in', mins: 20, where: 'meet', desc: 'A regular review for current clients.', questions: ['What is going well and what needs attention?'] },
  ],
};
export function suggestMeetingTypes() {
  const { niche, biz } = ctx();
  return (MEET[niche] || MEET.custom).map((m, i) => ({ id: 'mp' + i, buffer: 10, notice: 4, maxDays: 60, cap: 0, link: '', ...m, desc: m.desc.replace(/\bwe\b/gi, x => x), biz }));
}

/* ───────────────────────── invoice helpers ───────────────────────── */
export function suggestInvoiceLines() {
  const { k, s, price, offer } = ctx(), lines = [];
  (s.offers || []).slice(0, 4).forEach(o => lines.push({ name: o.name, qty: 1, price: +o.price || 0 }));
  const lad = k.ladder || {};
  ['entry', 'core', 'upsell'].forEach(t => { const x = lad[t]; if (x && !lines.some(l => l.name === x.name)) lines.push({ name: x.name, qty: 1, price: +x.price || 0 }); });
  if (!lines.length) lines.push({ name: offer, qty: 1, price });
  lines.push({ name: 'Setup / onboarding fee', qty: 1, price: 250 }, { name: 'Monthly retainer', qty: 1, price: Math.max(250, Math.round(price / 4 / 50) * 50 || 500) }, { name: 'Consulting hour', qty: 1, price: 150 });
  return lines.slice(0, 8);
}
export const INVOICE_NOTES = [
  'Thank you for your business. Payment is due by the due date shown above.',
  'Payment is due within 14 days. A late fee of 1.5% per month may apply to overdue balances.',
  '50% deposit received at signing. The remaining balance is due on delivery.',
  'Please pay by bank transfer or the link above. Reply to this invoice with any questions.',
];
export function invoiceDefaults() { const { biz } = ctx(), b = db().settings.business || {}; return { notes: INVOICE_NOTES[0], terms: 'Net 14', from: { name: biz, email: b.email || '', phone: b.phone || '', address: b.address || '', website: b.website || '' } }; }

/* ───────────────────────── document fill (proposals & contracts) ───────────────────────── */
export function docDefaults(c = {}) {
  const { k, s, o, biz, aud, out, price, offer, niche } = ctx(), name = c.name || 'Client', company = c.company || c.name || 'Client';
  const lad = k.ladder || {}, deliver = [offer, lad.entry?.name, lad.upsell?.name].filter(Boolean);
  const SCOPE = {
    trading: ['a rules-based trading plan, risk framework and daily routine', 'weekly live trade reviews', 'a prop-firm evaluation playbook', 'access to the private community'],
    agency: ['audit of your current ads, website and follow-up', 'campaign build and launch', 'weekly optimisation', 'a simple monthly report in plain English'],
    local: ['a site visit and written, fixed-price quote', 'all labour and materials as listed', 'clean-up on completion', 'a workmanship guarantee'],
    coaching: ['a kickoff session and personalised 90-day plan', 'regular 1:1 sessions', 'between-session support', 'accountability and progress reviews'],
    saas: ['account setup and data import', 'team onboarding', 'priority support', 'quarterly success reviews'],
  };
  const items = SCOPE[niche] || [`delivery of ${offer}`, 'a clear plan and timeline', 'regular check-ins', 'support throughout'];
  const scope = '<ul>' + items.map(i => `<li>${i[0].toUpperCase() + i.slice(1)}</li>`).join('') + '</ul>';
  const timeline = '<ol class="phases"><li><b>Week 1 · Kickoff.</b> We confirm goals, access and the plan.</li><li><b>Weeks 2–3 · Build.</b> We do the work and share drafts for feedback.</li><li><b>Week 4 · Launch &amp; handover.</b> Final delivery, training and next steps.</li></ol>';
  return { business: biz, client: name, client_company: company, goal: `${company} wants to ${out}. Our goal is to get you there with a clear, simple plan.`, scope, timeline, deliverables: scope, outcome: out, audience: aud, offer, investment: price ? '$' + Number(price).toLocaleString() : 'See pricing table', jurisdiction: db().settings?.business?.address ? 'the jurisdiction where ' + biz + ' is based' : 'the jurisdiction where the Provider is based', payment_terms: '50% deposit to start, 50% on delivery. Invoices are due within 7 days.', start_date: 'the date of the last signature', contact_email: db().settings?.business?.email || '', contact_phone: db().settings?.business?.phone || '', _lines: [{ name: offer, desc: '', qty: 1, price: +price || 0 }, ...(lad.entry ? [] : [])] };
}
