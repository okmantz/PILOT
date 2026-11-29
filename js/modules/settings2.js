import { $, $$, on, ic } from '../core/dom.js';
import { db, mutate, activeWorkspace, workspaces } from '../core/store.js';
import { esc, toast, help, badge, fld, inp, sw, confirmBox, promptBox } from '../core/ui.js';
import { copy } from '../core/util.js';
import { vault, ensureUnlocked, migrateLegacy, legacyCount, saveSecret, secret } from '../core/vault.js';
import { hub, hubUrl, hubReady, hubKeyName, saveHubKey, hasHubKey, hubCfg } from '../core/hub.js';
import { githubChip, ghConnected, openGithubWizard, disconnectGithub, ghFetch } from './githubwizard.js';

const card = (t, sub, b) => `<div class="card pad mb16"><h3>${t}</h3>${sub ? `<p class="sm mut mb16">${sub}</p>` : ''}${b}</div>`;
const rnd = (n = 28) => Array.from(crypto.getRandomValues(new Uint8Array(n))).map(b => 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 54]).join('');

export const panels = {
  /* ───────── GitHub ───────── */
  github(root, redraw) {
    const g = db().settings.github, on_ = ghConnected();
    root.innerHTML = card('Publish websites with GitHub', 'GitHub Pages hosts your websites and funnels for free. PILOT connects, creates the site and publishes for you. No coding.', `
      <div class="row jb wrap" style="gap:12px"><div>${githubChip()}${on_ ? `<div class="sm mut mt8">Live address: <a href="https://${esc(g.owner)}.github.io/${esc(g.repo)}/" target="_blank" rel="noopener" style="color:var(--brand2)">${esc(g.owner)}.github.io/${esc(g.repo)}</a></div>` : '<div class="sm mut mt8">Takes about 2 minutes. You only do this once.</div>'}</div>
      <div class="row wrap" style="gap:8px"><button class="btn pri lg" id="gw">${ic('github', 16)} ${on_ ? 'Test or reconnect' : 'Connect GitHub'}</button>${on_ ? `<button class="btn ghost" id="gx">Disconnect</button>` : ''}</div></div>`)
      + (on_ ? card('Where pages are saved', 'Change only if you know you need to.', `<div class="frm c2" id="gf">${fld('Folder inside the repository', inp('dir', g.dir || 'sites'), 'Each site or funnel goes in its own sub-folder.')}${fld('Branch', inp('branch', g.branch || 'main'))}</div>`) : '')
      + card('No GitHub? Other options', '', `<p class="sm mut">Every page and funnel also has <b>Export HTML / ZIP</b>. Upload that to Netlify, Cloudflare Pages or Vercel (all free), or any web host.</p>`);
    $('#gw', root).onclick = () => openGithubWizard({ onDone: redraw, reconnect: on_ });
    const x = $('#gx', root); if (x) x.onclick = async () => { if (await confirmBox('Disconnect GitHub? Your published pages stay online. You can reconnect any time.', { yes: 'Disconnect' })) { await disconnectGithub(); redraw(); } };
    const f = $('#gf', root); if (f) on(f, 'input', '[name]', (e, t) => mutate(s => { s.settings.github[t.name] = t.value.trim(); }));
    if (location.search.includes('gh=1') || new URLSearchParams(location.hash.split('?')[1] || '').get('wizard')) openGithubWizard({ onDone: redraw });
  },

  /* ───────── Hub ───────── */
  async hub(root, redraw) {
    const H = hubCfg(), ready = hubReady(), caps = H.caps || {}, hasKey = await hasHubKey();
    const cap = (k, l, d) => `<div class="row jb" style="padding:9px 0;border-bottom:1px solid var(--line)"><div><b class="sm">${l}</b><div class="xs mut">${d}</div></div>${caps[k] ? badge('Ready', 'ok') : badge(H.ready ? 'Add key in Hub' : 'Not connected')}</div>`;
    root.innerHTML = card('PILOT Hub: your private back end', 'Websites cannot send scheduled email, take payments or hold secret keys on their own. The Hub is a small free program that runs in <b>your own Google account</b>. It sends your email campaigns even when PILOT is closed, hosts booking and signing pages, creates payment links and keeps your secret keys on a server instead of in the browser.', `
      <div class="row jb wrap" style="gap:10px"><div>${H.ready && ready ? badge('Connected', 'ok') : ready ? badge('Saved. Not tested', 'warn') : badge('Not set up', 'warn')}<div class="xs mut mt8">${ready ? esc(hubUrl().slice(0, 60)) + '…' : 'Follow the 5 short steps below.'}</div></div><button class="btn" id="hping" ${ready ? '' : 'disabled'}>${ic('refresh', 16)} Test connection</button></div><div id="hres" class="mt16"></div>`)
      + card('Set it up (about 5 minutes, one time)', 'Skip this if you only want manual one-tap sending. Everything else still works.', `
      <ol class="hub-steps">
        <li><div><b>Copy your Hub program</b><div class="xs mut">We add a private key for you so it is ready to go.</div></div><button class="btn pri" id="hcopy">${ic('copy', 16)} Copy program</button></li>
        <li><div><b>Create a Google script and paste it</b><div class="xs mut">Opens Google Apps Script. Delete what is there, paste, press Save.</div></div><a class="btn" href="https://script.new" target="_blank" rel="noopener">${ic('external', 14)} Open script.google.com</a></li>
        <li><div><b>Run “setSecrets” once</b><div class="xs mut">Pick <code>setSecrets</code> in the top bar, press Run, approve permissions. Then add optional keys (Stripe, Google Places, Apollo, AI) in <b>Project settings → Script properties</b>, never in PILOT.</div></div></li>
        <li><div><b>Deploy as a web app</b><div class="xs mut">Deploy → New deployment → Web app. <b>Execute as: Me. Who has access: Anyone.</b> Copy the Web app URL. Then Run <code>installTriggers</code> once.</div></div></li>
        <li><div style="flex:1"><b>Paste the URL here</b><div class="frm mt8" id="hf">${fld('Web app URL', inp('url', H.url || '', 'placeholder="https://script.google.com/macros/s/…/exec"'))}${fld('Hub key', inp('key', '', `type="password" placeholder="${hasKey ? 'Saved in your encrypted vault' : 'Paste the key from step 1'}"`), 'We show it once after you press “Copy program”. It is stored encrypted, only for this business.')}</div><button class="btn pri mt8" id="hsave">Save and test</button></div></li>
      </ol><div id="hkey"></div>`)
      + card('What the Hub unlocks', '', cap('mail', 'Scheduled email campaigns', 'Sends from your Gmail 24/7 with open, click and unsubscribe tracking.') + cap('meet', 'Google Meet on bookings', 'Needs the Calendar API service switched on in the script.') + cap('stripe', 'Real payments (Stripe)', 'Creates payment links and syncs payments for your books. Add STRIPE_KEY in the Hub.') + cap('places', 'Google Places search', 'The official, permitted way to find local businesses. Add PLACES_KEY.') + cap('apollo', 'Apollo database search', 'Uses your own Apollo account. Add APOLLO_KEY.') + cap('hunter', 'Hunter email finder', 'Add HUNTER_KEY.') + cap('ai', 'AI without a browser key', 'Add AI_KEY. Then choose “PILOT Hub” as your AI provider.'))
      + card('Your business stays separate', '', `<p class="sm mut">This Hub connection belongs to <b>${esc(workspaces().find(w => w.id === activeWorkspace())?.name || 'this business')}</b>. Each business you create can connect its own Hub so data and keys never mix.</p>`);
    let pending = '';
    $('#hcopy', root).onclick = async () => {
      try { const r = await fetch('hub/PILOT-Hub.gs'); if (!r.ok) throw 0; let t = await r.text(); pending = rnd(30); t = t.replace('CHANGE-ME-TO-A-LONG-RANDOM-SECRET', pending); await copy(t); toast('Hub program copied');
        $('#hkey', root).innerHTML = help(`<b>Your Hub key:</b> <code id="kk">${pending}</code> <button class="btn sm" id="kc">${ic('copy', 13)} Copy</button><br>It is already inside the copied program. Paste it in step 5 below. Save it now: for your safety PILOT will not show it again.`, 'ok'); $('#kc', root).onclick = () => copy(pending).then(() => toast('Key copied'));
        $('[name=key]', root).value = pending;
      } catch { toast('Could not load the program file. Open hub/PILOT-Hub.gs in your repo and copy it.', 'err'); }
    };
    $('#hsave', root).onclick = async () => {
      const f = $('#hf', root), url = $('[name=url]', f).value.trim(), key = $('[name=key]', f).value.trim();
      if (!/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec/.test(url)) return toast('That does not look like a Hub URL. It ends in /exec', 'err');
      mutate(s => { s.settings.hub.url = url; s.settings.hub.ready = false; });
      if (key) { const ok = await saveHubKey(key); if (!ok) return toast('A vault passphrase is needed to store the key', 'err'); }
      await test(true);
    };
    const test = async (setup) => {
      const out = $('#hres', root); out.innerHTML = '<span class="mut sm">Contacting your Hub…</span>';
      try { const j = await hub.ping(); out.innerHTML = help(`Connected. Your Hub is working${j.mail === false ? ' (email quota unavailable)' : ''}.`, 'ok'); if (setup) { hub.call('triggers.install').catch(() => { }); } redraw(); }
      catch (x) { out.innerHTML = help(esc(x.message), 'warn'); }
    };
    $('#hping', root).onclick = () => test(false);
  },

  /* ───────── Security ───────── */
  async security(root, redraw) {
    const ex = await vault.exists(), un = vault.unlocked(), names = await vault.names(), lg = legacyCount();
    const label = n => ({ 'acct:ai.key': 'AI provider key', 'acct:github.token': 'GitHub key', 'acct:meta.token': 'Meta Ad Library token', 'acct:leadKey': 'Lead inbox read key' }[n] || (n.endsWith('hub.key') ? 'PILOT Hub key (this business)' : n));
    root.innerHTML = card('Key vault', 'Your API keys and tokens are encrypted with a passphrase only you know (AES-256). They are never saved in plain text, never included in backups and never placed in published pages.', `
      <div class="row jb wrap" style="gap:10px"><div>${ex ? (un ? badge('Unlocked this session', 'ok') : badge('Locked', 'warn')) : badge('Not created yet')}</div><div class="row wrap" style="gap:8px">${!ex ? `<button class="btn pri" id="vc">${ic('lock', 16)} Create vault</button>` : un ? `<button class="btn" id="vl">${ic('lock', 16)} Lock now</button>` : `<button class="btn pri" id="vu">${ic('lock', 16)} Unlock</button>`}${ex ? '<button class="btn ghost danger" id="vw">Erase vault</button>' : ''}</div></div>
      ${lg ? help(`<b>${lg} key${lg > 1 ? 's are' : ' is'} still stored as plain text</b> from an older version. Move ${lg > 1 ? 'them' : 'it'} into the vault now.<br><button class="btn pri sm mt8" id="vm">Protect my keys</button>`, 'warn') : ''}`)
      + card('What is stored', '', names.length ? names.map(n => `<div class="row jb" style="padding:9px 0;border-bottom:1px solid var(--line)"><span class="sm"><b>${esc(label(n))}</b> <span class="xs mut">${n.startsWith('ws:') ? 'only this business' : 'your account'}</span></span><button class="btn sm ghost" data-rm="${esc(n)}">${ic('trash', 14)}</button></div>`).join('') : '<p class="sm mut">No keys stored yet.</p>')
      + card('How your data is kept safe', '', `<ul class="sm mut" style="line-height:1.8;padding-left:18px"><li><b>Each business is separate.</b> Contacts, deals, finances, files and keys for one business are never visible to another, even on the same account.</li><li><b>Secrets are never in plain text.</b> Browser storage only holds encrypted keys. If you forget the passphrase, erase the vault and add the keys again.</li><li><b>Backups leave keys out.</b> Exported files never contain tokens or keys.</li><li><b>Published pages are scanned</b> and blocked if something looks like a secret key.</li><li><b>The strongest option:</b> connect the PILOT Hub. Stripe, Places, Apollo and AI keys then live on your own server, never in this browser.</li></ul>`);
    const b = id => $(id, root);
    b('#vc') && (b('#vc').onclick = async () => { await ensureUnlocked(); redraw(); }); b('#vu') && (b('#vu').onclick = async () => { await ensureUnlocked(); redraw(); }); b('#vl') && (b('#vl').onclick = () => { vault.lock(); redraw(); });
    b('#vm') && (b('#vm').onclick = async () => { if (await ensureUnlocked('We will move your old keys into the vault.')) { await migrateLegacy(); redraw(); } });
    b('#vw') && (b('#vw').onclick = async () => { if (await confirmBox('Erase the vault and every key in it? You will need to add your keys again.', { yes: 'Erase' })) { await vault.wipe(); mutate(s => { s.settings.ai.hasKey = false; s.settings.hasMetaToken = false; s.settings.hasLeadKey = false; s.settings.github.connected = false; s.settings.hub.ready = false; }); redraw(); } });
    on(root, 'click', '[data-rm]', async (e, t) => { if (await ensureUnlocked()) { await vault.remove(t.dataset.rm); if (t.dataset.rm === 'acct:github.token') mutate(s => { s.settings.github.connected = false; }); if (t.dataset.rm === 'acct:ai.key') mutate(s => { s.settings.ai.hasKey = false; }); redraw(); } });
  },

  /* ───────── Modules ───────── */
  modules(root, redraw) {
    const M = db().settings.modules || {};
    const row = (k, ic_, t, d) => `<div class="row jb" style="padding:14px 0;border-bottom:1px solid var(--line);gap:12px"><div class="row" style="gap:12px"><span class="ico-tile">${ic(ic_, 20)}</span><div><b>${t}</b><div class="sm mut">${d}</div></div></div>${sw(k, M[k])}</div>`;
    root.innerHTML = card('Optional modules', 'Keep PILOT simple. Switch on extra tools only when your business needs them. They appear in the sidebar under <b>Serve</b>.', row('inventory', 'bag', 'Inventory', 'Products, stock levels, suppliers, purchase orders, low-stock alerts and cost of goods. For businesses that sell physical products.') + row('subscriptions', 'refresh', 'Subscriptions & retainers', 'Plans, recurring billing, renewals, failed payments, cancellations, churn and lifetime value.')) + help('The core tools (CRM, websites, campaigns, proposals, booking, finance) are always on.');
    on(root, 'change', '[name]', (e, t) => { mutate(s => { s.settings.modules[t.name] = t.checked; }); toast(t.checked ? 'Module switched on. Find it in the sidebar under Serve' : 'Module hidden'); window.pilotRemount ? window.pilotRemount() : redraw(); });
  },
};
