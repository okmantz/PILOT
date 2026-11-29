import { $, on, ic } from '../core/dom.js';
import { db, mutate } from '../core/store.js';
import { pageHead, esc, toast, badge, help, confirmBox } from '../core/ui.js';
import { uid, copy } from '../core/util.js';
import { kpis, tabs, formModal, ago, day, money, guide, table } from '../core/ui2.js';
import { requireGithub } from './githubwizard.js';
import { pushFiles } from './publish.js';
import { portalPage } from '../engine/publicpages.js';
import { contactById, fullName } from '../engine/crm.js';
import { syncConfig, syncNow } from '../engine/sync.js';

/* Branded client portal: one private-link page per client with their proposals, invoices, project progress and deliverables,
   plus a box to message, upload files and make requests. Links are long random addresses, so treat them like a private link
   (anyone holding it can view). Do not put anything highly sensitive in a portal. */
const rid = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(36).padStart(2, '0')).join('').slice(0, 20);
export function portalSections(p) {
  const s = db(), cid = p.contactId, sec = [], on_ = p.show || {};
  if (on_.proposals !== false) sec.push({ title: 'Proposals & agreements', items: s.proposals.filter(x => x.contactId === cid && x.publishedUrl).map(x => ({ title: x.title, sub: 'v' + (x.version || 1) + (x.expires && x.status !== 'signed' ? ' · valid until ' + day(x.expires) : ''), badge: x.status === 'signed' ? 'Signed' : 'Needs signature', url: x.publishedUrl, cta: x.status === 'signed' ? 'View' : 'Review & sign' })) });
  if (on_.invoices !== false) sec.push({ title: 'Invoices', items: (s.finance.invoices || []).filter(x => x.contactId === cid && x.status !== 'draft').map(x => ({ title: `Invoice ${x.no}`, sub: `${money(x.total)} · due ${day(x.due)}`, badge: x.status === 'paid' ? 'Paid' : x.status === 'void' ? 'Void' : 'Due', url: x.status === 'paid' || x.status === 'void' ? '' : x.payUrl || '', cta: 'Pay now' })) });
  if (on_.projects !== false) sec.push({ title: 'Project progress', items: (s.delivery.projects || []).filter(x => x.contactId === cid).map(x => { const t = x.tasks || [], d = t.filter(y => y.done).length; return { title: x.name, sub: x.stage || x.status || '', pct: t.length ? Math.round(d / t.length * 100) : x.status === 'done' ? 100 : 0, badge: x.status === 'done' ? 'Complete' : 'In progress' }; }) });
  if (on_.files !== false) sec.push({ title: 'Deliverables & files', items: (p.files || []).map(f => ({ title: f.name, sub: f.note || '', url: f.url, cta: 'Download' })) });
  if (on_.help !== false && p.help) sec.push({ title: 'Support', items: [{ title: 'Need help?', sub: p.help }] });
  return sec;
}
export default function portal(root, { query }) {
  let tab = query.tab || 'clients';
  const draw = () => {
    const L = db().portals, inbox = db().portalInbox, unread = inbox.filter(x => !x.read).length;
    root.innerHTML = pageHead('Client Portal', 'Give each client one link to see proposals, invoices, progress and files, and to send you messages.', `<button class="btn pri" id="new">${ic('plus', 16)} New client portal</button>`) +
      kpis([['Portals', L.length], ['Live', L.filter(p => p.publishedUrl).length], ['Unread messages', unread, '', unread ? 'warn' : ''], ['Files shared', L.reduce((a, p) => a + (p.files || []).length, 0)]]) +
      tabs([['clients', 'Clients', 'users'], ['inbox', 'Inbox' + (unread ? ` (${unread})` : ''), 'mail']], tab) + (tab === 'inbox' ? inboxHtml() : clientsHtml());
  };
  const clientsHtml = () => db().portals.length ? `<div class="sc-grid">${db().portals.map(p => { const c = contactById(p.contactId); return `<div class="card pad col" style="gap:8px"><div class="row jb"><b>${esc(p.name)}</b>${badge(p.publishedUrl ? 'Live' : 'Not published', p.publishedUrl ? 'ok' : 'warn')}</div><div class="sm mut">${c ? esc(fullName(c)) : 'No contact linked'}</div><div class="row wrap" style="gap:6px"><button class="btn sm pri" data-pub="${p.id}">${p.publishedUrl ? 'Update' : 'Publish'}</button><button class="btn sm" data-ed="${p.id}">${ic('edit', 14)} Edit</button>${p.publishedUrl ? `<button class="btn sm" data-cp="${p.id}">${ic('copy', 14)} Copy link</button>` : ''}</div></div>`; }).join('')}</div>` : guide('Make your first portal', 'Pick a client, write a short welcome, add any files, then publish. Send them the link. Whenever you update their proposals or invoices, press Update to refresh the page.') ;
  const inboxHtml = () => table([{ h: 'From', v: r => esc((db().portals.find(p => p.id === r.portal) || {}).name || 'Client') }, { h: 'Type', v: r => badge(r.kind) }, { h: 'Message', v: r => esc(r.text || '') + (r.link ? ` <a href="${esc(r.link)}" target="_blank" rel="noopener" style="color:var(--brand2)">Open file</a>` : '') }, { h: 'When', v: r => ago(r.ts) }], db().portalInbox.map(x => ({ ...x, _id: x.id })), { empty: 'No messages yet. Messages and uploads from clients land here.' });
  const edit = (p = {}) => formModal({
    title: p.id ? 'Edit portal' : 'New client portal', values: { ...p, filesTxt: (p.files || []).map(f => `${f.name} | ${f.url}${f.note ? ' | ' + f.note : ''}`).join('\n') },
    fields: [{ k: 'contactId', l: 'Client', t: 'select', o: [['', 'Choose a contact'], ...db().contacts.slice(0, 400).map(c => [c.id, fullName(c) + (c.company ? ' · ' + c.company : '')])], req: true }, { k: 'name', l: 'Name shown on the portal', ph: 'Acme Co.', req: true }, { k: 'welcome', l: 'Welcome message', t: 'area', ph: 'Welcome! Everything for our project is here.' }, { k: 'help', l: 'Support note', ph: 'Reply within 1 business day at help@yourbusiness.com' }, { k: 'filesTxt', l: 'Files to share (one per line: name | link | optional note)', t: 'area', rows: 4, ph: 'Brand guide | https://drive.google.com/... | Final version', hint: 'Use a share link from Google Drive, Dropbox or your library.' }],
    onSave: d => { const files = (d.filesTxt || '').split('\n').map(l => l.split('|').map(x => x.trim())).filter(a => a[0] && /^https?:/.test(a[1] || '')).map(a => ({ name: a[0], url: a[1], note: a[2] || '' })); delete d.filesTxt; mutate(s => { if (p.id) Object.assign(s.portals.find(x => x.id === p.id), d, { files }); else s.portals.push({ id: rid(), ...d, files, created: Date.now() }); }); draw(); },
    del: p.id ? async () => { if (await confirmBox('Delete this portal? The published page stays online until you remove it from GitHub.')) { mutate(s => { s.portals = s.portals.filter(x => x.id !== p.id); }); draw(); } else return false; } : null,
  });
  on(root, 'click', '[data-tab]', (e, t) => { tab = t.dataset.tab; if (tab === 'inbox') mutate(s => s.portalInbox.forEach(x => x.read = true)); draw(); });
  on(root, 'click', '#new', () => edit()); on(root, 'click', '[data-ed]', (e, t) => edit(db().portals.find(x => x.id === t.dataset.ed)));
  on(root, 'click', '[data-cp]', (e, t) => copy(db().portals.find(x => x.id === t.dataset.cp).publishedUrl).then(() => toast('Portal link copied')));
  on(root, 'click', '[data-pub]', async (e, t) => {
    const id = t.dataset.pub; if (!db().settings.hub.ready) return toast('Connect your PILOT Hub first so client messages reach you (Settings → Hub)', 'err'); if (!requireGithub(() => t.click())) return;
    t.disabled = true; t.textContent = 'Publishing…';
    try { const p = db().portals.find(x => x.id === id), s = db(); await syncConfig(); const html = portalPage({ brand: s.brand, hub: s.settings.hub.url, portal: { id: p.id, name: p.name, welcome: p.welcome, sections: portalSections(p) } }); const url = await pushFiles([{ path: 'index.html', html }], 'portal/' + p.id); mutate(st => { Object.assign(st.portals.find(x => x.id === id), { publishedUrl: url, publishedAt: Date.now() }); }); toast('Portal published. Copy the link for your client.'); } catch (x) { toast(x.message, 'err'); }
    draw();
  });
  draw();
  if (query.new) setTimeout(() => edit(), 0);
}
