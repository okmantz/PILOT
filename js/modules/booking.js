import { $, $$, on, ic } from '../core/dom.js';
import { db, mutate } from '../core/store.js';
import { pageHead, esc, toast, badge, help, confirmBox } from '../core/ui.js';
import { uid, copy, slug } from '../core/util.js';
import { kpis, tabs, formModal, ago, day, guide, table } from '../core/ui2.js';
import { hubReady, hubCap } from '../core/hub.js';
import { ghConnected, requireGithub } from './githubwizard.js';
import { pushFiles, siteBase } from './publish.js';
import { bookingPage } from '../engine/publicpages.js';
import { syncConfig, syncNow } from '../engine/sync.js';
import { contactById, fullName, addTask } from '../engine/crm.js';
import { suggestMeetingTypes } from '../data/suggest.js';

/* Booking Pages: a Calendly / Zoom-scheduling replacement. Public booking page on GitHub Pages, real Google Calendar availability
   through the user's Hub, Meet / Zoom / Jitsi / phone / in-person, reminders, reschedule and cancel, CRM + pipeline updates. */
const WHERE = [['meet', 'Google Meet (automatic link)'], ['zoom', 'Zoom (paste your meeting link)'], ['jitsi', 'Jitsi video (free, no account)'], ['phone', 'Phone call'], ['inperson', 'In person'], ['custom', 'Other video link']];
const DAYS = [[1, 'Monday'], [2, 'Tuesday'], [3, 'Wednesday'], [4, 'Thursday'], [5, 'Friday'], [6, 'Saturday'], [0, 'Sunday']];
const STARTER = [{ name: 'Intro call', mins: 15, desc: 'A quick chat to see if we are a fit.', where: 'meet' }, { name: 'Strategy call', mins: 30, desc: 'We map out your goals and the best next step.', where: 'meet' }, { name: 'Deep-dive session', mins: 60, desc: 'A focused working session.', where: 'meet' }];

export default function booking(root, { parts, query }) {
  let tab = query.tab || parts[0] || 'start';
  const B = () => db().booking;
  const SUG = suggestMeetingTypes(), toType = x => ({ id: uid('mt'), name: x.name, mins: x.mins, desc: x.desc, where: x.where, link: x.link || '', buffer: x.buffer, notice: x.notice, maxDays: x.maxDays, cap: x.cap, questions: x.questions.slice() });
  /* meeting types are pre-filled with the recommended set for this business the first time you open the page */
  if (!B().types.length && !B().seeded) mutate(s => { s.booking.seeded = true; SUG.filter(x => x.rec).slice(0, 3).forEach(x => s.booking.types.push(toType(x))); });
  const draw = () => {
    const b = B(), live = !!b.published, up = b.bookings.filter(x => x.start > Date.now() && !/cancel/.test(x.status)).length;
    root.innerHTML = pageHead('Booking Pages', 'Let prospects book straight into your calendar. They get confirmations and reminders, and your CRM updates itself.', `<button class="btn" id="sync">${ic('refresh', 16)} Check for new bookings</button>`) +
      kpis([['Upcoming', up], ['Total booked', b.bookings.length], ['Meeting types', b.types.length], ['Booking page', live ? 'Live' : 'Not live', live ? 'Link ready to share' : 'Publish in 4 steps', live ? 'ok' : 'warn']]) +
      tabs([['start', 'Set up', 'rocket'], ['types', 'Meeting types', 'calendar'], ['hours', 'Availability', 'clock'], ['list', 'Bookings', 'users']], tab) + `<div id="tb">${panes[tab]()}</div>`;
  };
  const panes = {
    start() {
      const b = B(), s1 = b.types.length > 0, s2 = !!db().settings.hub.ready, s3 = ghConnected(), live = !!b.published;
      const step = (n, ok, t, d, act) => `<div class="card pad row jb wrap" style="gap:12px"><div class="row" style="gap:12px"><span class="ico-tile" style="${ok ? 'background:rgba(34,197,94,.15);color:var(--ok)' : ''}">${ok ? ic('check', 20) : n}</span><div><b>${t}</b><div class="sm mut">${d}</div></div></div>${act}</div>`;
      return guide('Four steps to your booking link', 'Pick what you offer, connect your calendar, then publish. It takes about 10 minutes the first time.') + `<div class="col mt16" style="gap:10px">
        ${step(1, s1, 'Choose your meeting types', s1 ? `${b.types.length} ready: ${b.types.map(t => esc(t.name)).join(', ')}` : 'For example a 15-minute intro call and a 30-minute strategy call.', `<button class="btn ${s1 ? '' : 'pri'}" data-tab="types">${s1 ? 'Edit' : 'Add meeting types'}</button>`)}
        ${step(2, s2, 'Connect your calendar (PILOT Hub)', s2 ? 'Connected. Availability comes from your real Google Calendar.' : 'The Hub reads your free and busy times and creates calendar events and Meet links.', `<a class="btn ${s2 ? '' : 'pri'}" href="#/settings/hub">${s2 ? 'Manage' : 'Connect'}</a>`)}
        ${step(3, s3, 'Connect GitHub to publish', s3 ? 'Connected.' : 'Your booking page is hosted free on GitHub Pages.', `<a class="btn ${s3 ? '' : 'pri'}" href="#/settings/github">${s3 ? 'Manage' : 'Connect'}</a>`)}
        ${step(4, live, 'Publish your booking page', live ? `Live at <a href="${esc(b.published.url)}" target="_blank" rel="noopener" style="color:var(--brand2)">${esc(b.published.url)}</a>` : 'Creates the public page and sends your availability to the Hub.', `<button class="btn ${live ? '' : 'pri'}" id="pub" ${s1 && s2 && s3 ? '' : 'disabled'}>${live ? 'Update page' : 'Publish'}</button>`)}</div>
        ${live ? `<div class="card pad mt16"><h3>Share it</h3><div class="row" style="gap:8px"><input class="inp" readonly value="${esc(b.published.url)}" id="lnk" style="flex:1"><button class="btn" id="cp">${ic('copy', 16)} Copy link</button></div><p class="xs mut mt8">Also use it as the booking link in emails (<code>{{booking_link}}</code>), on your website's Booking block and in your bio. <button class="btn sm ghost" id="setl">Use as my default booking link</button></p></div>` : ''}
        <div class="card pad mt16"><h3>What happens when someone books</h3><ul class="sm mut" style="line-height:1.8;padding-left:18px"><li>They pick a real free time and get an email with the calendar invite and meeting link.</li><li>They are added to your Contacts, moved to <b>Booked</b> in your Pipeline, and a prep task is created.</li><li>Reminders go out before the call. They can reschedule or cancel from their email.</li><li>Mark the call <b>Showed</b> or <b>No-show</b> in Calendar. A no-show starts your recovery emails.</li></ul></div>`;
    },
    types() {
      const T = B().types, have = new Set(T.map(t => t.name.toLowerCase())), more = SUG.filter(x => !have.has(x.name.toLowerCase())), rec = more.filter(x => x.rec);
      const sug = x => `<div class="card pad mt-card col" style="gap:8px"><div class="row jb"><b>${esc(x.name)}</b>${badge(x.mins + ' min')}</div><div class="sm mut">${esc(x.desc)}</div><div class="xs mut">${esc((WHERE.find(w => w[0] === x.where) || [])[1] || '')} · ${x.questions.length} question${x.questions.length === 1 ? '' : 's'} pre-written</div><button class="btn sm" data-addp="${x.id}">${ic('plus', 14)} Add this</button></div>`;
      return `<div class="row jb wrap mb16" style="gap:8px"><div class="sm mut">What people can book with you. Everything is pre-filled for ${esc(db().brand.name || 'your business')}. Edit any of it.</div><div class="row wrap" style="gap:8px">${rec.length ? `<button class="btn" id="addrec">${ic('check', 14)} Add recommended (${rec.length})</button>` : ''}<button class="btn pri" id="addt">${ic('plus', 16)} New meeting type</button></div></div>` +
        (T.length ? `<div class="sc-grid">${T.map(t => `<div class="card pad col" style="gap:8px"><div class="row jb"><b>${esc(t.name)}</b>${badge(t.mins + ' min')}</div><div class="sm mut">${esc(t.desc || '')}</div><div class="xs mut">${esc((WHERE.find(w => w[0] === t.where) || [])[1] || '')}${(t.questions || []).length ? ` · ${t.questions.length} question${t.questions.length === 1 ? '' : 's'}` : ''}</div><button class="btn sm" data-et="${t.id}">${ic('edit', 14)} Edit</button></div>`).join('')}</div>` : help('Add at least one meeting type. Tap a suggestion below.')) +
        (more.length ? `<h3 class="mt16 mb8">Suggested for your business</h3><div class="sc-grid">${more.map(sug).join('')}</div>` : '');
    },
    hours() {
      const b = B();
      return `<div class="card pad"><h3>Weekly hours</h3><p class="sm mut mb16">When you take meetings. Busy times in your Google Calendar are always blocked automatically.</p>${DAYS.map(([d, n]) => { const h = (b.hours[d] || [])[0]; return `<div class="row" style="gap:10px;padding:8px 0;border-bottom:1px solid var(--line);align-items:center;flex-wrap:wrap"><label class="row" style="width:130px;gap:8px"><input type="checkbox" data-on="${d}" ${h ? 'checked' : ''}> <b>${n}</b></label><input class="inp" type="time" data-s="${d}" value="${h ? h[0] : '09:00'}" style="width:130px" ${h ? '' : 'disabled'}><span class="mut">to</span><input class="inp" type="time" data-e="${d}" value="${h ? h[1] : '17:00'}" style="width:130px" ${h ? '' : 'disabled'}></div>`; }).join('')}<p class="xs mut mt8">Times use your Google account time zone. Visitors see times in their own zone.</p></div>
      <div class="card pad mt16"><h3>Days off</h3><div class="row" style="gap:8px"><input class="inp" type="date" id="offd" style="max-width:200px"><button class="btn" id="addoff">Add</button></div><div class="row wrap mt16" style="gap:6px">${(b.off || []).map(d => `<span class="chip">${esc(d)} <button class="btn sm ghost" data-rmoff="${d}" style="padding:0 6px">×</button></span>`).join('') || '<span class="sm mut">None</span>'}</div></div><div class="row mt16"><button class="btn pri" id="saveh">Save and send to Hub</button></div>`;
    },
    list() {
      const L = B().bookings.slice().sort((a, b) => b.start - a.start);
      return table([{ h: 'When', v: r => `<b>${esc(day(r.start))}</b><div class="xs mut">${new Date(r.start).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</div>` }, { h: 'Who', v: r => { const c = contactById(r.contactId); return c ? `<a href="#/contacts/${c.id}" style="color:var(--brand2)">${esc(fullName(c))}</a>` : '—'; } }, { h: 'Type', v: r => esc((B().types.find(t => t.id === r.type) || {}).name || '') }, { h: 'Status', v: r => badge(r.status, /cancel/.test(r.status) ? 'bad' : 'ok') }, { h: '', v: r => `<div class="row" style="gap:6px">${r.meet ? `<a class="btn sm" href="${esc(r.meet)}" target="_blank" rel="noopener">Join</a>` : ''}<a class="btn sm ghost" href="#/calendar">Calendar</a></div>` }], L, { empty: 'No bookings yet. Share your link to get your first one.' });
    },
  };
  const typeForm = (t = {}) => {
    const have = new Set(B().types.filter(x => x.id !== t.id).map(x => x.name.toLowerCase())), avail = SUG.filter(x => !have.has(x.name.toLowerCase()));
    /* a new meeting type opens with a complete preset already filled in */
    const pre = t.id ? t : { ...(avail[0] || SUG[0]), qs: (avail[0] || SUG[0]).questions.join('\n') };
    const m = formModal({
      title: t.id ? 'Edit meeting type' : 'New meeting type', values: pre,
      extra: t.id ? '' : `<label class="fld"><span>Start from a preset</span><select class="inp" id="presetSel">${SUG.map(x => `<option value="${x.id}" ${x.id === (avail[0] || SUG[0]).id ? 'selected' : ''}>${esc(x.name)} · ${x.mins} min</option>`).join('')}<option value="">Blank</option></select><small>Choosing a preset fills in the name, description, length, location and questions.</small></label>`,
      fields: [{ k: 'name', l: 'Name', req: true, ph: 'Strategy call' }, { k: 'desc', l: 'Short description', ph: 'What they will get from the call' }, { k: 'mins', l: 'Length (minutes)', t: 'number', d: 30, half: true }, { k: 'where', l: 'Where', t: 'select', o: WHERE, d: 'meet', half: true }, { k: 'link', l: 'Meeting link or address', ph: 'Paste your Zoom link, or the address for in-person', hint: 'Only needed for Zoom, other video, or in person.' }, { k: 'buffer', l: 'Buffer between meetings (min)', t: 'number', d: 10, half: true }, { k: 'notice', l: 'Minimum notice (hours)', t: 'number', d: 4, half: true }, { k: 'maxDays', l: 'Book up to (days ahead)', t: 'number', d: 60, half: true }, { k: 'cap', l: 'Max per day (0 = no limit)', t: 'number', d: 0, half: true }, { k: 'qs', l: 'Questions to ask (one per line)', t: 'area', rows: 4, ph: 'What would you like to cover?\nWhat is your website?' }],
      onSave: d => { const q = (d.qs || '').split('\n').map(x => x.trim()).filter(Boolean); mutate(s => { const L = s.booking.types; if (t.id) Object.assign(L.find(x => x.id === t.id), { ...d, questions: q }); else L.push({ id: uid('mt'), ...d, questions: q }); }); draw(); },
      del: t.id ? async () => { if (await confirmBox('Delete this meeting type?')) { mutate(s => { s.booking.types = s.booking.types.filter(x => x.id !== t.id); }); draw(); } else return false; } : null,
    });
    const ps = m.el.querySelector('#presetSel'); if (ps) ps.onchange = () => { const x = SUG.find(y => y.id === ps.value); if (!x) return; const set = (n, v) => { const el = m.el.querySelector(`[name="${n}"]`); if (el) el.value = v; }; set('name', x.name); set('desc', x.desc); set('mins', x.mins); set('where', x.where); set('link', x.link || ''); set('buffer', x.buffer); set('notice', x.notice); set('maxDays', x.maxDays); set('cap', x.cap); set('qs', x.questions.join('\n')); };
    return m;
  };
  const publish = async () => {
    if (!requireGithub(publish)) return; const b = B(); if (!b.types.length) return toast('Add a meeting type first', 'err');
    const btn = $('#pub', root); btn && (btn.disabled = true, btn.textContent = 'Publishing…');
    try {
      await syncConfig(); const s = db(), html = bookingPage({ brand: s.brand, hub: s.settings.hub.url, types: b.types.map(t => ({ ...t, questions: t.questions || [] })), intro: s.brand.tagline || '' });
      const url = await pushFiles([{ path: 'index.html', html }], 'book'); mutate(st => { st.booking.published = { url, at: Date.now() }; if (!st.settings.bookingUrl) st.settings.bookingUrl = url; }); toast('Booking page published. It can take a minute to appear.'); draw();
    } catch (x) { toast(x.message, 'err'); draw(); }
  };
  on(root, 'click', '[data-tab]', (e, t) => { tab = t.dataset.tab; draw(); });
  on(root, 'click', '#addt', () => typeForm()); on(root, 'click', '[data-et]', (e, t) => { const x = B().types.find(y => y.id === t.dataset.et); typeForm({ ...x, qs: (x.questions || []).join('\n') }); });
  on(root, 'click', '#addrec', () => { const have = new Set(B().types.map(t => t.name.toLowerCase())); mutate(s => { SUG.filter(x => x.rec && !have.has(x.name.toLowerCase())).forEach(x => s.booking.types.push(toType(x))); }); draw(); });
  on(root, 'click', '[data-addp]', (e, t) => { const x = SUG.find(y => y.id === t.dataset.addp); if (x) { mutate(s => { s.booking.types.push(toType(x)); }); draw(); } });
  on(root, 'click', '#pub', publish);
  on(root, 'click', '#cp', () => copy($('#lnk', root).value).then(() => toast('Link copied')));
  on(root, 'click', '#setl', () => { mutate(s => { s.settings.bookingUrl = B().published.url; }); toast('Default booking link updated'); });
  on(root, 'change', '[data-on]', (e, t) => { $(`[data-s="${t.dataset.on}"]`, root).disabled = $(`[data-e="${t.dataset.on}"]`, root).disabled = !t.checked; });
  on(root, 'click', '#addoff', () => { const v = $('#offd', root).value; if (v) { mutate(s => { if (!s.booking.off.includes(v)) s.booking.off.push(v); }); draw(); } });
  on(root, 'click', '[data-rmoff]', (e, t) => { mutate(s => { s.booking.off = s.booking.off.filter(x => x !== t.dataset.rmoff); }); draw(); });
  on(root, 'click', '#saveh', async () => { const h = {}; DAYS.forEach(([d]) => { if ($(`[data-on="${d}"]`, root).checked) h[d] = [[$(`[data-s="${d}"]`, root).value, $(`[data-e="${d}"]`, root).value]]; }); mutate(s => { s.booking.hours = h; }); try { if (hubReady()) { await syncConfig(); toast('Saved and sent to your Hub'); } else toast('Saved. Connect the Hub to make it live'); } catch (x) { toast(x.message, 'err'); } });
  on(root, 'click', '#sync', async () => { try { const n = await syncNow({ quiet: false }); toast(n === null ? 'Connect and unlock the Hub first' : n ? n + ' updates received' : 'No new bookings'); draw(); } catch (x) { toast(x.message, 'err'); } });
  draw();
}
