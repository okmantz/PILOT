import { db } from '../core/store.js';
import { newBlock } from './blocks.js';
import './blocks2.js';
import { snapshot } from './seofix.js';

const TRUST = ['testimonials', 'wall', 'carousel', 'proofbar', 'logos', 'casestudy', 'videowall'];
const CONVERT = ['form', 'heroform', 'booking', 'bookingembed', 'pricing', 'offerstack', 'magnet', 'newsletter', 'product'];
const has = (p, ...t) => (p.blocks || []).some(b => t.includes(b.type));
const heroIdx = p => Math.max(0, (p.blocks || []).findIndex(b => ['hero', 'heroform', 'vsl'].includes(b.type)));
const words = s => String(s || '').replace(/\*/g, '').trim().split(/\s+/).filter(Boolean).length;
const textOf = p => JSON.stringify(p.blocks || []);
export const isFunnelPage = id => db().funnels.some(f => f.steps.some(s => s.pageId === id));
/* Each check says what is wrong in plain words and, when possible, carries a one-click fix.
   Inserted blocks use [bracketed] placeholders on purpose: nothing fake is ever published as if it were real. */
export function audit(page) {
  const fn = isFunnelPage(page.id), L = page.blocks || [], hero = L.find(b => ['hero', 'heroform'].includes(b.type)), out = [];
  const add = (id, label, ok, weight, why, fix = null) => out.push({ id, label, ok, weight, why, fix });
  add('cta', 'A clear way to take action', has(page, ...CONVERT) || L.some(b => b.type === 'cta'), 20, 'Every page needs one obvious next step: a form, a booking calendar or a buy button.', { kind: 'insert', type: 'form', at: 'end', note: 'Added a form near the bottom.' });
  if (hero) add('hero', 'Headline is short and clear (under 14 words)', words(hero.p.title) <= 14, 10, `Your headline has ${words(hero.p.title)} words. Short headlines are read; long ones are skipped.`);
  if (hero) add('fold', 'Button visible without scrolling', !!hero.p.cta || hero.type === 'heroform', 10, 'A visitor should see the main button on the first screen of a phone.', { kind: 'set', block: hero.id, props: { cta: 'Get Started', href: '#form' }, note: 'Added a hero button.' });
  add('trust', 'Proof near the top (reviews, results, logos)', L.slice(0, 5).some(b => TRUST.includes(b.type)), 12, 'People trust other customers more than you. Put proof right after the headline.', { kind: 'insert', type: 'proofbar', at: 'afterHero', props: { rating: '', count: '[your number]', label: '[customers, clients or results]', items: '[Add a real review or press mention]' }, note: 'Added a proof bar. Fill in your real numbers.' });
  const money = has(page, 'pricing', 'offerstack', 'product');
  if (money) add('guar', 'Risk reversal (guarantee)', has(page, 'guarantee'), 8, 'A guarantee removes the fear of buying.', { kind: 'insert', type: 'guarantee', at: 'afterPricing', props: { title: '[Your guarantee, e.g. 30-day money-back]' }, note: 'Added a guarantee block. Edit the promise to match yours.' });
  add('faq', 'Answers to common objections', has(page, 'faq', 'objections'), 8, 'Unanswered questions stop sales. Add a short FAQ.', { kind: 'insert', type: 'faq', at: 'beforeFooter', note: 'Added an FAQ. Replace the sample questions with real ones.' });
  add('stick', 'Sticky button for phone visitors', has(page, 'stickycta'), 8, 'Most visitors are on phones. A button that follows them lifts conversions.', { kind: 'insert', type: 'stickycta', at: 'end', props: { label: 'Get started', href: '#form' }, note: 'Added a sticky mobile button.' });
  if (fn) add('focus', 'No navigation menu (keeps focus on one action)', !has(page, 'nav'), 8, 'Funnel pages convert better when there is nowhere else to click.', { kind: 'remove', type: 'nav', note: 'Removed the menu.' });
  const forms = L.filter(b => ['form', 'heroform', 'magnet', 'newsletter'].includes(b.type)).map(b => db().forms.find(f => f.id === b.p.formId) || db().forms[0]).filter(Boolean), long = forms.find(f => f.fields.length > 4);
  if (forms.length) add('fields', 'Short form (4 fields or fewer)', !long, 8, long ? `"${long.name}" has ${long.fields.length} fields. Each extra field loses people.` : '');
  const ph = (textOf(page).match(/\[[^\]"]{3,60}\]/g) || []).length; add('ph', 'No unfinished [placeholders]', ph === 0, 12, `${ph} bracketed placeholder${ph === 1 ? '' : 's'} still on the page. Replace them with your real information before you publish.`);
  if (L.some(b => ['form', 'heroform', 'magnet'].includes(b.type)) && !fn && !has(page, 'exitpopup')) add('exit', 'Second chance for leaving visitors', false, 4, 'An exit offer captures some people who would otherwise be lost.', { kind: 'insert', type: 'exitpopup', at: 'end', note: 'Added an exit offer.' });
  const heavy = L.filter(b => ['vsl', 'videowall', 'embed', 'map'].includes(b.type)).length; add('speed', 'Light page (few heavy embeds)', heavy <= 2, 4, `${heavy} video or embed blocks slow phones down. Keep two at most.`);
  const total = out.reduce((a, c) => a + c.weight, 0), got = out.filter(c => c.ok).reduce((a, c) => a + c.weight, 0);
  return { score: Math.round(got / Math.max(1, total) * 100), checks: out, fn };
}
export function apply(page, fix) {
  const L = page.blocks ||= []; let n = 0;
  if (fix.kind === 'set') { const b = L.find(x => x.id === fix.block); if (b) Object.assign(b.p, fix.props); return fix.note; }
  if (fix.kind === 'remove') { page.blocks = L.filter(b => b.type !== fix.type); return fix.note; }
  const nb = newBlock(fix.type, fix.props || {}); const foot = L.findIndex(b => b.type === 'footer');
  if (fix.at === 'afterHero') L.splice(heroIdx(page) + 1, 0, nb); else if (fix.at === 'afterPricing') { const i = L.findIndex(b => ['pricing', 'offerstack', 'product'].includes(b.type)); L.splice(i < 0 ? L.length : i + 1, 0, nb); } else if (fix.at === 'beforeFooter' || fix.at === 'end') L.splice(foot < 0 ? L.length : foot, 0, nb);
  return fix.note;
}
export { snapshot };
