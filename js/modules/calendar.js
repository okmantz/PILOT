import { $, $$, on, ic } from '../core/dom.js';
import { db, mutate, log } from '../core/store.js';
import { pageHead, esc, toast, modal, empty, confirmBox, fld, inp, txa, sel, badge, help } from '../core/ui.js';
import { uid, fmt, startOfDay, DAY, copy } from '../core/util.js';
import { fullName, contactById, moveDeal, addTask, tel, enroll } from '../engine/crm.js';

/* Calendar: month, week (time grid) and agenda views, with a KPI strip. Appointment data model and status flow are unchanged. */
const H0 = 6, H1 = 21, HH = 56;   // week grid shows 6am to 9pm, 56px per hour
const ST = { scheduled: 'brand', showed: 'ok', noshow: 'bad' };
const addDays = (t, n) => { const d = new Date(t); d.setDate(d.getDate() + n); return d.getTime(); };
const weekStart = t => { const d = new Date(startOfDay(t)); d.setDate(d.getDate() - d.getDay()); return d.getTime(); };

export default function calendar(root, { query, go }) {
  let cur = new Date(); cur.setDate(1); cur.setHours(0, 0, 0, 0); let sel_ = startOfDay(), view = db().ui.calView || 'month';
  const live = () => db().appointments.filter(a => a.status !== 'cancelled');
  const pill = a => `<button class="cal2-ev ${ST[a.status] || 'brand'}" data-ed="${a.id}" title="${esc(a.title)}"><i></i><b>${fmt.time(a.start).replace(' ', '').toLowerCase()}</b><span class="ell">${esc(a.title)}</span></button>`;
  const kpis = () => {
    const ap = live(), now = Date.now(), ws = weekStart(now), wk = ap.filter(a => a.start >= ws && a.start < ws + 7 * DAY).length, past = ap.filter(a => a.start < now && a.start > now - 30 * DAY && a.status !== 'scheduled'), showed = past.filter(a => a.status === 'showed').length;
    const nxt = ap.filter(a => a.start >= now && a.status === 'scheduled').sort((a, b) => a.start - b.start)[0], rate = past.length ? Math.round(showed / past.length * 100) : null;
    const until = nxt ? (() => { const m = Math.round((nxt.start - now) / 6e4); return m < 60 ? `in ${m} min` : m < 1440 ? `in ${Math.round(m / 60)} h` : fmt.short(nxt.start); })() : '';
    return `<div class="cal2-k"><div><span>This week</span><b>${wk}</b><em>${wk === 1 ? 'call booked' : 'calls booked'}</em></div><div><span>Show rate · 30 days</span><b>${rate === null ? '—' : rate + '%'}</b><em>${past.length ? showed + ' of ' + past.length + ' showed' : 'No data yet'}</em></div><div><span>No-shows · 30 days</span><b>${past.filter(a => a.status === 'noshow').length}</b><em>auto follow-up on</em></div><div class="wide"><span>Next call</span><b class="nx">${nxt ? esc(nxt.title) : 'Nothing booked'}</b><em>${nxt ? fmt.time(nxt.start) + ' · ' + until : 'Share your booking link'}</em></div></div>`;
  };
  const side = () => {
    const byDay = {}; live().forEach(a => { const k = startOfDay(a.start); (byDay[k] = byDay[k] || []).push(a); });
    const dl = (byDay[sel_] || []).sort((a, b) => a.start - b.start), upc = live().filter(a => a.start >= Date.now() && a.status === 'scheduled').sort((a, b) => a.start - b.start).slice(0, 5), bk = db().settings.bookingUrl;
    return `<div class="col"><div class="card pad cal2-day"><div class="row jb mb8"><div><div class="up">${sel_ === startOfDay() ? 'Today' : new Date(sel_).toLocaleDateString('en-US', { weekday: 'long' })}</div><h3>${new Date(sel_).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}</h3></div><button class="btn sm" id="nd">${ic('plus', 14)} Add</button></div>${dl.map(apRow).join('') || '<p class="mut sm" style="padding:10px 0">Nothing booked. Enjoy the space.</p>'}</div>
    <div class="card pad"><h4 class="mb8">Coming up</h4>${upc.map(a => `<button class="cal2-up" data-day="${startOfDay(a.start)}"><span class="cal2-ud"><b>${new Date(a.start).getDate()}</b>${new Date(a.start).toLocaleDateString('en-US', { month: 'short' })}</span><span style="min-width:0"><b class="sm ell">${esc(a.title)}</b><span class="xs mut">${fmt.time(a.start)} · ${a.mins} min</span></span></button>`).join('') || '<p class="mut sm">No upcoming calls.</p>'}</div>
    <div class="card pad cal2-bk"><div class="row" style="gap:10px"><span class="cal2-bi">${ic('link', 16)}</span><div style="min-width:0"><b class="sm">Booking link</b><div class="xs mut ell">${bk ? esc(bk.replace(/^https?:\/\//, '')) : 'Not set yet'}</div></div></div>${bk ? `<div class="row mt16" style="gap:8px"><button class="btn sm" id="cpb">${ic('copy', 14)} Copy</button><a class="btn sm" href="${esc(bk)}" target="_blank" rel="noopener">${ic('external', 14)} Open</a></div><p class="xs mut mt8">Calendly and Cal.com bookings are not synced automatically. Add them here to keep show rate accurate.</p>` : `<a class="btn sm mt16" href="#/settings/setup?focus=booking">${ic('settings', 14)} Add booking link</a>`}</div></div>`;
  };
  const monthView = () => {
    const y = cur.getFullYear(), m = cur.getMonth(), first = new Date(y, m, 1).getDay(), dim = new Date(y, m + 1, 0).getDate(), today = startOfDay(), byDay = {};
    live().forEach(a => { const k = startOfDay(a.start); (byDay[k] = byDay[k] || []).push(a); });
    const cells = []; const prevDim = new Date(y, m, 0).getDate();
    for (let i = first - 1; i >= 0; i--) cells.push({ d: prevDim - i, off: true, t: new Date(y, m - 1, prevDim - i).getTime() });
    for (let d = 1; d <= dim; d++) cells.push({ d, t: new Date(y, m, d).getTime() });
    while (cells.length % 7) cells.push({ d: cells.length - first - dim + 1, off: true, t: new Date(y, m + 1, cells.length - first - dim + 1).getTime() });
    return `<div class="cal2-m"><div class="cal2-wd">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => `<div>${d}</div>`).join('')}</div><div class="cal2-mg" style="grid-template-rows:repeat(${cells.length / 7},minmax(104px,1fr))">${cells.map(c => { const ev = (byDay[c.t] || []).sort((a, b) => a.start - b.start), dow = new Date(c.t).getDay(); return `<div class="cal2-d ${c.off ? 'off' : ''} ${c.t === today ? 'today' : ''} ${c.t === sel_ ? 'sel' : ''} ${dow === 0 || dow === 6 ? 'we' : ''}" data-day="${c.t}"><div class="cal2-n"><span>${c.d}</span></div>${ev.slice(0, 3).map(pill).join('')}${ev.length > 3 ? `<button class="cal2-more" data-day="${c.t}" data-view="week">+${ev.length - 3} more</button>` : ''}</div>`; }).join('')}</div></div>`;
  };
  const weekView = () => {
    const ws = weekStart(sel_), days = [...Array(7)].map((_, i) => addDays(ws, i)), today = startOfDay(), now = new Date(), byDay = {};
    live().forEach(a => { const k = startOfDay(a.start); (byDay[k] = byDay[k] || []).push(a); });
    const hours = []; for (let h = H0; h < H1; h++) hours.push(h);
    const col = t => {
      const ev = (byDay[t] || []).sort((a, b) => a.start - b.start), lanes = []; const pos = ev.map(a => { let l = lanes.findIndex(e => e <= a.start); if (l < 0) { l = lanes.length; lanes.push(0); } lanes[l] = a.start + a.mins * 6e4; return { a, l }; });
      const n = Math.max(1, lanes.length);
      return pos.map(({ a, l }) => { const d = new Date(a.start), top = ((d.getHours() - H0) * 60 + d.getMinutes()) / 60 * HH, h = Math.max(26, a.mins / 60 * HH - 3); if (top + h < 0 || top > (H1 - H0) * HH) return ''; return `<button class="cal2-blk ${ST[a.status] || 'brand'}" data-ed="${a.id}" style="top:${Math.max(0, top)}px;height:${h}px;left:calc(${l / n * 100}% + 2px);width:calc(${100 / n}% - 4px)"><b>${fmt.time(a.start).replace(' ', '').toLowerCase()}</b><span>${esc(a.title)}</span></button>`; }).join('');
    };
    const nowTop = ((now.getHours() - H0) * 60 + now.getMinutes()) / 60 * HH;
    return `<div class="cal2-w"><div class="cal2-wh"><div></div>${days.map(t => { const d = new Date(t); return `<button class="cal2-whd ${t === today ? 'today' : ''} ${t === sel_ ? 'sel' : ''}" data-day="${t}"><span>${d.toLocaleDateString('en-US', { weekday: 'short' })}</span><b>${d.getDate()}</b></button>`; }).join('')}</div>
      <div class="cal2-wb" id="wb"><div class="cal2-hrs">${hours.map(h => `<div style="height:${HH}px"><span>${h === 12 ? '12 pm' : h > 12 ? (h - 12) + ' pm' : h + ' am'}</span></div>`).join('')}</div>${days.map(t => `<div class="cal2-wc ${t === today ? 'today' : ''}" data-slot="${t}" style="height:${hours.length * HH}px">${hours.map(() => `<div class="cal2-hl" style="height:${HH}px"></div>`).join('')}${col(t)}${t === today && nowTop > 0 && nowTop < hours.length * HH ? `<div class="cal2-now" style="top:${nowTop}px"><i></i></div>` : ''}</div>`).join('')}</div></div>`;
  };
  const agendaView = () => {
    const now = startOfDay(), list = live().filter(a => a.start >= now && a.start < now + 45 * DAY).sort((a, b) => a.start - b.start), g = {}; list.forEach(a => { (g[startOfDay(a.start)] = g[startOfDay(a.start)] || []).push(a); });
    const keys = Object.keys(g).map(Number);
    return keys.length ? `<div class="cal2-ag">${keys.map(k => `<div class="cal2-agd"><div class="cal2-agh"><b>${new Date(k).toLocaleDateString('en-US', { weekday: 'long' })}</b><span>${new Date(k).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}${k === now ? ' · Today' : ''}</span></div>${g[k].map(a => { const c = contactById(a.contactId); return `<div class="cal2-agr"><div class="cal2-agt"><b>${fmt.time(a.start)}</b><span>${a.mins} min</span></div><div class="cal2-agc ${ST[a.status] || 'brand'}"><div style="min-width:0"><b class="ell">${esc(a.title)}</b><div class="xs mut ell">${c ? esc(fullName(c)) + (c.phone ? ' · ' + esc(c.phone) : '') : 'No contact linked'}</div></div><span class="row" style="gap:2px">${c?.phone ? `<a class="icb" href="${tel(c.phone)}" title="Call">${ic('phone', 15)}</a>` : ''}<button class="icb" data-ed="${a.id}" title="Edit">${ic('edit', 15)}</button></span></div></div>`; }).join('')}</div>`).join('')}</div>` : empty('calendar', 'Nothing in the next 45 days', 'Add a booked call and it shows up here.', `<button class="btn pri" id="na2">${ic('plus', 16)} New appointment</button>`);
  };
  const draw = () => {
    const ttl = view === 'week' ? (() => { const a = weekStart(sel_), b = addDays(a, 6); return new Date(a).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' – ' + new Date(b).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); })() : view === 'agenda' ? 'Next 45 days' : cur.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    root.innerHTML = pageHead('Calendar', 'Booked calls and appointments. Attendance updates your pipeline and triggers no-show recovery.', `<button class="btn pri" id="na">${ic('plus', 16)} New appointment</button>`) + kpis() +
      `<div class="cal2-bar"><div class="row" style="gap:6px"><button class="icb cal2-nav" id="pm" aria-label="Previous">${ic('chevL', 18)}</button><button class="icb cal2-nav" id="nm" aria-label="Next">${ic('chevR', 18)}</button><button class="btn sm" id="td">Today</button></div><h2 class="cal2-t">${ttl}</h2><div class="seg">${[['month', 'Month'], ['week', 'Week'], ['agenda', 'Agenda']].map(([k, l]) => `<button data-view="${k}" class="${view === k ? 'on' : ''}">${l}</button>`).join('')}</div></div>
      <div class="cal2-lay" id="cg"><div class="card cal2-main">${view === 'month' ? monthView() : view === 'week' ? weekView() : agendaView()}</div>${side()}</div>`;
    if (view === 'week') { const wb = $('#wb'); if (wb) { const w = $('.cal2-now'); wb.parentElement.scrollTop = 0; const top = w ? Math.max(0, parseFloat(w.style.top) - 120) : 2 * HH; wb.scrollTop = top; } }
  };
  const nav = d => { if (view === 'week') { sel_ = addDays(sel_, 7 * d); cur = new Date(sel_); cur.setDate(1); } else if (view === 'agenda') return; else { cur.setMonth(cur.getMonth() + d); } draw(); };
  const apRow = a => { const c = contactById(a.contactId); return `<div class="cal2-ar ${ST[a.status] || 'brand'}"><div class="row jb" style="gap:8px"><div style="min-width:0"><b class="sm ell">${esc(a.title)}</b><div class="xs mut">${fmt.time(a.start)} · ${a.mins} min · ${badge(a.status, a.status === 'showed' ? 'ok' : a.status === 'noshow' ? 'bad' : '')}</div>${c ? `<div class="xs mut ell mt8">${esc(fullName(c))}</div>` : ''}</div><span class="row" style="gap:0">${c?.phone ? `<a class="icb" href="${tel(c.phone)}">${ic('phone', 15)}</a>` : ''}<button class="icb" data-ed="${a.id}">${ic('edit', 15)}</button></span></div>${a.status === 'scheduled' ? `<div class="row mt8"><button class="btn sm" data-st="${a.id}:showed">${ic('check', 14)} Showed</button><button class="btn sm" data-st="${a.id}:noshow">No-show</button></div>` : ''}</div>`; };
  const form = (a = null, at = 0) => {
    const s = db(), D = a || { start: at || sel_ + 10 * 36e5, mins: 30, status: 'scheduled' }, dt = new Date(D.start), loc = new Date(D.start - dt.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
    const m = modal({ title: a ? 'Edit appointment' : 'New appointment', body: `<div class="frm" id="af">${fld('Contact', sel('c', [['', '— none —'], ...s.contacts.slice(0, 300).map(c => [c.id, fullName(c)])], a?.contactId || ''))}${fld('Title', inp('title', a?.title || 'Strategy call'))}<div class="frm c2">${fld('When', inp('when', loc, 'type="datetime-local"'))}${fld('Length (min)', inp('mins', D.mins, 'type="number"'))}</div>${a ? fld('Status', sel('status', ['scheduled', 'showed', 'noshow', 'cancelled'], a.status)) : ''}</div>`, actions: [...(a ? [{ label: 'Delete', cls: 'danger', onClick: () => { mutate(st => { st.appointments = st.appointments.filter(x => x.id !== a.id); }); draw(); } }] : []), { label: 'Cancel', cls: 'ghost' }, { label: 'Save', cls: 'pri', onClick: () => { const f = Object.fromEntries($$('#af [name]', m.el).map(i => [i.name, i.value])), start = new Date(f.when).getTime(); if (!start) return false; const c = contactById(f.c); mutate(st => { const rec = { contactId: f.c, title: f.title || (c ? 'Call — ' + fullName(c) : 'Appointment'), start, mins: +f.mins || 30, type: 'call', status: f.status || 'scheduled' }; if (a) Object.assign(st.appointments.find(x => x.id === a.id), rec); else st.appointments.push({ id: uid('ap'), ...rec }); }); if (!a && c) { const d = db().deals.find(d => d.contactId === c.id && !['won', 'lost'].includes(d.stage)); if (d && ['new', 'contacted'].includes(d.stage)) moveDeal(d.id, 'booked'); log(c.id, 'call', 'Appointment booked for ' + fmt.date(start)); } sel_ = startOfDay(start); cur = new Date(start); cur.setDate(1); draw(); } }] });
  };
  const setStatus = (id, st) => {
    mutate(s => { s.appointments.find(a => a.id === id).status = st; }); const a = db().appointments.find(x => x.id === id), c = contactById(a.contactId);
    if (c) { log(c.id, 'call', st === 'showed' ? 'Showed up to call' : 'No-show'); if (st === 'showed') { const d = db().deals.find(d => d.contactId === c.id && ['new', 'contacted', 'booked'].includes(d.stage)); if (d) moveDeal(d.id, 'showed'); } else { const q = db().sequences.find(q => q.kind === 'noshow'); if (q) { enroll(c.id, q.id); toast('No-show recovery sequence started'); } addTask({ title: 'Reschedule no-show', due: Date.now() + 36e5, contactId: c.id, type: 'call' }); } }
    draw();
  };
  draw(); if (query.new) form();
  on(root, 'click', '[data-view]', (e, t) => { view = t.dataset.view; if (t.dataset.day) sel_ = +t.dataset.day; mutate(s => { s.ui.calView = view; }); draw(); });
  on(root, 'click', '[data-day]', (e, t) => { if (t.dataset.view) return; sel_ = +t.dataset.day; const d = new Date(sel_); if (view === 'month' && (d.getMonth() !== cur.getMonth())) { cur = new Date(d.getFullYear(), d.getMonth(), 1); } draw(); });
  on(root, 'click', '[data-ed]', (e, t) => { e.stopPropagation(); form(db().appointments.find(a => a.id === t.dataset.ed)); });
  on(root, 'click', '[data-st]', (e, t) => { const [id, st] = t.dataset.st.split(':'); setStatus(id, st); });
  on(root, 'click', '#pm', () => nav(-1)); on(root, 'click', '#nm', () => nav(1));
  on(root, 'click', '#td', () => { sel_ = startOfDay(); cur = new Date(); cur.setDate(1); cur.setHours(0, 0, 0, 0); draw(); });
  on(root, 'click', '#na,#na2', () => form()); on(root, 'click', '#nd', () => form());
  on(root, 'click', '#cpb', () => { copy(db().settings.bookingUrl); toast('Booking link copied'); });
  on(root, 'click', '[data-slot]', (e, t) => { if (e.target.closest('[data-ed]')) return; const r = t.getBoundingClientRect(), h = H0 + Math.floor((e.clientY - r.top) / HH), mins = Math.round(((e.clientY - r.top) % HH) / HH * 2) * 30; sel_ = +t.dataset.slot; form(null, +t.dataset.slot + h * 36e5 + mins * 6e4); });
  on(root, 'dblclick', '.cal2-d', (e, t) => { if (e.target.closest('[data-ed]')) return; sel_ = +t.dataset.day; form(); });
  const tick = setInterval(() => { if (view === 'week' && document.body.contains(root)) draw(); }, 60000);
  return () => clearInterval(tick);
}
