import { kitVars } from './kit.js';
import { uid } from '../core/util.js';

/* "Built-for-you" email campaigns. Every preset is written from the user's own business details (niche, audience, outcome,
   offer, price, guarantee, objections, booking link), so it arrives finished, not as a blank template.
   Step shape: wait = time after the PREVIOUS email (first email: after the person enters the campaign). */
const ucf = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const E = (d, h, subject, layout, f = {}) => ({
  id: uid('js'), wait: { d, h }, subject, preheader: f.pre || '', layout, eyebrow: f.eyebrow || '', headline: f.headline || subject, body: f.body || '', details: f.details || '',
  ctaLabel: f.cta === undefined ? 'Book your free call' : f.cta, ctaUrl: f.url || '{{booking_link}}', heroImage: f.hero || '', ps: f.ps || '',
});

export const PRESET_CATS = [['all', 'All'], ['nurture', 'Welcome & nurture'], ['sell', 'Sell'], ['book', 'Calls & bookings'], ['customer', 'Customers'], ['reengage', 'Win-back'], ['b2b', 'B2B outreach'], ['news', 'Newsletters']];

export function campaignPresets() {
  const k = kitVars(), price = k.priceTxt, aud = k.aud, out = k.out, offer = k.offer;
  const [p1, p2, p3] = [k.pains[0], k.pains[1] || k.pains[0], k.pains[2] || k.pains[0]], [d1, d2] = [k.desires[0], k.desires[1] || k.desires[0]];
  const ob = k.objections.map(o => String(o).replace(/^"|"$/g, '').replace(/^“|”$/g, ''));
  const gar = k.guarantee || 'Our promise: if you do the work and it is not a fit, we will make it right.';
  const P = [];

  P.push({
    id: 'welcome', cat: 'nurture', name: '5-day Welcome Series', icon: 'mail', trigger: { type: 'lead_created', value: '' }, goal: 'Turn a new lead into a booked call',
    desc: 'The classic: welcome now, story, proof, objections, then a clear invitation. Fires the moment someone joins your list.',
    audience: 'Every new lead', steps: [
      E(0, 0, `Welcome — here is what happens next`, 'aurora', { eyebrow: 'Welcome', pre: `Start here, {{first_name}}. It takes 2 minutes.`, headline: `Welcome, {{first_name}}. You are in the right place.`, body: `Thanks for joining {{business}}.\n\nWe help ${aud} ${out} — without ${p1}.\n\nOver the next few days I will send you the same ideas we use with clients:\n\n• Why ${p1} keeps happening (and the fix)\n• A real example of the result you are after\n• Honest answers to the doubts most people have\n\nOne question: what is the biggest thing standing between you and ${d1}? Just hit reply — I read every message.`, cta: 'See how it works', ps: `Add this address to your contacts so my emails never land in spam.` }),
      E(1, 0, `The real reason people struggle with ${p1}`, 'editorial', { eyebrow: 'Day 1', pre: `It is almost never what you think.`, headline: `It is not a talent problem. It is a system problem.`, body: `{{first_name}},\n\nMost ${aud} come to us dealing with ${p1} and ${p2}. They assume they are missing talent, time or luck.\n\nThey are missing a system.\n\nNobody hands you ${k.mech}. So people piece it together from ten different places and wonder why nothing sticks.\n\nTomorrow I will show you what changes when the system is in place.`, cta: '' }),
      E(1, 0, `How one person went from stuck to ${d1}`, 'testimonial', { eyebrow: 'Day 2 · A real example', pre: `The before and after.`, headline: `"[Their words about the result]"`, body: `{{first_name}},\n\nHere is a quick story. [CUSTOMER NAME] came to us struggling with ${p1}. After [TIMEFRAME] they [SPECIFIC RESULT].\n\nThree things changed:\n\n1. [WHAT THEY STOPPED DOING]\n2. [WHAT THEY STARTED DOING]\n3. [WHAT MADE IT STICK]\n\nResults vary and this is one person's experience, not a promise. If you would like to see what this could look like for you, a short call is the fastest way.`, cta: 'Talk to us', ps: `Replace the bracketed parts with a real story from a real customer before this goes live.` }),
      E(1, 12, `"${ob[0] || 'Will this work for me?'}" — honest answers`, 'minimal', { eyebrow: '', pre: `The three questions everyone asks.`, headline: `The questions people ask before they start`, body: `{{first_name}},\n\nWhen people look at ${offer} three worries come up:\n\n${ob.slice(0, 3).map(o => `• ${o} — [YOUR HONEST ANSWER IN 1–2 SENTENCES]`).join('\n')}\n\nIf you have a different one, reply and ask. I will answer it personally.`, cta: 'Ask us on a call' }),
      E(1, 12, `Ready when you are, {{first_name}}`, 'offer', { eyebrow: 'Your invitation', pre: `A short call to see if we are a fit.`, headline: `Let us see if ${offer} is right for you`, body: `{{first_name}},\n\nIf you would like help getting ${out}, the next step is a short call. We look at where you are, tell you honestly whether we can help, and if we cannot, we will say so.\n\n${gar}`, details: `What you get: A clear plan for ${d1}\nDuration: 20–30 minutes\nCost: Free, no pressure`, cta: 'Book your call', ps: `Not now? No problem. You will still get helpful emails from me.` }),
    ],
  });

  P.push({
    id: 'magnet', cat: 'nurture', name: 'Lead magnet delivery + nurture', icon: 'download', trigger: { type: 'form_submitted', value: '' }, goal: 'Deliver the freebie and start a relationship',
    desc: `Delivers "${k.magnet.name}" instantly, checks they got value, then bridges to your offer in 6 emails.`, audience: 'People who downloaded your freebie', steps: [
      E(0, 0, `Your ${k.magnet.name} is inside`, 'launchpad', { eyebrow: 'Your download', pre: `Grab it now — and a quick tip to get the most from it.`, headline: `Here is your ${k.magnet.name}`, body: `{{first_name}}, thanks for grabbing it.\n\n${k.magnet.desc}\n\nHow to get the most from it: read it once straight through, pick ONE thing, and do it in the next 24 hours. Small action beats perfect planning.`, details: `Inside: ${k.magnet.desc}\nTime to read: About 10 minutes\nBest for: ${ucf(aud)}`, cta: 'Open my download', url: '{{site_link}}', ps: `Did the button not work? Reply "link" and I will send it straight to you.` }),
      E(2, 0, `Did you get a chance to look?`, 'minimal', { pre: `One quick question.`, headline: ``, body: `Hi {{first_name}},\n\nQuick check-in — did you get a chance to go through the ${k.magnet.name}?\n\nIf one thing stood out, hit reply and tell me which. I use those replies to decide what to write next.`, cta: '' }),
      E(1, 0, `The mistake hiding behind ${p1}`, 'story', { eyebrow: 'Day 3', pre: `What most people miss.`, headline: `Why ${p1} keeps happening`, body: `{{first_name}},\n\nThe checklist is the "what". The reason most people still struggle with ${p1} is the "how".\n\nThey try to fix everything at once, burn out, and quit before the system has time to work.\n\n## What works instead\n\n• Pick one outcome: ${d1}\n• Build one routine around it\n• Measure it weekly and adjust\n\nThat is the heart of ${k.mech}.`, cta: 'See the full approach' }),
      E(2, 0, `${ucf(d1)}: the 3-step version`, 'spotlight', { eyebrow: 'Day 5', pre: `Short, practical, useful.`, headline: `3 steps to ${d1}`, body: `{{first_name}},\n\nIf I could only give you three steps for ${d1}, they would be these:`, details: `1: Decide exactly what "done" looks like\n2: Remove the one thing causing ${p2}\n3: Review every Friday and adjust`, cta: 'Get help with these' }),
      E(2, 0, `What ${offer} actually includes`, 'ladder', { eyebrow: 'Day 7 · The offer', pre: `In plain English.`, headline: `Here is how we can help`, body: `{{first_name}},\n\n${offer} is built for ${aud} who want ${out} faster, with a clear plan and someone in their corner.\n\n${gar}`, details: `Free: Your ${k.magnet.name}\nStart: A free strategy call\nMain: ${offer} (${price})`, cta: 'Book a free call' }),
      E(3, 0, `Should I close your file?`, 'minimal', { pre: `No hard feelings either way.`, headline: ``, body: `{{first_name}},\n\nI have not heard back, so I will assume the timing is not right — no problem at all.\n\nIf that changes, you can book a call any time: {{booking_link}}\n\nEither way, I am rooting for you.`, cta: '' }),
    ],
  });

  P.push({
    id: 'launch', cat: 'sell', name: '7-day Offer Launch', icon: 'rocket', trigger: { type: 'manual', value: '' }, goal: 'Open and close a time-limited offer',
    desc: 'Problem → solution → proof → objections → deadline. Send to your whole list when you open a promotion.', audience: 'Your warm list (tag them, then enroll)', steps: [
      E(0, 0, `${offer}: doors are open`, 'launchpad', { eyebrow: 'Now open', pre: `Here is what is new and who it is for.`, headline: `${offer} is open`, body: `{{first_name}},\n\nToday we are opening ${offer} — built for ${aud} who want to ${out}.\n\nIt is for you if you are tired of ${p1} and ready for a clear path.`, details: `Result: ${ucf(out)}\nFor: ${ucf(aud)}\nPrice: ${price}\nGuarantee: ${gar.slice(0, 60)}`, cta: 'See the details', ps: `Questions? Reply to this email — it comes straight to me.` }),
      E(1, 0, `The problem with ${p1}`, 'story', { eyebrow: 'Day 2', pre: `And why it is fixable.`, headline: `Why ${p1} is fixable`, body: `{{first_name}},\n\nYesterday I told you about ${offer}. Today, the "why".\n\nEvery ${aud.replace(/s$/, '')} we talk to has some version of ${p1} or ${p2}. It feels personal. It is not. It is structural — and structure can be changed.\n\n${ucf(k.mech)} is how we change it.`, cta: 'Read how it works' }),
      E(2, 0, `Proof: what it looks like when it works`, 'testimonial', { eyebrow: 'Day 4 · Proof', headline: `"[A real customer quote]"`, pre: `Real people, real context.`, body: `{{first_name}},\n\n[CUSTOMER NAME] — [ROLE / SITUATION]\n\nBefore: [WHERE THEY WERE]\nAfter: [WHAT CHANGED, WITH A REAL NUMBER IF YOU HAVE ONE]\n\nResults vary; this is one person's experience.`, cta: 'Get the same plan' }),
      E(1, 12, `Your questions, answered`, 'newsletter', { eyebrow: 'Day 5 · FAQ', headline: `The questions we get most`, pre: `Straight answers.`, body: `{{first_name}},\n\n${ob.slice(0, 3).map(o => `## ${o}\n[YOUR ANSWER]`).join('\n\n')}\n\n## Is there a guarantee?\n${gar}`, cta: 'Still unsure? Talk to us' }),
      E(1, 12, `48 hours left`, 'deadline', { eyebrow: 'Closing soon', headline: `${offer} closes in 48 hours`, pre: `Do not leave it to the last minute.`, body: `{{first_name}},\n\nA quick heads-up: enrolment for ${offer} closes in 48 hours.\n\nIf ${out} is on your list this quarter, this is the moment.`, details: `Closes: [DATE & TIME]\nIncluded: Everything in ${offer}\nGuarantee: Yes`, cta: 'Claim my spot' }),
      E(1, 12, `Last call (closing tonight)`, 'neo', { eyebrow: 'Final', headline: `Last call`, pre: `Closes at midnight.`, body: `{{first_name}},\n\nThis is the last email about ${offer}. It closes tonight at [TIME].\n\nIf it is a yes, great — I look forward to working with you. If it is a no, I completely understand and you will not hear about this again.`, cta: 'Join before it closes' }),
    ],
  });

  P.push({
    id: 'booked', cat: 'book', name: 'Call booked: confirm + show-up', icon: 'calendar', trigger: { type: 'stage_changed', value: 'booked' }, goal: 'Maximise show-up rate',
    desc: 'Confirmation, expectations and a "prepare for your call" email so people actually show up ready.', audience: 'Anyone who books a call', steps: [
      E(0, 0, `You are booked — here is what to expect`, 'ticket', { eyebrow: 'Confirmed', pre: `Details inside + one thing to prepare.`, headline: `Your call is confirmed`, body: `{{first_name}}, you are all set.\n\nOn the call we will look at where you are now, where you want to be (${d1}), and whether we can help. It is a conversation, not a pitch.\n\nTo get the most from it, jot down: your #1 goal, your biggest obstacle, and what you have tried.`, details: `What: Strategy call\nWith: ${k.biz}\nLength: 20–30 minutes`, cta: 'Add to calendar / join link', ps: `Need to move it? Use the reschedule link in your confirmation.` }),
      E(0, 12, `Quick prep for your call`, 'minimal', { pre: `3 questions to think about.`, headline: ``, body: `Hi {{first_name}},\n\nBefore we speak, think about:\n\n1. What would ${d1} change for you?\n2. What is the biggest thing in the way?\n3. What would make this call a win?\n\nSee you soon.`, cta: '' }),
      E(0, 12, `Reminder: your call is coming up`, 'deadline', { eyebrow: 'Reminder', headline: `Your call is coming up`, pre: `Have your join link ready.`, body: `{{first_name}}, a friendly reminder about our call. Please join 2 minutes early. If something came up, reschedule using your confirmation link so someone else can take the slot.`, details: `Bring: Your goal and obstacle\nJoin: Link in your confirmation`, cta: 'Open my confirmation' }),
    ],
  });

  P.push({
    id: 'noshow', cat: 'book', name: 'No-show recovery', icon: 'repeat', trigger: { type: 'stage_changed', value: 'contacted' }, goal: 'Rebook people who missed the call',
    desc: 'Three kind, low-pressure emails that win back no-shows. Enroll when someone misses a call.', audience: 'People who missed their appointment', steps: [
      E(0, 1, `We missed you — want to rebook?`, 'minimal', { pre: `No stress, things come up.`, headline: ``, body: `Hi {{first_name}},\n\nLooks like we missed each other today. No problem at all — things come up.\n\nIf you would still like to talk through ${d1}, you can pick a new time here: {{booking_link}}\n\nSpeak soon.`, cta: 'Pick a new time' }),
      E(1, 0, `Still interested in ${out}?`, 'pastel', { eyebrow: 'Just checking in', headline: `Still want ${d1}?`, pre: `Your spot is still open.`, body: `{{first_name}},\n\nI wanted to follow up in case the timing was off. The call is short, free, and focused on your situation.\n\nIf now is not the time, tell me and I will check back later.`, cta: 'Rebook my call' }),
      E(3, 0, `Closing your file`, 'minimal', { pre: `Last note from me.`, headline: ``, body: `{{first_name}},\n\nI will stop reaching out so I do not clutter your inbox. If you ever want to pick this back up, book here: {{booking_link}}\n\nAll the best.`, cta: '' }),
    ],
  });

  P.push({
    id: 'proposal', cat: 'sell', name: 'Proposal follow-up', icon: 'file', trigger: { type: 'stage_changed', value: 'proposal' }, goal: 'Move a sent proposal to a decision',
    desc: 'Four timed nudges after you send a proposal: resend, answer questions, add proof, close the loop.', audience: 'Contacts who received a proposal', steps: [
      E(0, 2, `Your proposal from ${k.biz}`, 'letter', { eyebrow: 'Proposal', pre: `Here it is, in case it got buried.`, headline: `Thanks for your time — your proposal`, body: `{{first_name}},\n\nThank you for the conversation. As promised, your proposal is ready. It covers the scope, the timeline and the investment for ${out}.\n\nI am happy to walk through it with you — just reply with a time.`, cta: 'View the proposal', url: '{{site_link}}' }),
      E(2, 0, `Any questions on the proposal?`, 'minimal', { pre: `Happy to clarify anything.`, headline: ``, body: `Hi {{first_name}},\n\nJust checking whether you had a chance to look at the proposal. The most common questions are about timeline, what is included, and payment terms — all easy to adjust.\n\nWhat would help you decide?`, cta: '' }),
      E(3, 0, `How we got a similar result`, 'story', { eyebrow: 'Case study', headline: `A similar project, and what happened`, pre: `Proof, in 2 minutes.`, body: `{{first_name}},\n\nIn case it helps your decision, here is a short example of someone in a similar position.\n\n[CUSTOMER / PROJECT]\n[THE CHALLENGE]\n[WHAT WE DID]\n[THE RESULT]\n\nIf you would like to talk about how this applies to you, I am here.`, cta: 'Let us talk' }),
      E(4, 0, `Should I keep this open?`, 'minimal', { pre: `Closing the loop.`, headline: ``, body: `{{first_name}},\n\nI do not want to be a pest. Should I keep your proposal open, or has the timing changed? Either answer is fine — it just helps me plan.`, cta: '' }),
    ],
  });

  P.push({
    id: 'onboard', cat: 'customer', name: 'New customer onboarding', icon: 'checkc', trigger: { type: 'stage_changed', value: 'won' }, goal: 'Get new customers to their first win fast',
    desc: 'Welcome, first steps, a day-3 check-in, and a review request once they have had a win.', audience: 'New customers', steps: [
      E(0, 0, `Welcome to ${k.biz} — your first steps`, 'receipt', { eyebrow: 'Welcome aboard', headline: `You are in. Here is what happens now`, pre: `3 steps to get started today.`, body: `{{first_name}}, welcome — we are thrilled to work with you.\n\nHere is how the first week works so you get an early win.`, details: `Step 1: Complete your onboarding form\nStep 2: Book your kickoff session\nStep 3: Join the community / access your materials`, cta: 'Start step 1', url: '{{site_link}}', ps: `Anything unclear? Reply and a real person answers.` }),
      E(2, 0, `How is it going so far?`, 'minimal', { pre: `A quick check-in.`, headline: ``, body: `Hi {{first_name}},\n\nQuick check-in: how is the first stretch going? If anything is confusing or slow, tell me and I will fix it.`, cta: '' }),
      E(5, 0, `Your first win (and a favour)`, 'pastel', { eyebrow: 'Week 1', headline: `Nice progress, {{first_name}}`, pre: `Would you share one sentence?`, body: `{{first_name}},\n\nYou have had a week with ${offer}. If it is going well, would you share one or two sentences about the experience? It helps others in your position decide.\n\nIf something is not going well, reply instead — I want to hear that even more.`, cta: 'Leave a quick review', url: '{{site_link}}' }),
      E(14, 0, `What is next after ${offer}?`, 'ladder', { eyebrow: 'Next level', headline: `Your next step`, pre: `When you are ready for more.`, body: `{{first_name}},\n\nOnce you have the basics, here is where most customers go next.`, details: `Now: ${offer}\nNext: [UPSELL / ADVANCED PROGRAM]\nLater: [VIP / DONE-WITH-YOU]`, cta: 'See the next step' }),
    ],
  });

  P.push({
    id: 'review', cat: 'customer', name: 'Review & referral request', icon: 'star', trigger: { type: 'manual', value: '' }, goal: 'Collect proof and referrals from happy customers',
    desc: 'Asks for a testimonial when the moment is right, then for an introduction. Social proof on autopilot.', audience: 'Happy customers', steps: [
      E(0, 0, `Would you share your experience?`, 'minimal', { pre: `Takes 60 seconds.`, headline: ``, body: `Hi {{first_name}},\n\nIt has been great working with you. If you are happy with the results, would you write 2–3 sentences about your experience? It helps more than you know.\n\nA few prompts if useful: where were you before, what changed, and who would you recommend this to?\n\nThank you!`, cta: 'Write a quick review', url: '{{site_link}}' }),
      E(4, 0, `Know someone who would benefit?`, 'pastel', { eyebrow: 'Small ask', headline: `Know someone who would love this?`, pre: `A warm introduction goes a long way.`, body: `{{first_name}},\n\nMost of our best customers come from people like you. If you know a ${aud.replace(/s$/, '')} who is struggling with ${p1}, I would love an introduction. Just reply with their name, or forward this email.`, cta: 'Refer a friend', url: '{{site_link}}' }),
      E(7, 0, `Thank you`, 'letter', { eyebrow: '', headline: `A personal thank you`, pre: ``, body: `{{first_name}},\n\nReal thanks for trusting ${k.biz}. Customers like you are why we do this.\n\nIf there is anything we can do better, I would love to hear it.`, cta: '' }),
    ],
  });

  P.push({
    id: 'winback', cat: 'reengage', name: '30-day Win-back', icon: 'repeat', trigger: { type: 'manual', value: '' }, goal: 'Re-engage cold leads and lapsed customers',
    desc: 'Four emails that re-open conversations: a check-in, something new, a no-pressure offer, then a clean break-up.', audience: 'Leads and customers who went quiet', steps: [
      E(0, 0, `Are you still working on ${d1}?`, 'minimal', { pre: `A short check-in.`, headline: ``, body: `Hi {{first_name}},\n\nIt has been a while. Are you still working on ${d1}?\n\nI would love to know where things stand — and whether there is anything we can help with.`, cta: '' }),
      E(5, 0, `What is new at ${k.biz}`, 'launchpad', { eyebrow: 'Since we spoke', headline: `A lot has changed`, pre: `A few things you will like.`, body: `{{first_name}},\n\nSince we last spoke we have improved a few things.`, details: `New: [NEW FEATURE OR RESULT]\nBetter: [IMPROVEMENT]\nProof: [NEW CASE STUDY]`, cta: 'See what is new', url: '{{site_link}}' }),
      E(6, 0, `A small reason to come back`, 'offer', { eyebrow: 'For you', headline: `A reason to revisit ${offer}`, pre: `No pressure.`, body: `{{first_name}},\n\nIf the timing was the issue before, it might be better now. Here is something to make it easier:`, details: `Offer: [SPECIAL BONUS OR TERMS]\nValid until: [DATE]\nGuarantee: Still included`, cta: 'Take another look' }),
      E(7, 0, `Closing your file`, 'minimal', { pre: `I will stop emailing.`, headline: ``, body: `{{first_name}},\n\nI will stop reaching out so I do not fill your inbox. If you want to reconnect later, I am a reply away.\n\nBest of luck with ${d1}.`, cta: '' }),
    ],
  });

  P.push({
    id: 'abandoned', cat: 'nurture', name: 'Unfinished application rescue', icon: 'form', trigger: { type: 'tag_added', value: 'abandoned-form' }, goal: 'Recover people who started but did not finish',
    desc: 'Three gentle emails for people who started your form or checkout and stopped.', audience: 'Tag: abandoned-form', steps: [
      E(0, 1, `You were so close, {{first_name}}`, 'minimal', { pre: `Your spot is still saved.`, headline: ``, body: `Hi {{first_name}},\n\nI noticed you started but did not finish. If something was unclear or the form was a pain, tell me and I will fix it.\n\nYou can pick up where you left off here: {{site_link}}`, cta: '' }),
      E(1, 0, `Is something stopping you?`, 'pastel', { eyebrow: 'Quick question', headline: `What is holding you back?`, pre: `Honest answers welcome.`, body: `{{first_name}},\n\nMost people who pause have one of three concerns:\n\n${ob.slice(0, 3).map(o => `• ${o}`).join('\n')}\n\nHit reply and tell me yours — I will answer straight.`, cta: 'Finish my application', url: '{{site_link}}' }),
      E(2, 0, `Last reminder`, 'minimal', { pre: `Then I will leave you be.`, headline: ``, body: `Hi {{first_name}},\n\nLast reminder from me. Your application is here whenever you are ready: {{site_link}}\n\nAll the best.`, cta: '' }),
    ],
  });

  P.push({
    id: 'cold', cat: 'b2b', name: 'B2B cold outreach (4 touches)', icon: 'send', trigger: { type: 'manual', value: '' }, goal: 'Start conversations with the right companies',
    desc: 'Short, personal, value-first emails with a clear opt-out. Built for outbound to business prospects you have researched.', audience: 'Prospects from the Prospecting tool', steps: [
      E(0, 0, `Quick idea for {{company}}`, 'minimal', { pre: ``, headline: ``, body: `Hi {{first_name}},\n\nI work with ${aud} — usually when they are dealing with ${p1}.\n\nWe help them ${out}. A recent example: [ONE-LINE RESULT].\n\nWorth a quick chat to see if it is relevant for {{company}}?\n\n{{business}}\n\nP.S. If this is not your area, tell me who handles it and I will reach out to them. Reply "stop" and I will not email again.`, cta: '' }),
      E(3, 0, `Re: Quick idea for {{company}}`, 'minimal', { pre: ``, headline: ``, body: `Hi {{first_name}},\n\nFollowing up in case my note got buried. Briefly: we help companies like {{company}} avoid ${p1} and ${p2}.\n\nWould a 15-minute call next week make sense? {{booking_link}}`, cta: '' }),
      E(4, 0, `A relevant resource for {{company}}`, 'letter', { eyebrow: '', headline: `Something useful, no strings`, pre: ``, body: `Hi {{first_name}},\n\nNo pitch this time — here is something I think is useful for teams dealing with ${p1}: ${k.magnet.name}.\n\nIf it is helpful, I would be glad to share how others have applied it.`, cta: 'Get the resource', url: '{{site_link}}' }),
      E(5, 0, `Should I close the loop?`, 'minimal', { pre: ``, headline: ``, body: `Hi {{first_name}},\n\nI will assume the timing is not right and stop here. If ${p1} becomes a priority, I am happy to help — {{booking_link}}\n\nBest,\n{{business}}\n\nReply "stop" to opt out.`, cta: '' }),
    ],
  });

  P.push({
    id: 'dunning', cat: 'customer', name: 'Failed payment & renewal', icon: 'dollar', trigger: { type: 'tag_added', value: 'payment-failed' }, goal: 'Recover failed payments before customers churn',
    desc: 'Polite, clear payment-recovery emails for subscriptions and retainers.', audience: 'Tag: payment-failed', steps: [
      E(0, 0, `We could not process your payment`, 'letter', { eyebrow: 'Account notice', headline: `A quick payment update`, pre: `Easy to fix.`, body: `Hi {{first_name}},\n\nYour latest payment did not go through — usually an expired card or a bank block.\n\nYou can update your details with the button below, and everything stays active.`, cta: 'Update payment details', url: '{{site_link}}' }),
      E(3, 0, `Reminder: payment still pending`, 'minimal', { pre: ``, headline: ``, body: `Hi {{first_name}},\n\nJust a reminder that your payment is still pending. To avoid any interruption, please update your details: {{site_link}}\n\nIf you have already sorted this, thank you — ignore this note.`, cta: '' }),
      E(4, 0, `Final notice before pausing your plan`, 'deadline', { eyebrow: 'Final notice', headline: `Your plan will pause soon`, pre: ``, body: `{{first_name}}, we have not been able to take payment. To keep your access, please update your details. If you would like to pause or cancel, just reply and we will take care of it.`, cta: 'Update payment details', url: '{{site_link}}' }),
    ],
  });

  P.push({
    id: 'news', cat: 'news', name: 'Weekly newsletter starter (4 issues)', icon: 'newspaper', trigger: { type: 'manual', value: '' }, goal: 'Stay top of mind with useful, regular content',
    desc: 'Four ready-to-edit issues in the Digest design: one idea, one story, one resource, one invitation. Send weekly.', audience: 'Your whole list', steps: [
      E(0, 0, `This week: ${ucf(d1)} in one idea`, 'digest', { eyebrow: 'Issue #1', headline: `One idea that changes ${p1}`, pre: `5-minute read.`, body: `{{first_name}},\n\nThis week I want to share one idea that has helped ${aud} with ${p1}.\n\n[YOUR IDEA IN 3–4 SHORT PARAGRAPHS]`, details: `Quick win: [A 5-MINUTE ACTION]\nStory: [A CUSTOMER OR YOUR OWN]\nResource: [A TOOL, VIDEO OR ARTICLE]`, cta: 'Read the full idea', url: '{{site_link}}' }),
      E(7, 0, `This week: the mistake I see most`, 'digest', { eyebrow: 'Issue #2', headline: `The mistake that costs ${aud} the most`, pre: `Short and honest.`, body: `{{first_name}},\n\nThe most common mistake I see is [MISTAKE]. Here is why it happens and the simple fix.\n\n[EXPLANATION]`, details: `Fix: [ONE-LINE FIX]\nTry this: [A SMALL EXPERIMENT]\nReply: Tell me yours`, cta: 'See the fix', url: '{{site_link}}' }),
      E(7, 0, `This week: a real result`, 'digest', { eyebrow: 'Issue #3', headline: `How [NAME] got ${d1}`, pre: `A short case study.`, body: `{{first_name}},\n\nThis week, a short story from a customer.\n\n[THE STORY: WHERE THEY STARTED, WHAT THEY CHANGED, WHAT HAPPENED]`, details: `Lesson 1: [LESSON]\nLesson 2: [LESSON]\nYour turn: [QUESTION FOR THE READER]`, cta: 'Read the story', url: '{{site_link}}' }),
      E(7, 0, `This week: an invitation`, 'digest', { eyebrow: 'Issue #4', headline: `If you want help with ${d1}`, pre: `Open door, no pressure.`, body: `{{first_name}},\n\nIf you have been reading and wondering whether we can help, the easiest way to find out is a short call. We will give you an honest answer either way.`, details: `Call: 20–30 minutes\nCost: Free\nOutcome: A clear next step`, cta: 'Book a call' }),
    ],
  });

  return P;
}
