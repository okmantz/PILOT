import { $, on, ic } from '../core/dom.js';
import { db, mutate, hooks } from '../core/store.js';
import { pageHead, esc, toast, badge, help, confirmBox, modal } from '../core/ui.js';
import { uid, copy } from '../core/util.js';
import { kpis, tabs, formModal, day, money, guide, table, dateIn, dateOut, statusPill } from '../core/ui2.js';
import { requireGithub, ghConnected } from './githubwizard.js';
import { pushFiles } from './publish.js';
import { signPage } from '../engine/publicpages.js';
import { DOC_TYPES, DOC_TEMPLATES, PAYMENT_TERMS } from '../data/doctemplates.js';
import { newProposal, totals, docHtml, lineTotal, starterItems } from '../engine/proposal.js';
import { DESIGNS, designThumb, standalone } from '../engine/docdesign.js';
import { contactById, fullName, addTask, createDeal } from '../engine/crm.js';
import { syncNow } from '../engine/sync.js';

const ST = { draft: ['Draft', ''], review: ['Needs approval', 'warn'], sent: ['Sent', 'info'], viewed: ['Viewed', 'info'], signed: ['Signed', 'ok'], declined: ['Declined', 'bad'], expired: ['Expired', 'bad'] };
const status = p => p.status === 'sent' && p.expires && p.expires < Date.now() ? 'expired' : p.status || 'draft';
const typeName = t => (DOC_TYPES.find(x => x[0] === t) || [, 'Proposal'])[1];

export default function proposals(root, { parts, query }) {
  let tab = query.tab || 'all', openId = parts[0] || '';
  const P = () => db().proposals, get = id => P().find(x => x.id === id);
  const draw = () => openId && get(openId) ? editor(get(openId)) : list();

  function list() {
    const L = P().slice().sort((a, b) => b.updated - a.updated), f = tab === 'all' ? L : L.filter(p => (tab === 'open' ? ['sent', 'viewed', 'review'].includes(status(p)) : status(p) === tab));
    const won = L.filter(p => status(p) === 'signed'), out = L.filter(p => ['sent', 'viewed'].includes(status(p)));
    root.innerHTML = pageHead('Proposals & Contracts', 'Create a proposal, send one link, and the client signs on their phone. The deal moves to Won automatically.', `<button class="btn pri" id="new">${ic('plus', 16)} New document</button>`) +
      kpis([['Signed', won.length, money(won.reduce((a, p) => a + (p.total || 0), 0)) + ' won', 'ok'], ['Waiting', out.length, money(out.reduce((a, p) => a + (p.total || 0), 0)) + ' pending'], ['Win rate', (L.filter(p => p.sentAt).length ? Math.round(won.length / L.filter(p => p.sentAt).length * 100) : 0) + '%'], ['Drafts', L.filter(p => status(p) === 'draft').length]]) +
      (L.length ? '' : guide('Start with a template', 'Pick Proposal, Quote, Service agreement, SOW, NDA or Retainer. PILOT fills in your business and the client details. You only edit the parts that are specific.')) +
      tabs([['all', 'All'], ['open', 'Waiting'], ['signed', 'Signed'], ['draft', 'Drafts']], tab) +
      table([{ h: 'Document', v: r => `<b>${esc(r.title)}</b><div class="xs mut">${typeName(r.type)} · v${r.version || 1}</div>` }, { h: 'Client', v: r => { const c = contactById(r.contactId); return c ? esc(fullName(c)) : '—'; } }, { h: 'Status', v: r => statusPill(status(r), ST) }, { h: 'Value', r: 1, v: r => money(r.total || 0) }, { h: 'Updated', v: r => day(r.updated) }], f.map(x => ({ ...x, _id: x.id })), { empty: 'No documents here yet.', rowAttr: 'data-open' });
  }

  function editor(p) {
    const T = totals(p), c = contactById(p.contactId), st = status(p), locked = st === 'signed';
    root.innerHTML = `<div class="row jb wrap mb16" style="gap:8px"><button class="btn ghost" id="back">${ic('chevL', 16)} All documents</button><div class="row wrap" style="gap:8px">${statusPill(st, ST)}<button class="btn" id="prev">${ic('eye', 16)} Preview</button>${locked ? '' : `<button class="btn pri" id="send">${ic('send', 16)} ${p.publishedUrl ? 'Update & get link' : 'Publish & get signing link'}</button>`}</div></div>
    <div class="card pad"><div class="frm c2"><div><label class="lbl">Title</label><input class="inp" id="t" value="${esc(p.title)}" ${locked ? 'disabled' : ''}></div><div><label class="lbl">Client</label><select class="inp" id="cl" ${locked ? 'disabled' : ''}><option value="">Choose a contact</option>${db().contacts.slice(0, 400).map(x => `<option value="${x.id}" ${x.id === p.contactId ? 'selected' : ''}>${esc(fullName(x))}${x.company ? ' · ' + esc(x.company) : ''}</option>`).join('')}</select></div></div>
    <div class="frm c2 mt16"><div><label class="lbl">Valid until</label><input class="inp" type="date" id="ex" value="${dateIn(p.expires)}" ${locked ? 'disabled' : ''}></div><div><label class="lbl">Deposit % on signing</label><input class="inp" type="number" id="dp" value="${p.depositPct || 0}" ${locked ? 'disabled' : ''}></div></div>
    <label class="lbl mt16">Document text <span class="xs mut">(edit the bracketed parts)</span></label><div id="body" class="inp" contenteditable="${!locked}" style="min-height:260px;padding:14px;line-height:1.6;overflow:auto">${p.body || ''}</div></div>
    <div class="card pad mt16"><div class="row jb wrap" style="gap:8px"><h3>Design</h3><span class="xs mut">Uses your brand colours. Tap to preview it on this document.</span></div><div class="dz-pick mt8">${DESIGNS.map(d => `<button type="button" class="dz-opt ${(p.design || 'executive') === d.id ? 'on' : ''}" data-design="${d.id}" ${locked ? 'disabled' : ''} aria-label="${d.name}">${designThumb(d.id, db().brand, p.accent, 84)}<b>${d.name}</b><span>${d.tag}</span></button>`).join('')}</div><div class="frm c2 mt16"><div><label class="lbl">Subtitle on the cover</label><input class="inp" id="sub" value="${esc(p.subtitle || '')}" ${locked ? 'disabled' : ''}></div><div><label class="lbl">Accent colour <span class="xs mut">(optional)</span></label><div class="row" style="gap:8px"><input type="color" id="acc" value="${p.accent || db().brand.color || '#4f46e5'}" ${locked ? 'disabled' : ''} style="width:48px;height:42px;padding:2px"><button class="btn sm ghost" id="accx" ${locked ? 'disabled' : ''}>Use brand colour</button></div></div></div></div>
    <div class="card pad mt16"><div class="row jb"><h3>Pricing table</h3>${locked ? '' : `<button class="btn sm" id="addl">${ic('plus', 14)} Add line</button>`}</div><p class="xs mut">Tick <b>optional</b> for add-ons the client can switch on while signing. The total updates live.</p>
    ${(p.items || []).map(l => `<div class="card pad mt8"><div class="frm c2"><input class="inp" data-l="${l.id}" data-f="name" placeholder="Item" value="${esc(l.name)}" ${locked ? 'disabled' : ''}><input class="inp" data-l="${l.id}" data-f="desc" placeholder="Short description" value="${esc(l.desc || '')}" ${locked ? 'disabled' : ''}></div><div class="row wrap mt8" style="gap:8px;align-items:center"><input class="inp" type="number" data-l="${l.id}" data-f="qty" value="${l.qty}" style="width:80px" ${locked ? 'disabled' : ''}><span class="mut">×</span><input class="inp" type="number" data-l="${l.id}" data-f="price" value="${l.price}" style="width:130px" ${locked ? 'disabled' : ''}><b style="margin-left:auto">${money(lineTotal(l))}</b><label class="row sm" style="gap:6px"><input type="checkbox" data-l="${l.id}" data-f="optional" ${l.optional ? 'checked' : ''} ${locked ? 'disabled' : ''}> optional</label>${locked ? '' : `<button class="btn sm ghost danger" data-dl="${l.id}">${ic('trash', 14)}</button>`}</div></div>`).join('') || '<p class="sm mut">No lines yet. Add what you are selling.</p>'}
    <div class="frm c2 mt16"><div><label class="lbl">Discount %</label><input class="inp" type="number" id="di" value="${p.discountPct || 0}" ${locked ? 'disabled' : ''}></div><div><label class="lbl">Tax %</label><input class="inp" type="number" id="tx" value="${p.taxPct || 0}" ${locked ? 'disabled' : ''}></div></div>
    <div class="row jb mt16"><span class="mut">Total</span><b style="font-size:22px">${money(T.total)}</b></div>${p.depositPct ? `<div class="row jb"><span class="mut">Deposit due on signing</span><b>${money(T.deposit)}</b></div>` : ''}</div>
    ${p.publishedUrl ? `<div class="card pad mt16"><h3>Signing link</h3><div class="row" style="gap:8px"><input class="inp" id="lnk" readonly value="${esc(p.publishedUrl)}" style="flex:1"><button class="btn" id="cp">${ic('copy', 16)} Copy</button></div><p class="xs mut mt8">Send it by email, text or WhatsApp. When the client signs, click <b>Check for signatures</b> or wait a few minutes.</p><div class="row wrap mt8" style="gap:8px"><button class="btn" id="chk">Check for signatures</button><button class="btn ghost" id="remind">Set a follow-up reminder</button>${c?.email ? `<a class="btn ghost" href="mailto:${encodeURIComponent(c.email)}?subject=${encodeURIComponent(p.title)}&body=${encodeURIComponent('Hi ' + (c.name || '').split(' ')[0] + ',\n\nHere is your document to review and sign:\n' + p.publishedUrl + '\n\nThank you!')}">${ic('mail', 16)} Email it</a>` : ''}</div></div>` : ''}
    ${(p.signatures || []).length ? `<div class="card pad mt16"><h3>Acceptance record</h3>${p.signatures.map(g => `<div class="sm" style="padding:8px 0;border-bottom:1px solid var(--line)"><b>${esc(g.name)}</b> · ${esc(g.email)} · ${new Date(g.ts).toLocaleString()}<div class="xs mut">Version ${g.version} · document fingerprint (SHA-256): <code style="word-break:break-all">${esc(g.hash)}</code></div></div>`).join('')}<p class="xs mut mt8">This record shows who signed which version, when, and a fingerprint of the exact text. Simple e-signatures are generally valid for most business agreements. For high-value or regulated contracts, check with a lawyer.</p></div>` : ''}
    ${(p.history || []).length ? `<details class="card pad mt16"><summary><b>Version history (${p.history.length})</b></summary>${p.history.slice().reverse().map(h => `<div class="sm mut" style="padding:6px 0">v${h.version} · ${day(h.at)} · ${money(h.total)}</div>`).join('')}</details>` : ''}
    <div class="row wrap mt16" style="gap:8px">${locked ? '' : `<button class="btn" id="save">Save changes</button>`}${!locked && st !== 'draft' ? `<button class="btn ghost" id="decl">Mark declined</button>` : ''}<button class="btn ghost" id="dup">Duplicate</button><button class="btn ghost danger" id="del">Delete</button></div>`;
  }
  const collect = (p) => { if (p.status === 'signed') return; const b = $('#body', root); if (!b) return; p.title = $('#t', root).value; p.contactId = $('#cl', root).value; p.expires = dateOut($('#ex', root).value); p.depositPct = +$('#dp', root).value || 0; p.discountPct = +$('#di', root).value || 0; p.taxPct = +$('#tx', root).value || 0; p.body = b.innerHTML; const sb = $('#sub', root); if (sb) p.subtitle = sb.value; };
  const persist = (id, fn) => mutate(s => { const p = s.proposals.find(x => x.id === id); if (!p) return; collect(p); fn && fn(p); p.total = totals(p).total; p.updated = Date.now(); });

  on(root, 'click', '#new', () => {
    const m = formModal({ title: 'New document', save: 'Create', fields: [{ k: 'type', l: 'What are you creating?', t: 'select', o: DOC_TYPES, d: 'proposal' }, { k: 'cid', l: 'For which client?', t: 'select', o: [['', 'Choose later'], ...db().contacts.slice(0, 400).map(c => [c.id, fullName(c) + (c.company ? ' · ' + c.company : '')])] }, { k: 'pt', l: 'Payment terms', t: 'select', o: PAYMENT_TERMS.map(x => [x, x]), d: PAYMENT_TERMS[0] }],
      onSave: d => { const c = contactById(d.cid) || {}, t = newProposal(d.type, c); t.body = t.body.replace(PAYMENT_TERMS[0], d.pt); const id = uid('pr'); mutate(s => { s.proposals.push({ id, type: d.type, title: t.title, body: t.body, contactId: d.cid, subtitle: t.subtitle, design: 'executive', items: starterItems(d.type, uid), status: 'draft', version: 1, history: [], created: Date.now(), updated: Date.now(), expires: Date.now() + 14 * 864e5, depositPct: t.deposit ?? 50, currency: 'USD', discountPct: 0, taxPct: 0, total: 0 }); const x = s.proposals[s.proposals.length - 1]; x.total = totals(x).total; }); openId = id; draw(); } });
  });
  on(root, 'click', '[data-tab]', (e, t) => { tab = t.dataset.tab; draw(); });
  on(root, 'click', '[data-open]', (e, t) => { openId = t.dataset.open; draw(); });
  on(root, 'click', '#back', () => { persist(openId); openId = ''; draw(); });
  on(root, 'click', '#addl', () => { persist(openId, p => p.items.push({ id: uid('l'), name: '', desc: '', qty: 1, price: 0 })); draw(); });
  on(root, 'click', '[data-dl]', (e, t) => { persist(openId, p => { p.items = p.items.filter(l => l.id !== t.dataset.dl); }); draw(); });
  on(root, 'change', '[data-l]', (e, t) => { persist(openId, p => { const l = p.items.find(x => x.id === t.dataset.l), f = t.dataset.f; l[f] = f === 'optional' ? t.checked : ['qty', 'price'].includes(f) ? +t.value || 0 : t.value; }); if (['qty', 'price', 'optional'].includes(t.dataset.f)) draw(); });
  on(root, 'change', '#di,#tx,#dp,#ex,#cl', () => { persist(openId); draw(); });
  on(root, 'click', '#save', () => { persist(openId); toast('Saved'); draw(); });
  const full = id => { const p = get(id), c = contactById(p.contactId) || {}; return docHtml(p, { contact: { name: c.name ? fullName(c) : '', company: c.company, email: c.email } }); };
  on(root, 'click', '#prev', () => { persist(openId); const p = get(openId); modal({ title: 'Preview', size: 'xl', body: `<div class="dz-prev"><div class="dz-sheet">${full(openId)}</div></div>`, actions: [{ label: 'Print / save PDF', onClick: () => { const w = window.open('', '_blank'); if (!w) return toast('Allow pop-ups to print', 'err'); w.document.write(standalone(full(openId), p.title)); w.document.close(); setTimeout(() => w.print(), 500); return false; } }, { label: 'Download HTML', onClick: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([standalone(full(openId), p.title)], { type: 'text/html' })); a.download = (p.title || 'document').replace(/[^\w]+/g, '-') + '.html'; a.click(); return false; } }, { label: 'Close', cls: 'pri' }] }); });
  on(root, 'click', '[data-design]', (e, t) => { persist(openId, p => { p.design = t.dataset.design; }); draw(); $('#prev', root)?.click(); });
  on(root, 'change', '#acc', (e, t) => { persist(openId, p => { p.accent = t.value; }); draw(); });
  on(root, 'click', '#accx', () => { persist(openId, p => { p.accent = ''; }); draw(); });
  on(root, 'click', '#send', async () => {
    persist(openId); const p = get(openId); if (!p.title || !(p.items || []).some(l => l.name)) return toast('Add a title and at least one priced line', 'err');
    if (!p.contactId) return toast('Choose the client first', 'err'); if (!db().settings.hub.ready) return toast('Connect your PILOT Hub first (Settings → Hub) so signatures can be recorded', 'err');
    if (!requireGithub(() => $('#send', root)?.click())) return;
    const btn = $('#send', root); btn.disabled = true; btn.textContent = 'Publishing…';
    try {
      const c = contactById(p.contactId), s = db(), ver = p.sentAt && p.signatures?.length ? (p.version || 1) + 1 : p.version || 1;
      const html = signPage({ brand: s.brand, hub: s.settings.hub.url, doc: { id: p.id, title: p.title, version: ver, expires: p.expires, toName: c.name, toEmail: c.email, total: totals(p).total, currency: p.currency, html: docHtml({ ...p }, { interactive: true, contact: { name: c.name ? fullName(c) : '', company: c.company, email: c.email } }) } });
      const url = (await pushFiles([{ path: 'index.html', html }], 'sign/' + p.id)).replace(/\/$/, '') + '/';
      mutate(st => { const x = st.proposals.find(y => y.id === p.id); x.publishedUrl = url; x.status = x.status === 'draft' || x.status === 'review' ? 'sent' : x.status; x.sentAt = x.sentAt || Date.now(); x.history.push({ version: x.version || 1, at: Date.now(), total: x.total }); const d = st.deals.find(z => z.contactId === x.contactId && !['won', 'lost'].includes(z.stage)) || createDeal(x.contactId, { title: x.title, value: x.total, stage: 'proposal' }); x.dealId = d?.id; });
      toast('Published. Copy the link and send it.'); draw();
    } catch (x) { toast(x.message, 'err'); draw(); }
  });
  on(root, 'click', '#cp', () => copy($('#lnk', root).value).then(() => toast('Link copied')));
  on(root, 'click', '#chk', async () => { try { const n = await syncNow({ quiet: false }); toast(n === null ? 'Unlock your vault and connect the Hub first' : n ? 'Updates received' : 'No signature yet'); draw(); } catch (x) { toast(x.message, 'err'); } });
  on(root, 'click', '#remind', () => { const p = get(openId); addTask({ title: `Follow up on "${p.title}"`, due: Date.now() + 2 * 864e5, contactId: p.contactId }); toast('Follow-up task added for 2 days from now'); });
  on(root, 'click', '#decl', () => { persist(openId, p => { p.status = 'declined'; }); draw(); });
  on(root, 'click', '#dup', () => { persist(openId); const o = get(openId), id = uid('pr'); mutate(s => { s.proposals.push({ ...JSON.parse(JSON.stringify(o)), id, title: o.title + ' (copy)', status: 'draft', signatures: [], publishedUrl: '', sentAt: 0, signedAt: 0, version: 1, history: [], created: Date.now(), updated: Date.now() }); }); openId = id; draw(); });
  on(root, 'click', '#del', async () => { if (await confirmBox('Delete this document?')) { mutate(s => { s.proposals = s.proposals.filter(x => x.id !== openId); }); openId = ''; draw(); } });
  draw();
  if (query.new) setTimeout(() => $('#new', root)?.click(), 0);
}
