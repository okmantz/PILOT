import { $, $$, on, ic } from '../core/dom.js';
import { db, mutate } from '../core/store.js';
import { pageHead, esc, toast, modal, empty, confirmBox, fld, inp, txa, sel, sortable, reorder, badge, help } from '../core/ui.js';
import { uid, fmt } from '../core/util.js';
import { makeForm } from '../data/kit.js';
import { kitVars } from '../data/kit.js';
import { formHtml } from '../engine/blocks.js';
import { pageCSS, fontLink } from '../engine/render.js';

const TYPES = [['text', 'Short text'], ['email', 'Email'], ['tel', 'Phone'], ['textarea', 'Long text'], ['select', 'Dropdown'], ['radio', 'Multiple choice'], ['checkbox', 'Checkbox'], ['number', 'Number']];
const MAPS = [['', 'Custom answer'], ['name', 'Contact name'], ['email', 'Contact email'], ['phone', 'Contact phone'], ['company', 'Company']];
const TPLS = [['optin', 'Lead magnet opt-in', 'Name, email, phone', 'magnet'], ['apply', 'Qualifying application', 'Scored questions that flag hot leads', 'target'], ['quote', 'Quote request', 'Local service lead form', 'tag'], ['webinar', 'Webinar registration', 'Name, email, phone', 'video'], ['contact', 'Contact us', 'Simple message form', 'mail'], ['testimonial', 'Testimonial request', 'Collect proof from happy customers', 'star'], ['blank', 'Blank form', 'Start from scratch', 'plus']];
export function formFromKind(kind) {
  const k = kitVars(), nm = { id: 'name', label: 'Full name', type: 'text', req: true, map: 'name' }, em = { id: 'email', label: 'Email', type: 'email', req: true, map: 'email' };
  if (['optin', 'apply', 'quote', 'webinar'].includes(kind)) return makeForm(kind, k);
  const base = { id: uid('fm'), kind: 'custom', redirect: '', consent: '', created: Date.now(), qualify: 0, tags: ['lead'], submit: 'Submit', success: 'Thanks! We’ll be in touch shortly.' };
  if (kind === 'contact') return { ...base, name: 'Contact form', fields: [nm, em, { id: 'msg', label: 'How can we help?', type: 'textarea', req: true }], tags: ['contact-form'] };
  if (kind === 'testimonial') return { ...base, name: 'Testimonial request', fields: [nm, em, { id: 'before', label: 'What was going on before you started?', type: 'textarea' }, { id: 'result', label: 'What result did you get?', type: 'textarea', req: true }, { id: 'ok', label: 'You may use my words (and name) on the website', type: 'checkbox', req: true }], tags: ['testimonial'], submit: 'Send Testimonial' };
  return { ...base, name: 'New form', fields: [nm, em] };
}
export default function forms(root, { parts, query, go }) {
  let cur = null;
  const subs = id => db().events.filter(e => e.type === 'lead' && e.formId === id).length;
  const list = () => {
    cur = null; const s = db();
    root.innerHTML = pageHead('Forms & Intake', 'Capture leads, qualify them with scored questions and trigger automations the moment someone submits.', `<button class="btn pri" id="new">${ic('plus', 16)} New form</button>`) + (s.forms.length ? `<div class="grid gauto">${s.forms.map(f => `<a class="card pad hov" href="#/forms/${f.id}"><div class="row jb"><b style="font-size:16px">${esc(f.name)}</b>${ic('chevR', 18, 'mut')}</div><div class="row wrap gap6 mt8">${badge(f.fields.length + ' fields')}${f.qualify ? badge('Scored', 'pri') : ''}${(f.tags || []).slice(0, 2).map(t => badge(esc(t))).join('')}</div><div class="sm mut mt16">${subs(f.id)} submissions (preview)</div></a>`).join('')}</div>` : empty('form', 'No forms yet', 'Create a form to capture leads on your pages.', `<button class="btn pri" id="new2">Create a form</button>`));
  };
  const optText = o => (o || []).map(x => `${x.label} | ${x.score || 0}`).join('\n');
  const parseOpts = t => t.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const [a, b] = l.split('|'); return { label: a.trim(), score: parseInt(b) || 0 }; });
  const prevDoc = f => { const s = db(), pg = { settings: { theme: 'light', radius: 14 } }; return `<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1">${fontLink(s.brand.font)}<style>${pageCSS(s.brand, pg)}body{padding:20px;background:var(--alt)}</style><div class="fcard" style="margin-top:0">${formHtml(f, { next: '#' }, '')}</div>`; };
  const refreshPrev = () => { const f = db().forms.find(x => x.id === cur); const fr = $('#pv', root); if (f && fr) fr.srcdoc = prevDoc(f); };
  const edit = id => {
    const f = db().forms.find(x => x.id === id); if (!f) return list(); cur = id;
    root.innerHTML = pageHead(`<span class="mut" style="cursor:pointer" id="bk">Forms /</span> ${esc(f.name)}`, 'Add this form to any page with the Form block. Scores add up across answers and can tag contacts as qualified.', `<button class="btn danger" id="del">${ic('trash', 16)} Delete</button>`) + `<div class="grid g2"><div class="col"><div class="card pad"><div class="frm" id="fs">${fld('Form name', inp('name', f.name))}<div class="frm c2">${fld('Button text', inp('submit', f.submit))}${fld('Tags added to contact', inp('tags', (f.tags || []).join(', '), 'placeholder="lead, webinar"'))}</div>${fld('Success message', txa('success', f.success, 2))}${fld('After submit', sel('redirect', [['', 'Show success message'], ['@next', 'Go to next funnel step']], f.redirect === '@next' ? '@next' : ''))}${fld('Qualify score (0 = off)', inp('qualify', f.qualify || 0, 'type="number" min="0"'), 'Contacts scoring at or above this get the “qualified” tag and trigger the qualified automation.')}${fld('Consent / disclaimer line', txa('consent', f.consent, 2, 'placeholder="By submitting you agree to…"'), 'Required for SMS & call consent in many regions.')}</div></div>
    <div class="card pad"><div class="row jb mb16"><h3>Fields</h3><button class="btn sm" id="addf">${ic('plus', 14)} Add field</button></div><div id="fl" class="col" style="gap:10px">${f.fields.map(fl => `<div class="lst-i" data-id="${fl.id}"><div class="row"><span class="grip" data-grip>${ic('grip', 16)}</span><input class="inp" data-f="label" value="${esc(fl.label)}"><button class="icb" data-rmf="${fl.id}">${ic('trash', 16)}</button></div><div class="row wrap"><select class="inp" style="flex:1;min-width:130px" data-f="type">${TYPES.map(([v, l]) => `<option value="${v}" ${fl.type === v ? 'selected' : ''}>${l}</option>`).join('')}</select><select class="inp" style="flex:1;min-width:130px" data-f="map">${MAPS.map(([v, l]) => `<option value="${v}" ${(fl.map || '') === v ? 'selected' : ''}>${l}</option>`).join('')}</select><label class="row sm"><span class="switch"><input type="checkbox" data-f="req" ${fl.req ? 'checked' : ''}><i></i></span>Required</label></div>${['select', 'radio'].includes(fl.type) ? `<label class="fld"><span>Options — one per line, “Label | score”</span><textarea class="inp" rows="4" data-f="options">${esc(optText(fl.options))}</textarea></label>` : ''}</div>`).join('')}</div></div></div>
    <div class="card pad" style="position:sticky;top:76px;align-self:start"><div class="row jb mb16"><h3>Preview</h3>${badge('Live')}</div><iframe id="pv" style="width:100%;height:640px;border:1px solid var(--line);border-radius:12px;background:#fff" title="Form preview"></iframe></div></div>`;
    refreshPrev(); $('#bk').onclick = () => go('/forms');
    $('#del').onclick = async () => { if (await confirmBox('Delete this form? Pages using it will fall back to a simple form.', { yes: 'Delete' })) { mutate(s => { s.forms = s.forms.filter(x => x.id !== id); }); go('/forms'); } };
    $('#addf').onclick = () => { mutate(s => s.forms.find(x => x.id === id).fields.push({ id: uid('f'), label: 'New question', type: 'text', req: false })); edit(id); };
    sortable($('#fl', root), { item: '.lst-i', handle: '[data-grip]', onSort: ids => { mutate(s => { const ff = s.forms.find(x => x.id === id); ff.fields = reorder(ff.fields, ids); }); refreshPrev(); } });
  };
  /* delegated handlers — registered once */
  on(root, 'input', '#fs [name]', (e, t) => { mutate(s => { const f = s.forms.find(x => x.id === cur); f[t.name] = t.name === 'tags' ? t.value.split(',').map(x => x.trim()).filter(Boolean) : t.name === 'qualify' ? +t.value : t.value; }); clearTimeout(edit.t); edit.t = setTimeout(refreshPrev, 300); });
  on(root, 'change', '#fs [name=redirect]', () => refreshPrev());
  on(root, 'input', '#fl [data-f]', (e, t) => { const row = t.closest('.lst-i'), k = t.dataset.f; mutate(s => { const fl = s.forms.find(x => x.id === cur).fields.find(x => x.id === row.dataset.id); fl[k] = k === 'req' ? t.checked : k === 'options' ? parseOpts(t.value) : t.value; }); clearTimeout(edit.t); edit.t = setTimeout(refreshPrev, 300); });
  on(root, 'change', '#fl select[data-f=type]', () => edit(cur));
  on(root, 'click', '[data-rmf]', (e, t) => { mutate(s => { const f = s.forms.find(x => x.id === cur); f.fields = f.fields.filter(x => x.id !== t.dataset.rmf); }); edit(cur); });
  const picker = () => { const m = modal({ title: 'New form', body: `<div class="col">${TPLS.map(([k, n, d, i]) => `<button class="card pad hov row" data-k="${k}" style="text-align:left"><span class="step-n" style="color:var(--brand2)">${ic(i === 'magnet' ? 'download' : i, 16)}</span><div><b>${n}</b><div class="xs mut">${d}</div></div></button>`).join('')}</div>` }); on(m.el, 'click', '[data-k]', (e, t) => { const f = formFromKind(t.dataset.k); mutate(s => s.forms.push(f)); m.close(); go('/forms/' + f.id); }); };
  on(root, 'click', '#new,#new2', picker);
  if (parts[0]) edit(parts[0]); else list();
  if (query.new) picker();
}
