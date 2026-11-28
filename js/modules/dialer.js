import { $, $$, on, ic } from '../core/dom.js';
import { db, mutate, log, track } from '../core/store.js';
import { pageHead, esc, toast, modal, empty, confirmBox, fld, inp, txa, sel, badge, avatar, help } from '../core/ui.js';
import { uid, fmt, mdLite } from '../core/util.js';
import { filterContacts, fullName, contactById, merge, addTask, moveDeal, addTag, fire, enroll } from '../engine/crm.js';
import { placeCall, openSms, normPhone, prettyPhone, cfg } from '../engine/comms.js';
import { callScript } from '../data/kit.js';
import { kitVars } from '../data/kit.js';

const CALL_LABEL = { device: 'Calls open this device’s dialer', gvoice: 'Calls open Google Voice', facetime: 'Calls open FaceTime', skype: 'Calls open Skype', bridge: 'Calls ring your phone first (bridge)' };
const OUT = [['connected', 'Connected', 'phone'], ['interested', 'Interested', 'flame'], ['booked', 'Booked call', 'calendar'], ['vm', 'Voicemail', 'mic'], ['none', 'No answer', 'x'], ['bad', 'Wrong # / DNC', 'trash'], ['later', 'Call back later', 'clock']];

export default function dialer(root, { parts, go }) {
  let lid = parts[0] || db().callLists[0]?.id || '', queue = [], qi = 0, session = null;
  const members = L => { const s = db(), f = L.filter || {}, base = f.ids ? s.contacts.filter(c => f.ids.includes(c.id)) : filterContacts(s.contacts, { ...f, hasPhone: true }); return base.filter(c => c.phone && !c.dnc && c.status !== 'customer'); };

  const quickDial = () => { const my = cfg().myPhone || '';
    return `<div class="card pad mb16 qd"><div class="grid" style="grid-template-columns:minmax(0,300px) minmax(0,1fr);gap:24px;align-items:start" id="qdg"><div><div class="qd-n"><input class="inp" id="qdn" inputmode="tel" placeholder="Enter a number" autocomplete="off"><button class="icb" id="qdb" aria-label="Delete digit">${ic('backspace', 18)}</button></div><div class="keys">${['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map(k => `<button class="key" data-k="${k}">${k}</button>`).join('')}</div><button class="btn pri block lg mt8" id="qdc">${ic('phone', 18)} Call</button></div>
    <div><h3 class="mb8">Quick dial</h3><p class="sm mut mb16">Type or paste any number and call. Calls are placed from the phone number below using the method set in Settings.</p><div class="frm" id="qdm">${fld('Your phone number (the number you call from)', inp('myPhone', my ? prettyPhone(my) : '', 'type="tel" placeholder="(555) 123-4567"'), 'Saved in Settings → Email, text & calls.')}</div><div class="row wrap mt8" style="gap:8px"><span class="badge">${esc((CALL_LABEL[cfg().callApp || 'device']))}</span><a class="btn sm ghost" href="#/settings/calling">Change calling method</a></div></div></div></div>`; };
  const bindQuickDial = () => { const n = $('#qdn'); if (!n) return; on($('.keys'), 'click', '[data-k]', (e, b) => { n.value += b.dataset.k; n.focus(); }); $('#qdb').onclick = () => { n.value = n.value.slice(0, -1); }; $('#qdc').onclick = () => { if (!n.value.trim()) return toast('Enter a number first', 'err'); const to = normPhone(n.value); const c = db().contacts.find(x => normPhone(x.phone) === to); if (c) mutate(() => { log(c.id, 'call', 'Call started'); c.lastContact = Date.now(); }); placeCall({ to, name: c ? fullName(c) : '', contact: c || null }); }; n.addEventListener('keydown', e => { if (e.key === 'Enter') $('#qdc').click(); }); const m = $('#qdm [name=myPhone]'); m.onchange = () => { const v = normPhone(m.value); mutate(s => { (s.settings.comms = s.settings.comms || {}).myPhone = v; }); m.value = prettyPhone(v); toast('Number saved'); }; if (innerWidth < 760) $('#qdg').style.gridTemplateColumns = '1fr'; };
  const lists = () => {
    const s = db();
    root.innerHTML = pageHead('Dialer', 'Call faster than anyone else: a queue, your script on screen, one-tap outcomes that update your CRM automatically.', `<button class="btn pri" id="nl">${ic('plus', 16)} New call list</button>`) +
      (s.callLists.length ? `<div class="grid gauto">${s.callLists.map(L => { const n = members(L).length, calls = s.calls.filter(c => c.listId === L.id), conn = calls.filter(c => ['connected', 'interested', 'booked'].includes(c.outcome)).length; return `<div class="card pad hov"><div class="row jb mb8"><h3 class="ell">${esc(L.name)}</h3><button class="icb" data-dl="${L.id}">${ic('trash', 15)}</button></div><div class="row gap16 mb16"><div><b style="font-size:22px">${n}</b><div class="xs mut">to call</div></div><div><b style="font-size:22px">${calls.length}</b><div class="xs mut">dialed</div></div><div><b style="font-size:22px">${calls.length ? Math.round(conn / calls.length * 100) : 0}%</b><div class="xs mut">connect</div></div></div><div class="row"><button class="btn pri" data-start="${L.id}" ${n ? '' : 'disabled'}>${ic('phone', 16)} Start calling</button><button class="btn" data-edit="${L.id}">${ic('edit', 16)}</button></div></div>`; }).join('')}</div>` : empty('phone', 'No call lists yet', 'A call list is a saved group of contacts plus the script to use on them.', `<button class="btn pri" id="nl2">Create a call list</button>`)) +
      `<div class="card pad mt24"><h3 class="mb8">The calling playbook</h3><div class="grid g3" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">${[['Speed wins', 'Call new leads within 5 minutes. Contact rates fall off a cliff after that.'], ['Call in blocks', 'Do 45–60 minutes of nothing but calls. Don’t switch tasks mid-block.'], ['Triple-touch', 'Call → leave voicemail → text → call again later in the day. Then email.'], ['Know your numbers', 'Benchmarks: ~25–40% connect, ~10–20% of connects book. Track yours.']].map(([a, b]) => `<div><b class="sm">${a}</b><p class="xs mut">${b}</p></div>`).join('')}</div>${help('<b>Compliance:</b> only call people who opted in, honour do-not-call requests (mark them DNC here), respect calling hours (8am–9pm local) and your local laws (TCPA / DNC list in the US). PILOT opens your phone’s dialer — calls are made through your own carrier or softphone app.')}</div>`;
    bindQuickDial(); $('#nl')?.addEventListener('click', () => listForm()); $('#nl2')?.addEventListener('click', () => listForm());
  };
  const listForm = (L = null) => {
    const s = db(), tags = [...new Set(s.contacts.flatMap(c => c.tags))].sort(), m = modal({ title: L ? 'Edit call list' : 'New call list', size: 'lg', body: `<div class="frm" id="lf">${fld('Name', inp('name', L?.name || ''))}<div class="frm c2">${fld('Who goes on this list?', sel('tag', [['', 'Everyone with a phone'], ...tags.map(t => [t, 'Tagged: ' + t])], L?.filter?.tag || ''))}${fld('Status', sel('status', [['', 'Any'], 'lead', 'prospect', 'lost'], L?.filter?.status || ''))}</div>${fld('Call script (use {{first_name}}, {{business}}…)', txa('script', L?.script || callScript(kitVars()), 12))}</div>`, actions: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Save', cls: 'pri', onClick: () => { const f = Object.fromEntries($$('#lf [name]', m.el).map(i => [i.name, i.value])); if (!f.name) return false; const filter = {}; if (f.tag) filter.tag = f.tag; if (f.status) filter.status = f.status; mutate(st => { if (L) Object.assign(st.callLists.find(x => x.id === L.id), { name: f.name, filter, script: f.script }); else st.callLists.push({ id: uid('cl'), name: f.name, filter, script: f.script, created: Date.now() }); }); lists(); } }] });
  };
  const start = id => {
    const s = db(), L = s.callLists.find(x => x.id === id); if (!L) return lists(); lid = id;
    const called = new Set(s.calls.filter(c => c.listId === id && Date.now() - c.ts < 864e5).map(c => c.contactId));
    queue = members(L).filter(c => !called.has(c.id)).sort((a, b) => (b.score || 0) - (a.score || 0) || b.created - a.created); qi = 0; session = { start: Date.now(), n: 0, conn: 0, booked: 0 };
    if (!queue.length) { toast('Everyone on this list was already called today', 'err'); return lists(); }
    card();
  };
  const card = () => {
    const s = db(), L = s.callLists.find(x => x.id === lid), c = queue[qi];
    if (!c) return done();
    const hist = s.activities.filter(a => a.contactId === c.id).slice(0, 4), script = merge(L.script || '', c);
    root.innerHTML = pageHead(`<span class="mut" style="cursor:pointer" id="bk">Dialer /</span> ${esc(L.name)}`, `Contact ${qi + 1} of ${queue.length} · ${session.n} dialed · ${session.conn} connected · ${session.booked} booked`, `<button class="btn ghost" id="end">End session</button>`) + `<div class="prog mb16"><i style="width:${qi / queue.length * 100}%"></i></div><div class="grid" style="grid-template-columns:minmax(0,380px) minmax(0,1fr);align-items:start" id="dg"><div class="col">
      <div class="card pad tc"><div style="display:flex;justify-content:center">${avatar(fullName(c), 'xl')}</div><h2 class="mt8">${esc(fullName(c))}</h2><div class="mut sm">${esc(c.company || '')}</div><div class="row wrap gap6" style="justify-content:center;margin:8px 0">${badge(c.status)}${c.tags.slice(0, 3).map(t => badge(esc(t))).join('')}</div><button class="btn pri lg block mt8" id="dial" style="font-size:18px;padding:16px">${ic('phone', 20)} ${esc(prettyPhone(c.phone))}</button>${cfg().myPhone ? `<div class="xs mut mt8">Calling from ${esc(prettyPhone(cfg().myPhone))}</div>` : `<a class="xs mt8" href="#/settings/calling" style="color:var(--brand2);display:block">Add your phone number →</a>`}<div class="row mt8" style="justify-content:center"><button class="btn sm" id="dsms">${ic('message', 14)} Text</button><a class="btn sm" href="#/contacts/${c.id}" target="_blank">${ic('user', 14)} Profile</a></div></div>
      <div class="card pad"><h4 class="mb8">Log the outcome</h4><div class="grid" style="grid-template-columns:1fr 1fr;gap:8px">${OUT.map(([k, l, i]) => `<button class="btn" data-out="${k}">${ic(i, 15)} ${l}</button>`).join('')}</div><textarea class="inp mt8" id="cn" rows="2" placeholder="Notes (saved to timeline)…"></textarea><button class="btn ghost sm mt8" id="skip">Skip →</button></div>
      <div class="card pad"><h4 class="mb8">History</h4>${hist.map(a => `<div class="xs mut" style="padding:3px 0">${fmt.ago(a.ts)} · ${esc(a.text)}</div>`).join('') || '<p class="xs mut">First touch.</p>'}</div></div>
      <div class="card pad"><h4 class="mb8">Your script</h4><div class="prose-app sm pl" style="max-height:70vh;overflow:auto">${esc(script).replace(/\n/g, '<br>').replace(/(^|<br>)([A-Z][A-Z0-9 &'’()\/→·-]{5,})(?=<br>|$)/g, '$1<b style="color:var(--brand2)">$2</b>')}</div></div></div>`;
    if (innerWidth < 900) $('#dg').style.gridTemplateColumns = '1fr';
    $('#bk').onclick = () => { if (session.n) done(); else lists(); }; $('#end').onclick = done; $('#skip').onclick = () => { qi++; card(); };
    $('#dial').onclick = () => { track('call'); placeCall({ to: c.phone, name: fullName(c), contact: c }); };
    const ds = $('#dsms'); if (ds) ds.onclick = () => openSms({ to: c.phone, body: merge('Hey {{first_name}}, it’s {{business}} — sorry I missed you. What’s a good time for a quick call?', c), name: fullName(c) });
  };
  const outcome = k => {
    const c = queue[qi], note = $('#cn').value.trim(), label = OUT.find(o => o[0] === k)[1];
    mutate(s => { s.calls.push({ id: uid('call'), contactId: c.id, listId: lid, outcome: k, ts: Date.now(), note }); const x = s.contacts.find(y => y.id === c.id); x.lastContact = Date.now(); });
    log(c.id, 'call', `Call: ${label}${note ? ' — ' + note : ''}`); session.n++;
    if (['connected', 'interested', 'booked'].includes(k)) session.conn++;
    if (k === 'interested') { addTag(c.id, 'interested'); const d = db().deals.find(d => d.contactId === c.id && d.stage === 'new'); if (d) moveDeal(d.id, 'contacted'); }
    if (k === 'booked') { session.booked++; addTag(c.id, 'booked'); const d = db().deals.find(d => d.contactId === c.id && !['won', 'lost'].includes(d.stage)); if (d) moveDeal(d.id, 'booked'); mutate(s => s.appointments.push({ id: uid('ap'), contactId: c.id, title: 'Call — ' + fullName(c), start: Date.now() + 864e5, mins: 30, type: 'call', status: 'scheduled' })); toast('Marked booked — set the exact time in Calendar', 'ok'); }
    if (k === 'vm') addTask({ title: 'Follow up (left voicemail)', due: Date.now() + 36e5 * 4, contactId: c.id, type: 'call' });
    if (k === 'later') addTask({ title: 'Call back', due: Date.now() + 864e5, contactId: c.id, type: 'call' });
    if (k === 'bad') mutate(s => { const x = s.contacts.find(y => y.id === c.id); x.dnc = true; s.enrollments.forEach(e => { if (e.contactId === c.id) e.status = 'stopped'; }); });
    qi++; card();
  };
  const done = () => {
    const mins = Math.max(1, Math.round((Date.now() - session.start) / 6e4));
    root.innerHTML = pageHead('Session complete', '') + `<div class="card pad tc" style="max-width:520px;margin:20px auto"><div class="grid" style="grid-template-columns:repeat(3,1fr);gap:12px">${[['Dialed', session.n], ['Connected', session.conn], ['Booked', session.booked]].map(([l, v]) => `<div><b style="font-size:30px">${v}</b><div class="xs mut">${l}</div></div>`).join('')}</div><p class="mut sm mt16">${mins} min · ${session.n ? Math.round(session.n / mins * 60) : 0} dials/hour</p><div class="row mt16" style="justify-content:center"><a class="btn" href="#/today">Go to Today</a><button class="btn pri" id="back">Back to call lists</button></div></div>`; $('#back').onclick = lists;
  };
  if (parts[0] && db().callLists.some(l => l.id === parts[0])) start(parts[0]); else lists();
  on(root, 'click', '[data-start]', (e, t) => start(t.dataset.start)); on(root, 'click', '[data-edit]', (e, t) => listForm(db().callLists.find(x => x.id === t.dataset.edit)));
  on(root, 'click', '[data-dl]', async (e, t) => { if (await confirmBox('Delete this call list? (Contacts are kept.)', { yes: 'Delete' })) { mutate(s => { s.callLists = s.callLists.filter(x => x.id !== t.dataset.dl); }); lists(); } });
  on(root, 'click', '[data-out]', (e, t) => outcome(t.dataset.out));
}
