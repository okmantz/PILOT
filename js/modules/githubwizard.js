import { $, on, ic } from '../core/dom.js';
import { db, mutate } from '../core/store.js';
import { modal, toast, esc, help } from '../core/ui.js';
import { secret, saveSecret, vault } from '../core/vault.js';

/* The friendly way to connect GitHub. A static app cannot do GitHub's one-click sign-in (that needs a server), so this wizard
   does everything else for the user: pre-filled token page, paste detection, repo creation, GitHub Pages switch-on and a live test.
   The token is stored ONLY in the encrypted vault, never in plain text, backups or published pages. */
export const TOKEN_NAME = 'acct:github.token';
export const ghConnected = () => { const g = db().settings.github; return !!(g.connected && g.owner && g.repo); };
export async function ghFetch(path, opt = {}, token) {
  token = token || await secret(TOKEN_NAME); if (!token) throw new Error('GitHub is locked. Unlock your key vault, or reconnect GitHub in Settings.');
  const r = await fetch(path.startsWith('http') ? path : 'https://api.github.com' + path, { ...opt, headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(opt.headers || {}) } });
  if (r.status === 204) return {}; const j = await r.json().catch(() => ({}));
  if (r.status === 401) throw new Error('GitHub rejected the key (it may have expired). Reconnect GitHub in Settings → GitHub.');
  if (!r.ok && !(r.status === 404 && opt.allow404)) { const e = new Error(j.message || 'GitHub error ' + r.status); e.status = r.status; throw e; }
  return r.status === 404 ? null : j;
}
const EASY_URL = 'https://github.com/settings/tokens/new?scopes=repo&description=' + encodeURIComponent('PILOT website publisher');
const FINE_URL = 'https://github.com/settings/personal-access-tokens/new?name=' + encodeURIComponent('PILOT publisher') + '&description=' + encodeURIComponent('Publishes my PILOT websites') + '&expires_in=365&contents=write&pages=write&administration=write';

export function githubChip() {
  const g = db().settings.github;
  return ghConnected() ? `<span class="badge ok">Connected · ${esc(g.owner)}/${esc(g.repo)}</span>` : `<span class="badge warn">Not connected</span>`;
}

export function openGithubWizard({ onDone, reconnect = false } = {}) {
  const S = { step: ghConnected() && !reconnect ? 'done' : 'intro', advanced: false, token: '', login: '', repos: [], repo: '', busy: false, err: '', log: [] };
  const m = modal({ title: 'Connect GitHub', size: 'lg', body: '<div id="gw"></div>', actions: [] });
  const root = $('#gw', m.body);
  const dots = () => { const o = ['intro', 'key', 'repo', 'done'], i = o.indexOf(S.step); return `<div class="gw-dots">${['Welcome', 'Get your key', 'Pick a home', 'Done'].map((l, n) => `<span class="${n <= i ? 'on' : ''}"><i>${n < i ? '✓' : n + 1}</i>${l}</span>`).join('')}</div>`; };
  const draw = () => {
    let b = '';
    if (S.step === 'intro') b = `<h3 class="gw-h">Put your websites online for free</h3><p class="mut">PILOT publishes your pages to <b>GitHub Pages</b>, free, fast hosting. This takes about 2 minutes and you only do it once.</p>
      <div class="gw-cards"><div class="card pad"><span class="ico-tile">${ic('user', 20)}</span><b>1. A GitHub account</b><p class="sm mut">Free to make. Already have one? You are set.</p><a class="btn sm" href="https://github.com/signup" target="_blank" rel="noopener">Create free account ${ic('external', 13)}</a></div>
      <div class="card pad"><span class="ico-tile">${ic('lock', 20)}</span><b>2. A secret key</b><p class="sm mut">Lets PILOT publish for you. We open the right page and you copy one code.</p></div>
      <div class="card pad"><span class="ico-tile">${ic('rocket', 20)}</span><b>3. We do the rest</b><p class="sm mut">PILOT creates the site, switches hosting on and tests it.</p></div></div>
      <div class="row mt16" style="justify-content:flex-end"><button class="btn pri lg" data-s="key">I have an account, continue ${ic('arrowR', 16)}</button></div>`;
    if (S.step === 'key') b = `<h3 class="gw-h">Get your key from GitHub</h3>
      <ol class="gw-ol"><li><b>Click the button below.</b> GitHub opens in a new tab (sign in if asked).<br><a class="btn pri" href="${S.advanced ? FINE_URL : EASY_URL}" target="_blank" rel="noopener" style="margin-top:8px">${ic('github', 16)} Open GitHub and make my key ${ic('external', 13)}</a></li>
      <li><b>Scroll to the bottom</b> of that page and click the green <b>${S.advanced ? 'Generate token' : 'Generate token'}</b> button.${S.advanced ? ' Under “Repository access” choose <b>Only select repositories</b> and pick the repo that will host your sites (create an empty one first).' : ''}</li>
      <li><b>Copy the code</b> that appears (it starts with <code>${S.advanced ? 'github_pat_' : 'ghp_'}</code>) and paste it here:</li></ol>
      <div class="row" style="gap:8px"><input class="inp" id="gtok" type="password" autocomplete="off" placeholder="Paste your key here" value="${esc(S.token)}" style="flex:1"><button class="btn" id="gpaste">${ic('clipboard', 16)} Paste</button></div>
      ${S.err ? `<p class="sm mt8" style="color:var(--bad)">${esc(S.err)}</p>` : ''}
      <p class="xs mut mt8">${ic('lock', 12)} Your key is encrypted with your vault passphrase and stays on this device. It is never saved in backups or published pages.</p>
      <div class="row jb mt16"><button class="btn ghost" data-s="intro">${ic('arrowL', 16)} Back</button><div class="row" style="gap:8px"><button class="btn ghost sm" id="gadv">${S.advanced ? 'Use the easy key' : 'Advanced: limit key to one repo'}</button><button class="btn pri lg" id="gnext" ${S.busy ? 'disabled' : ''}>${S.busy ? 'Checking…' : 'Connect'} ${ic('arrowR', 16)}</button></div></div>`;
    if (S.step === 'repo') b = `<h3 class="gw-h">Connected as <span style="color:var(--brand2)">@${esc(S.login)}</span></h3><p class="mut">Where should your websites live? Most people let PILOT create a new repository.</p>
      <label class="gw-opt ${S.repo === '__new' ? 'on' : ''}"><input type="radio" name="gr" value="__new" ${S.repo === '__new' ? 'checked' : ''}><div><b>Create a new site for me (recommended)</b><div class="sm mut">PILOT makes a repository called <code>pilot-sites</code> and switches hosting on.</div></div></label>
      ${S.repos.length ? `<label class="gw-opt ${S.repo && S.repo !== '__new' ? 'on' : ''}"><input type="radio" name="gr" value="__pick" ${S.repo && S.repo !== '__new' ? 'checked' : ''}><div style="flex:1"><b>Use a repository I already have</b><select class="inp mt8" id="gsel">${S.repos.map(r => `<option value="${esc(r.name)}" ${S.repo === r.name ? 'selected' : ''}>${esc(r.name)}${r.private ? ' (private: GitHub Pages needs a public repo on free plans)' : ''}</option>`).join('')}</select></div></label>` : ''}
      ${S.err ? `<p class="sm mt8" style="color:var(--bad)">${esc(S.err)}</p>` : ''}
      <div class="gw-log">${S.log.map(l => `<div>${l}</div>`).join('')}</div>
      <div class="row jb mt16"><button class="btn ghost" data-s="key">${ic('arrowL', 16)} Back</button><button class="btn pri lg" id="gfin" ${S.busy ? 'disabled' : ''}>${S.busy ? 'Setting up…' : 'Set up hosting'} ${ic('arrowR', 16)}</button></div>`;
    if (S.step === 'done') { const g = db().settings.github, url = `https://${g.owner}.github.io/${g.repo}/`; b = `<div class="tc" style="padding:8px 0"><div class="gw-ok">${ic('check', 30)}</div><h3 class="gw-h">GitHub is connected</h3><p class="mut">Your pages publish to <b>${esc(g.owner)}/${esc(g.repo)}</b>. The first publish can take a minute to appear.</p><p class="sm mt8"><a href="${esc(url)}" target="_blank" rel="noopener" style="color:var(--brand2)">${esc(url)}</a></p></div>
      <div class="row wrap mt16" style="gap:8px;justify-content:center"><button class="btn" id="gtest">${ic('refresh', 16)} Test the connection</button><button class="btn" data-s="key" id="grec">Reconnect with a new key</button><button class="btn pri" id="gdone">Done</button></div><div id="gtres" class="mt16"></div>`; }
    root.innerHTML = dots() + b;
  };
  const step = s => { S.step = s; S.err = ''; draw(); };
  on(root, 'click', '[data-s]', (e, t) => { if (t.id === 'grec') { S.token = ''; } step(t.dataset.s); });
  on(root, 'click', '#gadv', () => { S.token = $('#gtok', root).value.trim(); S.advanced = !S.advanced; draw(); });
  on(root, 'click', '#gpaste', async () => { try { const t = (await navigator.clipboard.readText()).trim(); if (t) { $('#gtok', root).value = t; toast('Pasted'); } } catch { toast('Your browser blocked clipboard access. Paste with Ctrl+V / long-press.', 'err'); } });
  on(root, 'click', '#gnext', async () => {
    const tok = $('#gtok', root).value.trim(); S.token = tok;
    if (!/^(ghp_|github_pat_|gho_|ghs_)[A-Za-z0-9_]{20,}$/.test(tok)) { S.err = 'That does not look like a GitHub key. It should start with ' + (S.advanced ? 'github_pat_' : 'ghp_') + '. Copy it again from the GitHub page.'; return draw(); }
    S.busy = true; S.err = ''; draw();
    try {
      const u = await ghFetch('/user', {}, tok); S.login = u.login;
      const rs = await ghFetch('/user/repos?per_page=100&affiliation=owner&sort=updated', {}, tok); S.repos = (rs || []).filter(r => r.permissions?.push !== false).map(r => ({ name: r.name, private: r.private, branch: r.default_branch }));
      S.repo = S.repos.find(r => r.name === 'pilot-sites') ? 'pilot-sites' : (S.advanced && S.repos.length ? S.repos[0].name : '__new');
      const ok = await saveSecret(TOKEN_NAME, tok); if (!ok) { S.err = 'We need a vault passphrase to store your key safely. Try again and choose one.'; S.busy = false; return draw(); }
      mutate(s => { s.settings.github.login = u.login; });
      S.busy = false; step('repo');
    } catch (x) { S.busy = false; S.err = x.status === 401 || /Bad credentials/i.test(x.message) ? 'GitHub did not accept that key. Make sure you copied all of it.' : x.message; draw(); }
  });
  on(root, 'change', 'input[name=gr]', (e, t) => { S.repo = t.value === '__pick' ? ($('#gsel', root)?.value || S.repos[0]?.name) : '__new'; draw(); });
  on(root, 'change', '#gsel', (e, t) => { S.repo = t.value; });
  const note = t => { S.log.push(t); draw(); };
  on(root, 'click', '#gfin', async () => {
    S.busy = true; S.err = ''; S.log = []; draw();
    try {
      const tok = await secret(TOKEN_NAME), owner = S.login; let name = S.repo, branch = 'main';
      if (name === '__new') {
        let nm = 'pilot-sites', n = 1; const have = new Set(S.repos.map(r => r.name)); while (have.has(nm)) nm = 'pilot-sites-' + (++n);
        note('Creating your site repository…');
        const r = await ghFetch('/user/repos', { method: 'POST', body: JSON.stringify({ name: nm, description: 'Websites published from PILOT', private: false, auto_init: true }) }, tok); name = r.name; branch = r.default_branch || 'main';
        await new Promise(r => setTimeout(r, 1800));
      } else { branch = (S.repos.find(r => r.name === name) || {}).branch || 'main'; }
      note('Switching GitHub Pages on…');
      try { await ghFetch(`/repos/${owner}/${name}/pages`, { method: 'POST', body: JSON.stringify({ source: { branch, path: '/' } }) }, tok); } catch (x) { if (!/already|exists|409/i.test(x.message + x.status)) note('Pages: ' + esc(x.message) + ' (we will keep going)'); }
      note('Publishing a test page…');
      const html = `<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Connected</title><body style="font-family:system-ui;display:grid;place-items:center;min-height:100vh;margin:0;background:#0b0b12;color:#fff"><div style="text-align:center"><h1>It works 🎉</h1><p>Your PILOT sites are published from this repository.</p></div>`;
      const ex = await ghFetch(`/repos/${owner}/${name}/contents/pilot-test.html?ref=${branch}`, { allow404: true }, tok);
      await ghFetch(`/repos/${owner}/${name}/contents/pilot-test.html`, { method: 'PUT', body: JSON.stringify({ message: 'PILOT: connection test', content: btoa(unescape(encodeURIComponent(html))), branch, ...(ex?.sha ? { sha: ex.sha } : {}) }) }, tok);
      mutate(s => { Object.assign(s.settings.github, { connected: true, token: '', owner, repo: name, branch, login: owner, verified: Date.now(), pages: true }); });
      S.busy = false; toast('GitHub connected'); step('done'); onDone && onDone();
    } catch (x) { S.busy = false; S.err = x.message + (/Resource not accessible|403/.test(x.message) ? ' Your key may be missing permission. Make a new key with the “repo” option ticked.' : ''); draw(); }
  });
  on(root, 'click', '#gtest', async () => {
    const out = $('#gtres', root); out.innerHTML = '<span class="mut sm">Checking…</span>'; const g = db().settings.github;
    try { await ghFetch(`/repos/${g.owner}/${g.repo}`); const p = await ghFetch(`/repos/${g.owner}/${g.repo}/pages`, { allow404: true }); out.innerHTML = help(`Key works. Repository found. GitHub Pages is ${p ? '<b>on</b>' + (p.html_url ? ` at <a href="${esc(p.html_url)}" target="_blank" rel="noopener">${esc(p.html_url)}</a>` : '') : '<b>not switched on yet</b>. Open the repository → Settings → Pages and choose the ' + esc(g.branch) + ' branch'}.`, p ? 'ok' : 'warn'); }
    catch (x) { out.innerHTML = help(esc(x.message), 'warn'); }
  });
  on(root, 'click', '#gdone', () => m.close());
  draw(); return m;
}

/* Used by every “Publish” button: returns true when ready, otherwise opens the wizard and returns false. */
export function requireGithub(after) { if (ghConnected()) return true; openGithubWizard({ onDone: after }); return false; }
export async function disconnectGithub() { await vault.remove(TOKEN_NAME); mutate(s => { Object.assign(s.settings.github, { connected: false, token: '', verified: 0 }); }); }
