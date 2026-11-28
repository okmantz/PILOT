import { $, $$, on, ic } from '../core/dom.js';
import { db, mutate } from '../core/store.js';
import { pageHead, esc, toast, fld, inp, txa, sel, pickFile, help } from '../core/ui.js';
import { resizeImage, isDark } from '../core/util.js';
import { NICHES, NICHE_LIST } from '../data/niches.js';
import { FONTS, fontLink } from '../engine/render.js';
import { ai, aiReady, COPY_SYS } from '../core/ai.js';

const PAL = [['#7c5cff', '#22d3ee'], ['#2563eb', '#38bdf8'], ['#10b981', '#84cc16'], ['#f43f5e', '#f59e0b'], ['#6366f1', '#ec4899'], ['#0f172a', '#f59e0b'], ['#14b8a6', '#6366f1'], ['#ea580c', '#facc15'], ['#111827', '#e5e7eb'], ['#be123c', '#fb7185']];
const TONES = ['Confident', 'Friendly', 'Premium', 'Bold', 'Educational', 'Playful', 'Authoritative', 'Empathetic'];
export default function view(root) {
  const draw = () => {
    const s = db(), p = s.profile, b = s.brand, on_ = isDark(b.color);
    root.innerHTML = pageHead('Brand & Strategy', 'The foundation for every page, ad and email. Fill this in once — FORGE reuses it everywhere.') + `
    <div class="grid g2"><div class="col">
    <div class="card pad"><h3 class="mb16">1 · Business strategy</h3><div class="frm" id="strat">
      ${fld('Business type', sel('niche', NICHE_LIST, p.niche))}
      ${fld('Your idea in one or two sentences', txa('idea', p.idea, 3, 'placeholder="What do you sell and how does it help people?"'))}
      <div class="frm c2">${fld('Who is it for?', inp('audience', p.audience, `placeholder="${esc(NICHES[p.niche]?.aud || '')}"`))}${fld('Result they get', inp('outcome', p.outcome, `placeholder="${esc(NICHES[p.niche]?.out || '')}"`))}</div>
      <div class="frm c2">${fld('Main offer price ($)', inp('price', p.price, 'type="number"'))}${fld('Monthly revenue goal ($)', inp('goal', p.goal, 'type="number"'))}</div>
    </div></div>
    <div class="card pad"><h3 class="mb16">2 · Brand identity</h3><div class="frm" id="brand">
      <div class="frm c2">${fld('Brand name', inp('name', b.name))}${fld('Tagline', inp('tagline', b.tagline, 'placeholder="One line that says what you do"'))}</div>
      <div class="fld"><span>Logo</span><div class="row"><div id="logoBox" style="width:84px;height:84px;border-radius:16px;border:1px dashed var(--line2);display:grid;place-items:center;background:var(--bg2);overflow:hidden">${b.logo ? `<img src="${esc(b.logo)}" style="max-width:100%;max-height:100%">` : ic('image', 24, 'mut')}</div><button class="btn sm" id="upLogo">${ic('upload', 15)} Upload</button>${b.logo ? '<button class="btn sm ghost" id="rmLogo">Remove</button>' : ''}</div><small>PNG, SVG or JPG. Transparent backgrounds look best.</small></div>
      <div class="fld"><span>Colors</span><div class="row wrap gap6">${PAL.map((c, i) => `<button class="pal-s" data-pal="${i}" style="width:54px;height:38px;border-radius:11px;border:2px solid ${b.color === c[0] && b.accent === c[1] ? 'var(--txt)' : 'var(--line)'};background:linear-gradient(135deg,${c[0]},${c[1]});cursor:pointer"></button>`).join('')}</div>
        <div class="frm c2 mt8"><label class="fld"><span>Primary</span><input class="inp" type="color" name="color" value="${b.color}"></label><label class="fld"><span>Accent</span><input class="inp" type="color" name="accent" value="${b.accent}"></label></div></div>
      <div class="frm c2">${fld('Font', sel('font', Object.keys(FONTS), b.font))}${fld('Tone of voice', sel('tone', TONES, b.tone))}</div>
      ${fld('Mission / positioning statement', txa('mission', b.mission, 3, 'placeholder="We help [who] achieve [result] through [method]."'))}
      <div class="row wrap"><button class="btn sm" id="genMission">${ic('wand', 15)} Write it for me</button>${aiReady() ? `<button class="btn sm" id="aiMission">${ic('sparkles', 15)} Improve with AI</button>` : ''}</div>
    </div></div></div>
    <div class="col"><div class="card pad" style="position:sticky;top:76px"><h3 class="mb16">Live preview</h3>${fontLink(b.font)}<div id="prev" style="border-radius:16px;overflow:hidden;border:1px solid var(--line);background:#fff;color:#0f172a;font-family:'${b.font}',system-ui,sans-serif">
      <div style="display:flex;align-items:center;gap:10px;padding:14px 18px;border-bottom:1px solid #e5e9f2">${b.logo ? `<img src="${esc(b.logo)}" style="height:26px">` : ''}<b>${esc(b.name || 'Your Brand')}</b><span style="margin-left:auto;background:${b.color};color:${on_ ? '#fff' : '#0b0d12'};padding:7px 14px;border-radius:10px;font-weight:700;font-size:13px">Get started</span></div>
      <div style="padding:40px 22px;text-align:center"><div style="font-size:11px;letter-spacing:.14em;font-weight:700;color:${b.color}">${esc((p.audience || 'YOUR AUDIENCE').toUpperCase())}</div><div style="font-size:28px;font-weight:800;line-height:1.1;margin:10px 0">${esc(b.tagline || 'Your headline goes here')}</div><div style="color:#5b6578;margin-bottom:18px">${esc(b.mission || 'Your mission statement appears here.')}</div><span style="display:inline-block;background:linear-gradient(135deg,${b.color},${b.accent});color:#fff;padding:12px 24px;border-radius:12px;font-weight:700">Book a free call</span></div>
      <div style="height:10px;background:linear-gradient(90deg,${b.color},${b.accent})"></div></div>
      <div class="row mt16 wrap gap6">${TONES.map(t => `<span class="chip ${b.tone === t ? 'on' : ''}" data-tone="${t}">${t}</span>`).join('')}</div>
      <div class="hr"></div><h4 class="mb8">Brand name ideas</h4><div class="row"><input class="inp" id="ideaKw" placeholder="Keyword (e.g. trade, apex, summit)"><button class="btn sm" id="ideaGo">Generate</button></div><div class="row wrap gap6 mt8" id="ideas"></div></div></div></div>`;
  };
  draw();
  const save = (scope, e) => { const el = e.target; if (!el.name) return; mutate(s => { const t = scope === 'strat' ? s.profile : s.brand; t[el.name] = el.type === 'number' ? +el.value : el.value; }); if (scope === 'brand' && ['color', 'accent', 'font', 'tone', 'name', 'tagline', 'mission'].includes(el.name)) { clearTimeout(save.t); save.t = setTimeout(() => { const y = scrollY; draw(); scrollTo(0, y); const f = $(`[name=${el.name}]`, root); if (f && f.type !== 'color') { f.focus(); try { f.setSelectionRange(f.value.length, f.value.length); } catch { } } }, el.type === 'color' ? 120 : 600); } };
  on(root, 'input', '#strat [name]', e => save('strat', e)); on(root, 'change', '#strat [name=niche]', () => draw());
  on(root, 'input', '#brand [name]', e => save('brand', e));
  on(root, 'click', '[data-pal]', (e, t) => { const c = PAL[+t.dataset.pal]; mutate(s => { s.brand.color = c[0]; s.brand.accent = c[1]; }); draw(); });
  on(root, 'click', '[data-tone]', (e, t) => { mutate(s => { s.brand.tone = t.dataset.tone; }); draw(); });
  on(root, 'click', '#upLogo', async () => { const f = await pickFile('image/*'); if (!f) return; const url = await resizeImage(f, 500); mutate(s => { s.brand.logo = url; }); draw(); toast('Logo saved'); });
  on(root, 'click', '#rmLogo', () => { mutate(s => { s.brand.logo = ''; }); draw(); });
  on(root, 'click', '#genMission', () => { const s = db(), n = NICHES[s.profile.niche] || NICHES.custom; mutate(st => { st.brand.mission = `We help ${s.profile.audience || n.aud} ${s.profile.outcome || n.out} through ${n.mech}.`; if (!st.brand.tagline) st.brand.tagline = `Helping ${s.profile.audience || n.aud} ${s.profile.outcome || n.out}`; }); draw(); });
  on(root, 'click', '#aiMission', async (e, t) => { t.disabled = true; try { const r = await ai('Rewrite this into one tight positioning statement (max 30 words) and a tagline under 9 words. Format: Mission: ...\nTagline: ...\n\nCurrent: ' + db().brand.mission, { system: COPY_SYS() }); const m = r.match(/Mission:\s*(.+)/i), tg = r.match(/Tagline:\s*(.+)/i); mutate(s => { if (m) s.brand.mission = m[1].trim(); if (tg) s.brand.tagline = tg[1].trim(); }); draw(); } catch (x) { toast(x.message, 'err'); t.disabled = false; } });
  on(root, 'click', '#ideaGo', () => { const kw = ($('#ideaKw').value || db().profile.niche || 'apex').trim(), cap = x => x[0].toUpperCase() + x.slice(1), pre = ['Apex', 'Nova', 'Vertex', 'Summit', 'Pulse', 'Ember', 'Atlas', 'Northstar', 'Prime', 'Zenith'], suf = ['Lab', 'Labs', 'Collective', 'Academy', 'Method', 'Co', 'Group', 'Works', 'HQ', 'Studio']; const out = new Set(); while (out.size < 10) { const r = Math.random(); out.add(r < .4 ? `${pre[Math.floor(Math.random() * 10)]} ${cap(kw)}` : r < .7 ? `${cap(kw)} ${suf[Math.floor(Math.random() * 10)]}` : `${pre[Math.floor(Math.random() * 10)]} ${suf[Math.floor(Math.random() * 10)]}`); } $('#ideas').innerHTML = [...out].map(n => `<button class="chip" data-nm="${esc(n)}">${esc(n)}</button>`).join(''); });
  on(root, 'click', '[data-nm]', (e, t) => { mutate(s => { s.brand.name = t.dataset.nm; }); draw(); toast('Brand name set'); });
}
