import { uid, debounce } from './util.js';

/* ---------- storage (IndexedDB w/ localStorage fallback) ---------- */
let _db = null, idbOK = true;
function openDB() {
  return _db || (_db = new Promise((res, rej) => {
    if (!window.indexedDB) return rej(new Error('no idb'));
    const r = indexedDB.open('forge', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('blobs'); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
}
async function idbOp(store, mode, fn) {
  const d = await openDB();
  return new Promise((res, rej) => { const q = fn(d.transaction(store, mode).objectStore(store)); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
}
export const kv = {
  async get(k) { try { if (idbOK) return await idbOp('kv', 'readonly', s => s.get(k)); } catch { idbOK = false; } const v = localStorage.getItem('forge.kv.' + k); return v ? JSON.parse(v) : undefined; },
  async set(k, v) { try { if (idbOK) return await idbOp('kv', 'readwrite', s => s.put(v, k)); } catch { idbOK = false; } localStorage.setItem('forge.kv.' + k, JSON.stringify(v)); },
  async del(k) { try { if (idbOK) return await idbOp('kv', 'readwrite', s => s.delete(k)); } catch { idbOK = false; } localStorage.removeItem('forge.kv.' + k); },
};
export const blobs = {
  put: (id, b) => idbOp('blobs', 'readwrite', s => s.put(b, id)),
  get: id => idbOp('blobs', 'readonly', s => s.get(id)),
  del: id => idbOp('blobs', 'readwrite', s => s.delete(id)),
};

/* ---------- state ---------- */
export const STAGES = [
  { id: 'new', name: 'New Lead', p: .1, color: '#7c5cff' }, { id: 'contacted', name: 'Contacted', p: .2, color: '#38bdf8' },
  { id: 'booked', name: 'Call Booked', p: .4, color: '#22d3ee' }, { id: 'showed', name: 'Showed Up', p: .6, color: '#f59e0b' },
  { id: 'proposal', name: 'Offer Sent', p: .75, color: '#fb923c' }, { id: 'won', name: 'Won', p: 1, color: '#22c55e' }, { id: 'lost', name: 'Lost', p: 0, color: '#ef4444' },
];
export const defaultState = () => ({
  v: 1, created: Date.now(),
  profile: { idea: '', niche: 'custom', audience: '', outcome: '', price: 997, goal: 10000, experience: 'beginner', stage: 'idea' },
  brand: { name: '', tagline: '', color: '#7c5cff', accent: '#22d3ee', font: 'Inter', logo: '', tone: 'Confident', mission: '', voice: [] },
  stages: JSON.parse(JSON.stringify(STAGES)),
  contacts: [], deals: [], tasks: [], activities: [], segments: [], pages: [], funnels: [], forms: [], vsls: [], offers: [],
  creatives: [], campaigns: [], swipes: [], competitors: [], personas: [], keywords: [],
  emailCampaigns: [], emailTemplates: [], smsCampaigns: [], sequences: [], enrollments: [], callLists: [], calls: [], appointments: [], automations: [], events: [], outbox: [],
  library: [], audiences: [], seo: { keywords: [], briefs: [], plan: [] },
  /* v2 modules — every list lives inside this business's own state, so command centers never mix data */
  journeys: [], journeyRuns: [], mailLog: [],
  opportunity: { idea: '', done: false, inputs: {}, competitors: [], pains: [], ideas: [], notes: '', score: null, history: [] },
  prospecting: { icp: null, icps: [], prospects: [], lists: [], searches: [] },
  growth: { strategy: null, plan: [], calendar: [], social: [], budget: { total: 1000, mix: {} }, magnets: [], insights: [], dismissed: {} },
  referral: { programs: [], partners: [], referrals: [], payouts: [], influencers: [] },
  proposals: [], docTemplates: [], portals: [], portalInbox: [], signatures: [],
  booking: { slug: '', types: [], hours: { 1: [['09:00', '17:00']], 2: [['09:00', '17:00']], 3: [['09:00', '17:00']], 4: [['09:00', '17:00']], 5: [['09:00', '17:00']] }, off: [], tz: '', bookings: [], published: null },
  finance: { ledger: [], invoices: [], bills: [], budgets: {}, goals: [], taxRate: 25, startCash: 0, bank: [], recon: {}, notes: '' },
  delivery: { catalog: [], orders: [], projects: [], requests: [], time: [], team: [], workflows: [], sla: { response: 24, resolve: 72 } },
  inventory: { suppliers: [], pos: [], moves: [] }, subs: { plans: [], subscribers: [] },
  mockups: [], nextActions: { done: {}, snooze: {} },
  roadmap: { done: {} }, planner: null, coach: { msgs: [] },
  settings: {
    ai: { provider: 'anthropic', key: '', model: 'claude-sonnet-5-5', base: '', ollama: { base: 'http://localhost:11434', model: '' } },
    github: { token: '', connected: false, login: '', owner: '', repo: '', branch: 'main', dir: 'sites', verified: 0, pages: false },
    hub: { url: '', ready: false, since: 0, lastPull: 0, caps: {} },
    modules: { inventory: false, subscriptions: false },
    emailjs: { service: '', template: '', key: '' }, webhook: '', leadEndpoint: '', leadKey: '', bookingUrl: '', disclaimer: '',
    pixels: { meta: '', ga4: '', tiktok: '' }, metaToken: '', seenLeads: [],
    comms: { mailApp: 'gmail', smsApp: 'device', callApp: 'device', myPhone: '', country: '1', bridgeUrl: '', fromName: '', signature: '' },
    social: {},
    business: { email: '', phone: '', website: '', address: '', hours: '' },
    domain: { name: '', www: false, host: 'github', wrote: false, checkedAt: 0, ok: null, note: '' },
  },
  ui: { theme: 'dark', tourSeen: false, navClosed: {}, navOpen: {} },
});
function ensure(s) {
  const d = defaultState();
  for (const k in d) { if (s[k] === undefined) s[k] = d[k]; else if (d[k] && typeof d[k] === 'object' && !Array.isArray(d[k])) { for (const j in d[k]) if (s[k][j] === undefined) s[k][j] = d[k][j]; } }
  for (const k in d.settings) if (typeof d.settings[k] === 'object' && !Array.isArray(d.settings[k])) for (const j in d.settings[k]) if (s.settings[k][j] === undefined) s.settings[k][j] = d.settings[k][j];
  return s;
}
let state = null, acct = null, wsId = 'main'; const subs = new Set();
/* Settings that belong to the person (not to one business) are shared by every command center. */
/* Social links and GitHub repo are per business. API keys never live here at all (see core/vault.js). */
const SHARED = ['ai', 'emailjs', 'comms', 'metaToken'];
const stateKey = (aid, wid) => wid === 'main' ? 'state:' + aid : 'state:' + aid + ':' + wid;
const wsRead = aid => { try { const l = JSON.parse(localStorage.getItem('forge.ws.' + aid) || 'null'); if (Array.isArray(l) && l.length) return l; } catch { } return [{ id: 'main', name: 'My business', created: Date.now() }]; };
const wsWrite = (aid, l) => localStorage.setItem('forge.ws.' + aid, JSON.stringify(l));
const pickShared = s => Object.fromEntries(SHARED.map(k => [k, s.settings[k]]));
export const db = () => state;
export const me = () => acct;
/* The offer everything else is built around (guarantee, price, name in emails & ads). Offers made before tiers existed count as core. */
export const coreOffer = (st = state) => (st?.offers || []).find(o => !o.tier || o.tier === 'core') || (st?.offers || [])[0];
/* tiny cross-module hook bus (e.g. deal won → referral commission, project, invoice) so engines stay decoupled */
export const hooks = {};
export const subscribe = fn => (subs.add(fn), () => subs.delete(fn));
const persist = debounce(() => { if (state && acct) { kv.set(stateKey(acct.id, wsId), state).catch(e => console.warn('save failed', e)); kv.set('shared:' + acct.id, pickShared(state)).catch(() => { }); } }, 350);
export function save() { persist(); subs.forEach(f => { try { f(state); } catch (e) { console.error(e); } }); }
export function mutate(fn) { const r = fn(state); save(); return r; }
export const flush = () => persist.now();
addEventListener('beforeunload', () => { try { persist.now(); } catch { } });
addEventListener('visibilitychange', () => { if (document.hidden) persist.now(); });

/* ---------- accounts (local, per device) ---------- */
const accts = () => JSON.parse(localStorage.getItem('forge.accts') || '[]');
const setAccts = a => localStorage.setItem('forge.accts', JSON.stringify(a));
async function hash(pw, salt) {
  if (!crypto.subtle) return btoa(unescape(encodeURIComponent(pw + salt)));
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  const b = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: 120000, hash: 'SHA-256' }, k, 256);
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
async function loadWorkspace(a, wid, fresh) {
  const s = fresh ? defaultState() : await kv.get(stateKey(a.id, wid));
  state = ensure(s || defaultState()); wsId = wid; localStorage.setItem('forge.wsActive.' + a.id, wid);
  const sh = await kv.get('shared:' + a.id);
  if (sh) { SHARED.forEach(k => { if (sh[k] !== undefined) state.settings[k] = sh[k]; }); state = ensure(state); }
  else kv.set('shared:' + a.id, pickShared(state)).catch(() => { });
  document.documentElement.dataset.theme = state.ui.theme;
}
async function openAccount(a) {
  acct = a; const l = wsRead(a.id), want = localStorage.getItem('forge.wsActive.' + a.id);
  await loadWorkspace(a, l.some(w => w.id === want) ? want : l[0].id);
  localStorage.setItem('forge.sess', a.id);
}
export const auth = {
  count: () => accts().length,
  async signup({ name, email, password }) {
    email = email.trim().toLowerCase();
    if (accts().some(a => a.email === email)) throw new Error('An account with that email already exists on this device.');
    if (password.length < 6) throw new Error('Use a password with at least 6 characters.');
    const salt = uid('s'), a = { id: uid('u'), name: name.trim() || email.split('@')[0], email, salt, hash: await hash(password, salt), created: Date.now() };
    setAccts([...accts(), a]); await openAccount(a); save(); flush(); return a;
  },
  async login(email, password) {
    email = email.trim().toLowerCase(); const a = accts().find(x => x.email === email);
    if (!a || a.hash !== await hash(password, a.salt)) throw new Error('Email or password is incorrect.');
    await openAccount(a); return a;
  },
  async resume() { const id = localStorage.getItem('forge.sess'); const a = accts().find(x => x.id === id); if (!a) return false; await openAccount(a); return true; },
  logout() { flush(); localStorage.removeItem('forge.sess'); acct = null; state = null; },
  async remove(id) { setAccts(accts().filter(a => a.id !== id)); for (const w of wsRead(id)) await kv.del(stateKey(id, w.id)); await kv.del('shared:' + id); localStorage.removeItem('forge.ws.' + id); localStorage.removeItem('forge.wsActive.' + id); },
  setAvatar(v) { const l = accts(), a = l.find(x => x.id === acct.id); if (a) { if (v) a.avatar = v; else delete a.avatar; setAccts(l); if (v) acct.avatar = v; else delete acct.avatar; subs.forEach(f => { try { f(state); } catch { } }); } },
  rename(name) { const l = accts(); const a = l.find(x => x.id === acct.id); if (a) { a.name = name; acct.name = name; setAccts(l); } },
  async changePassword(oldPw, newPw) {
    const l = accts(), a = l.find(x => x.id === acct.id);
    if (a.hash !== await hash(oldPw, a.salt)) throw new Error('Current password is incorrect.');
    if (newPw.length < 6) throw new Error('New password must be at least 6 characters.');
    a.salt = uid('s'); a.hash = await hash(newPw, a.salt); setAccts(l);
  },
};
/* Backups never include credentials: they are stripped here even if an old version left one in the data. */
const stripSecrets = st => { const c = JSON.parse(JSON.stringify(st)); const S = c.settings || {}; if (S.ai) S.ai.key = ''; if (S.github) S.github.token = ''; S.metaToken = ''; S.leadKey = ''; if (S.emailjs) S.emailjs.key = S.emailjs.key; return c; };
export function exportData() { return JSON.stringify({ forge: 1, pilot: 2, exported: Date.now(), account: { name: acct.name, email: acct.email }, workspace: workspaces().find(w => w.id === wsId)?.name || '', workspaceId: wsId, state: stripSecrets(state) }, null, 1); }
export function importData(text) {
  const j = JSON.parse(text); if (!j.state) throw new Error('Not a PILOT backup file.');
  state = ensure(j.state); save(); flush();
}
export function resetData() { state = ensure(defaultState()); save(); flush(); }
export function replaceState(s) { state = ensure(s); save(); flush(); }

/* ---------- command centers (separate workspaces per offer / business) ---------- */
export const workspaces = () => acct ? wsRead(acct.id) : [];
export const activeWorkspace = () => wsId;
export async function switchWorkspace(id) { if (id === wsId || !wsRead(acct.id).some(w => w.id === id)) return; flush(); await loadWorkspace(acct, id); subs.forEach(f => { try { f(state); } catch { } }); }
export async function createWorkspace(name) {
  const l = wsRead(acct.id), id = uid('w'), theme = state?.ui.theme || 'dark'; flush();
  l.push({ id, name: (name || '').trim() || 'New command center', created: Date.now() }); wsWrite(acct.id, l);
  await loadWorkspace(acct, id, true); state.ui.theme = theme; save(); flush(); return id;
}
export function renameWorkspace(id, name) { const l = wsRead(acct.id), w = l.find(x => x.id === id); if (w && name.trim()) { w.name = name.trim(); wsWrite(acct.id, l); subs.forEach(f => { try { f(state); } catch { } }); } }
export async function deleteWorkspace(id) {
  let l = wsRead(acct.id); if (l.length < 2) throw new Error('You need at least one command center.');
  l = l.filter(w => w.id !== id); wsWrite(acct.id, l); await kv.del(stateKey(acct.id, id));
  if (id === wsId) { await loadWorkspace(acct, l[0].id); subs.forEach(f => { try { f(state); } catch { } }); }
}

/* ---------- shared helpers over state ---------- */
export const log = (contactId, type, text) => { state.activities.unshift({ id: uid('a'), contactId, type, text, ts: Date.now() }); if (state.activities.length > 3000) state.activities.length = 3000; };
export const track = (type, o = {}) => { state.events.push({ t: Date.now(), type, ...o }); if (state.events.length > 20000) state.events.splice(0, 2000); };
