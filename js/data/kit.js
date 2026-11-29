import { db, mutate, coreOffer } from '../core/store.js';
import { uid, slug, num, fill } from '../core/util.js';
import { NICHES } from './niches.js';
import { PAGE_TPL, FUNNEL_TPL } from './pagetpl.js';
import { emailKit } from './emailkit.js';

const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
export function kitVars() {
  const s = db(), p = s.profile, b = s.brand, n = NICHES[p.niche] || NICHES.custom, price = num(p.price) || n.price, o = coreOffer(s);
  return { biz: b.name || 'Your Brand', aud: p.audience || n.aud, out: p.outcome || n.out, mech: n.mech, price, priceTxt: price ? '$' + price.toLocaleString() : 'Free', pains: n.pains, desires: n.desires, objections: n.objections, magnet: n.magnet, magnetCta: 'Get the Free Guide', cta: n.cta, hook: n.hook, guarantee: o?.guarantee || n.guarantee, disclaimer: s.settings.disclaimer || n.disclaimer, offer: o?.name || n.offer, proof: n.proof, bookingUrl: s.settings.bookingUrl || '', checkout: o?.link || '', niche: p.niche, angles: n.angles, qs: n.qs, kw: n.kw, idea: p.idea, n, ladder: n.ladder };
}

/* ---------- forms ---------- */
const CONSENT = 'By submitting, you agree to be contacted by email, call or text about your request. Message & data rates may apply. Reply STOP to opt out.';
const F = (id, label, type, extra = {}) => ({ id, label, type, req: false, ...extra });
export function makeForm(kind, k) {
  const base = { id: uid('fm'), kind, redirect: '@next', consent: '', created: Date.now(), qualify: 0 };
  const nm = F('name', 'Full name', 'text', { req: true, map: 'name', ph: 'Jane Smith' }), em = F('email', 'Email', 'email', { req: true, map: 'email', ph: 'you@email.com' }), ph = (r = false) => F('phone', 'Mobile phone', 'tel', { req: r, map: 'phone', ph: '(555) 555-5555' });
  if (kind === 'optin') return { ...base, name: 'Lead magnet opt-in', fields: [nm, em, ph()], submit: 'Send It To Me', success: 'Success! Check your inbox in the next few minutes.', tags: ['lead', 'lead-magnet'], consent: CONSENT };
  if (kind === 'webinar') return { ...base, name: 'Webinar registration', fields: [nm, em, ph()], submit: 'Save My Seat', success: 'You’re registered! Check your email for details.', tags: ['lead', 'webinar'], consent: CONSENT };
  if (kind === 'quote') return { ...base, name: 'Free quote request', fields: [nm, ph(true), em, F('zip', 'ZIP / postal code', 'text', { req: true }), { ...F('need', k.qs[0].label, 'select', { req: true }), options: k.qs[0].options }, F('msg', 'Anything else we should know?', 'textarea')], submit: 'Get My Free Quote', success: 'Got it! We’ll send your quote shortly.', tags: ['lead', 'quote-request'], consent: CONSENT, qualify: 3 };
  const qs = k.qs.map((q, i) => ({ ...F('q' + i, q.label, 'select', { req: true }), options: q.options })), max = k.qs.reduce((t, q) => t + Math.max(...q.options.map(o => o.score)), 0);
  return { ...base, name: 'Application', fields: [nm, em, ph(true), ...qs, F('goal', 'In a sentence: what result do you want most?', 'textarea', { req: true })], submit: 'Submit Application', success: 'Application received! Next, pick a time to talk.', tags: ['lead', 'applicant'], consent: CONSENT, qualify: Math.max(1, Math.round(max * .55)) };
}
export function ensureForm(kind, k = kitVars()) {
  const s = db(); let f = s.forms.find(x => x.kind === kind); if (f) return f;
  f = makeForm(kind, k); mutate(st => st.forms.push(f)); return f;
}
const formIds = k => { const f = {}; ['optin', 'apply', 'webinar', 'quote'].forEach(kind => Object.defineProperty(f, kind, { get: () => ensureForm(kind, k).id, enumerable: true })); return f; };

/* ---------- pages & funnels ---------- */
export function pageFrom(tplKey, k = kitVars(), name) {
  const t = PAGE_TPL[tplKey], nm = name || t.name;
  return { id: uid('pg'), name: nm, slug: slug(nm), tpl: tplKey, blocks: t.build(k, formIds(k)), settings: { title: nm + ' | ' + k.biz, desc: '', theme: 'light', radius: 14, ogImage: '' }, created: Date.now(), updated: Date.now(), published: null };
}
export function createPage(tplKey, name) { const p = pageFrom(tplKey, kitVars(), name); mutate(s => s.pages.unshift(p)); return p; }
export function createFunnel(tplId, name) {
  const t = FUNNEL_TPL.find(x => x.id === tplId), k = kitVars(), steps = [];
  const fn = { id: uid('fn'), name: name || t.name, tpl: tplId, goal: '', steps, created: Date.now() };
  t.steps.forEach(st => { const p = pageFrom(st.tpl, k, `${fn.name.split('→')[0].trim()} — ${st.name}`); mutate(s => s.pages.push(p)); steps.push({ id: uid('st'), name: st.name, pageId: p.id, tpl: st.tpl }); });
  mutate(s => s.funnels.unshift(fn)); return fn;
}

/* ---------- copy generators ---------- */
const V = (k, extra = {}) => ({ business: k.biz, magnet: k.magnet.name, offer: k.offer, ...extra });
export function seqWelcome(k) {
  const S = (day, subject, body) => ({ id: uid('sp'), day, channel: 'email', subject: fill(subject, V(k)), body: fill(body, V(k)) });
  return [
    S(0, 'Your {{magnet}} is inside', `Hey {{first_name}},\n\nThanks for grabbing {{magnet}}. Here it is: [LINK TO YOUR GUIDE]\n\nOver the next few days I’ll send you the exact approach we use to help ${k.aud} ${k.out}.\n\nQuick question: what’s the #1 thing standing in your way right now? Just hit reply — I read every message.\n\n— {{business}}`),
    S(1, 'The real reason most people stay stuck', `{{first_name}},\n\nMost ${k.aud} struggle with ${k.pains[0]} and ${k.pains[1]}.\n\nIt’s rarely a talent problem. It’s a system problem. Nobody hands you ${k.mech} — so you piece it together alone.\n\nTomorrow I’ll show you what changes when you have one.\n\n— {{business}}`),
    S(2, 'How [Customer] went from stuck to results', `{{first_name}},\n\nHere’s a quick story. [CUSTOMER NAME] came to us struggling with ${k.pains[0]}. In [TIMEFRAME] they [SPECIFIC RESULT] by doing three things:\n\n1. [STEP ONE]\n2. [STEP TWO]\n3. [STEP THREE]\n\n(Results vary — this is one person’s experience, not a promise.)\n\nWant to see how this could look for you? [BOOKING LINK]\n\n— {{business}}`),
    S(3, '"But what if…?" (your objections, answered)', `{{first_name}},\n\nWhen people look at ${k.offer}, three worries come up:\n\n${k.objections.map(o => `• ${o} — [YOUR HONEST ANSWER]`).join('\n')}\n\nIf you’ve got a different one, reply and tell me. I’ll answer personally.\n\n— {{business}}`),
    S(5, 'Want help with this? (a quick invitation)', `{{first_name}},\n\nIf you’d like help applying this, we’re opening a few spots for ${k.offer}.\n\nThe next step is a short call where we look at your situation and tell you honestly whether we can help.\n\nBook here: {{booking_link}}\n\n${k.guarantee}\n\n— {{business}}`),
    S(7, 'Should I close your file?', `{{first_name}},\n\nI haven’t heard back, so I’ll assume the timing isn’t right — no problem at all.\n\nIf that changes, you can still book a call here: {{booking_link}}\n\nEither way, I’m rooting for you.\n\n— {{business}}`),
  ];
}
export function seqSMS(k) {
  const S = (day, body) => ({ id: uid('sp'), day, channel: 'sms', subject: '', body: fill(body, V(k)) });
  return [S(0, `Hey {{first_name}}, it’s {{business}}. Got your request — I’ll send your info right now. What’s the main thing you want help with?`), S(1, `{{first_name}}, quick one: want me to hold a time for a short call this week? Here’s my calendar: {{booking_link}}`), S(3, `Hey {{first_name}}, just checking in from {{business}}. Still interested in ${k.out}? Reply YES and I’ll send next steps.`), S(6, `Last note from me, {{first_name}} — if now’s not the time, no worries. Reply STOP to opt out, or grab a time anytime: {{booking_link}}`)];
}
export function seqNoShow(k) {
  const S = (day, channel, subject, body) => ({ id: uid('sp'), day, channel, subject, body: fill(body, V(k)) });
  return [S(0, 'sms', '', `Hey {{first_name}}, looks like we missed each other. Want to pick a new time? {{booking_link}}`), S(1, 'email', 'Let’s reschedule', `{{first_name}},\n\nWe missed you on our call — things come up! You can grab a new time here: {{booking_link}}\n\nIf priorities have changed, just reply and let me know.\n\n— {{business}}`), S(4, 'sms', '', `{{first_name}}, still want help with ${k.out}? Happy to reschedule: {{booking_link}}`)];
}
export function seqCold(k) {
  const S = (day, subject, body) => ({ id: uid('sp'), day, channel: 'email', subject, body: fill(body, V(k)) });
  return [
    S(0, 'quick question, {{first_name}}', `Hi {{first_name}},\n\nI help ${k.aud} ${k.out}. Noticed {{company}} might be dealing with ${k.pains[0]} — is that on your radar?\n\nIf it’s useful, I can send over a 2-minute overview. Worth a look?\n\n— {{business}}`),
    S(3, 'Re: quick question', `Hi {{first_name}},\n\nFollowing up in case this got buried. We recently helped a client with ${k.pains[1]} — [ONE-LINE RESULT].\n\nOpen to a 15-minute chat this week? {{booking_link}}\n\n— {{business}}`),
    S(7, 'should I close the loop?', `Hi {{first_name}},\n\nI don’t want to clog your inbox. If ${k.out} isn’t a priority right now, just say so and I’ll stop. If it is, here’s my calendar: {{booking_link}}\n\n— {{business}}`),
  ];
}
export function callScript(k) {
  return `OPENER (first 10 seconds)\n"Hi {{first_name}}, this is [YOUR NAME] from ${k.biz}. You asked about ${k.offer} — did I catch you at an okay time for 2 minutes?"\n\nIF YES → PURPOSE\n"Great. I saw you [requested info / filled out the form]. I just want to understand your situation and see if we can actually help — fair?"\n\nDISCOVERY (ask, then shut up)\n1. "What made you reach out now?"\n2. "What have you already tried to ${k.out.split(' and ')[0]}?"\n3. "What’s the biggest thing in your way? (${k.pains.slice(0, 3).join(' / ')})"\n4. "If we solved that, what would it change for you?"\n5. "How soon do you want this solved?"\n\nQUALIFY\n• Timeline: ___  • Budget / ability to invest: ___  • Decision maker: ___\n\nBRIDGE TO CALL / OFFER\n"Based on what you said, ${k.mech} is a good fit. The best next step is a [15–30] minute call where we map your plan. I have [DAY/TIME] or [DAY/TIME] — which works?"\n\nOBJECTIONS\n• ${k.objections[0]} → Acknowledge, clarify the real concern, answer with proof, ask if that resolves it.\n• ${k.objections[1]} → Same approach.\n• ${k.objections[2]} → Same approach.\n\nCLOSE\n"I’ll send a calendar invite to {{email}}. Anything else before we hop off?"\n\nVOICEMAIL (under 20 seconds)\n"Hi {{first_name}}, [NAME] from ${k.biz}. You asked about ${k.offer}. I’ll send you a quick text with a link to grab a time. Talk soon."`;
}
export function vslSections(k) {
  const P = (title, hint, text) => ({ id: uid('vs'), title, hint, text });
  return [
    P('1 · Hook', '0:00–0:30 · Stop the scroll, call out the viewer, promise a payoff', `${k.hook}\n\nIf you’re one of the ${k.aud} who wants to ${k.out}, stay for the next few minutes — I’m going to show you exactly how it works.`),
    P('2 · Problem & agitation', '0:30–2:00 · Make them feel understood', `Right now you’re probably dealing with ${k.pains[0]}, ${k.pains[1]} and ${k.pains[2]}.\n\nYou’ve tried to figure it out alone. Maybe you’ve spent money on things that didn’t work. And every week that passes, the gap between where you are and where you want to be gets more frustrating.\n\nHere’s the truth: it’s not your fault.`),
    P('3 · Story & credibility', '2:00–4:00 · Why you? What did you go through?', `I know this because I’ve been there. [YOUR STORY: where you started, what you tried, the turning point, what you discovered].\n\nThat’s what led me to build ${k.biz}.`),
    P('4 · The new mechanism', '4:00–6:30 · Introduce your unique method', `Most people are told to [OLD WAY]. That’s why it doesn’t work.\n\nWhat works is ${k.mech}. It has three parts:\n\n1. [PART ONE — what it is, why it matters]\n2. [PART TWO]\n3. [PART THREE]\n\nOnce you have this, ${k.desires[0]} stops being luck and starts being a process.`),
    P('5 · Proof', '6:30–8:30 · Real results, specifics, honest disclaimers', `Here’s what that looks like in practice. [CUSTOMER 1: starting point → what they did → result and timeframe]. [CUSTOMER 2].\n\n(Results vary. These are individual experiences, not typical outcomes.)`),
    P('6 · The offer', '8:30–11:00 · Stack the value, then the price', `Here’s what you get with ${k.offer}:\n\n• [CORE PROGRAM — what, outcome]\n• [BONUS 1]\n• [BONUS 2]\n• [SUPPORT / COMMUNITY]\n\nThe next step isn’t buying anything. It’s a short call where we look at your situation and decide together if ${k.offer} fits.`),
    P('7 · Risk reversal', '11:00–11:45 · Remove the fear', k.guarantee),
    P('8 · Call to action', '11:45–12:30 · Tell them exactly what to do', `If you want ${k.desires[0]}, click the button below this video and fill out a short application. If it looks like a fit, you’ll pick a time to talk.\n\nWe only take a limited number of ${k.aud} each month, so don’t wait.\n\nClick the button below and I’ll see you on the other side.`),
  ];
}
export function adCopy(k) {
  const A = (angle, primary, headline, desc, cta = 'Learn More') => ({ id: uid('ad'), name: angle, platform: 'facebook', format: 'feed', angle, primary, headline, desc, cta, image: '', url: '', created: Date.now() });
  return [
    A('Problem → solution', `Struggling with ${k.pains[0]}?\n\nYou’re not alone. Most ${k.aud} get stuck because nobody shows them ${k.mech}.\n\nWe built a simple path to ${k.out}.\n\nTap below to see how it works.`, `${cap(k.desires[0])}, step by step`, `${k.biz}`),
    A('Curiosity question', `${k.hook}\n\nWatch this short video to see what the best ${k.aud} do differently.`, `The mistake that costs ${k.aud} the most`, `Free training`, 'Watch More'),
    A('Lead magnet', `Free for ${k.aud}: ${k.magnet.name}.\n\n${k.magnet.desc}\n\nGrab your copy — it takes 30 seconds.`, k.magnet.name, 'Instant access · No cost', 'Download'),
    A('Objection buster', `"${k.objections[0].replace(/"/g, '')}" — we hear this a lot.\n\nHere’s our honest answer: [YOUR ANSWER].\n\n${k.guarantee}`, `Not sure it’s for you? Read this`, k.biz, 'Learn More'),
    A('Social proof', `[CUSTOMER NAME] came to us dealing with ${k.pains[0]}.\n\nIn [TIMEFRAME] they [SPECIFIC RESULT].\n\nSee how we did it → \n\n(Individual results vary and are not guaranteed.)`, `How [Name] did it in [timeframe]`, k.biz, 'Learn More'),
  ];
}
export function hooks(k, topic) {
  const t = topic || k.out.split(' and ')[0];
  return [`The #1 mistake ${k.aud} make when trying to ${t}`, `Stop ${k.pains[0]} — here’s what to do instead`, `I wish I knew this before I tried to ${t}`, `3 reasons ${k.aud} fail to ${t} (and how to fix each)`, `What nobody tells you about ${t}`, `If you’re struggling with ${k.pains[1]}, watch this`, `How to ${t} without ${k.pains[3] || k.pains[0]}`, `${k.aud[0].toUpperCase() + k.aud.slice(1)}: you’re doing ${k.pains[2]} wrong`, `The 5-minute fix for ${k.pains[0]}`, `Before you spend another dollar on ${k.niche === 'ecom' ? 'cheap products' : 'courses or tools'}, read this`];
}
/* Designed email templates: each has a layout (rendered as a branded HTML email), a headline, a button and body copy.
   Body markup: blank line = paragraph · "• " bullets · "## " heading · "> " pull-quote · **bold** · [text](url) */
export function emailTemplates(k) {
  const T = (name, layout, subject, o) => ({ id: uid('et'), name, layout, subject: fill(subject, V(k)), preheader: fill(o.pre || '', V(k)), eyebrow: fill(o.eyebrow || '', V(k)), headline: fill(o.headline || '', V(k)), body: fill(o.body, V(k)), details: o.details || '', ctaLabel: o.cta || '', ctaUrl: o.url === undefined ? '{{booking_link}}' : o.url, ps: fill(o.ps || '', V(k)), created: Date.now() });
  return [
    T('Welcome + deliver the freebie', 'launch', 'Your {{magnet}} is inside', { pre: 'Here is your download, plus what to do next.', eyebrow: 'Welcome', headline: 'Your {{magnet}} is ready', cta: 'Open my {{magnet}}', url: '[LINK TO YOUR GUIDE]', ps: 'Reply with your biggest question. I read every message.', body: `Hey {{first_name}},\n\nThanks for grabbing **{{magnet}}**. Everything is inside — it takes about 10 minutes to go through.\n\n## Start here\n\n• Read the first section and pick **one** thing to do today\n• Take notes on what surprises you\n• Come back to the checklist at the end\n\nOver the next few days I will send you the exact steps to ${k.out}.\n\n— {{business}}` }),
    T('Weekly value newsletter', 'newsletter', 'This week: one idea to help you {{business}} readers', { pre: 'One idea, one example, one next step.', eyebrow: 'The weekly', headline: 'One idea worth acting on', cta: 'Reply and tell me how it goes', url: 'mailto:', body: `Hey {{first_name}},\n\nHere is the one idea I would act on this week.\n\n## The idea\n\n[INSERT YOUR BEST TIP IN TWO SENTENCES]\n\n## Why it matters\n\n• It removes a step most people waste time on\n• It compounds the more you repeat it\n• You can test it in under an hour\n\n## Do this today\n\n[ONE SMALL ACTION]\n\n— {{business}}` }),
    T('Offer announcement (promo)', 'offer', '{{offer}} is open (limited spots)', { pre: 'A small number of spots this month.', eyebrow: 'Now open', headline: '{{offer}}', details: 'Spots: Limited this month\nGuarantee: ' + k.guarantee, cta: 'See if it is a fit', body: `Hey {{first_name}},\n\n{{offer}} is open to a limited number of people this month.\n\n## What you get\n\n• [OUTCOME 1]\n• [OUTCOME 2]\n• [OUTCOME 3]\n\n## Who it is for\n\n${k.aud} who want to ${k.out}.\n\nIf that sounds like you, grab a time below and we will map out your plan together.`, ps: 'Spots are limited so I can give everyone real attention.' }),
    T('Case study', 'story', 'How [Customer] got [result]', { pre: 'A short story you can copy.', eyebrow: 'Customer story', headline: 'How [Customer] got [result]', cta: 'Get a plan like this', body: `Hey {{first_name}},\n\nWhen [CUSTOMER] started, they were [STARTING POINT]. Here is what changed.\n\n> "[ONE-LINE QUOTE FROM THE CUSTOMER]"\n\n## What they did\n\n• [STEP 1]\n• [STEP 2]\n• [STEP 3]\n\nWant a plan like this for yourself? Book a short call and we will build yours.\n\n(Results vary; individual experience.)` }),
    T('Re-engagement', 'minimal', 'Still interested, {{first_name}}?', { pre: 'One-word reply is all I need.', cta: '', url: '', body: `Hey {{first_name}},\n\nIt has been a while. Are you still working on ${k.out}?\n\nIf yes, hit reply with one word — **YES** — and I will send you something useful.\n\nIf not, no hard feelings at all.\n\n— {{business}}` }),
    T('Event / webinar invite', 'invite', 'Free training: ' + k.out, { pre: 'Save your seat for the live training.', eyebrow: 'Free live training', headline: k.out.charAt(0).toUpperCase() + k.out.slice(1), details: 'Date: [DATE]\nTime: [TIME + TIMEZONE]\nWhere: Live online', cta: 'Save my seat', url: '[LINK]', body: `Hey {{first_name}},\n\nI am running a free training on ${k.mech}. You will learn:\n\n• [THING 1]\n• [THING 2]\n• [THING 3]\n\nSeats are limited, so grab yours now.` }),
    T('Testimonial request', 'minimal', 'Quick favor?', { pre: 'Takes two minutes.', cta: '', url: '', body: `Hey {{first_name}},\n\nIt has been great working with you. Would you share a few sentences about your experience?\n\n• What was going on before\n• What changed\n• The result you got\n\nJust reply to this email. Thank you!\n\n— {{business}}` }),
    T('Book-a-call follow-up', 'launch', 'Next step: grab a time, {{first_name}}', { pre: 'Pick a time that works for you.', eyebrow: 'Next step', headline: 'Let us map out your plan', cta: 'Pick a time', body: `Hey {{first_name}},\n\nThanks for your interest in {{offer}}. The fastest way to see if we are a fit is a short call.\n\n• 20 minutes, no pressure\n• We look at where you are and where you want to be\n• You leave with a clear next step either way\n\nChoose any time that suits you.` }),
    T('Cold outreach (personal)', 'minimal', 'Quick question, {{first_name}}', { pre: '', cta: '', url: '', body: `Hey {{first_name}},\n\nI came across {{company}} and had a quick question. I help ${k.aud} ${k.out}, and thought it might be relevant.\n\nWorth a short conversation? If not, no worries — just tell me and I will not follow up.\n\n— {{business}}` }),
    T('Last call (deadline)', 'offer', 'Last call: {{offer}} closes soon', { pre: 'Doors close at the end of the day.', eyebrow: 'Last call', headline: 'Closing soon', details: 'Closes: [DEADLINE]\nSpots left: [NUMBER]', cta: 'Claim my spot', body: `Hey {{first_name}},\n\nQuick reminder: {{offer}} closes at [DEADLINE].\n\nAfter that, the next opening is [NEXT DATE]. If you have been on the fence, this is the moment.\n\n• Everything you need is included\n• Backed by our guarantee: ${k.guarantee}\n\nYou can claim your spot below.` }),
    T('Glow welcome (dark, modern)', 'aurora', 'Welcome to {{business}}, {{first_name}}', { pre: 'Start here. It takes two minutes.', eyebrow: 'Welcome', headline: 'You are in, {{first_name}}', cta: 'Start here', body: `Thanks for joining {{business}}.\n\n## What happens next\n\n• Today: check your inbox for your first win\n• In 3 days: the one mistake to avoid\n• In 5 days: how to ${k.out}\n\n— {{business}}` }),
    T('Magazine issue (editorial)', 'editorial', 'The {{business}} Review: this month', { pre: 'Three ideas worth your time.', eyebrow: 'This month', headline: 'The big idea', cta: 'Read the full story', url: '[LINK]', body: `A short note on the one idea shaping results for ${k.aud} right now.\n\n## In this issue\n\n• One lesson from a real customer\n• One mistake to stop making\n• One tool worth trying\n\n— {{business}}` }),
    T('Loud flash offer (neo-bold)', 'neo', 'Today only: {{offer}}', { pre: 'Ends at midnight.', eyebrow: 'Flash offer', headline: '{{offer}}', cta: 'Claim it now', details: 'Ends: [DEADLINE]\nSpots: [NUMBER]', body: `Hey {{first_name}},\n\nFor today only, ${k.offer} is open at a special price.\n\n• What you get: [LIST]\n• Who it is for: ${k.aud}\n\nWhen the clock runs out, so does the price.\n\n— {{business}}` }),
    T('Friendly update (soft pastel)', 'pastel', 'A quick update from {{business}}', { pre: 'Good news inside.', eyebrow: 'Update', headline: 'Something new for you', cta: 'See what is new', url: '[LINK]', body: `Hi {{first_name}},\n\nWe have been busy. Here is what is new:\n\n• [NEW THING ONE]\n• [NEW THING TWO]\n\nThank you for being part of this.\n\n— {{business}}` }),
    T('Weekly roundup (digest)', 'digest', 'Your weekly 5: ideas for ${k.aud}'.replace('${k.aud}', k.aud), { pre: 'Five quick reads.', eyebrow: 'The weekly 5', headline: 'This week at a glance', cta: 'Read more', url: '[LINK]', body: `The five things worth knowing this week:\n\n1. [STORY ONE]\n2. [STORY TWO]\n3. [STORY THREE]\n4. [STORY FOUR]\n5. [STORY FIVE]\n\n— {{business}}` }),
    T('New release (launchpad)', 'launchpad', 'Introducing {{offer}}', { pre: 'It is here.', eyebrow: 'New', headline: 'Meet {{offer}}', cta: 'See it in action', body: `After months of work, {{offer}} is ready.\n\n• Feature one: [BENEFIT]\n• Feature two: [BENEFIT]\n• Feature three: [BENEFIT]\n\nBuilt for ${k.aud} who want to ${k.out}.\n\n— {{business}}` }),
    T('Webinar pass (ticket)', 'ticket', 'Your seat: ' + k.out, { pre: 'Save your spot.', eyebrow: 'Live training', headline: k.out.charAt(0).toUpperCase() + k.out.slice(1), cta: 'Save my seat', url: '[REGISTRATION LINK]', details: 'Date: [DATE]\nTime: [TIME + TIME ZONE]\nWhere: Online', body: `Join me live and learn how to ${k.out}.\n\n• What we cover: [TOPIC]\n• Live Q and A at the end\n\n— {{business}}` }),
    T('Personal note from the founder (letter)', 'letter', 'A personal note, {{first_name}}', { pre: '', cta: '', url: '', body: `Hi {{first_name}},\n\nI wanted to write to you personally. When I started {{business}}, my goal was simple: help ${k.aud} ${k.out}.\n\n[WRITE ONE HONEST PARAGRAPH ABOUT WHY]\n\nIf I can help, just reply to this email.\n\nWarmly,\n{{business}}` }),
  ];
}
export function smsTemplates(k) {
  const T = (name, body) => ({ id: uid('sm'), name, body: fill(body, V(k)) });
  return [T('Speed to lead', `Hey {{first_name}}, it’s {{business}} — got your request! What’s the best time for a quick call?`), T('Appointment reminder', `Reminder: you’re booked with {{business}} tomorrow. Reply C to confirm or R to reschedule.`), T('Promo', `{{business}}: {{offer}} spots open this week. Details + booking: {{booking_link}} Reply STOP to opt out.`), T('Re-engage', `Hey {{first_name}}, still thinking about ${k.out}? Reply YES for next steps.`), T('Review request', `Thanks for choosing {{business}}, {{first_name}}! Would you leave us a quick review? [LINK]`)];
}

/* ---------- offer ---------- */
export const TIERS = [
  { id: 'freebie', name: 'Freebie', short: 'Lead magnet', icon: 'download', color: '#22d3ee', desc: 'Free and useful. Trades for an email address.', range: 'Free' },
  { id: 'entry', name: 'Entry offer', short: 'Low-ticket', icon: 'tag', color: '#34d399', desc: 'A small first purchase that makes a subscriber a buyer.', range: '$7 – $97' },
  { id: 'core', name: 'Core offer', short: 'Main product', icon: 'crown', color: '#7c5cff', desc: 'Your main product or service. This is the offer the business is built around.', range: 'Your main price' },
  { id: 'upsell', name: 'Upsell', short: 'Premium / next step', icon: 'rocket', color: '#f59e0b', desc: 'The upgrade or next step for people who want more.', range: 'Higher ticket' },
];
export const tierOf = o => TIERS.find(t => t.id === (o?.tier || 'core')) || TIERS[2];
/* One offer, written for the business. tier = freebie | entry | core | upsell */
export function offerFrom(k, tier = 'core') {
  const base = { id: uid('of'), tier, audience: k.aud, link: '', created: Date.now() };
  const L = k.n?.ladder || {};
  if (tier === 'freebie') { const f = L.freebie || {}; return { ...base, name: f.name || k.magnet.name, promise: f.promise || k.magnet.desc, price: 0, payType: 'free / lead', guarantee: 'Free. No credit card, no catch.', scarcity: '', stack: [{ name: f.name || k.magnet.name, value: 47 }, { name: 'Quick-start action steps', value: 27 }], bonuses: [], scores: { dream: 6, likelihood: 9, time: 2, effort: 2 } }; }
  if (tier === 'entry') { const e = L.entry || {}, p = e.price ?? 47; return { ...base, name: e.name || 'Starter Offer', promise: e.promise || `A small first step toward: ${k.out}`, price: p, payType: 'one-time', guarantee: 'If it is not useful, ask within 14 days and we will refund you.', scarcity: '', stack: [{ name: e.name || 'Starter Offer', value: Math.max(p * 3, 97) }, { name: 'Quick-start checklist', value: 27 }], bonuses: [{ name: 'Fast-start bonus', value: 47 }], scores: { dream: 6, likelihood: 8, time: 3, effort: 3 } }; }
  if (tier === 'upsell') { const u = L.upsell || {}, p = u.price ?? Math.round(k.price * 2) ?? 0; return { ...base, name: u.name || 'Premium Upgrade', promise: u.promise || `Go further and faster with more support: ${k.out}`, price: p, payType: 'one-time', guarantee: k.guarantee, scarcity: 'Limited spots so every member gets attention', stack: [{ name: u.name || 'Premium Upgrade', value: Math.round(p * 1.4) || 997 }, { name: 'Priority support', value: 297 }], bonuses: [{ name: 'Bonus strategy session', value: 297 }], scores: { dream: 8, likelihood: 7, time: 4, effort: 4 } }; }
  return { ...base, tier: 'core', name: k.offer, promise: `Help ${k.aud} ${k.out}${k.niche === 'trading' ? '' : ' in 90 days'}`, price: k.price, payType: 'one-time', guarantee: k.guarantee, scarcity: 'Limited number of new clients accepted each month', stack: [{ name: `Core program: ${k.mech}`, value: Math.round(k.price * 1.5) || 997 }, { name: 'Templates, checklists & swipe files', value: 297 }, { name: 'Private support / community', value: 497 }], bonuses: [{ name: 'Fast-start bonus: first-week action plan', value: 197 }, { name: 'Done-with-you strategy session', value: 297 }], scores: { dream: 8, likelihood: 6, time: 5, effort: 5 } };
}

/* ---------- full launch kit ---------- */
export function generateLaunchKit() {
  const s = db(), k = kitVars(), made = [], P = s.profile;
  const primary = { trading: 'vsl-call', coaching: 'vsl-call', agency: 'vsl-call', local: 'local', ecom: 'sales-letter', saas: 'leadmagnet', course: 'webinar', realestate: 'leadmagnet', fitness: 'leadmagnet', custom: 'vsl-call' }[P.niche] || 'vsl-call';
  mutate(st => {
    if (!st.brand.tagline) st.brand.tagline = `Helping ${k.aud} ${k.out}`;
    if (!st.brand.mission) st.brand.mission = `We help ${k.aud} ${k.out} through ${k.mech}.`;
    if (!st.settings.disclaimer) st.settings.disclaimer = k.disclaimer;
  });
  if (!s.offers.length) { const o = offerFrom(k), f = offerFrom(k, 'freebie'); mutate(st => st.offers.push(o, f)); made.push('Offers: ' + o.name + ' + freebie'); }
  ['optin', 'apply'].forEach(kd => { if (!s.forms.find(f => f.kind === kd)) { ensureForm(kd, k); made.push('Form: ' + kd); } });
  if (!s.funnels.length) { const fn = createFunnel(primary); made.push('Funnel: ' + fn.name + ` (${fn.steps.length} pages)`); }
  if (!s.pages.some(p => p.tpl === 'home')) { createPage('home', k.biz + ' — Website'); made.push('Website home page'); }
  if (!s.vsls.length) { mutate(st => st.vsls.push({ id: uid('vs'), name: `${k.offer} — VSL script`, type: 'vsl', sections: vslSections(k), videoUrl: '', created: Date.now() })); made.push('VSL script (8 sections)'); }
  let w, sm, ns;
  if (!s.sequences.length) {
    w = { id: uid('sq'), name: 'Welcome & nurture (email)', kind: 'nurture', steps: seqWelcome(k) }; sm = { id: uid('sq'), name: 'Speed-to-lead (SMS)', kind: 'sms', steps: seqSMS(k) }; ns = { id: uid('sq'), name: 'No-show recovery', kind: 'noshow', steps: seqNoShow(k) };
    const cold = { id: uid('sq'), name: 'Cold outreach (email)', kind: 'outreach', steps: seqCold(k) };
    mutate(st => st.sequences.push(w, sm, ns, cold)); made.push('4 follow-up sequences');
    mutate(st => st.automations.push(
      { id: uid('au'), name: 'New lead → speed-to-lead', on: true, trigger: { type: 'lead_created', value: '' }, actions: [{ type: 'add_tag', tag: 'new-lead' }, { type: 'create_deal', stage: 'new' }, { type: 'enroll', seqId: sm.id }, { type: 'enroll', seqId: w.id }, { type: 'create_task', title: 'Call new lead within 5 minutes', mins: 5 }] },
      { id: uid('au'), name: 'Qualified application → priority call', on: true, trigger: { type: 'qualified', value: '' }, actions: [{ type: 'add_tag', tag: 'qualified' }, { type: 'move_stage', stage: 'contacted' }, { type: 'create_task', title: 'Priority: call qualified applicant', mins: 2 }] },
      { id: uid('au'), name: 'Deal won → ask for testimonial', on: true, trigger: { type: 'stage_changed', value: 'won' }, actions: [{ type: 'add_tag', tag: 'customer' }, { type: 'create_task', title: 'Request a testimonial', mins: 60 * 24 * 14 }] }));
    made.push('3 automations');
  }
  if (!s.emailTemplates.length) mutate(st => { st.emailTemplates.push(...emailKit().map(({ cat, ...t }) => t)); });
  if (!s.creatives.length) { mutate(st => st.creatives.push(...adCopy(k))); made.push('5 ad creatives'); }
  if (!s.campaigns.length) { mutate(st => st.campaigns.push({ id: uid('cp'), name: `${k.offer} — Lead gen`, platform: 'meta', objective: 'Leads', daily: 50, status: 'planned', audience: `${k.aud}; interests related to ${k.kw.slice(0, 3).join(', ')}`, funnelId: s.funnels[0]?.id || '', entries: [], created: Date.now() })); made.push('Ad campaign plan'); }
  if (!s.callLists.length) mutate(st => st.callLists.push({ id: uid('cl'), name: 'New leads — speed to lead', filter: { tag: 'new-lead' }, script: callScript(k), created: Date.now() }));
  if (!s.personas.length) mutate(st => st.personas.push({ id: uid('pe'), name: `The ${k.aud}`, age: '', who: cap(k.aud), pains: k.pains.join('\n'), desires: k.desires.join('\n'), objections: k.objections.join('\n'), where: 'Facebook / Instagram, YouTube, Reddit, Google search', triggers: 'Just failed / wasted money / hit a wall', created: Date.now() }));
  if (!s.keywords.length) mutate(st => { st.keywords = k.kw.map(w => ({ id: uid('kw'), word: w, note: '' })); });
  mutate(st => {
    const T = (title, d = 0) => st.tasks.push({ id: uid('t'), title, due: Date.now() + d * 864e5, done: false, contactId: '', type: 'todo', created: Date.now() });
    T('Replace placeholder testimonials with real ones', 2); T('Record your VSL (use the Teleprompter)', 3); T('Paste your Calendly / Cal.com link in Settings', 1); T('Add your Meta Pixel ID in Settings → Integrations', 2);
  });
  return made;
}
