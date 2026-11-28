import { $, $$, on, ic } from '../core/dom.js';
import { db, mutate, auth, me, exportData, importData, resetData, flush } from '../core/store.js';
import { pageHead, esc, toast, modal, confirmBox, fld, inp, sel, sw, tabsBar, badge, help, pickFile } from '../core/ui.js';
import { download, copy, readFile, resizeImage } from '../core/util.js';
import { handleSubmission } from '../engine/crm.js';
import { loadDemo } from '../data/demo.js';
import { ai } from '../core/ai.js';

export const APPS_SCRIPT = `// FORGE lead inbox — paste into script.google.com, then Deploy → New deployment → Web app
// Execute as: Me · Who has access: Anyone
const KEY = 'CHANGE-ME-TO-A-SECRET';          // same value goes in FORGE Settings → "Read key"
function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.create('FORGE leads');
  return ss.getSheetByName('Leads') || ss.insertSheet('Leads');
}
function doPost(e) {                            // receives every form submission from your published pages
  const sh = sheet_(); let d = {};
  try { d = JSON.parse(e.postData.contents); } catch (x) {}
  const f = d.fields || {};
  sh.appendRow([new Date(), JSON.stringify(d), (d.map && d.map.name) || '', (d.map && d.map.email) || '', (d.map && d.map.phone) || '', d.page || '']);
  return ContentService.createTextOutput('ok');
}
function doGet(e) {                             // FORGE reads leads back with ?key=...
  if (!e.parameter || e.parameter.key !== KEY) return ContentService.createTextOutput(JSON.stringify({ error: 'bad key' })).setMimeType(ContentService.MimeType.JSON);
  const rows = sheet_().getDataRange().getValues().slice(1).map(function (r) { try { return JSON.parse(r[1]); } catch (x) { return null; } }).filter(Boolean);
  return ContentService.createTextOutput(JSON.stringify(rows)).setMimeType(ContentService.MimeType.JSON);
}`;

export default function settings(root, { parts, go }) {
  let tab = parts[0] || 'account';
  const TABS = [{ id: 'account', label: 'Account', icon: 'user' }, { id: 'integrations', label: 'Integrations', icon: 'plug' }, { id: 'data', label: 'Data & backup', icon: 'database' }];
  const shell = b => { root.innerHTML = pageHead('Settings', 'Your account, connections and data. Everything is stored in this browser — nothing is sent to any FORGE server.') + tabsBar(TABS, tab) + b; };
  const S = () => db().settings;
  const saveOnInput = (box, apply) => on(box, 'input', '[name]', (e, t) => { mutate(s => apply(s, t.name, t.type === 'checkbox' ? t.checked : t.value.trim())); });
  /* ---- account ---- */
  const account = () => {
    const u = me(), s = db();
    shell(`<div class="grid g2" style="align-items:start"><div class="col"><div class="card pad"><h3 class="mb16">Profile</h3><div class="frm" id="pf">${fld('Name', inp('name', u.name))}${fld('Email', inp('email', u.email, 'disabled'))}</div><button class="btn pri mt16" id="sp">Save</button></div>
    <div class="card pad"><h3 class="mb16">Change password</h3><div class="frm" id="pw">${fld('Current password', inp('old', '', 'type="password" autocomplete="current-password"'))}${fld('New password', inp('nw', '', 'type="password" autocomplete="new-password"'))}</div><button class="btn mt16" id="cp">Update password</button></div></div>
    <div class="col"><div class="card pad"><h3 class="mb16">Appearance</h3><div class="seg"><button data-th="dark" class="${s.ui.theme === 'dark' ? 'on' : ''}">Dark</button><button data-th="light" class="${s.ui.theme === 'light' ? 'on' : ''}">Light</button></div></div>
    <div class="card pad"><h3 class="mb8">Compliance footer</h3><p class="sm mut mb16">Shown on your pages (risk / income disclaimer). Important for trading, finance and coaching offers.</p><textarea class="inp" id="dis" rows="4">${esc(S().disclaimer)}</textarea><button class="btn mt8" id="sd">Save disclaimer</button></div>
    <div class="card pad"><h3 class="mb8">Session</h3><button class="btn" id="lo">${ic('logout', 16)} Sign out</button>${help('Your account lives only in this browser. Use Data & backup to move it to another device.')}</div></div></div>`);
    $('#sp').onclick = () => { auth.rename($('#pf [name=name]').value.trim() || u.name); toast('Saved'); }; $('#lo').onclick = () => { auth.logout(); location.hash = ''; location.reload(); };
    $('#cp').onclick = async () => { try { await auth.changePassword($('#pw [name=old]').value, $('#pw [name=nw]').value); toast('Password updated'); $$('#pw input').forEach(i => i.value = ''); } catch (e) { toast(e.message, 'err'); } };
    $('#sd').onclick = () => { mutate(st => { st.settings.disclaimer = $('#dis').value; }); toast('Saved'); };
    on(root, 'click', '[data-th]', (e, t) => { mutate(st => { st.ui.theme = t.dataset.th; }); document.documentElement.dataset.theme = t.dataset.th; $$('[data-th]', root).forEach(b => b.classList.toggle('on', b === t)); });
  };
  /* ---- integrations ---- */
  const integ = () => {
    const c = S(), card = (title, desc, body, st) => `<div class="card pad"><div class="row jb mb8"><h3>${title}</h3>${st ? badge('Connected', 'ok') : badge('Not set up')}</div><p class="sm mut mb16">${desc}</p>${body}</div>`;
    shell(`<div class="grid g2" style="align-items:start"><div class="col">
    ${card('Lead capture endpoint', 'Pages you publish are static, so form submissions are posted to a free Google Apps Script web app that writes to a Google Sheet. FORGE pulls them back into your CRM with “Sync leads”.', `<div class="frm" id="le">${fld('Web app URL', inp('leadEndpoint', c.leadEndpoint, 'placeholder="https://script.google.com/macros/s/…/exec"'))}${fld('Read key', inp('leadKey', c.leadKey, 'type="password"'), 'Must match KEY in the script')}</div><div class="row mt16"><button class="btn pri" id="syn" ${c.leadEndpoint ? '' : 'disabled'}>${ic('refresh', 16)} Sync leads now</button><button class="btn" id="scr">${ic('code', 16)} Get the script</button></div>`, c.leadEndpoint)}
    ${card('Webhook (Zapier / Make / n8n)', 'Every new lead and automation “webhook” action POSTs JSON here — connect to Slack, Sheets, Twilio SMS, Mailchimp, anything.', `<div class="frm" id="wh">${fld('Webhook URL', inp('webhook', c.webhook, 'placeholder="https://hooks.zapier.com/…"'))}</div>`, c.webhook)}
    ${card('EmailJS (auto-send email)', 'Send emails straight from the browser with a free EmailJS account. Create a service + a template that uses {{to_email}}, {{to_name}}, {{subject}}, {{message}}.', `<div class="frm" id="ej">${fld('Service ID', inp('service', c.emailjs.service))}${fld('Template ID', inp('template', c.emailjs.template))}${fld('Public key', inp('key', c.emailjs.key))}</div>`, c.emailjs.service && c.emailjs.template && c.emailjs.key)}
    ${card('Booking link', 'Your Calendly / Cal.com / Google Calendar link. Used in emails (<code>{{booking_link}}</code>) and booking blocks.', `<div class="frm" id="bk">${fld('URL', inp('bookingUrl', c.bookingUrl, 'placeholder="https://calendly.com/you/strategy"'))}</div>`, c.bookingUrl)}</div>
    <div class="col">
    ${card('GitHub publishing', 'Publish pages and funnels to a GitHub Pages repo in one click. Create a <b>fine-grained token</b> limited to that single repo with “Contents: read & write”. The token is stored only in this browser.', `<div class="frm" id="gh">${fld('Token', inp('token', c.github.token, 'type="password" placeholder="github_pat_…"'))}<div class="frm c2">${fld('Owner', inp('owner', c.github.owner, 'placeholder="your-username"'))}${fld('Repository', inp('repo', c.github.repo))}</div><div class="frm c2">${fld('Branch', inp('branch', c.github.branch || 'main'))}${fld('Folder', inp('dir', c.github.dir || 'sites'))}</div></div>`, c.github.token && c.github.owner && c.github.repo)}
    ${card('Tracking pixels', 'Injected into published/exported pages only (never inside FORGE).', `<div class="frm" id="px">${fld('Meta Pixel ID', inp('meta', c.pixels.meta, 'placeholder="1234567890"'))}${fld('Google Analytics 4 ID', inp('ga4', c.pixels.ga4, 'placeholder="G-XXXXXXX"'))}${fld('TikTok Pixel ID', inp('tiktok', c.pixels.tiktok))}</div>`, c.pixels.meta || c.pixels.ga4 || c.pixels.tiktok)}
    ${card('AI assistant (optional)', 'Bring your own key to let the Coach and copy tools write with AI. Calls go straight from your browser to the provider. Without a key, everything still works with built-in playbooks and templates.', `<div class="frm" id="ai">${fld('Provider', sel('provider', [['anthropic', 'Anthropic (Claude)'], ['openai', 'OpenAI-compatible']], c.ai.provider))}${fld('API key', inp('key', c.ai.key, 'type="password"'))}<div class="frm c2">${fld('Model', inp('model', c.ai.model, 'placeholder="claude-sonnet-5-5"'))}${fld('Base URL (optional)', inp('base', c.ai.base, 'placeholder="default"'))}</div></div><button class="btn mt16" id="tai">Test connection</button>${help('Keys saved in the browser can be read by anything running on this page. Use a key with a low spend limit.', 'warn')}`, c.ai.key)}</div></div>`);
    saveOnInput($('#le'), (s, k, v) => { s.settings[k] = v; if (k === 'leadEndpoint') $('#syn').disabled = !v; });
    saveOnInput($('#wh'), (s, k, v) => { s.settings.webhook = v; }); saveOnInput($('#bk'), (s, k, v) => { s.settings.bookingUrl = v; });
    saveOnInput($('#ej'), (s, k, v) => { s.settings.emailjs[k] = v; }); saveOnInput($('#gh'), (s, k, v) => { s.settings.github[k] = v; });
    saveOnInput($('#px'), (s, k, v) => { s.settings.pixels[k] = v; }); saveOnInput($('#ai'), (s, k, v) => { s.settings.ai[k] = v; }); on($('#ai'), 'change', 'select', (e, t) => mutate(s => { s.settings.ai.provider = t.value; }));
    $('#tai').onclick = async e => { e.target.textContent = 'Testing…'; try { const r = await ai('Reply with the single word: ready', { max: 20 }); toast('AI connected: ' + r.slice(0, 30)); } catch (x) { toast(x.message, 'err'); } e.target.textContent = 'Test connection'; };
    $('#scr').onclick = () => { const m = modal({ title: 'Google Apps Script — lead inbox', size: 'lg', body: `<ol class="sm" style="padding-left:18px;line-height:1.7"><li>Create a Google Sheet, then <b>Extensions → Apps Script</b>.</li><li>Paste the code below, change <code>KEY</code> to a secret.</li><li><b>Deploy → New deployment → Web app</b> · Execute as <i>Me</i> · Access <i>Anyone</i>.</li><li>Copy the Web app URL into FORGE, and put the same secret in “Read key”.</li><li>Publish a page, submit a test lead, then click <b>Sync leads now</b>.</li></ol><textarea class="inp code mt8" rows="14" readonly>${esc(APPS_SCRIPT)}</textarea>`, actions: [{ label: 'Close', cls: 'ghost' }, { label: 'Copy code', cls: 'pri', onClick: () => { copy(APPS_SCRIPT); toast('Copied'); return false; } }] }); };
    $('#syn').onclick = async e => {
      const b = e.currentTarget; b.disabled = true; b.textContent = 'Syncing…';
      try { const u = new URL(S().leadEndpoint); if (S().leadKey) u.searchParams.set('key', S().leadKey); const r = await fetch(u.toString()), j = await r.json(); if (j.error) throw new Error(j.error === 'bad key' ? 'Wrong read key — it must match KEY in your script.' : j.error);
        const seen = new Set(S().seenLeads || []); let n = 0; for (const d of j) { const id = (d.ts || '') + '|' + (d.map?.email || d.map?.phone || ''); if (seen.has(id)) continue; seen.add(id); handleSubmission({ ...d, page: d.page || 'Published page' }); n++; } mutate(s => { s.settings.seenLeads = [...seen].slice(-3000); }); toast(n ? `${n} new lead${n > 1 ? 's' : ''} synced` : 'Already up to date'); } catch (x) { toast('Sync failed: ' + x.message, 'err'); }
      b.disabled = false; b.innerHTML = ic('refresh', 16) + ' Sync leads now';
    };
  };
  /* ---- data ---- */
  const data = () => {
    const s = db(), size = Math.round(JSON.stringify(s).length / 1024);
    shell(`<div class="grid g2" style="align-items:start"><div class="card pad"><h3 class="mb8">Backup & restore</h3><p class="sm mut mb16">All your data lives in this browser (${size} KB). Download a backup regularly — clearing browser data deletes it. Backups also move your account to another device.</p><div class="row wrap"><button class="btn pri" id="ex">${ic('download', 16)} Download backup</button><button class="btn" id="im">${ic('upload', 16)} Restore from backup</button></div>${help('Auto-backup tip: save the file to a cloud-synced folder (iCloud/Drive/Dropbox).')}</div>
    <div class="col"><div class="card pad"><h3 class="mb8">Sample data</h3><p class="sm mut mb16">Load a realistic trading-education business (contacts, deals, ads, stats) to explore every screen. Only available when your account is empty-ish.</p><button class="btn" id="demo">${ic('sparkles', 16)} Load demo data</button></div>
    <div class="card pad"><h3 class="mb8" style="color:var(--bad)">Danger zone</h3><div class="row wrap"><button class="btn danger" id="rs">Erase all data in this account</button><button class="btn danger" id="del">Delete account</button></div></div></div></div>`);
    $('#ex').onclick = () => { download(`forge-backup-${new Date().toISOString().slice(0, 10)}.json`, exportData(), 'application/json'); toast('Backup downloaded'); };
    $('#im').onclick = async () => { const f = await pickFile('.json,application/json'); if (!f) return; try { if (!(await confirmBox('Replace everything in this account with the backup?', { yes: 'Restore' }))) return; importData(await readFile(f, 'text')); toast('Restored'); location.reload(); } catch (e) { toast(e.message, 'err'); } };
    $('#demo').onclick = async () => { if (db().contacts.length > 5 && !(await confirmBox('This account already has data. Add demo data on top?', { danger: false, yes: 'Add demo' }))) return; loadDemo(); toast('Demo data loaded'); go('/dashboard'); };
    $('#rs').onclick = async () => { if (await confirmBox('Erase ALL data (contacts, pages, everything) in this account? Download a backup first.', { yes: 'Erase everything' })) { resetData(); location.hash = '#/onboarding'; location.reload(); } };
    $('#del').onclick = async () => { if (await confirmBox('Permanently delete this account and its data from this browser?', { yes: 'Delete account' })) { const id = JSON.parse(localStorage.getItem('forge.accts') || '[]').find(a => a.email === me().email)?.id; auth.logout(); if (id) await auth.remove(id); location.hash = ''; location.reload(); } };
  };
  const render = () => ({ account, integrations: integ, integ, data }[tab] || account)();
  render();
  on(root, 'click', '[data-tab]', (e, t) => { tab = t.dataset.tab; history.replaceState(null, '', '#/settings/' + tab); render(); });
}
