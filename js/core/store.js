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
  roadmap: { done: {} }, planner: null, coach: { msgs: [] },
  settings: {
    ai: { provider: 'anthropic', key: '', model: 'claude-sonnet-5-5', base: '' },
    github: { token: '', owner: '', repo: '', branch: 'main', dir: 'sites' },
    emailjs: { service: '', template: '', key: '' }, webhook: '', leadEndpoint: '', leadKey: '', bookingUrl: '', disclaimer: '',
    pixels: { meta: '', ga4: '', tiktok: '' }, metaToken: '', seenLeads: [],
  },
  ui: { theme: 'dark', tourSeen: false },
});
function ensure(s) {
  const d = defaultState();
  for (const k in d) { if (s[k] === undefined) s[k] = d[k]; else if (d[k] && typeof d[k] === 'object' && !Array.isArray(d[k])) { for (const j in d[k]) if (s[k][j] === undefined) s[k][j] = d[k][j]; } }
  for (const k in d.settings) if (typeof d.settings[k] === 'object' && !Array.isArray(d.settings[k])) for (const j in d.settings[k]) if (s.settings[k][j] === undefined) s.settings[k][j] = d.settings[k][j];
  return s;
}
let state = null, acct = null; const subs = new Set();
export const db = () => state;
export const me = () => acct;
export const subscribe = fn => (subs.add(fn), () => subs.delete(fn));
const persist = debounce(() => { if (state && acct) kv.set('state:' + acct.id, state).catch(e => console.warn('save failed', e)); }, 350);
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
async function openAccount(a) {
  acct = a; let s = await kv.get('state:' + a.id);
  state = ensure(s || defaultState()); localStorage.setItem('forge.sess', a.id); document.documentElement.dataset.theme = state.ui.theme;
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
  async remove(id) { setAccts(accts().filter(a => a.id !== id)); await kv.del('state:' + id); },
  rename(name) { const l = accts(); const a = l.find(x => x.id === acct.id); if (a) { a.name = name; acct.name = name; setAccts(l); } },
  async changePassword(oldPw, newPw) {
    const l = accts(), a = l.find(x => x.id === acct.id);
    if (a.hash !== await hash(oldPw, a.salt)) throw new Error('Current password is incorrect.');
    if (newPw.length < 6) throw new Error('New password must be at least 6 characters.');
    a.salt = uid('s'); a.hash = await hash(newPw, a.salt); setAccts(l);
  },
};
export function exportData() { return JSON.stringify({ forge: 1, exported: Date.now(), account: { name: acct.name, email: acct.email }, state }, null, 1); }
export function importData(text) {
  const j = JSON.parse(text); if (!j.state) throw new Error('Not a FORGE backup file.');
  state = ensure(j.state); save(); flush();
}
export function resetData() { state = ensure(defaultState()); save(); flush(); }
export function replaceState(s) { state = ensure(s); save(); flush(); }

/* ---------- shared helpers over state ---------- */
export const log = (contactId, type, text) => { state.activities.unshift({ id: uid('a'), contactId, type, text, ts: Date.now() }); if (state.activities.length > 3000) state.activities.length = 3000; };
export const track = (type, o = {}) => { state.events.push({ t: Date.now(), type, ...o }); if (state.events.length > 20000) state.events.splice(0, 2000); };
