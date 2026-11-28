import { $, $$, on, ic } from '../core/dom.js';
import { db, mutate } from '../core/store.js';
import { esc, mdLite } from '../core/util.js';
import { search } from '../data/kb.js';
import { progress, stepDone } from '../data/roadmap.js';
import { overview } from '../engine/metrics.js';
import { fmt } from '../core/util.js';
import { ai, aiReady, bizContext } from '../core/ai.js';

const SUGGEST = ['What should I do next?', 'How am I doing?', 'How do I get my first customer?', 'Which funnel should I use?', 'Why are my ads not converting?', 'How do I write a good offer?'];
const here = () => (location.hash.replace(/^#\/?/, '').split(/[/?]/)[0] || 'dashboard');
const PAGE_TIP = { dashboard: 'Command Center', roadmap: 'Launch Roadmap', offers: 'Offers', sites: 'Websites', funnels: 'Funnels', forms: 'Forms', vsl: 'VSL Studio', ads: 'Ad Studio', research: 'Research', contacts: 'Contacts', pipeline: 'Pipeline', dialer: 'Dialer', messages: 'Email & SMS', outreach: 'Outreach', analytics: 'Analytics', planner: 'Goal Planner' };

/* deterministic, context-aware answers that work with no AI key */
function local(q) {
  const s = db(), t = q.toLowerCase(), P = progress(s);
  if (/(what|where).*(next|now|start|do)|next step|stuck|lost|what now|what should i/.test(t)) {
    const n = P.next; if (!n) return { text: 'You’ve completed every roadmap step. 🎉 Now it’s about volume and optimisation: increase ad spend on winners, test new angles weekly, and fix your biggest funnel leak in Analytics.', links: [{ l: 'Open Analytics', r: '/analytics' }] };
    return { text: `You’re ${P.pct}% through the roadmap (${P.done}/${P.total}).\n\n**Next step: ${n.title}**\n${n.why}${n.est ? `\n\nTakes about ${n.est}.` : ''}`, links: [{ l: n.cta || 'Do it now', r: n.route }, { l: 'See full roadmap', r: '/roadmap' }] };
  }
  if (/how (am i|are we) doing|my (numbers|metrics|stats|results)|summary|progress|report/.test(t)) {
    const o = overview(30), a = o.ads; const lines = [`**Last 30 days**`, `Leads: ${o.leads} · Customers: ${o.wonN} · Revenue: ${fmt.money(o.revenue)}`, a.spend ? `Ad spend: ${fmt.money(a.spend)} · CPL: ${a.leads ? fmt.money(a.cpl, 2) : '—'} · ROAS: ${a.roas.toFixed(2)}x` : 'No ad spend logged yet.', `Pipeline: ${o.openN} open deals worth ${fmt.money(o.pipeline)}`];
    let tip = !o.leads ? 'No leads yet — the priority is getting traffic to a published page (ads, outreach or content).' : !o.wonN ? 'You have leads but no sales. Speed up follow-up: call within 5 minutes and use the Dialer + Today list.' : 'Keep feeding the machine: double down on the source with the best cost per sale.';
    return { text: lines.join('\n') + '\n\n' + tip, links: [{ l: 'Open Analytics', r: '/analytics' }] };
  }
  if (/\b(hi|hello|hey)\b/.test(t) && t.length < 12) return { text: 'Hey! I’m your launch coach. Ask me anything — what to do next, how to price, which funnel, why ads aren’t working — and I’ll give you a specific answer.', links: [] };
  const hits = search(q, 2);
  if (hits.length) { const a = hits[0]; return { text: `**${a.title}**\n\n${a.body}`, links: [...(a.act ? [{ l: a.act.l, r: a.act.r }] : []), ...hits.slice(1).map(h => ({ l: 'Related: ' + h.title, kb: h.id }))], kb: a.id }; }
  return { text: 'I don’t have a ready-made playbook for that exact question. Try rephrasing with keywords (offer, funnel, ads, price, leads, follow-up, VSL, email, SMS, calls) or browse the Playbooks.' + (aiReady() ? '' : '\n\nTip: add an AI key in Settings → Integrations and I can answer anything, using your business details.'), links: [{ l: 'Browse playbooks', r: '/learn' }, { l: 'Add AI key', r: '/settings/integrations' }] };
}

export function mountCoach(fab) {
  let open = false, busy = false, el = null;
  const msgs = () => db().coach.msgs;
  const push = (m) => mutate(s => { s.coach.msgs.push({ ...m, ts: Date.now() }); if (s.coach.msgs.length > 60) s.coach.msgs.splice(0, s.coach.msgs.length - 60); });
  const bubble = m => `<div class="msg ${m.role === 'user' ? 'u' : 'a'} ${m.role === 'user' ? '' : 'sm'}">${m.role === 'user' ? esc(m.text) : mdLite(m.text).replace(/<p>/g, '<p style="margin:0 0 8px">')}${(m.links || []).map(l => l.r ? `<a class="act" href="#${l.r}" data-close>${esc(l.l)} →</a>` : `<a class="act" href="#" data-kb="${l.kb}">${esc(l.l)} →</a>`).join('<br>')}</div>`;
  const draw = () => {
    if (!el) return; const m = msgs();
    $('.coach-m', el).innerHTML = (m.length ? m.map(bubble).join('') : bubble({ role: 'assistant', text: `Hi${db().brand.name ? '' : ''}! I’m your launch coach. I can see where you are in your build and tell you exactly what to do next.\n\nAsk me anything about offers, funnels, ads, follow-up, pricing or metrics.`, links: [{ l: 'What’s my next step?', kb: '__next' }] })) + (busy ? '<div class="msg a sm"><span class="mut">Thinking…</span></div>' : '');
    $('.sugg', el).style.display = m.length > 2 ? 'none' : 'flex'; const b = $('.coach-m', el); b.scrollTop = b.scrollHeight;
  };
  const ask = async q => {
    q = q.trim(); if (!q || busy) return; push({ role: 'user', text: q }); busy = true; draw();
    const l = local(q);
    try {
      if (aiReady() && !/(what|where).*(next|now)|how am i doing/i.test(q)) {
        const kb = search(q, 2).map(a => `## ${a.title}\n${a.body}`).join('\n\n'), P = progress(db()), hist = msgs().slice(-8, -1).map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text }));
        const sys = `You are FORGE Coach, an expert business-launch and direct-response marketing coach inside a CRM/funnel app. Be specific, practical and concise (under 180 words unless asked for more). Give numbered steps when helpful. Never promise income; be honest about risk. If useful, point to FORGE features by name (Offers, Funnels, Ad Studio, Dialer, Roadmap, Planner).\n\nUSER'S BUSINESS:\n${bizContext()}\nRoadmap: ${P.pct}% complete. Next step: ${P.next?.title || 'done'}. Current screen: ${PAGE_TIP[here()] || here()}.\n\nRELEVANT PLAYBOOK EXCERPTS:\n${kb || '(none)'}`;
        const r = await ai([...hist.filter(h => h.content), { role: 'user', content: q }], { system: sys, max: 700 }); push({ role: 'assistant', text: r, links: l.links }); }
      else push({ role: 'assistant', text: l.text, links: l.links });
    } catch (e) { push({ role: 'assistant', text: l.text + `\n\n_(AI unavailable: ${e.message})_`, links: l.links }); }
    busy = false; draw();
  };
  const toggle = () => {
    open = !open; if (!open) { el?.remove(); el = null; fab.innerHTML = ic('sparkles', 24); return; }
    el = document.createElement('div'); el.className = 'coach'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Coach');
    el.innerHTML = `<div class="coach-h"><span class="step-n" style="background:var(--grad);color:#fff">${ic('sparkles', 16)}</span><div style="flex:1"><b>Launch Coach</b><div class="xs mut">${aiReady() ? 'AI-powered · knows your business' : 'Playbooks · add an AI key for open Q&A'}</div></div><button class="icb" id="cc" title="Clear chat">${ic('trash', 16)}</button><button class="icb" id="cx">${ic('x', 18)}</button></div><div class="coach-m"></div><div class="sugg">${SUGGEST.slice(0, 4).map(q => `<button class="chip" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div><form class="coach-f"><input class="inp" placeholder="Ask anything…" autocomplete="off"><button class="btn pri" type="submit">${ic('send', 16)}</button></form>`;
    document.body.appendChild(el); fab.innerHTML = ic('x', 24); draw();
    $('#cx', el).onclick = toggle; $('#cc', el).onclick = () => { mutate(s => { s.coach.msgs = []; }); draw(); };
    $('form', el).onsubmit = e => { e.preventDefault(); const i = $('input', el); const v = i.value; i.value = ''; ask(v); };
    on(el, 'click', '[data-q]', (e, t) => ask(t.dataset.q));
    on(el, 'click', '[data-close]', () => { if (innerWidth < 700) toggle(); });
    on(el, 'click', '[data-kb]', (e, t) => { e.preventDefault(); if (t.dataset.kb === '__next') return ask('What should I do next?'); const a = search(t.textContent.replace(/^Related:\s*|\s*→$/g, ''), 1)[0]; if (a) { push({ role: 'assistant', text: `**${a.title}**\n\n${a.body}`, links: a.act ? [{ l: a.act.l, r: a.act.r }] : [] }); draw(); } });
    if (innerWidth > 700) $('input', el).focus();
  };
  fab.onclick = toggle; window.openCoach = (q) => { if (!open) toggle(); if (q) ask(q); };
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && open) toggle(); });
}
export default mountCoach;
