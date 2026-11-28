import { $, $$, html, on, ic } from './core/dom.js';
import { auth, db, me, subscribe, mutate, flush } from './core/store.js';
import { toast, modal, esc } from './core/ui.js';
import { initials, fmt } from './core/util.js';
import { progress } from './data/roadmap.js';
import { dueSteps } from './engine/crm.js';

/* route table: [pattern, module file, nav id] */
const R = [
  ['dashboard', 'dashboard', 'dashboard'], ['roadmap', 'roadmap', 'roadmap'], ['learn', 'learn', 'learn'], ['brand', 'brand', 'brand'], ['offers', 'offers', 'offers'],
  ['sites', 'sites', 'sites'], ['funnels', 'funnels', 'funnels'], ['forms', 'forms', 'forms'], ['vsl', 'vsl', 'vsl'],
  ['ads', 'ads', 'ads'], ['research', 'research', 'research'], ['contacts', 'contacts', 'contacts'], ['pipeline', 'pipeline', 'pipeline'], ['today', 'today', 'today'], ['dialer', 'dialer', 'dialer'],
  ['messages', 'messages', 'messages'], ['outreach', 'outreach', 'outreach'], ['calendar', 'calendar', 'calendar'], ['analytics', 'analytics', 'analytics'], ['planner', 'planner', 'planner'], ['automations', 'automations', 'automations'], ['settings', 'settings', 'settings'],
];
const NAV = [
  ['Start', [['dashboard', 'home', 'Command Center'], ['roadmap', 'flag', 'Launch Roadmap'], ['learn', 'book', 'Playbooks']]],
  ['Build', [['brand', 'palette', 'Brand & Strategy'], ['offers', 'dollar', 'Offers'], ['sites', 'globe', 'Websites'], ['funnels', 'funnel', 'Funnels'], ['forms', 'form', 'Forms & Intake'], ['vsl', 'video', 'VSL Studio']]],
  ['Traffic', [['ads', 'megaphone', 'Ad Studio'], ['research', 'search', 'Research'], ['outreach', 'send', 'Outreach']]],
  ['Sell', [['today', 'bell', 'Today', 'tasks'], ['contacts', 'users', 'Contacts', 'contacts'], ['pipeline', 'kanban', 'Pipeline'], ['dialer', 'phone', 'Dialer'], ['messages', 'mail', 'Email & SMS'], ['calendar', 'calendar', 'Calendar']]],
  ['Grow', [['analytics', 'chart', 'Analytics'], ['planner', 'target', 'Goal Planner'], ['automations', 'repeat', 'Automations']]],
];
const MOBILE = [['dashboard', 'home', 'Home'], ['roadmap', 'flag', 'Roadmap'], ['contacts', 'users', 'CRM'], ['sites', 'globe', 'Build']];
const $root = $('#root');
let cleanup = null, shellMounted = false, current = '';

async function boot() {
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => { });
  window.addEventListener('hashchange', route);
  window.addEventListener('message', onMsg);
  if (await auth.resume()) startApp(); else showAuth();
}
export function go(path) { location.hash = '#' + path; }
window.forgeGo = go;

async function showAuth() {
  shellMounted = false; $root.innerHTML = ''; document.documentElement.dataset.theme = 'dark';
  const m = await import('./modules/auth.js'); m.default($root, { onDone: () => { startApp(true); } });
}
function startApp(fresh) {
  document.documentElement.dataset.theme = db().ui.theme;
  mountShell();
  if (fresh && !db().profile.onboarded) { import('./modules/onboarding.js').then(m => m.default({ go })); return; }
  if (!location.hash || location.hash === '#/' || location.hash.startsWith('#/auth')) location.hash = '#/dashboard'; else route();
}

function mountShell() {
  const s = db(), a = me();
  $root.innerHTML = `<div class="app"><aside class="side" id="side"><div class="logo"><i>${ic('bolt', 16)}</i>FORGE</div><nav class="nav" id="nav"></nav>
  <div class="side-f"><div class="me" id="me">${`<span class="avatar">${esc(initials(a.name))}</span>`}<div style="min-width:0"><div class="b ell">${esc(a.name)}</div><div class="xs mut ell">${esc(s.brand.name || a.email)}</div></div>${ic('chevD', 16, 'mut')}</div></div></aside>
  <div class="main"><header class="top"><button class="icb mmenu" id="burger" aria-label="Menu" style="display:none">${ic('menu')}</button><div class="srch" id="srch">${ic('search', 16)}<span>Search or jump to…</span><kbd>⌘K</kbd></div><div class="sp"></div>
  <button class="btn sm pri" id="qa">${ic('plus', 16)}<span class="hm">Quick add</span></button><button class="icb" id="theme" title="Toggle theme">${ic(s.ui.theme === 'dark' ? 'sun' : 'moon')}</button></header>
  <main class="view" id="view"></main></div></div>
  <nav class="mnav" id="mnav"></nav><button class="coach-fab" id="coachFab" aria-label="Ask your coach">${ic('sparkles', 24)}</button>`;
  renderNav();
  const burger = $('#burger'); if (innerWidth <= 900) burger.style.display = 'grid';
  addEventListener('resize', () => { burger.style.display = innerWidth <= 900 ? 'grid' : 'none'; });
  burger.onclick = () => toggleSide(true);
  on($('#nav'), 'click', 'a', () => toggleSide(false));
  $('#srch').onclick = openCmd; $('#theme').onclick = () => { mutate(st => { st.ui.theme = st.ui.theme === 'dark' ? 'light' : 'dark'; }); document.documentElement.dataset.theme = db().ui.theme; $('#theme').innerHTML = ic(db().ui.theme === 'dark' ? 'sun' : 'moon'); };
  $('#qa').onclick = e => quickAdd(e.currentTarget);
  $('#me').onclick = e => import('./core/ui.js').then(u => u.menu(e.currentTarget, [{ label: 'Settings', icon: 'settings', onClick: () => go('/settings') }, { label: 'Backup & data', icon: 'download', onClick: () => go('/settings/data') }, '-', { label: 'Sign out', icon: 'lock', onClick: () => { auth.logout(); showAuth(); } }]));
  import('./modules/coach.js').then(m => m.mountCoach($('#coachFab')));
  document.addEventListener('keydown', e => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openCmd(); } });
  subscribe(refreshBadges); shellMounted = true;
}
function toggleSide(open) {
  const sd = $('#side'); if (!sd) return; sd.classList.toggle('open', open); $$('.scrim').forEach(x => x.remove());
  if (open) { const sc = html('<div class="scrim"></div>'); sc.onclick = () => toggleSide(false); document.body.appendChild(sc); }
}
function renderNav() {
  const cnt = badgeCounts();
  $('#nav').innerHTML = NAV.map(([g, items]) => `<div class="nav-g">${g}</div>${items.map(([id, i, l, b]) => `<a class="nav-i ${current === id ? 'on' : ''}" href="#/${id}" data-nav="${id}">${ic(i, 18)}<span>${l}</span>${b && cnt[b] ? `<span class="cnt">${cnt[b]}</span>` : ''}</a>`).join('')}`).join('') + `<div class="nav-g">System</div><a class="nav-i ${current === 'settings' ? 'on' : ''}" href="#/settings" data-nav="settings">${ic('settings', 18)}<span>Settings</span></a>`;
  $('#mnav').innerHTML = MOBILE.map(([id, i, l]) => `<a href="#/${id}" class="${current === id ? 'on' : ''}">${ic(i, 22)}${l}</a>`).join('') + `<button id="mmore" class="${['pipeline', 'ads', 'messages'].includes(current) ? 'on' : ''}">${ic('menu', 22)}More</button>`;
  const mm = $('#mmore'); if (mm) mm.onclick = () => toggleSide(true);
}
function badgeCounts() { const s = db(), now = Date.now(); return { tasks: s.tasks.filter(t => !t.done && t.due <= now + 864e5).length + dueSteps().length, contacts: s.contacts.length }; }
function refreshBadges() { if (!shellMounted) return; const cnt = badgeCounts(); $$('#nav .nav-i').forEach(a => { const id = a.dataset.nav, k = id === 'today' ? 'tasks' : id === 'contacts' ? 'contacts' : null; if (!k) return; let c = $('.cnt', a); if (cnt[k]) { if (!c) { c = html('<span class="cnt"></span>'); a.appendChild(c); } c.textContent = cnt[k]; } else c?.remove(); }); }

async function route() {
  const h = location.hash.replace(/^#\/?/, ''), [pathRaw, query = ''] = h.split('?'), parts = pathRaw.split('/').filter(Boolean);
  if (parts[0] === 'p' && parts[1]) { return openPublic(parts[1], query); }
  if (!db() || !auth) return;
  if (!shellMounted) mountShell();
  const name = parts[0] || 'dashboard', r = R.find(x => x[0] === name) || R[0];
  current = r[2]; renderNav(); toggleSide(false);
  $$('.mdl-back').forEach(m => m.remove());
  if (cleanup) { try { cleanup(); } catch { } cleanup = null; }
  const old = $('#view'), view = old.cloneNode(false); old.replaceWith(view); /* fresh element = no stale listeners from previous screens */
  view.innerHTML = '<div class="empty"><div class="eic">' + ic('bolt', 24) + '</div><p>Loading…</p></div>';
  try {
    const mod = await import(`./modules/${r[1]}.js`);
    view.innerHTML = ''; view.scrollTop = 0; window.scrollTo(0, 0);
    cleanup = (await mod.default(view, { parts: parts.slice(1), query: Object.fromEntries(new URLSearchParams(query)), go })) || null;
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
  const s = db(), items = [...NAV.flatMap(([, it]) => it.map(([id, i, l]) => ({ t: l, i, r: `/${id}`, k: 'Go to' }))), { t: 'Settings', i: 'settings', r: '/settings', k: 'Go to' }, { t: 'Integrations', i: 'link', r: '/settings/integrations', k: 'Settings' }, { t: 'Backup / export data', i: 'download', r: '/settings/data', k: 'Settings' }, { t: 'New contact', i: 'plus', r: '/contacts?new=1', k: 'Create' }, { t: 'New page', i: 'plus', r: '/sites?new=1', k: 'Create' }, { t: 'New funnel', i: 'plus', r: '/funnels?new=1', k: 'Create' }, { t: 'New ad creative', i: 'plus', r: '/ads?new=1', k: 'Create' },
  ...s.contacts.slice(0, 400).map(c => ({ t: c.name || c.email, i: 'user', r: `/contacts/${c.id}`, k: 'Contact', sub: c.email })), ...s.pages.map(p => ({ t: p.name, i: 'globe', r: `/sites/${p.id}`, k: 'Page' })), ...s.funnels.map(f => ({ t: f.name, i: 'funnel', r: `/funnels/${f.id}`, k: 'Funnel' }))];
  const m = html(`<div class="mdl-back"><div class="cmd"><input placeholder="Search pages, contacts, tools…" autofocus><div class="res"></div></div></div>`); document.body.appendChild(m);
  const inp = $('input', m), res = $('.res', m); let sel = 0, list = [];
  const draw = () => { const q = inp.value.toLowerCase().trim(); list = items.filter(x => !q || (x.t + ' ' + (x.sub || '') + ' ' + x.k).toLowerCase().includes(q)).slice(0, 12); sel = Math.min(sel, Math.max(0, list.length - 1)); res.innerHTML = list.map((x, n) => `<div class="it ${n === sel ? 'on' : ''}" data-n="${n}">${ic(x.i, 18, 'mut')}<div style="min-width:0"><div class="b ell">${esc(x.t)}</div>${x.sub ? `<div class="xs mut ell">${esc(x.sub)}</div>` : ''}</div><span class="badge" style="margin-left:auto">${x.k}</span></div>`).join('') || '<div class="empty">No matches</div>'; };
  const close = () => { m.remove(); document.removeEventListener('keydown', key, true); }, pick = n => { const x = list[n]; if (x) { close(); go(x.r); } };
  const key = e => { if (e.key === 'Escape') close(); else if (e.key === 'ArrowDown') { sel = Math.min(list.length - 1, sel + 1); draw(); e.preventDefault(); } else if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); draw(); e.preventDefault(); } else if (e.key === 'Enter') pick(sel); };
  document.addEventListener('keydown', key, true); inp.oninput = () => { sel = 0; draw(); }; on(res, 'click', '.it', (e, t) => pick(+t.dataset.n)); m.onmousedown = e => { if (e.target === m) close(); }; draw();
}
function quickAdd(anchor) {
  import('./core/ui.js').then(u => u.menu(anchor, [{ label: 'New contact', icon: 'user', onClick: () => go('/contacts?new=1') }, { label: 'New task', icon: 'check', onClick: () => go('/today?new=1') }, { label: 'New page', icon: 'globe', onClick: () => go('/sites?new=1') }, { label: 'New funnel', icon: 'funnel', onClick: () => go('/funnels?new=1') }, { label: 'New ad creative', icon: 'megaphone', onClick: () => go('/ads?new=1') }, { label: 'Log ad stats', icon: 'chart', onClick: () => go('/ads/campaigns') }, { label: 'Write VSL script', icon: 'video', onClick: () => go('/vsl?new=1') }]));
}
boot();
