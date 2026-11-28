import { $, $$, on, ic } from '../core/dom.js';
import { db, mutate } from '../core/store.js';
import { esc, toast, sel, badge, confirmBox } from '../core/ui.js';
import { uid, copy } from '../core/util.js';
import { PERSONA_PRESETS, AUDIENCE_PRESETS, BUSINESS_TYPES, audienceText } from '../data/audiences.js';

/* Persona + ad-audience presets, chosen by business type. Lives at the top of Research → Audience & personas. */
let biz = '', view = 'personas';
const chips = (arr, cls = '') => arr.map(x => `<span class="aud-chip ${cls}">${esc(x)}</span>`).join('');
const lines = t => String(t || '').split('\n').filter(Boolean);

export function presetsHtml() {
  const s = db(); if (!biz) biz = PERSONA_PRESETS[s.profile.niche] ? s.profile.niche : 'custom';
  const per = PERSONA_PRESETS[biz] || [], aud = AUDIENCE_PRESETS[biz] || [], havePe = new Set((s.personas || []).map(p => p.name)), haveAu = new Set((s.audiences || []).map(a => a.name));
  const label = BUSINESS_TYPES.find(b => b[0] === biz)?.[1] || '';
  const body = view === 'personas'
    ? `<div class="aud-grid">${per.map((p, i) => `<div class="aud-card"><div class="row jb" style="gap:8px"><b>${esc(p.name)}</b>${havePe.has(p.name) ? `<span class="aud-done">${ic('check', 13)} Added</span>` : `<button class="btn sm pri" data-addpe="${i}">${ic('plus', 13)} Add</button>`}</div><p class="xs mut mt8">${esc(p.who)}</p>
        <div class="aud-sec"><span class="badge bad">Pains</span><ul>${lines(p.pains).slice(0, 3).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div class="aud-sec"><span class="badge ok">Wants</span><ul>${lines(p.desires).slice(0, 3).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>
        <p class="xs mt8"><b>Hangs out:</b> <span class="mut">${esc(p.where)}</span></p></div>`).join('')}</div>`
    : `<div class="aud-grid">${aud.map((a, i) => `<div class="aud-card"><div class="row jb" style="gap:8px"><b>${esc(a.name)}</b>${haveAu.has(a.name) ? `<span class="aud-done">${ic('check', 13)} Saved</span>` : `<button class="btn sm pri" data-addau="${i}">${ic('plus', 13)} Save</button>`}</div><p class="xs mut mt8">${esc(a.desc)}</p>
        <dl class="aud-dl"><dt>Age</dt><dd>${esc(a.age)} · ${esc(a.gender)}</dd><dt>Where</dt><dd>${esc(a.locations)}</dd>${a.interests.length ? `<dt>Interests</dt><dd>${chips(a.interests)}</dd>` : ''}${a.keywords.length ? `<dt>Search intent</dt><dd>${chips(a.keywords, 'k')}</dd>` : ''}${a.lookalike ? `<dt>Lookalike / custom</dt><dd>${esc(a.lookalike)}</dd>` : ''}${a.exclude.length ? `<dt>Exclude</dt><dd>${chips(a.exclude, 'x')}</dd>` : ''}</dl>${a.tip ? `<p class="aud-tip">${ic('sparkles', 13)} ${esc(a.tip)}</p>` : ''}<button class="btn sm ghost mt8" data-cpau="${i}">${ic('copy', 13)} Copy targeting</button></div>`).join('')}</div>`;
  const saved = (s.audiences || []).length ? `<div class="mt16"><div class="up mb8">Your saved audiences (${s.audiences.length})</div><div class="aud-saved">${s.audiences.map(a => `<div class="aud-sv"><div style="min-width:0"><b class="sm ell">${esc(a.name)}</b><div class="xs mut ell">${esc(a.age)} · ${esc((a.interests || []).slice(0, 3).join(', ') || (a.keywords || []).slice(0, 3).join(', ') || a.lookalike || '')}</div></div><span class="row" style="gap:0"><button class="icb" data-cpsv="${a.id}" title="Copy">${ic('copy', 14)}</button><button class="icb" data-dlsv="${a.id}" title="Remove">${ic('trash', 14)}</button></span></div>`).join('')}</div></div>` : '';
  return `<div class="card pad aud-hero mb16"><div class="row jb wrap" style="gap:14px"><div style="max-width:560px"><h3>Presets for your business</h3><p class="sm mut mt8">Pick your business type and add ready-made customer personas and ad audiences. Edit them to match the people who actually buy.</p></div><label class="fld" style="min-width:250px;margin:0"><span>Business type</span>${sel('biz', BUSINESS_TYPES, biz)}</label></div>
    <div class="row jb wrap mt16" style="gap:10px"><div class="seg"><button data-av="personas" class="${view === 'personas' ? 'on' : ''}">Customer personas (${per.length})</button><button data-av="audiences" class="${view === 'audiences' ? 'on' : ''}">Ad audiences (${aud.length})</button></div>${view === 'personas' ? `<button class="btn sm" id="addallpe">${ic('plus', 14)} Add all ${per.length}</button>` : `<button class="btn sm" id="addallau">${ic('plus', 14)} Save all ${aud.length}</button>`}</div>
    <div class="mt16">${body}</div>${view === 'audiences' ? saved : ''}<p class="xs mut mt16">Presets for <b>${esc(label)}</b>. They are starting points, not guarantees. Test two or three and keep what gets cheap leads.</p></div>`;
}

export function bindPresets(root, refresh) {
  on(root, 'change', '[name=biz]', (e, t) => { biz = t.value; refresh(); });
  on(root, 'click', '[data-av]', (e, t) => { view = t.dataset.av; refresh(); });
  const addPe = p => mutate(s => { if (!s.personas.some(x => x.name === p.name)) s.personas.push({ id: uid('pe'), ...p, created: Date.now() }); });
  const addAu = a => mutate(s => { s.audiences = s.audiences || []; if (!s.audiences.some(x => x.name === a.name)) s.audiences.push({ id: uid('au'), ...a, created: Date.now() }); });
  on(root, 'click', '[data-addpe]', (e, t) => { addPe(PERSONA_PRESETS[biz][+t.dataset.addpe]); toast('Persona added'); refresh(); });
  on(root, 'click', '[data-addau]', (e, t) => { addAu(AUDIENCE_PRESETS[biz][+t.dataset.addau]); toast('Audience saved'); refresh(); });
  const a1 = $('#addallpe', root); if (a1) a1.onclick = () => { PERSONA_PRESETS[biz].forEach(addPe); toast('Personas added'); refresh(); };
  const a2 = $('#addallau', root); if (a2) a2.onclick = () => { AUDIENCE_PRESETS[biz].forEach(addAu); toast('Audiences saved'); refresh(); };
  on(root, 'click', '[data-cpau]', async (e, t) => { await copy(audienceText(AUDIENCE_PRESETS[biz][+t.dataset.cpau])); toast('Targeting copied. Paste it into your ad platform or campaign notes.'); });
  on(root, 'click', '[data-cpsv]', async (e, t) => { const a = db().audiences.find(x => x.id === t.dataset.cpsv); if (a) { await copy(audienceText(a)); toast('Copied'); } });
  on(root, 'click', '[data-dlsv]', async (e, t) => { if (!(await confirmBox('Remove this saved audience?', { yes: 'Remove' }))) return; mutate(s => { s.audiences = s.audiences.filter(x => x.id !== t.dataset.dlsv); }); refresh(); });
}

/* options for the campaign planner: saved audiences first, then presets for the business type */
export function audienceOptions() {
  const s = db(), niche = PERSONA_PRESETS[s.profile.niche] ? s.profile.niche : 'custom';
  return [['', 'Choose a preset (optional)'], ...(s.audiences || []).map(a => ['s:' + a.id, 'Saved: ' + a.name]), ...(AUDIENCE_PRESETS[niche] || []).map((a, i) => ['p:' + i, 'Preset: ' + a.name])];
}
export function audienceFromOption(v) {
  const s = db(), niche = PERSONA_PRESETS[s.profile.niche] ? s.profile.niche : 'custom';
  if (v.startsWith('s:')) { const a = (s.audiences || []).find(x => x.id === v.slice(2)); return a ? audienceText(a) : ''; }
  if (v.startsWith('p:')) { const a = (AUDIENCE_PRESETS[niche] || [])[+v.slice(2)]; return a ? audienceText(a) : ''; }
  return '';
}
