import { kv, me, activeWorkspace, db, mutate } from './store.js';
import { modal, toast, esc } from './ui.js';
import { $ } from './dom.js';

/* ───────────────────────── Secure vault ─────────────────────────
   Secrets (API keys, tokens) are NEVER written to localStorage or to the saved business data.
   They are encrypted with AES-256-GCM using a key derived (PBKDF2-SHA256, 310k rounds) from a passphrase only the
   user knows. Only ciphertext is stored (IndexedDB). The unlocked key is a non-extractable CryptoKey that lives in
   this module's memory for the session and is gone on refresh/lock.
   Even better: keys can live in the Hub (your own Google Apps Script) so the browser never sees them at all. */

const ITER = 310000;
let KEY = null, META = null, loaded = '';
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = u8 => btoa(String.fromCharCode(...u8)), unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const vkey = () => 'vault:' + (me()?.id || 'anon');
/* Names are scoped: "acct:" secrets are shared by all of the user's businesses; "ws:" secrets belong to one business only. */
export const scope = (name, shared = true) => (shared ? 'acct:' : 'ws:' + activeWorkspace() + ':') + name;

async function load() { if (loaded === vkey() && META) return META; META = (await kv.get(vkey())) || null; loaded = vkey(); return META; }
async function derive(pass, salt) {
  const base = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function seal(key, text) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(text))); return { iv: b64(iv), ct: b64(ct) }; }
async function open(key, o) { return dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(o.iv) }, key, unb64(o.ct))); }
const persist = () => kv.set(vkey(), META);

export const vault = {
  supported: () => !!(window.crypto && crypto.subtle),
  async exists() { return !!(await load()); },
  unlocked: () => !!KEY,
  async names() { const m = await load(); return m ? Object.keys(m.items) : []; },
  async has(name) { const m = await load(); return !!(m && m.items[name]); },
  async create(pass) {
    if (!vault.supported()) throw new Error('Your browser does not support secure storage (needs HTTPS or localhost).');
    if (String(pass || '').length < 8) throw new Error('Use a vault passphrase of at least 8 characters.');
    const salt = crypto.getRandomValues(new Uint8Array(16)); KEY = await derive(pass, salt);
    META = { v: 1, salt: b64(salt), check: await seal(KEY, 'pilot-vault'), items: {} }; loaded = vkey(); await persist(); return true;
  },
  async unlock(pass) {
    const m = await load(); if (!m) throw new Error('No vault yet.');
    const k = await derive(pass, unb64(m.salt));
    try { if ((await open(k, m.check)) !== 'pilot-vault') throw 0; } catch { throw new Error('That passphrase is not right.'); }
    KEY = k; return true;
  },
  lock() { KEY = null; },
  async set(name, value) { const m = await load(); if (!KEY || !m) throw new Error('Unlock the vault first.'); if (!value) { delete m.items[name]; } else m.items[name] = await seal(KEY, String(value)); await persist(); },
  async remove(name) { const m = await load(); if (m && m.items[name]) { delete m.items[name]; await persist(); } },
  async read(name) { const m = await load(); if (!KEY || !m || !m.items[name]) return ''; try { return await open(KEY, m.items[name]); } catch { return ''; } },
  async wipe() { await kv.del(vkey()); META = null; KEY = null; },
};

/* Ask for the passphrase (creating the vault the first time). Resolves true when unlocked. */
export function ensureUnlocked(why = '') {
  return new Promise(async res => {
    if (KEY) return res(true);
    if (!vault.supported()) { toast('Secure storage needs https:// or localhost', 'err'); return res(false); }
    const has = await vault.exists(); let done = false; const fin = v => { if (!done) { done = true; res(v); } };
    const m = modal({
      title: has ? 'Unlock your key vault' : 'Protect your keys', size: 'sm', onClose: () => fin(false),
      body: `<p class="mut mb16">${has ? 'Your keys are encrypted on this device. Enter your vault passphrase to use them this session.' : 'Pick a vault passphrase. Your API keys and tokens are encrypted with it and never stored in plain text, never saved in your backups and never put in published pages.'}${why ? `<br><span class="sm">${esc(why)}</span>` : ''}</p><div class="frm"><label class="fld"><span>Vault passphrase</span><input class="inp" type="password" id="vp1" autocomplete="${has ? 'current-password' : 'new-password'}" placeholder="${has ? '' : 'At least 8 characters'}"></label>${has ? '' : '<label class="fld"><span>Repeat it</span><input class="inp" type="password" id="vp2" autocomplete="new-password"></label><p class="xs mut">Write it down somewhere safe. If you forget it, the encrypted keys cannot be recovered (you can simply add them again).</p>'}<p class="xs" id="verr" style="color:var(--bad);min-height:16px"></p></div>`,
      actions: [{ label: 'Cancel', cls: 'ghost' }, {
        label: has ? 'Unlock' : 'Create vault', cls: 'pri', onClick: async c => {
          const p = $('#vp1', c.body).value, e = $('#verr', c.body);
          try { if (has) await vault.unlock(p); else { if (p !== $('#vp2', c.body).value) throw new Error('The two passphrases do not match.'); await vault.create(p); await migrateLegacy(); } fin(true); return true; } catch (x) { e.textContent = x.message; return false; }
        }
      }]
    });
    const i = $('#vp1', m.body); i && i.addEventListener('keydown', e => { if (e.key === 'Enter') m.el.querySelector('.mdl-f .pri')?.click(); });
  });
}
/* Convenience used all over the app: get a secret, asking to unlock if needed. Returns '' if the user declines. */
export async function secret(name) { if (!KEY && !(await vault.has(name))) return ''; if (!KEY && !(await ensureUnlocked())) return ''; return vault.read(name); }
export async function saveSecret(name, value) { if (!(await ensureUnlocked('Your key will be stored encrypted.'))) return false; await vault.set(name, value); return true; }

/* Move any key that an older version of PILOT left in plain text into the vault, then blank it. */
export async function migrateLegacy() {
  const s = db(); if (!s || !KEY) return 0; let n = 0;
  const jobs = [['acct:ai.key', s.settings.ai?.key, st => { st.settings.ai.key = ''; }], ['acct:github.token', s.settings.github?.token, st => { st.settings.github.token = ''; if (st.settings.github.owner && st.settings.github.repo) st.settings.github.connected = true; }], ['acct:meta.token', s.settings.metaToken, st => { st.settings.metaToken = ''; }], ['acct:leadKey', s.settings.leadKey, st => { st.settings.leadKey = ''; }]];
  for (const [name, val, clr] of jobs) { if (val) { await vault.set(name, val); mutate(clr); n++; } }
  if (n) toast(`${n} key${n > 1 ? 's' : ''} moved into your encrypted vault`); return n;
}
/* How many keys are still sitting in plain text from an older version (shown in Settings → Security). */
export function legacyCount() { const s = db(); if (!s) return 0; return [s.settings.ai?.key, s.settings.github?.token, s.settings.metaToken, s.settings.leadKey].filter(Boolean).length; }
/* Quick scan used before publishing: refuse to ship anything that looks like a credential. */
const PATTERNS = [/ghp_[A-Za-z0-9]{20,}/, /github_pat_[A-Za-z0-9_]{20,}/, /sk-ant-[A-Za-z0-9_-]{20,}/, /sk-[A-Za-z0-9]{32,}/, /sk_live_[A-Za-z0-9]{16,}/, /rk_live_[A-Za-z0-9]{16,}/, /AIza[0-9A-Za-z_-]{30,}/, /xox[bap]-[A-Za-z0-9-]{20,}/, /-----BEGIN (RSA |EC )?PRIVATE KEY-----/];
export function findSecrets(text) { const t = String(text || ''); return PATTERNS.filter(r => r.test(t)).map(r => r.source.slice(0, 18)); }
