import { $, $$, html, on, ic, logoMark } from './core/dom.js';
import { auth, db, me, subscribe, mutate, flush, workspaces, activeWorkspace, switchWorkspace, createWorkspace } from './core/store.js';
import { toast, modal, esc, menu, promptBox } from './core/ui.js';
import { avatarHtml, avatarEditor } from './core/avatars.js';
import { fmt } from './core/util.js';
import { progress } from './data/roadmap.js';
import { dueSteps } from './engine/crm.js';
import { installPolish } from './core/polish.js';
import { startAutorun } from './engine/autorun.js';

/* route table: [pattern, module file, nav id] */
const R = [
  ['dashboard', 'dashboard', 'dashboard'], ['roadmap', 'roadmap', 'roadmap'], ['learn', 'learn', 'learn'], ['brand', 'brand', 'brand'], ['offers', 'offers', 'offers'],
  ['sites', 'sites', 'sites'], ['funnels', 'funnels', 'funnels'], ['forms', 'forms', 'forms'], ['vsl', 'vsl', 'vsl'], ['library', 'library', 'library'],
  ['ads', 'ads', 'ads'], ['research', 'research', 'research'], ['contacts', 'contacts', 'contacts'], ['pipeline', 'pipeline', 'pipeline'], ['today', 'today', 'today'], ['dialer', 'dialer', 'dialer'],
  ['messages', 'messages', 'messages'], ['outreach', 'outreach', 'outreach'], ['calendar', 'calendar', 'calendar'], ['analytics', 'analytics', 'analytics'], ['planner', 'planner', 'planner'], ['automations', 'automations', 'automations'], ['settings', 'settings', 'settings'],
  /* v2 */
  ['campaigns', 'campaigns', 'campaigns'], ['scorecard', 'scorecard', 'scorecard'], ['growth', 'growth', 'growth'], ['prospecting', 'prospecting', 'prospecting'], ['referrals', 'referrals', 'referrals'],
  ['proposals', 'proposals', 'proposals'], ['portal', 'portal', 'portal'], ['booking', 'booking', 'booking'], ['finance', 'finance', 'finance'], ['delivery', 'delivery', 'delivery'],
  ['inventory', 'inventory', 'inventory'], ['subscriptions', 'inventory', 'subscriptions'], ['mockups', 'mockups', 'mockups'], ['optimize', 'optimize', 'optimize'],
];
export const EDEN_URL = 'https://okmantz.github.io/EDEN-VIDEO/';
/* [route id, icon, label, badge key, external url] */
const NAV = [
  ['Start', [['dashboard', 'home', 'Command Center'], ['roadmap', 'flag', 'Launch Roadmap'], ['scorecard', 'award', 'Opportunity Scorecard'], ['learn', 'book', 'Playbooks']]],
  ['Build', [['brand', 'palette', 'Brand & Strategy'], ['offers', 'dollar', 'Offers'], ['sites', 'globe', 'Websites'], ['optimize', 'trend', 'Conversion Optimizer'], ['funnels', 'funnel', 'Funnels'], ['forms', 'form', 'Forms & Intake'], ['mockups', 'package', 'Mockup Studio']]],
  ['Content', [['library', 'image', 'Content Library'], ['vsl', 'video', 'VSL Studio'], ['eden', 'film', 'Eden Studio', null, EDEN_URL]]],
  ['Traffic', [['ads', 'megaphone', 'Ad Studio'], ['growth', 'rocket', 'Growth Engine'], ['research', 'search', 'Research'], ['prospecting', 'target', 'Prospecting'], ['outreach', 'send', 'Outreach'], ['referrals', 'gift', 'Referrals & Affiliates']]],
  ['Sell', [['today', 'bell', 'Today', 'tasks'], ['contacts', 'users', 'Contacts', 'contacts'], ['pipeline', 'kanban', 'Pipeline'], ['campaigns', 'repeat', 'Email Campaigns', 'queue'], ['messages', 'mail', 'Email & SMS'], ['dialer', 'phone', 'Dialer'], ['booking', 'calendar', 'Booking Pages'], ['calendar', 'clock', 'Calendar'], ['proposals', 'file', 'Proposals & Contracts']]],
  ['Serve', [['portal', 'building', 'Client Portal'], ['delivery', 'briefcase', 'Delivery & Projects'], ['inventory', 'bag', 'Inventory', null, null, 'inventory'], ['subscriptions', 'refresh', 'Subscriptions', null, null, 'subscriptions']]],
  ['Money', [['finance', 'wallet', 'Finance']]],
  ['Grow', [['analytics', 'chart', 'Analytics'], ['planner', 'target', 'Goal Planner'], ['automations', 'zap', 'Automations']]],
  ['System', [['settings', 'settings', 'Settings']]],
];
const navItems = items => items.filter(i => !i[5] || db()?.settings?.modules?.[i[5]]);
const MOBILE = [['dashboard', 'home', 'Home'], ['today', 'bell', 'Today'], ['contacts', 'users', 'CRM'], ['campaigns', 'repeat', 'Campaigns']];
const $root = $('#root');
let cleanup = null, shellMounted = false, current = '';

async function boot() {
  installPolish();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
  window.addEventListener('hashchange', route);
  window.addEventListener('message', onMsg);
  if (await auth.resume()) startApp(); else showAuth();
}
export function go(path) { location.hash = '#' + path; }
window.forgeGo = go; window.pilotGo = go;

async function showAuth() {
  shellMounted = false; $root.innerHTML = ''; document.documentElement.dataset.theme = 'dark';
  const m = await import('./modules/auth.js'); m.default($root, { onDone: () => { startApp(true); } });
}
function startApp(fresh) {
  document.documentElement.dataset.theme = db().ui.theme; try { startAutorun(); } catch (e) { console.error(e); }
  mountShell();
  if (fresh && !db().profile.onboarded) { import('./modules/onboarding.js').then(m => m.default({ go })); return; }
  if (!location.hash || location.hash === '#/' || location.hash.startsWith('#/auth')) location.hash = '#/dashboard'; else route();
}

const wsName = () => (workspaces().find(w => w.id === activeWorkspace()) || {}).name || 'Command center';
function mountShell() {
  const s = db(), a = me();
  $root.innerHTML = `<div class="app"><aside class="side" id="side"><div class="logo"><a href="#/dashboard" class="logo-a" aria-label="PILOT home">${logoMark(21)}<span>PILOT</span></a><button class="icb side-x" id="sidex" aria-label="Close menu">${ic('x', 18)}</button></div>
  <button class="ws" id="ws" aria-label="Switch command center"><span class="ws-ic">${ic('layers', 15)}</span><span class="ws-t"><small>Command center</small><b class="ell" id="wsn">${esc(wsName())}</b></span>${ic('chevD', 15, 'mut')}</button>
  <nav class="nav" id="nav"></nav>
  <div class="side-f"><div class="me" id="me" role="button" tabindex="0">${avatarHtml(a)}<div style="min-width:0"><div class="b ell" id="men">${esc(a.name)}</div><div class="xs mut ell">${esc(a.email)}</div></div>${ic('chevU', 15, 'mut')}</div></div></aside>
  <div class="main"><header class="top"><button class="icb mmenu" id="burger" aria-label="Menu" style="display:none">${ic('menu')}</button><button class="ws-chip" id="wsTop" aria-label="Switch command center">${ic('layers', 14)}<span class="ell" id="wsTopN">${esc(wsName())}</span>${ic('chevD', 13)}</button><div class="srch" id="srch">${ic('search', 16)}<span>Search or jump to…</span><kbd>⌘K</kbd></div><div class="sp"></div>
  <button class="btn sm pri" id="qa">${ic('plus', 16)}<span class="hm">Quick add</span></button><button class="icb" id="vaultBtn" title="Key vault" aria-label="Key vault">${ic('lock')}</button><button class="icb" id="theme" title="Toggle theme" aria-label="Toggle theme">${ic(s.ui.theme === 'dark' ? 'sun' : 'moon')}</button></header>
  <main class="view" id="view"></main></div></div>
  <nav class="mnav" id="mnav"></nav><button class="coach-fab" id="coachFab" aria-label="Ask your coach">${ic('sparkles', 22)}</button>`;
  renderNav();
  const burger = $('#burger'); if (innerWidth <= 900) burger.style.display = 'grid';
  addEventListener('resize', () => { const b = $('#burger'); if (b) b.style.display = innerWidth <= 900 ? 'grid' : 'none'; });
  burger.onclick = () => toggleSide(true); $('#sidex').onclick = () => toggleSide(false);
  on($('#nav'), 'click', 'a', () => toggleSide(false));
  $('#nav').addEventListener('toggle', e => { const d = e.target.closest?.('details[data-g]'); if (!d) return; setOpen(d.dataset.g, d.open); }, true);
  $('#srch').onclick = openCmd; $('#theme').onclick = () => { mutate(st => { st.ui.theme = st.ui.theme === 'dark' ? 'light' : 'dark'; }); document.documentElement.dataset.theme = db().ui.theme; $('#theme').innerHTML = ic(db().ui.theme === 'dark' ? 'sun' : 'moon'); };
  $('#qa').onclick = e => quickAdd(e.currentTarget);
  $('#ws').onclick = e => wsMenu(e.currentTarget); $('#wsTop').onclick = e => wsMenu(e.currentTarget);
  $('#me').onclick = e => menu(e.currentTarget, [{ label: 'Profile picture', icon: 'user', onClick: editAvatar }, { label: 'Settings', icon: 'settings', onClick: () => go('/settings') }, { label: 'Command centers', icon: 'layers', onClick: () => go('/settings/workspaces') }, { label: 'Backup & data', icon: 'download', onClick: () => go('/settings/data') }, '-', { label: 'Sign out', icon: 'logout', onClick: () => { auth.logout(); showAuth(); } }]);
  import('./modules/coach.js').then(m => m.mountCoach($('#coachFab')));
  import('./engine/campaign.js').then(m => { m.startCampaignEngine(); const upd = () => { queueN = m.dueCount(); refreshBadges(); }; upd(); subscribe(upd); }).catch(e => console.warn(e));
  import('./engine/sync.js').then(m => m.startSync()).catch(e => console.warn(e));
  Promise.all([import('./engine/delivery.js'), import('./engine/referral.js')]).then(([d, r]) => { d.installDeliveryHooks(); r.installReferralHooks(); }).catch(e => console.warn(e));
  vaultChip();
  document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openCmd(); } });
  subscribe(() => { refreshBadges(); refreshMe(); }); shellMounted = true;
}
async function vaultChip() {
  const b = $('#vaultBtn'); if (!b) return; const { vault, ensureUnlocked, legacyCount } = await import('./core/vault.js');
  const paint = async () => { const ex = await vault.exists(), un = vault.unlocked(), legacy = legacyCount(); b.innerHTML = ic(un ? 'shield' : 'lock'); b.style.color = un ? 'var(--ok)' : legacy ? 'var(--warn)' : ''; b.title = un ? 'Key vault unlocked (click to lock)' : ex ? 'Key vault locked (click to unlock)' : legacy ? 'Protect your keys: they are stored in plain text' : 'Key vault'; };
  b.onclick = async () => { if (vault.unlocked()) { vault.lock(); toast('Vault locked'); } else if (!(await vault.exists()) && !legacyCount()) go('/settings/security'); else await ensureUnlocked(); paint(); };
  paint(); subscribe(paint);
}
async function editAvatar() { const v = await avatarEditor(me()); if (v === null) return; auth.setAvatar(v); toast(v ? 'Profile picture updated' : 'Profile picture removed'); }
function refreshMe() { if (!shellMounted) return; const m = $('#me'); if (!m || !me()) return; const a = me(), old = $('.avatar', m); if (old) old.outerHTML = avatarHtml(a); const n = $('#men'); if (n) n.textContent = a.name; const w = $('#wsn'); if (w) w.textContent = wsName(); const w2 = $('#wsTopN'); if (w2) w2.textContent = wsName(); }
function wsMenu(anchor) {
  const cur = activeWorkspace();
  menu(anchor, [...workspaces().map(w => ({ label: w.name, icon: w.id === cur ? 'checkc' : 'layers', onClick: () => { if (w.id !== cur) doSwitch(w.id); } })), '-', { label: 'New command center…', icon: 'plus', onClick: newCommandCenter }, { label: 'Manage command centers', icon: 'settings', onClick: () => go('/settings/workspaces') }]);
}
async function doSwitch(id) { await switchWorkspace(id); remount(); toast('Switched to ' + wsName()); }
export async function newCommandCenter() {
  const name = await promptBox('New command center', '', { label: 'Name it after the offer or business', ph: 'e.g. Fitness Coaching', yes: 'Create' }); if (name === null) return;
  await createWorkspace(name || 'New command center'); remount(true);
}
/* Rebuild the whole shell after the active command center changes (everything is read from the new one). */
function remount(askOnboarding) {
  if (cleanup) { try { cleanup(); } catch { } cleanup = null; }
  $$('.mdl-back').forEach(m => m.remove()); shellMounted = false; mountShell();
  if (askOnboarding && !db().profile.onboarded) { location.hash = '#/dashboard'; import('./modules/onboarding.js').then(m => m.default({ go, name: wsName() })); return; }
  if (location.hash === '#/dashboard') route(); else location.hash = '#/dashboard';
}
export { remount };
window.pilotRemount = remount; window.pilotNewCenter = () => newCommandCenter();
function toggleSide(open) {
  const sd = $('#side'); if (!sd) return; sd.classList.toggle('open', open); $$('.scrim').forEach(x => x.remove());
  if (open) { const sc = html('<div class="scrim"></div>'); sc.onclick = () => toggleSide(false); document.body.appendChild(sc); }
}
/* Sidebar groups are CLOSED by default, except Start. What you open stays open for this session only. */
const readOpen = () => { try { return JSON.parse(sessionStorage.getItem('pilot.navOpen') || 'null') || { Start: true }; } catch { return { Start: true }; } };
let navOpen = readOpen();
const setOpen = (g, v) => { navOpen[g] = !!v; try { sessionStorage.setItem('pilot.navOpen', JSON.stringify(navOpen)); } catch { } };
function renderNav() {
  const cnt = badgeCounts();
  $('#nav').innerHTML = NAV.map(([g, all]) => { const items = navItems(all); if (!items.length) return ''; return `<details class="nav-grp" data-g="${g}" ${navOpen[g] ? 'open' : ''}><summary class="nav-g"><span>${g}</span>${ic('chevD', 14)}</summary><div class="nav-items">${items.map(([id, i, l, b, ext]) => ext
    ? `<a class="nav-i" href="${ext}" target="_blank" rel="noopener" data-nav="${id}">${ic(i, 18)}<span>${l}</span>${ic('external', 13, 'ext-ic')}</a>`
    : `<a class="nav-i ${current === id ? 'on' : ''}" href="#/${id}" data-nav="${id}">${ic(i, 18)}<span>${l}</span>${b && cnt[b] ? `<span class="cnt">${cnt[b]}</span>` : ''}</a>`).join('')}</div></details>`; }).join('');
  $('#mnav').innerHTML = MOBILE.map(([id, i, l]) => `<a href="#/${id}" class="${current === id ? 'on' : ''}">${ic(i, 22)}${l}</a>`).join('') + `<button id="mmore" class="${MOBILE.some(m => m[0] === current) ? '' : 'on'}">${ic('menu', 22)}More</button>`;
  const mm = $('#mmore'); if (mm) mm.onclick = () => toggleSide(true);
}
let queueN = 0;
function badgeCounts() { const s = db(), now = Date.now(); return { tasks: s.tasks.filter(t => !t.done && t.due <= now + 864e5).length + dueSteps().length, contacts: s.contacts.length, queue: queueN }; }
function refreshBadges() { if (!shellMounted) return; const cnt = badgeCounts(); $$('#nav .nav-i').forEach(a => { const id = a.dataset.nav, k = id === 'today' ? 'tasks' : id === 'contacts' ? 'contacts' : id === 'campaigns' ? 'queue' : null; if (!k) return; let c = $('.cnt', a); if (cnt[k]) { if (!c) { c = html('<span class="cnt"></span>'); a.appendChild(c); } c.textContent = cnt[k]; } else c?.remove(); }); }

async function route() {
  const h = location.hash.replace(/^#\/?/, ''), [pathRaw, query = ''] = h.split('?'), parts = pathRaw.split('/').filter(Boolean);
  if (parts[0] === 'p' && parts[1]) { return openPublic(parts[1], query); }
  if (!db() || !auth) return;
  if (!shellMounted) mountShell();
  const name = parts[0] || 'dashboard', r = R.find(x => x[0] === name) || R[0];
  current = r[2]; const grp = NAV.find(([, it]) => it.some(x => x[0] === current && !x[4])); if (grp && !navOpen[grp[0]]) setOpen(grp[0], true);
  renderNav(); toggleSide(false);
  $$('.mdl-back').forEach(m => m.remove());
  if (cleanup) { try { cleanup(); } catch { } cleanup = null; }
  const old = $('#view'), view = old.cloneNode(false); old.replaceWith(view); /* fresh element = no stale listeners from previous screens */
  view.innerHTML = '<div class="empty"><div class="eic">' + ic('bolt', 24) + '</div><p>Loading…</p></div>';
  try {
    const mod = await import(`./modules/${r[1]}.js`);
    view.innerHTML = ''; view.scrollTop = 0; window.scrollTo(0, 0);
    cleanup = (await mod.default(view, { parts: parts.slice(1), query: Object.fromEntries(new URLSearchParams(query)), go, route: name })) || null;
  } catch (e) { console.error(e); view.innerHTML = `<div class="empty"><div class="eic">${ic('alert', 24)}</div><h3>Something went wrong</h3><p>${esc(e.message)}</p><a class="btn" href="#/dashboard">Back to dashboard</a></div>`; }
}
async function openPublic(id, query) {
  if (!db()) { await auth.resume(); }
  const m = await import('./modules/public.js'); cleanup?.(); cleanup = null; shellMounted = false; m.default($root, id, query);
}
function onMsg(e) {
  const d = e.data; if (!d || !d.forge) return;
  import('./modules/hostbridge.js').then(m => m.handle(d));
}

/* ---------- command palette & quick add ---------- */
function openCmd() {
  const s = db(), items = [...NAV.flatMap(([, it]) => it.map(([id, i, l, , ext]) => ({ t: l, i, r: `/${id}`, k: ext ? 'Open' : 'Go to', ext }))), { t: 'Connect GitHub (publish websites)', i: 'github', r: '/settings/github', k: 'Settings' }, { t: 'Connect the Hub (email sending, booking, payments)', i: 'plug', r: '/settings/hub', k: 'Settings' }, { t: 'Security & key vault', i: 'lock', r: '/settings/security', k: 'Settings' }, { t: 'New email campaign', i: 'plus', r: '/campaigns?new=1', k: 'Create' }, { t: 'New proposal', i: 'plus', r: '/proposals?new=1', k: 'Create' }, { t: 'New invoice', i: 'plus', r: '/finance/invoices?new=1', k: 'Create' }, { t: 'Opportunity scorecard for my idea', i: 'award', r: '/scorecard', k: 'Start' }, { t: 'Launch setup (social links, Calendly, domain)', i: 'settings', r: '/settings/setup', k: 'Settings' }, { t: 'Connect a custom domain', i: 'globe', r: '/settings/setup?focus=dom', k: 'Settings' }, { t: 'Premium email templates', i: 'mail', r: '/messages/templates', k: 'Email' }, { t: 'SEO tool: keywords, briefs, page audit', i: 'search', r: '/research/keywords', k: 'Research' }, { t: 'Audience & persona presets', i: 'users', r: '/research/audience', k: 'Research' }, { t: 'Offer ladder', i: 'dollar', r: '/offers', k: 'Offers' }, { t: 'Ad image maker', i: 'image', r: '/ads?tab=images', k: 'Ads' }, { t: 'Integrations', i: 'link', r: '/settings/integrations', k: 'Settings' }, { t: 'Connected accounts (Facebook, Instagram, TikTok…)', i: 'link', r: '/settings/accounts', k: 'Settings' }, { t: 'Email, text & calling apps', i: 'phone', r: '/settings/calling', k: 'Settings' }, { t: 'Command centers', i: 'layers', r: '/settings/workspaces', k: 'Settings' }, { t: 'Profile picture', i: 'user', r: '/settings/account', k: 'Settings' }, { t: 'Backup / export data', i: 'download', r: '/settings/data', k: 'Settings' }, { t: 'New contact', i: 'plus', r: '/contacts?new=1', k: 'Create' }, { t: 'New page', i: 'plus', r: '/sites?new=1', k: 'Create' }, { t: 'New funnel', i: 'plus', r: '/funnels?new=1', k: 'Create' }, { t: 'New ad creative', i: 'plus', r: '/ads?new=1', k: 'Create' },
  ...s.contacts.slice(0, 400).map(c => ({ t: c.name || c.email, i: 'user', r: `/contacts/${c.id}`, k: 'Contact', sub: c.email })), ...s.pages.map(p => ({ t: p.name, i: 'globe', r: `/sites/${p.id}`, k: 'Page' })), ...s.funnels.map(f => ({ t: f.name, i: 'funnel', r: `/funnels/${f.id}`, k: 'Funnel' }))];
  const m = html(`<div class="mdl-back"><div class="cmd"><input placeholder="Search pages, contacts, tools…" autofocus><div class="res"></div></div></div>`); document.body.appendChild(m);
  const inp = $('input', m), res = $('.res', m); let sel = 0, list = [];
  const draw = () => { const q = inp.value.toLowerCase().trim(); list = items.filter(x => !q || (x.t + ' ' + (x.sub || '') + ' ' + x.k).toLowerCase().includes(q)).slice(0, 12); sel = Math.min(sel, Math.max(0, list.length - 1)); res.innerHTML = list.map((x, n) => `<div class="it ${n === sel ? 'on' : ''}" data-n="${n}">${ic(x.i, 18, 'mut')}<div style="min-width:0"><div class="b ell">${esc(x.t)}</div>${x.sub ? `<div class="xs mut ell">${esc(x.sub)}</div>` : ''}</div><span class="badge" style="margin-left:auto">${x.k}</span></div>`).join('') || '<div class="empty">No matches</div>'; };
  const close = () => { m.remove(); document.removeEventListener('keydown', key, true); }, pick = n => { const x = list[n]; if (x) { close(); if (x.ext) window.open(x.ext, '_blank', 'noopener'); else go(x.r); } };
  const key = e => { if (e.key === 'Escape') close(); else if (e.key === 'ArrowDown') { sel = Math.min(list.length - 1, sel + 1); draw(); e.preventDefault(); } else if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); draw(); e.preventDefault(); } else if (e.key === 'Enter') pick(sel); };
  document.addEventListener('keydown', key, true); inp.oninput = () => { sel = 0; draw(); }; on(res, 'click', '.it', (e, t) => pick(+t.dataset.n)); m.onmousedown = e => { if (e.target === m) close(); }; draw();
}
function quickAdd(anchor) {
  import('./core/ui.js').then(u => u.menu(anchor, [{ label: 'New contact', icon: 'user', onClick: () => go('/contacts?new=1') }, { label: 'New task', icon: 'check', onClick: () => go('/today?new=1') }, { label: 'New page', icon: 'globe', onClick: () => go('/sites?new=1') }, { label: 'New funnel', icon: 'funnel', onClick: () => go('/funnels?new=1') }, { label: 'New ad creative', icon: 'megaphone', onClick: () => go('/ads?new=1') }, { label: 'Log ad stats', icon: 'chart', onClick: () => go('/ads/campaigns') }, { label: 'Write VSL script', icon: 'video', onClick: () => go('/vsl?new=1') }, { label: 'New email campaign', icon: 'repeat', onClick: () => go('/campaigns?new=1') }, { label: 'New proposal', icon: 'file', onClick: () => go('/proposals?new=1') }, { label: 'New invoice', icon: 'dollar', onClick: () => go('/finance/invoices?new=1') }]));
}
boot();
