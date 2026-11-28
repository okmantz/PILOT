import { newBlock as mk } from '../engine/blocks.js';

/* Page recipes. Each takes the "kit vars" (k) and form ids (f) and returns a list of blocks. */
const nav = (k, cta = '', href = '#form', links = true) => mk('nav', { brand: k.biz, cta, href, links: links ? [{ label: 'How it works', href: '#how' }, { label: 'Results', href: '#proof' }, { label: 'FAQ', href: '#faq' }] : [] });
const foot = k => mk('footer', { disclaimer: k.disclaimer });
const faq = k => mk('faq', { title: 'Questions, answered', items: [
  { q: `Is this right for me if I’m ${k.aud.startsWith('aspiring') ? 'just starting out' : 'new to this'}?`, a: `Yes. ${k.biz} is built so you can follow along step by step, even if you’re starting from zero. If you’re unsure, book a call and we’ll tell you honestly whether it’s a fit.` },
  { q: 'How long until I see results?', a: 'It depends on your starting point and how consistently you apply the process. We’ll give you a realistic timeline — and we never promise specific outcomes.' },
  { q: k.objections[0].replace(/"/g, ''), a: 'That’s a fair concern. Here’s how we handle it: we start with a clear plan, show you exactly what to do, and back it with our guarantee.' },
  { q: 'What if it doesn’t work for me?', a: k.guarantee },
] });
const proof = k => mk('testimonials', { eyebrow: 'RESULTS', title: 'Real people. Real stories.', items: [0, 1, 2].map(i => ({ quote: ['Replace with a real customer quote: describe where they started, what they did, and the specific result.', 'Specifics beat superlatives — include numbers, timeframes and what changed for them.', 'Add a photo and first name + last initial. Never fabricate testimonials.'][i], name: 'Customer Name', role: 'Add role · location' })) });
const why = k => mk('features', { eyebrow: 'WHY IT WORKS', title: `Built for ${k.aud}`, sub: '', cols: '3', items: k.desires.slice(0, 3).map((d, i) => ({ icon: ['target', 'zap', 'shield'][i], title: d[0].toUpperCase() + d.slice(1), text: `${k.mech[0].toUpperCase() + k.mech.slice(1)} designed to get you there with less guesswork.` })), anchor: 'how' });
const how = k => mk('steps', { eyebrow: 'HOW IT WORKS', title: 'A simple 3-step path', items: [{ title: 'Tell us where you are', text: 'Answer a few quick questions so we can tailor the plan to your situation.' }, { title: 'Get your game plan', text: `We map out exactly what to do to ${k.out}.` }, { title: 'Take action with support', text: 'Follow the plan with guidance, feedback and accountability.' }], anchor: 'how' });
const problem = k => mk('text', { title: `Sound familiar?`, text: k.pains.slice(0, 4).map(p => `• ${p[0].toUpperCase() + p.slice(1)}`).join('\n') + `\n\nIt’s not you. Most ${k.aud} struggle because nobody gave them a clear system. That’s exactly what ${k.biz} is.`, align: 'center' });

export const PAGE_TPL = {
  optin: {
    name: 'Lead Magnet Opt-in', cat: 'Funnel', desc: 'Free guide / checklist capture page', form: 'optin',
    build: (k, f) => [nav(k, k.magnetCta, '#form', false), mk('hero', { eyebrow: `FREE FOR ${k.aud.toUpperCase()}`, title: `Get the *${k.magnet.name}*`, sub: k.magnet.desc, cta: 'Send Me the Free Guide', href: '#form', note: 'Instant access · No spam', pad: 'l' }), mk('benefits', { title: 'Inside, you’ll discover', items: k.desires.slice(0, 4).map(d => ({ text: d[0].toUpperCase() + d.slice(1) })) }), mk('form', { title: `Get ${k.magnet.name}`, sub: 'Enter your details and we’ll send it right over.', formId: f.optin, button: 'Send It To Me' }), proof(k), foot(k)],
  },
  vsl: {
    name: 'VSL Page', cat: 'Funnel', desc: 'Video sales letter with application button', form: null,
    build: (k) => [nav(k, '', '@next', false), mk('vsl', { eyebrow: `ATTENTION ${k.aud.toUpperCase()}`, title: k.hook, sub: 'Watch this short video to see exactly how it works.', cta: k.cta, href: '@next', delay: 0, note: 'Limited spots available each month.' }), mk('logos', { title: 'As seen on / trusted by', items: [{ name: 'Your Logo' }, { name: 'Press' }, { name: 'Partner' }, { name: 'Brand' }] }), proof(k), how(k), mk('guarantee', { text: k.guarantee }), faq(k), mk('cta', { title: `Ready to ${k.out.split(' and ')[0]}?`, sub: 'Take the next step — it takes 2 minutes.', cta: k.cta, href: '@next' }), foot(k)],
  },
  apply: {
    name: 'Application Page', cat: 'Funnel', desc: 'Qualifying application form', form: 'apply',
    build: (k, f) => [nav(k, '', '#form', false), mk('hero', { eyebrow: 'APPLICATION', title: `Apply for ${k.offer}`, sub: `We work with a limited number of ${k.aud} at a time. Answer a few questions so we can see if we’re a fit.`, cta: 'Start Application', href: '#form', note: 'Takes about 2 minutes', pad: 'm' }), mk('form', { title: 'Your application', sub: 'Be honest — it helps us help you.', formId: f.apply, button: 'Submit Application', bg: 'alt' }), mk('steps', { title: 'What happens next', items: [{ title: 'We review', text: 'Our team reviews your answers within one business day.' }, { title: 'You book a call', text: 'If it looks like a fit, you’ll pick a time to talk.' }, { title: 'We build your plan', text: 'On the call we map out your path and answer every question.' }] }), foot(k)],
  },
  booking: {
    name: 'Booking Page', cat: 'Funnel', desc: 'Calendar embed with expectations', form: null,
    build: (k) => [nav(k, '', '#', false), mk('hero', { eyebrow: 'YOU’RE ALMOST DONE', title: 'Pick a time for your call', sub: 'Choose a slot below. You’ll get a confirmation email with everything you need.', cta: '', note: '', pad: 'm' }), mk('booking', { title: '', url: k.bookingUrl }), mk('benefits', { title: 'To get the most from your call', items: [{ text: 'Be somewhere quiet where you can talk for 30 minutes' }, { text: 'Think about your #1 goal and biggest obstacle' }, { text: 'Have questions ready — we’ll answer them all' }] }), foot(k)],
  },
  thanks: {
    name: 'Thank You Page', cat: 'Funnel', desc: 'Confirmation + next step', form: null,
    build: (k) => [nav(k, '', '#', false), mk('hero', { eyebrow: 'SUCCESS', title: 'You’re in! Check your inbox.', sub: 'We just sent you an email. If you don’t see it in a few minutes, check your spam or promotions folder.', cta: k.cta, href: '@next', cta2: '', note: '', pad: 'l' }), mk('steps', { title: 'What to do next', items: [{ title: 'Check your email', text: 'Open the message from us and click the link inside.' }, { title: 'Add us to contacts', text: 'So you never miss an update.' }, { title: 'Take the next step', text: 'Book a call or start your plan right away.' }] }), foot(k)],
  },
  sales: {
    name: 'Long-Form Sales Page', cat: 'Funnel', desc: 'Complete direct-response sales letter', form: null,
    build: (k) => [nav(k, k.cta, '#pricing'), mk('hero', { eyebrow: k.offer.toUpperCase(), title: `The simplest way to *${k.out}*`, sub: `${k.biz} gives ${k.aud} ${k.mech}.`, cta: `Get ${k.offer}`, href: '#pricing', note: k.guarantee, pad: 'l' }), problem(k), why(k), how(k), mk('about', { title: `Why ${k.biz}?`, text: 'Tell your story: what you went through, what you discovered, and why this works.' }), proof(k), mk('pricing', { title: `Get ${k.offer}`, sub: '', plans: [{ name: k.offer, price: k.priceTxt, period: k.price ? 'one-time' : '', badge: 'Best value', features: `${k.desires.slice(0, 3).join('\n')}\nTemplates & tools\nSupport`, cta: `Get ${k.offer}`, href: k.checkout || '#', hl: true }] }), mk('guarantee', { text: k.guarantee }), faq(k), mk('cta', { title: `Ready to ${k.out.split(' and ')[0]}?`, cta: `Get ${k.offer}`, href: '#pricing' }), foot(k)],
  },
  webinar: {
    name: 'Webinar Registration', cat: 'Funnel', desc: 'Live/evergreen training signup', form: 'webinar',
    build: (k, f) => [nav(k, 'Save My Seat', '#form', false), mk('hero', { eyebrow: 'FREE LIVE TRAINING', title: `How ${k.aud} can *${k.out}*`, sub: `A free 45-minute training on ${k.mech}.`, cta: 'Save My Seat', href: '#form', note: 'Seats are limited', pad: 'l' }), mk('countdown', { title: 'Next session starts in', mode: 'evergreen', minutes: 90 }), mk('benefits', { title: 'In this training you’ll learn', items: k.desires.slice(0, 4).map(d => ({ text: `How to get ${d}` })) }), mk('form', { title: 'Reserve your free seat', formId: f.webinar, button: 'Save My Seat' }), mk('about', { title: 'Your host' }), foot(k)],
  },
  quote: {
    name: 'Local Quote Page', cat: 'Funnel', desc: 'Free estimate lead page for service businesses', form: 'quote',
    build: (k, f) => [nav(k, 'Free Quote', '#form', false), mk('hero', { eyebrow: 'LOCAL & TRUSTED', title: `Get a *free, fixed-price quote* today`, sub: `Fast, honest estimates for ${k.aud}. Most quotes sent within 24 hours.`, cta: 'Get My Free Quote', href: '#form', layout: 'center', pad: 'l' }), mk('stats', {}), why(k), mk('form', { title: 'Request your free quote', formId: f.quote, button: 'Get My Quote' }), proof(k), mk('guarantee', { text: k.guarantee }), foot(k)],
  },
  home: {
    name: 'Business Website (Home)', cat: 'Website', desc: 'Complete one-page business website', form: 'optin',
    build: (k, f) => [nav(k, k.cta, '#form'), mk('hero', { eyebrow: k.biz.toUpperCase(), title: `Helping ${k.aud} *${k.out}*`, sub: k.mech[0].toUpperCase() + k.mech.slice(1) + ' — explained simply, delivered with care.', cta: k.cta, href: '#form', cta2: 'See how it works', href2: '#how', layout: 'split', pad: 'l' }), mk('logos', { title: 'Featured / trusted by', items: [{ name: 'Press' }, { name: 'Partner' }, { name: 'Brand' }, { name: 'Media' }] }), why(k), how(k), mk('about', { title: `About ${k.biz}` }), proof(k), faq(k), mk('form', { title: k.magnet.name, sub: k.magnet.desc, formId: f.optin, button: 'Send It To Me' }), foot(k)],
  },
};

export const FUNNEL_TPL = [
  { id: 'vsl-call', name: 'VSL → Application → Book a Call', icon: 'video', best: 'High-ticket coaching, trading education, agencies', desc: 'Watch a video, apply, get qualified, book a call. The classic high-ticket funnel.', steps: [{ name: 'VSL page', tpl: 'vsl' }, { name: 'Application', tpl: 'apply' }, { name: 'Book a call', tpl: 'booking' }, { name: 'Thank you', tpl: 'thanks' }] },
  { id: 'leadmagnet', name: 'Lead Magnet → Thank You', icon: 'target', best: 'Building an email/SMS list fast', desc: 'Free guide in exchange for an email, followed by a next-step offer.', steps: [{ name: 'Opt-in page', tpl: 'optin' }, { name: 'Thank you + next step', tpl: 'thanks' }] },
  { id: 'webinar', name: 'Webinar → Thank You → Offer', icon: 'mic', best: 'Courses, coaching, software', desc: 'Free training registration, confirmation, then a sales page.', steps: [{ name: 'Registration', tpl: 'webinar' }, { name: 'Confirmation', tpl: 'thanks' }, { name: 'Offer page', tpl: 'sales' }] },
  { id: 'sales-letter', name: 'Sales Page → Thank You', icon: 'dollar', best: 'Low- and mid-ticket digital products', desc: 'Direct sales page with checkout link and confirmation.', steps: [{ name: 'Sales page', tpl: 'sales' }, { name: 'Thank you', tpl: 'thanks' }] },
  { id: 'local', name: 'Local Quote Funnel', icon: 'pin', best: 'Home services, clinics, local businesses', desc: 'One page, one form, fast follow-up. Built for ads + calls.', steps: [{ name: 'Quote page', tpl: 'quote' }, { name: 'Thank you', tpl: 'thanks' }] },
];
