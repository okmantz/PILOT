import { $, $$, on, ic } from '../core/dom.js';
import { db, mutate, log, save } from '../core/store.js';
import { pageHead, esc, toast, modal, empty, confirmBox, fld, inp, txa, sel, badge, avatar, menu, pickFile } from '../core/ui.js';
import { uid, fmt, parseCSV, toCSV, readFile, download, debounce } from '../core/util.js';
import { upsertContact, filterContacts, fullName, contactById, removeContact, addTag, createDeal, addTask, enroll, stageOf, mailto, smsto, tel, merge, MERGE_FIELDS } from '../engine/crm.js';

const STATUS = ['lead', 'prospect', 'customer', 'lost'];
const SC = { lead: 'info', prospect: 'warn', customer: 'ok', lost: 'bad' };
const ICONS = { created: 'user', tag: 'tag', deal: 'dollar', stage: 'flag', sequence: 'zap', email: 'mail', sms: 'message', call: 'phone', note: 'edit', form: 'form', task: 'check' };

export default function contacts(root, { parts, query, go }) {
  const F = { q: '', tag: '', status: '', source: '' }; let sel_ = new Set(), sort = 'created', dir = -1;
  const list = () => { const s = db(), r = filterContacts(s.contacts, F); return r.sort((a, b) => { const x = sort === 'name' ? fullName(a).toLowerCase() : a[sort] || 0, y = sort === 'name' ? fullName(b).toLowerCase() : b[sort] || 0; return (x > y ? 1 : x < y ? -1 : 0) * dir; }); };
  /* ------- list view ------- */
  const view = () => {
    const s = db(), tags = [...new Set(s.contacts.flatMap(c => c.tags))].sort(), srcs = [...new Set(s.contacts.map(c => c.source))].sort();
    root.innerHTML = pageHead('Contacts', `${s.contacts.length} people · your single source of truth for every lead and customer.`, `<button class="btn" id="imp">${ic('upload', 16)} Import</button><button class="btn" id="exp">${ic('download', 16)} Export</button><button class="btn pri" id="add">${ic('plus', 16)} Add contact</button>`) + `
    <div class="card pad mb16"><div class="row wrap"><div class="search" style="flex:1;min-width:200px">${ic('search', 16)}<input class="inp" id="q" placeholder="Search name, email, phone, tag…" value="${esc(F.q)}"></div><select class="inp" id="fs" style="width:auto"><option value="">All statuses</option>${STATUS.map(x => `<option ${F.status === x ? 'selected' : ''}>${x}</option>`).join('')}</select><select class="inp" id="ft" style="width:auto"><option value="">All tags</option>${tags.map(x => `<option ${F.tag === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select><select class="inp" id="fo" style="width:auto"><option value="">All sources</option>${srcs.map(x => `<option ${F.source === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></div></div><div id="bulk"></div><div id="tb"></div>`;
    $('#q').oninput = debounce(e => { F.q = e.target.value; table(); }, 150);
    $('#fs').onchange = e => { F.status = e.target.value; table(); }; $('#ft').onchange = e => { F.tag = e.target.value; table(); }; $('#fo').onchange = e => { F.source = e.target.value; table(); };
    $('#add').onclick = () => contactForm(); $('#imp').onclick = importCSV; $('#exp').onclick = () => { const r = list(); download('contacts.csv', toCSV([['Name', 'Email', 'Phone', 'Company', 'Status', 'Source', 'Tags', 'Score', 'Created'], ...r.map(c => [c.name, c.email, c.phone, c.company, c.status, c.source, c.tags.join('|'), c.score, new Date(c.created).toISOString()])]), 'text/csv'); };
    table();
  };
  const table = () => {
    const r = list(), s = db(), box = $('#tb'); if (!box) return;
    if (!s.contacts.length) { box.innerHTML = empty('users', 'No contacts yet', 'Contacts appear automatically when someone fills out one of your forms. You can also add people manually, import a CSV, or load demo data from Settings.', `<button class="btn pri" id="add2">${ic('plus', 16)} Add your first contact</button>`); $('#add2').onclick = () => contactForm(); return; }
    const th = (k, l) => `<th data-sort="${k}" style="cursor:pointer">${l}${sort === k ? (dir > 0 ? ' ↑' : ' ↓') : ''}</th>`;
    box.innerHTML = `<div class="tbl-w"><table class="tbl"><thead><tr><th style="width:36px"><input type="checkbox" id="all"></th>${th('name', 'Name')}<th class="hm">Contact</th>${th('status', 'Status')}${th('score', 'Score')}<th class="hm">Tags</th><th class="hm">Source</th>${th('created', 'Added')}</tr></thead><tbody>${r.slice(0, 300).map(c => `<tr class="clk" data-id="${c.id}"><td><input type="checkbox" data-sel="${c.id}" ${sel_.has(c.id) ? 'checked' : ''}></td><td><div class="row">${avatar(fullName(c))}<div style="min-width:0"><b class="ell">${esc(fullName(c))}</b><div class="xs mut ell">${esc(c.company || '')}</div></div></div></td><td class="hm"><div class="sm">${esc(c.email || '')}</div><div class="xs mut">${esc(c.phone || '')}</div></td><td>${badge(c.status, SC[c.status])}</td><td><b>${c.score || 0}</b></td><td class="hm">${c.tags.slice(0, 3).map(t => badge(esc(t))).join(' ')}</td><td class="hm sm mut">${esc(c.source)}</td><td class="sm mut">${fmt.ago(c.created)}</td></tr>`).join('') || `<tr><td colspan="8" class="tc mut" style="padding:30px">No contacts match these filters.</td></tr>`}</tbody></table></div>${r.length > 300 ? `<p class="xs mut mt8">Showing first 300 of ${r.length}. Use search to narrow.</p>` : ''}`;
    bulk();
  };
  const bulk = () => { const b = $('#bulk'); if (!b) return; b.innerHTML = sel_.size ? `<div class="card pad mb16 row wrap" style="border-color:var(--brand)"><b>${sel_.size} selected</b><span class="sp"></span><button class="btn sm" id="bt">${ic('tag', 14)} Tag</button><button class="btn sm" id="bs">${ic('zap', 14)} Add to sequence</button><button class="btn sm" id="bd">${ic('trash', 14)} Delete</button><button class="btn sm ghost" id="bx">Clear</button></div>` : ''; if (!sel_.size) return;
    $('#bx').onclick = () => { sel_.clear(); table(); };
    $('#bt').onclick = async () => { const t = prompt('Tag to add'); if (t) { sel_.forEach(id => addTag(id, t.trim())); toast('Tagged ' + sel_.size); table(); } };
    $('#bs').onclick = e => { const sq = db().sequences; if (!sq.length) return toast('Create a sequence first (Outreach)', 'err'); menu(e.currentTarget, sq.map(q => ({ label: q.name, onClick: () => { let n = 0; sel_.forEach(id => { if (enroll(id, q.id)) n++; }); toast(`Enrolled ${n} contacts`); sel_.clear(); table(); } }))); };
    $('#bd').onclick = async () => { if (await confirmBox(`Delete ${sel_.size} contacts and their deals/tasks?`, { yes: 'Delete' })) { [...sel_].forEach(removeContact); sel_.clear(); table(); } };
  };
  const contactForm = (c = null, after) => {
    const m = modal({ title: c ? 'Edit contact' : 'Add contact', size: 'lg', body: `<div class="frm" id="cf"><div class="frm c2">${fld('Name', inp('name', c?.name || ''))}${fld('Company', inp('company', c?.company || ''))}</div><div class="frm c2">${fld('Email', inp('email', c?.email || '', 'type="email"'))}${fld('Phone', inp('phone', c?.phone || '', 'type="tel"'))}</div><div class="frm c2">${fld('Status', sel('status', STATUS, c?.status || 'lead'))}${fld('Source', inp('source', c?.source || 'Manual'))}</div>${fld('Tags (comma separated)', inp('tags', (c?.tags || []).join(', ')))}${fld('Notes', txa('notes', c?.notes || '', 3))}${c ? '' : `<label class="row sm"><input type="checkbox" name="deal" checked> Also create a deal in the pipeline</label>`}</div>`, actions: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Save', cls: 'pri', onClick: () => {
      const f = Object.fromEntries($$('#cf [name]', m.el).map(i => [i.name, i.type === 'checkbox' ? i.checked : i.value.trim()])); if (!f.name && !f.email && !f.phone) { toast('Add a name, email or phone', 'err'); return false; }
      const tags = f.tags.split(',').map(x => x.trim()).filter(Boolean);
      if (c) { mutate(s => { const x = s.contacts.find(y => y.id === c.id); Object.assign(x, { name: f.name, company: f.company, email: f.email.toLowerCase(), phone: f.phone, status: f.status, source: f.source, notes: f.notes, tags }); }); toast('Saved'); after ? after() : table();
      } else { const { contact, isNew } = upsertContact({ name: f.name, company: f.company, email: f.email, phone: f.phone, source: f.source, notes: f.notes, tags }); mutate(s => { s.contacts.find(y => y.id === contact.id).status = f.status; }); if (f.deal && isNew) createDeal(contact.id); toast(isNew ? 'Contact added' : 'Merged into existing contact'); go('/contacts/' + contact.id); }
    } }] });
  };
  const importCSV = async () => {
    const file = await pickFile('.csv,text/csv'); if (!file) return; const rows = parseCSV(await readFile(file, 'text')); if (rows.length < 2) return toast('That file looks empty', 'err');
    const head = rows[0].map(h => h.toLowerCase().trim()), find = (...k) => head.findIndex(h => k.some(x => h.includes(x)));
    const map = { name: find('full name', 'name'), first: find('first'), last: find('last'), email: find('email', 'e-mail'), phone: find('phone', 'mobile', 'cell'), company: find('company', 'business', 'organization'), tags: find('tag') };
    let n = 0, dup = 0; mutate(() => { rows.slice(1).forEach(r => { const g = i => i >= 0 ? (r[i] || '').trim() : ''; const name = g(map.name) || [g(map.first), g(map.last)].filter(Boolean).join(' '); if (!name && !g(map.email) && !g(map.phone)) return; const { isNew } = upsertContact({ name, email: g(map.email), phone: g(map.phone), company: g(map.company), source: 'CSV import', tags: g(map.tags).split(/[|;,]/).map(x => x.trim()).filter(Boolean) }, { silent: true }); isNew ? n++ : dup++; }); });
    toast(`Imported ${n} new · ${dup} merged with existing`); view();
  };
  /* ------- detail view ------- */
  const detail = id => {
    const s = db(), c = contactById(id); if (!c) { go('/contacts'); return; }
    const deals = s.deals.filter(d => d.contactId === id), tasks = s.tasks.filter(t => t.contactId === id && !t.done), acts = s.activities.filter(a => a.contactId === id).slice(0, 80), enr = s.enrollments.filter(e => e.contactId === id && e.status === 'active');
    const acts_ = `<button class="btn" data-act="email" ${c.email ? '' : 'disabled'}>${ic('mail', 16)} Email</button><button class="btn" data-act="sms" ${c.phone ? '' : 'disabled'}>${ic('message', 16)} Text</button><button class="btn pri" data-act="call" ${c.phone ? '' : 'disabled'}>${ic('phone', 16)} Call</button>`;
    root.innerHTML = pageHead(`<span class="mut" style="cursor:pointer" id="bk">Contacts /</span> ${esc(fullName(c))}`, '', `${acts_}<button class="icb" id="mo">${ic('more', 18)}</button>`) + `<div class="grid" style="grid-template-columns:minmax(0,340px) minmax(0,1fr);align-items:start" id="dg">
    <div class="col"><div class="card pad"><div class="row mb16">${avatar(fullName(c), 'lg')}<div style="min-width:0"><h3 class="ell">${esc(fullName(c))}</h3><div class="row wrap gap6">${badge(c.status, SC[c.status])}${c.dnc ? badge('Do not contact', 'bad') : ''}</div></div></div>
      <div class="list sm">${[['mail', c.email, c.email ? `mailto:${c.email}` : ''], ['phone', c.phone, c.phone ? tel(c.phone) : ''], ['building', c.company], ['link', c.source ? 'Source: ' + c.source : ''], ['clock', 'Added ' + fmt.date(c.created)], ['chat', c.lastContact ? 'Last contact ' + fmt.ago(c.lastContact) : 'Never contacted']].filter(x => x[1]).map(([i, t, h]) => `<div class="row" style="padding:5px 0">${ic(i, 15, 'mut')}${h ? `<a href="${h}">${esc(t)}</a>` : `<span>${esc(t)}</span>`}</div>`).join('')}</div>
      ${Object.keys(c.utm || {}).length ? `<div class="xs mut mt8">Attribution: ${Object.entries(c.utm).map(([k, v]) => `${esc(k.replace('utm_', ''))}=${esc(v)}`).join(' · ')}</div>` : ''}
      <div class="hr"></div><div class="row wrap gap6" id="tgs">${c.tags.map(t => `<span class="chip on">${esc(t)} <button class="icb" data-rt="${esc(t)}" style="width:18px;height:18px">${ic('x', 12)}</button></span>`).join('')}<button class="chip" id="at">+ tag</button></div>
      <div class="hr"></div><div class="row jb"><span class="sm mut">Lead score</span><b>${c.score || 0}</b></div></div>
      <div class="card pad"><div class="row jb mb8"><h4>Deals</h4><button class="btn sm" id="nd">${ic('plus', 14)}</button></div>${deals.map(d => `<div class="row jb sm" style="padding:6px 0"><div style="min-width:0"><b class="ell">${esc(d.title)}</b><div class="xs mut">${fmt.money(d.value)}</div></div><select class="inp" data-ds="${d.id}" style="width:auto;padding:4px 8px">${s.stages.map(st => `<option value="${st.id}" ${d.stage === st.id ? 'selected' : ''}>${esc(st.name)}</option>`).join('')}</select></div>`).join('') || '<p class="mut sm">No deals yet.</p>'}</div>
      ${enr.length ? `<div class="card pad"><h4 class="mb8">In sequences</h4>${enr.map(e => `<div class="sm row jb"><span>${esc(s.sequences.find(q => q.id === e.seqId)?.name || '')}</span><button class="btn sm ghost" data-stop="${e.id}">Stop</button></div>`).join('')}</div>` : ''}</div>
    <div class="col"><div class="card pad"><div class="row mb8"><textarea class="inp" id="note" rows="2" placeholder="Add a note, call summary or next step…" style="flex:1"></textarea><button class="btn pri" id="sn">Add</button></div>${c.notes ? `<div class="callout mt8"><div class="sm pl">${esc(c.notes)}</div></div>` : ''}</div>
      <div class="card pad"><div class="row jb mb8"><h4>Tasks</h4><button class="btn sm" id="nt">${ic('plus', 14)} Task</button></div>${tasks.map(t => `<label class="row sm" style="padding:6px 0"><input type="checkbox" data-td="${t.id}"><span style="flex:1">${esc(t.title)}</span><span class="xs ${t.due < Date.now() ? '' : 'mut'}" style="${t.due < Date.now() ? 'color:var(--bad)' : ''}">${fmt.short(t.due)}</span></label>`).join('') || '<p class="mut sm">No open tasks.</p>'}</div>
      <div class="card pad"><h4 class="mb16">Timeline</h4><div class="tl">${acts.map(a => `<div class="row" style="align-items:flex-start;padding:8px 0;border-bottom:1px solid var(--line)"><span class="step-n">${ic(ICONS[a.type] || 'dot', 13)}</span><div style="flex:1;min-width:0"><div class="sm">${esc(a.text)}</div><div class="xs mut">${fmt.time ? fmt.time(a.ts) : fmt.ago(a.ts)}</div></div></div>`).join('') || '<p class="mut sm">Nothing yet.</p>'}</div></div></div></div>`;
    if (innerWidth < 900) $('#dg').style.gridTemplateColumns = '1fr';
    $('#bk').onclick = () => go('/contacts');
    $('#mo').onclick = e => menu(e.currentTarget, [{ label: 'Edit', icon: 'edit', onClick: () => contactForm(c, () => detail(id)) }, { label: c.dnc ? 'Allow contact again' : 'Mark do-not-contact', icon: 'x', onClick: () => { mutate(st => { const x = st.contacts.find(y => y.id === id); x.dnc = !x.dnc; if (x.dnc) st.enrollments.forEach(e => { if (e.contactId === id) e.status = 'stopped'; }); }); detail(id); } }, { label: 'Delete', icon: 'trash', danger: true, onClick: async () => { if (await confirmBox('Delete this contact?', { yes: 'Delete' })) { removeContact(id); go('/contacts'); } } }]);
    $('#sn').onclick = () => { const v = $('#note').value.trim(); if (!v) return; mutate(() => { log(id, 'note', v); contactById(id).lastContact = Date.now(); }); detail(id); };
    $('#at').onclick = () => { const t = prompt('Tag name'); if (t) { addTag(id, t.trim()); detail(id); } };
    $('#nd').onclick = () => { createDeal(id); detail(id); toast('Deal created'); };
    $('#nt').onclick = () => taskForm(id);
    on(root, 'click', '[data-rt]', (e, t) => { mutate(st => { const x = st.contacts.find(y => y.id === id); x.tags = x.tags.filter(z => z !== t.dataset.rt); }); detail(id); });
    on(root, 'change', '[data-ds]', async (e, t) => { const { moveDeal } = await import('../engine/crm.js'); moveDeal(t.dataset.ds, t.value); detail(id); });
    on(root, 'change', '[data-td]', (e, t) => { mutate(st => { st.tasks.find(x => x.id === t.dataset.td).done = true; }); detail(id); });
    on(root, 'click', '[data-stop]', (e, t) => { mutate(st => { st.enrollments.find(x => x.id === t.dataset.stop).status = 'stopped'; }); detail(id); });
    on(root, 'click', '[data-act]', (e, t) => comm(c, t.dataset.act, () => detail(id)));
  };
  const taskForm = id => { const m = modal({ title: 'New task', body: `<div class="frm" id="tf">${fld('What needs to happen?', inp('title', ''))}${fld('Due', inp('due', new Date(Date.now() + 864e5).toISOString().slice(0, 10), 'type="date"'))}${fld('Type', sel('type', ['todo', 'call', 'email', 'text'], 'todo'))}</div>`, actions: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Add task', cls: 'pri', onClick: () => { const f = Object.fromEntries($$('#tf [name]', m.el).map(i => [i.name, i.value])); if (!f.title) return false; addTask({ title: f.title, due: new Date(f.due + 'T09:00').getTime(), contactId: id, type: f.type }); detail(id); } }] }); };
  /* compose email / sms with templates */
  const comm = (c, kind, after) => {
    const s = db(), tpls = kind === 'email' ? s.emailTemplates : (s.smsTemplates || []), isE = kind === 'email';
    if (kind === 'call') { mutate(() => { log(c.id, 'call', 'Call started'); c.lastContact = Date.now(); }); location.href = tel(c.phone); setTimeout(() => { modal({ title: 'How did the call go?', body: `<div class="frm" id="oc">${fld('Outcome', sel('o', ['Connected — interested', 'Connected — not now', 'Booked a call', 'Left voicemail', 'No answer', 'Wrong number'], 'Connected — interested'))}${fld('Notes', txa('n', '', 3))}</div>`, actions: [{ label: 'Skip', cls: 'ghost' }, { label: 'Log it', cls: 'pri', onClick: () => { const o = $('#oc [name=o]').value, n = $('#oc [name=n]').value; mutate(() => log(c.id, 'call', `Call: ${o}${n ? ' — ' + n : ''}`)); after(); } }] }); }, 600); return; }
    const m = modal({ title: isE ? 'Email ' + firstOf(c) : 'Text ' + firstOf(c), size: 'lg', body: `<div class="frm" id="cm">${tpls.length ? fld('Template', sel('t', [['', 'Start from scratch'], ...tpls.map(t => [t.id, t.name])], '')) : ''}${isE ? fld('Subject', inp('subject', '')) : ''}${fld('Message', txa('body', '', isE ? 9 : 4))}<p class="xs mut">Merge fields: ${MERGE_FIELDS.map(f => `{{${f}}}`).join(' ')}. This opens your own ${isE ? 'email' : 'messaging'} app with the message ready to send.</p></div>`, actions: [{ label: 'Cancel', cls: 'ghost' }, { label: isE ? 'Open in email app' : 'Open in messages', cls: 'pri', onClick: () => { const sb = merge($('#cm [name=subject]')?.value || '', c), bd = merge($('#cm [name=body]').value, c); mutate(() => { log(c.id, kind, `${isE ? 'Email' : 'Text'} sent: ${sb || bd.slice(0, 50)}`); c.lastContact = Date.now(); }); location.href = isE ? mailto(c.email, sb, bd) : smsto(c.phone, bd); after(); } }] });
    const t = $('#cm [name=t]'); if (t) t.onchange = () => { const x = tpls.find(y => y.id === t.value); if (x) { if (isE) $('#cm [name=subject]').value = x.subject || ''; $('#cm [name=body]').value = x.body || ''; } };
  };
  const firstOf = c => String(fullName(c)).split(' ')[0];
  const rid = parts[0];
  if (rid) detail(rid); else { view(); if (query.new) contactForm(); }
  on(root, 'click', '[data-sort]', (e, t) => { const k = t.dataset.sort; if (sort === k) dir *= -1; else { sort = k; dir = k === 'name' ? 1 : -1; } table(); });
  on(root, 'click', 'tr[data-id]', (e, t) => { if (e.target.closest('input')) return; go('/contacts/' + t.dataset.id); });
  on(root, 'change', '[data-sel]', (e, t) => { t.checked ? sel_.add(t.dataset.sel) : sel_.delete(t.dataset.sel); bulk(); });
  on(root, 'change', '#all', (e, t) => { list().slice(0, 300).forEach(c => t.checked ? sel_.add(c.id) : sel_.delete(c.id)); table(); });
}
export { contacts };
