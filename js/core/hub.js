import { db, mutate, activeWorkspace } from './store.js';
import { secret, saveSecret, scope } from './vault.js';

/* PILOT Hub client. The Hub is the user's own Google Apps Script (hub/PILOT-Hub.gs).
   - The Hub URL is not secret (it is baked into published booking / portal / signing pages).
   - The Hub KEY (owner access) is a secret: it lives only in the encrypted vault, scoped to THIS business. */
export const hubCfg = () => db().settings.hub || {};
export const hubUrl = () => (hubCfg().url || '').trim();
export const hubReady = () => /^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec/.test(hubUrl());
export const hubKeyName = () => scope('hub.key', false);
export const saveHubKey = k => saveSecret(hubKeyName(), k);
export const hasHubKey = async () => { const { vault } = await import('./vault.js'); return vault.has(hubKeyName()); };

async function post(payload, { owner = true, timeout = 45000 } = {}) {
  if (!hubReady()) throw new Error('Connect your Hub first (Settings → Hub).');
  const body = { ...payload }; if (owner) { const k = await secret(hubKeyName()); if (!k) throw new Error('Hub key is locked or missing. Unlock your vault or add the key in Settings → Hub.'); body.key = k; }
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), timeout);
  try {
    const r = await fetch(hubUrl(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), signal: ctl.signal, redirect: 'follow' });
    const j = await r.json().catch(() => { throw new Error('The Hub did not answer in the expected format. Re-deploy it as a Web app with access “Anyone”.'); });
    if (!j.ok) throw new Error(j.error === 'bad key' ? 'The Hub key does not match. Check Settings → Hub.' : j.error || 'Hub error');
    return j;
  } catch (e) { if (e.name === 'AbortError') throw new Error('The Hub took too long to answer.'); throw e; } finally { clearTimeout(t); }
}
export const hub = {
  call: (action, data = {}, o) => post({ action, ...data }, o),
  async ping() { const j = await post({ action: 'ping' }); mutate(s => { s.settings.hub.ready = true; s.settings.hub.caps = { stripe: j.stripe, places: j.places, apollo: j.apollo, hunter: j.hunter, ai: j.ai, meet: j.meet, mail: j.mail }; }); return j; },
  pushConfig(config) { return post({ action: 'config.sync', config }); },
};
export const hubCap = k => !!(hubCfg().ready && (hubCfg().caps || {})[k]);

/* Pull everything that happened outside PILOT (leads, bookings, signatures, portal messages, email events) and feed it in. */
export async function pullEvents() {
  const since = hubCfg().since || 0, j = await post({ action: 'events.pull', since });
  mutate(s => { s.settings.hub.since = j.now || Date.now(); s.settings.hub.lastPull = Date.now(); });
  return j;
}
export const wsKey = () => activeWorkspace();
