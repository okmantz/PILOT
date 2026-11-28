/* The guided path: idea → paying customers. `check` auto-detects completion from real app data; steps without one are ticked manually. */
import { offerScore } from '../engine/metrics.js';
const n = (a, m = 1) => (a || []).length >= m;
const hasStats = s => s.campaigns.some(c => (c.entries || []).length);
export const ROADMAP = [
  {
    id: 'clarify', title: 'Clarify the business', icon: 'target', blurb: 'Know exactly who you help, with what, and why they would pay.', steps: [
      { id: 'idea', title: 'Describe your idea, audience and promise', why: 'Every page, ad and email is built from this. Vague input → vague marketing.', route: '/brand', cta: 'Open Strategy', est: '10 min', check: s => !!(s.profile.idea && s.profile.audience) },
      { id: 'persona', title: 'Build your ideal-customer profile', why: 'Pains, desires and objections are the raw material of copy that converts.', route: '/research/audience', cta: 'Build persona', est: '15 min', check: s => n(s.personas) },
      { id: 'competitors', title: 'Study 3 competitors', why: 'You’ll find what the market already pays for — and the gaps you can own.', route: '/research/competitors', cta: 'Add competitors', est: '30 min', check: s => n(s.competitors, 3) },
      { id: 'swipe', title: 'Save 5 winning ads to your swipe file', why: 'Ads that run for months are profitable. Model their angles, not their words.', route: '/research/ads', cta: 'Open Ad Research', est: '30 min', check: s => n(s.swipes, 5) },
    ],
  },
  {
    id: 'brand', title: 'Build the brand', icon: 'palette', blurb: 'Look credible in the first 3 seconds.', steps: [
      { id: 'brandname', title: 'Name, colors, font and logo', why: 'Consistent branding lifts trust and conversion on every asset you make.', route: '/brand', cta: 'Open Brand Kit', est: '15 min', check: s => !!(s.brand.name && s.brand.logo) },
      { id: 'voice', title: 'Set your tone of voice and mission line', why: 'It keeps your copy consistent — and is what you feed AI tools.', route: '/brand', cta: 'Set voice', est: '5 min', check: s => !!(s.brand.mission && s.brand.tagline) },
    ],
  },
  {
    id: 'offer', title: 'Craft an irresistible offer', icon: 'dollar', blurb: 'The offer matters more than the funnel, the ads or the design.', steps: [
      { id: 'offer1', title: 'Create your core offer', why: 'A clear promise, price and stack. This is what you’re really selling.', route: '/offers', cta: 'Build offer', est: '20 min', check: s => n(s.offers) },
      { id: 'offerscore', title: 'Score it 7+ with the Value Equation', why: 'High dream outcome + high likelihood, low time + low effort = easy to sell.', route: '/offers', cta: 'Improve score', est: '15 min', check: s => s.offers.some(o => offerScore(o) >= 7) },
      { id: 'guarantee', title: 'Add a guarantee and a checkout link', why: 'Risk reversal and a way to pay. No link = no revenue.', route: '/offers', cta: 'Add link', est: '10 min', check: s => s.offers.some(o => o.guarantee && o.link) },
    ],
  },
  {
    id: 'assets', title: 'Build your funnel assets', icon: 'funnel', blurb: 'A path from stranger to booked call or customer.', steps: [
      { id: 'form1', title: 'Create a lead-capture form', why: 'Forms turn visitors into contacts you can follow up with.', route: '/forms', cta: 'Open Forms', est: '10 min', check: s => n(s.forms) },
      { id: 'funnel1', title: 'Launch a funnel from a template', why: 'Pages that are designed to work together convert better than random pages.', route: '/funnels', cta: 'Pick a funnel', est: '10 min', check: s => n(s.funnels) },
      { id: 'edit', title: 'Customize every page with your brand & proof', why: 'Replace placeholders with your real story, testimonials and photos.', route: '/sites', cta: 'Open Site Builder', est: '60 min', check: null },
      { id: 'vsl1', title: 'Write and record your video', why: 'A 5–12 minute VSL pre-sells and filters buyers before the call.', route: '/vsl', cta: 'Open VSL Studio', est: '90 min', check: s => n(s.vsls) && s.vsls.some(v => v.videoUrl) },
      { id: 'booking', title: 'Connect your booking calendar', why: 'Calendly / Cal.com links let qualified leads self-book instantly.', route: '/settings/integrations', cta: 'Add link', est: '5 min', check: s => !!s.settings.bookingUrl },
      { id: 'publish', title: 'Publish your funnel live', why: 'Nothing counts until real people can see it.', route: '/funnels', cta: 'Publish', est: '15 min', check: s => s.pages.some(p => p.published) },
    ],
  },
  {
    id: 'traffic', title: 'Get traffic', icon: 'megaphone', blurb: 'Put the offer in front of the right people — on purpose.', steps: [
      { id: 'pixels', title: 'Install your tracking pixels', why: 'Without a pixel, ad platforms can’t optimise and you can’t retarget.', route: '/settings/integrations', cta: 'Add pixel IDs', est: '10 min', check: s => !!(s.settings.pixels.meta || s.settings.pixels.ga4 || s.settings.pixels.tiktok) },
      { id: 'creatives', title: 'Create 3+ ad creatives with different angles', why: 'Creative is the #1 lever on ad performance. Test angles, not tweaks.', route: '/ads', cta: 'Open Ad Studio', est: '45 min', check: s => n(s.creatives, 3) },
      { id: 'utm', title: 'Tag every ad link with UTMs', why: 'So every lead tells you which ad and campaign it came from.', route: '/ads/utm', cta: 'UTM builder', est: '5 min', check: null },
      { id: 'campaign', title: 'Plan a campaign with a test budget', why: 'Decide budget, audience, objective and your kill/scale rules in advance.', route: '/ads/campaigns', cta: 'Plan campaign', est: '20 min', check: s => n(s.campaigns) },
      { id: 'launchads', title: 'Launch ads and log your first day of stats', why: 'Logging spend, clicks and leads lets FORGE diagnose problems for you.', route: '/ads/campaigns', cta: 'Log stats', est: '15 min', check: hasStats },
      { id: 'outreach', title: 'Start outbound: import 50 prospects', why: 'Outreach brings customers while ads are learning — no waiting.', route: '/outreach', cta: 'Start outreach', est: '45 min', check: s => n(s.contacts, 50) },
    ],
  },
  {
    id: 'convert', title: 'Capture & convert', icon: 'phone', blurb: 'Speed and follow-up turn leads into revenue.', steps: [
      { id: 'contacts', title: 'Get your first 10 leads in the CRM', why: 'Real leads reveal what to fix in your funnel.', route: '/contacts', cta: 'Open CRM', est: 'ongoing', check: s => n(s.contacts, 10) },
      { id: 'speed', title: 'Turn on speed-to-lead automation', why: 'Contacting a lead in 5 minutes makes you far more likely to reach them.', route: '/automations', cta: 'Open Automations', est: '5 min', check: s => s.automations.some(a => a.on) },
      { id: 'dials', title: 'Make your first 20 dials', why: 'Phone conversations close. The Dialer keeps you fast and organised.', route: '/dialer', cta: 'Start dialing', est: '60 min', check: s => n(s.calls, 20) },
      { id: 'appt', title: 'Book your first appointment', why: 'The call is where the sale happens.', route: '/calendar', cta: 'Open Calendar', est: 'ongoing', check: s => n(s.appointments) },
      { id: 'firstsale', title: 'Close your first customer 🎉', why: 'Proof of concept. Everything after this is scaling.', route: '/pipeline', cta: 'Open Pipeline', est: 'ongoing', check: s => s.deals.some(d => d.stage === 'won') },
    ],
  },
  {
    id: 'nurture', title: 'Nurture & retain', icon: 'mail', blurb: 'Most buyers need 5–12 touches. Automate them.', steps: [
      { id: 'seq', title: 'Activate an email nurture sequence', why: 'Warm leads that aren’t ready today buy later if you stay in touch.', route: '/outreach/sequences', cta: 'Open Sequences', est: '30 min', check: s => s.sequences.some(q => q.steps.some(x => x.channel === 'email')) },
      { id: 'broadcast', title: 'Send your first newsletter', why: 'A weekly email builds trust and brings buyers back.', route: '/messages', cta: 'Compose', est: '30 min', check: s => s.emailCampaigns.some(c => c.sent) },
      { id: 'sms', title: 'Set up an SMS follow-up', why: 'Texts get read — use them for reminders and speed-to-lead (with consent).', route: '/messages/sms', cta: 'Open SMS', est: '15 min', check: s => s.sequences.some(q => q.steps.some(x => x.channel === 'sms')) },
    ],
  },
  {
    id: 'optimize', title: 'Measure & optimise', icon: 'chart', blurb: 'Fix the weakest step in the funnel — one at a time.', steps: [
      { id: 'goal', title: 'Run the Goal Planner', why: 'Reverse-engineer how many leads, calls and ad dollars your revenue goal needs.', route: '/planner', cta: 'Open Planner', est: '10 min', check: s => !!s.planner },
      { id: 'review', title: 'Review analytics weekly', why: 'Find the one bottleneck: traffic, page conversion, show rate or close rate.', route: '/analytics', cta: 'Open Analytics', est: '15 min/wk', check: null },
      { id: 'test', title: 'Test a second headline / page / ad', why: 'Winning ads and pages come from testing, not guessing.', route: '/ads', cta: 'Create variant', est: '30 min', check: s => n(s.pages, 6) || n(s.creatives, 6) },
    ],
  },
  {
    id: 'scale', title: 'Scale', icon: 'rocket', blurb: 'Double down on what is working.', steps: [
      { id: 'testimonials', title: 'Collect 3 real testimonials', why: 'Proof is the strongest conversion lever you have.', route: '/messages', cta: 'Send request', est: 'ongoing', check: null },
      { id: 'roas', title: 'Reach a positive return on ad spend', why: 'When revenue > spend you can scale budget with confidence.', route: '/analytics', cta: 'View ROAS', est: 'ongoing', check: s => s.campaigns.some(c => { const sp = (c.entries || []).reduce((t, e) => t + (+e.spend || 0), 0), rv = (c.entries || []).reduce((t, e) => t + (+e.revenue || 0), 0); return sp > 0 && rv > sp; }) },
      { id: 'scalebudget', title: 'Scale budget 20% every few days on winners', why: 'Gradual increases keep ad algorithms stable.', route: '/ads/campaigns', cta: 'Open Campaigns', est: 'ongoing', check: null },
    ],
  },
];
export const allSteps = () => ROADMAP.flatMap(p => p.steps.map(s => ({ ...s, phase: p })));
export const stepDone = (st, s) => !!(s.roadmap.done[st.id] || (st.check && st.check(s)));
export function progress(s) { const all = allSteps(), d = all.filter(x => stepDone(x, s)); return { done: d.length, total: all.length, pct: Math.round(d.length / all.length * 100), next: all.find(x => !stepDone(x, s)) }; }
