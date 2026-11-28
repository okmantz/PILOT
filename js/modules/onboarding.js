import { $, $$, html, on, ic, logoMark } from '../core/dom.js';
import { db, mutate, flush } from '../core/store.js';
import { esc, toast, confetti } from '../core/ui.js';
import { NICHES } from '../data/niches.js';
import { generateLaunchKit } from '../data/kit.js';

const PALETTES = [['#7c5cff', '#22d3ee'], ['#2563eb', '#38bdf8'], ['#10b981', '#84cc16'], ['#f43f5e', '#f59e0b'], ['#6366f1', '#ec4899'], ['#0f172a', '#f59e0b'], ['#14b8a6', '#6366f1'], ['#ea580c', '#facc15']];
export default function onboarding({ go, name = '' }) {
  let step = 0; const D = { niche: 'custom', name: /^(main|new) command center$/i.test(name) ? '' : name, idea: '', audience: '', outcome: '', price: '', goal: 10000, palette: 0, font: 'Inter', tone: 'Confident', kit: true };
  const wrap = html('<div class="mdl-back" style="z-index:90;background:var(--bg);align-items:flex-start;overflow:auto"></div>'); document.body.appendChild(wrap);
  const N = () => NICHES[D.niche];
  const draw = () => {
    const dots = [0, 1, 2, 3].map(i => `<i style="flex:1;height:4px;border-radius:4px;background:${i <= step ? 'var(--brand)' : 'var(--line)'}"></i>`).join('');
    let body = '';
    if (step === 0) body = `<h1 class="ob-h">What are you building?</h1><p class="mut mb16">Pick the closest match — PILOT tailors your copy, forms, funnel and ads to it. You can change everything later.</p><div class="grid gauto-s">${Object.entries(NICHES).map(([k, n]) => `<button class="card pad hov tc ob-n ${D.niche === k ? 'sel' : ''}" data-n="${k}" style="${D.niche === k ? 'border-color:var(--brand);background:rgba(124,92,255,.12)' : ''}"><div style="color:var(--brand2);display:grid;place-items:center">${ic(n.icon, 28)}</div><div class="b mt8">${n.label}</div></button>`).join('')}</div>`;
    if (step === 1) body = `<h1 class="ob-h">Tell us about it</h1><p class="mut mb16">A few sentences is plenty. This feeds every page, ad and email PILOT writes for you.</p><div class="frm">
      <label class="fld"><span>Business / brand name</span><input class="inp" data-k="name" value="${esc(D.name)}" placeholder="e.g. Apex Trading Lab"></label>
      <label class="fld"><span>Your idea in one or two sentences</span><textarea class="inp" data-k="idea" rows="3" placeholder="What do you sell and how does it help?">${esc(D.idea)}</textarea></label>
      <div class="frm c2"><label class="fld"><span>Who is it for?</span><input class="inp" data-k="audience" value="${esc(D.audience)}" placeholder="${esc(N().aud)}"></label>
      <label class="fld"><span>What result do they get?</span><input class="inp" data-k="outcome" value="${esc(D.outcome)}" placeholder="${esc(N().out)}"></label></div>
      <div class="frm c2"><label class="fld"><span>Price of your main offer ($)</span><input class="inp" data-k="price" type="number" value="${esc(D.price)}" placeholder="${N().price}"></label>
      <label class="fld"><span>Monthly revenue goal ($)</span><input class="inp" data-k="goal" type="number" value="${esc(D.goal)}"></label></div></div>`;
    if (step === 2) body = `<h1 class="ob-h">Pick a look</h1><p class="mut mb16">Choose brand colors and tone. You can upload your logo and fine-tune later in Brand Kit.</p><div class="row wrap" style="gap:12px">${PALETTES.map((p, i) => `<button class="pal-s" data-p="${i}" style="width:84px;height:56px;border-radius:14px;border:2px solid ${D.palette === i ? 'var(--txt)' : 'var(--line)'};background:linear-gradient(135deg,${p[0]},${p[1]});cursor:pointer"></button>`).join('')}</div>
      <div class="frm c2 mt16"><label class="fld"><span>Font</span><select class="inp" data-k="font">${['Inter', 'Poppins', 'DM Sans', 'Space Grotesk', 'Montserrat', 'Playfair Display'].map(f => `<option ${D.font === f ? 'selected' : ''}>${f}</option>`).join('')}</select></label>
      <label class="fld"><span>Tone of voice</span><select class="inp" data-k="tone">${['Confident', 'Friendly', 'Premium', 'Bold', 'Educational', 'Playful'].map(f => `<option ${D.tone === f ? 'selected' : ''}>${f}</option>`).join('')}</select></label></div>`;
    if (step === 3) body = `<h1 class="ob-h">Build my launch kit</h1><p class="mut mb16">One click creates a complete starting point you can edit — so you’re never staring at a blank page.</p>
      <div class="card pad"><div class="col" style="gap:12px">${[['dollar', 'Core offer with value stack, guarantee & scoring'], ['funnel', 'A full funnel (pages written for your niche) + website home page'], ['form', 'Lead-capture & qualifying application forms'], ['video', '8-part VSL script with teleprompter'], ['mail', 'Email + SMS follow-up sequences and 6 email templates'], ['megaphone', '5 ad creatives with different angles + a campaign plan'], ['repeat', 'Speed-to-lead automations & a call script'], ['flag', 'Your roadmap — pre-checked as you complete steps']].map(([i, t]) => `<div class="row"><span style="color:var(--ok)">${ic('check', 18)}</span><span>${t}</span></div>`).join('')}</div></div>
      <label class="row mt16"><span class="switch"><input type="checkbox" data-k="kit" ${D.kit ? 'checked' : ''}><i></i></span><span>Generate everything now <span class="mut">(recommended)</span></span></label>`;
    wrap.innerHTML = `<div style="max-width:880px;width:100%;margin:0 auto;padding:28px 20px 40px"><div class="logo-big" style="margin-bottom:18px">${logoMark(26)}<span>PILOT</span></div><div class="row mb16" style="gap:6px">${dots}</div>${body}<div class="row mt24"><button class="btn ghost" id="bk" ${step ? '' : 'disabled'}>${ic('arrowL', 16)} Back</button><div class="sp"></div><button class="btn ghost" id="skip">Skip setup</button><button class="btn pri lg" id="nx">${step === 3 ? 'Build my business ' + ic('rocket', 16) : 'Continue ' + ic('arrowR', 16)}</button></div></div>`;
    $$('[data-k]', wrap).forEach(el => { el.oninput = el.onchange = () => { D[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value; }; });
    on(wrap, 'click', '[data-n]', (e, t) => { D.niche = t.dataset.n; draw(); }); on(wrap, 'click', '[data-p]', (e, t) => { D.palette = +t.dataset.p; draw(); });
    $('#bk').onclick = () => { step--; draw(); }; $('#skip').onclick = () => finish(false);
    $('#nx').onclick = () => { if (step === 1 && !D.name.trim()) { toast('Give your business a name to continue', 'err'); return; } step < 3 ? (step++, draw()) : finish(D.kit); };
  };
  async function finish(kit) {
    const n = N(), pal = PALETTES[D.palette];
    mutate(s => {
      s.profile = { ...s.profile, onboarded: true, niche: D.niche, idea: D.idea, audience: D.audience || (kit ? n.aud : ''), outcome: D.outcome || (kit ? n.out : ''), price: +D.price || n.price, goal: +D.goal || 10000 };
      s.brand = { ...s.brand, name: D.name || s.brand.name, color: pal[0], accent: pal[1], font: D.font, tone: D.tone };
    });
    if (kit) { wrap.innerHTML = `<div class="empty" style="min-height:100vh;justify-content:center"><div class="eic">${ic('sparkles', 28)}</div><h3>Building your launch kit…</h3><p>Writing copy, creating pages and wiring everything together.</p></div>`; await new Promise(r => setTimeout(r, 900)); try { generateLaunchKit(); } catch (e) { console.error(e); } confetti(); }
    flush(); wrap.remove(); toast(kit ? 'Your launch kit is ready' : 'Workspace ready'); go(kit ? '/roadmap' : '/dashboard');
  }
  draw();
}
