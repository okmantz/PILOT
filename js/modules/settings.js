import { $, $$, on, ic } from '../core/dom.js';
import { db, mutate, auth, me, exportData, importData, resetData, flush } from '../core/store.js';
import { pageHead, esc, toast, modal, confirmBox, promptBox, fld, inp, txa, sel, sw, tabsBar, badge, help, pickFile } from '../core/ui.js';
import { workspaces, activeWorkspace, switchWorkspace, renameWorkspace, deleteWorkspace } from '../core/store.js';
import { avatarHtml, avatarEditor } from '../core/avatars.js';
import { PROVIDERS, ollamaModels, ollamaCfg } from '../core/ai.js';
import { SOCIALS } from '../data/socials.js';
import { MAIL_APPS, SMS_APPS, CALL_APPS, openEmail, openSms, placeCall, normPhone, prettyPhone } from '../engine/comms.js';
import { download, copy, readFile, resizeImage } from '../core/util.js';
import { handleSubmission } from '../engine/crm.js';
import { loadDemo } from '../data/demo.js';
import { ai } from '../core/ai.js';
import { setupHtml, bindSetup } from './setup.js';
import { githubChip, ghConnected } from './githubwizard.js';
import { panels } from './settings2.js';
import { saveSecret, secret } from '../core/vault.js';

export const APPS_SCRIPT = `// PILOT lead inbox — paste into script.google.com, then Deploy → New deployment → Web app
// Execute as: Me · Who has access: Anyone
const KEY = 'CHANGE-ME-TO-A-SECRET';          // same value goes in PILOT Settings → "Read key"
function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.create('PILOT leads');
  return ss.getSheetByName('Leads') || ss.insertSheet('Leads');
}
function doPost(e) {                            // receives every form submission from your published pages
  const sh = sheet_(); let d = {};
  try { d = JSON.parse(e.postData.contents); } catch (x) {}
  const f = d.fields || {};
  sh.appendRow([new Date(), JSON.stringify(d), (d.map && d.map.name) || '', (d.map && d.map.email) || '', (d.map && d.map.phone) || '', d.page || '']);
  return ContentService.createTextOutput('ok');
}
function doGet(e) {                             // PILOT reads leads back with ?key=...
  if (!e.parameter || e.parameter.key !== KEY) return ContentService.createTextOutput(JSON.stringify({ error: 'bad key' })).setMimeType(ContentService.MimeType.JSON);
  const rows = sheet_().getDataRange().getValues().slice(1).map(function (r) { try { return JSON.parse(r[1]); } catch (x) { return null; } }).filter(Boolean);
  return ContentService.createTextOutput(JSON.stringify(rows)).setMimeType(ContentService.MimeType.JSON);
}`;


const aiCard = card => {
  const c = db().settings.ai, o = ollamaCfg(), prov = c.provider || 'anthropic', list = (c.ollama && c.ollama.list) || [];
  const head = fld('Provider', sel('provider', PROVIDERS, prov));
  const body = prov === 'ollama'
    ? `<div class="frm" id="ol">${fld('Ollama address', inp('base', o.base, 'placeholder="http://localhost:11434"'), 'Ollama runs on your own computer — free, private, no API key.')}<div class="row" style="align-items:flex-end;gap:10px"><div style="flex:1">${fld('Model', list.length ? sel('model', list, o.model) : inp('model', o.model, 'placeholder="llama3.1"'))}</div><button class="btn" id="detect" type="button">${ic('refresh', 14)} Detect models</button></div></div>${help('Browsers block web pages from calling Ollama unless you allow this site. Quit Ollama, then start it with the environment variable <code>OLLAMA_ORIGINS=*</code> (or your site address), e.g. <code>OLLAMA_ORIGINS=* ollama serve</code>. On macOS: <code>launchctl setenv OLLAMA_ORIGINS "*"</code> and restart Ollama. The page must be reached over http://localhost or you must allow insecure content if using an https site with a local server.')}`
    : `<div class="frm" id="ai">${fld('API key', inp('key', '', `type="password" placeholder="${c.hasKey ? 'Saved in your encrypted vault. Type to replace.' : 'Paste your key'}"`), 'Stored encrypted on this device. For zero browser exposure, use the PILOT Hub option above.')}<div class="frm c2">${fld('Model', inp('model', c.model, 'placeholder="claude-sonnet-5-5"'))}${fld('Base URL (optional)', inp('base', c.base, 'placeholder="default"'))}</div></div>${help('Keys saved in the browser can be read by anything running on this page. Use a key with a low spend limit.', 'warn')}`;
  return card('AI assistant (optional)', 'Let the Coach and copy tools write with AI — use Claude, any OpenAI-compatible API, or a free local model with Ollama. Without AI, everything still works with built-in playbooks and templates.', `<div class="frm mb16" id="aip">${head}</div>${body}<button class="btn mt16" id="tai">Test connection</button>`, prov === 'ollama' ? !!o.model : !!c.key);
};

export default function settings(root, { parts, go, query }) {
  let tab = parts[0] || 'account';
  const TABS = [{ id: 'setup', label: 'Launch setup', icon: 'rocket' }, { id: 'account', label: 'Account', icon: 'user' }, { id: 'accounts', label: 'Connected accounts', icon: 'link' }, { id: 'calling', label: 'Email, text & calls', icon: 'phone' }, { id: 'workspaces', label: 'Command centers', icon: 'layers' }, { id: 'github', label: 'GitHub', icon: 'github' }, { id: 'hub', label: 'PILOT Hub', icon: 'plug' }, { id: 'security', label: 'Key vault', icon: 'lock' }, { id: 'modules', label: 'Modules', icon: 'layers' }, { id: 'integrations', label: 'Integrations', icon: 'plug' }, { id: 'data', label: 'Data & backup', icon: 'database' }];
  const shell = b => { root.innerHTML = pageHead('Settings', 'Your account, connections and data. Everything is stored in this browser — nothing is sent to any PILOT server.') + tabsBar(TABS, tab, 'wrap') + b; };
  const S = () => db().settings;
  const saveOnInput = (box, apply) => on(box, 'input', '[name]', (e, t) => { mutate(s => apply(s, t.name, t.type === 'checkbox' ? t.checked : t.value.trim())); });
  /* ---- account ---- */
  const account = () => {
    const u = me(), s = db();
    shell(`<div class="grid g2" style="align-items:start"><div class="col"><div class="card pad"><h3 class="mb16">Profile</h3><div class="row mb16" style="gap:18px">${avatarHtml(u, 'xl')}<div class="col" style="gap:8px"><b>Profile picture</b><div class="row wrap" style="gap:8px"><button class="btn sm" id="chav">${ic('image', 14)} Change picture</button>${u.avatar ? '<button class="btn sm ghost" id="rmav">Remove</button>' : ''}</div><small class="mut">Upload your own photo or pick a professional preset.</small></div></div><div class="frm" id="pf">${fld('Name', inp('name', u.name))}${fld('Email', inp('email', u.email, 'disabled'))}</div><button class="btn pri mt16" id="sp">Save</button></div>
    <div class="card pad"><h3 class="mb16">Change password</h3><div class="frm" id="pw">${fld('Current password', inp('old', '', 'type="password" autocomplete="current-password"'))}${fld('New password', inp('nw', '', 'type="password" autocomplete="new-password"'))}</div><button class="btn mt16" id="cp">Update password</button></div></div>
    <div class="col"><div class="card pad"><h3 class="mb16">Appearance</h3><div class="seg"><button data-th="dark" class="${s.ui.theme === 'dark' ? 'on' : ''}">Dark</button><button data-th="light" class="${s.ui.theme === 'light' ? 'on' : ''}">Light</button></div></div>
    <div class="card pad"><h3 class="mb8">Compliance footer</h3><p class="sm mut mb16">Shown on your pages (risk / income disclaimer). Important for trading, finance and coaching offers.</p><textarea class="inp" id="dis" rows="4">${esc(S().disclaimer)}</textarea><button class="btn mt8" id="sd">Save disclaimer</button></div>
    <div class="card pad"><h3 class="mb8">Session</h3><button class="btn" id="lo">${ic('logout', 16)} Sign out</button>${help('Your account lives only in this browser. Use Data & backup to move it to another device.')}</div></div></div>`);
    $('#chav').onclick = async () => { const v = await avatarEditor(me()); if (v === null) return; auth.setAvatar(v); account(); toast('Profile picture updated'); };
    const rma = $('#rmav'); if (rma) rma.onclick = () => { auth.setAvatar(''); account(); };
    $('#sp').onclick = () => { auth.rename($('#pf [name=name]').value.trim() || u.name); toast('Saved'); }; $('#lo').onclick = () => { auth.logout(); location.hash = ''; location.reload(); };
    $('#cp').onclick = async () => { try { await auth.changePassword($('#pw [name=old]').value, $('#pw [name=nw]').value); toast('Password updated'); $$('#pw input').forEach(i => i.value = ''); } catch (e) { toast(e.message, 'err'); } };
    $('#sd').onclick = () => { mutate(st => { st.settings.disclaimer = $('#dis').value; }); toast('Saved'); };
    on(root, 'click', '[data-th]', (e, t) => { mutate(st => { st.ui.theme = t.dataset.th; }); document.documentElement.dataset.theme = t.dataset.th; $$('[data-th]', root).forEach(b => b.classList.toggle('on', b === t)); });
  };
  /* ---- integrations ---- */
  const integ = () => {
    const c = S(), card = (title, desc, body, st) => `<div class="card pad"><div class="row jb mb8"><h3>${title}</h3>${st ? badge('Connected', 'ok') : badge('Not set up')}</div><p class="sm mut mb16">${desc}</p>${body}</div>`;
    shell(`<div class="grid g2" style="align-items:start"><div class="col">
    ${card('Lead capture endpoint', 'Pages you publish are static, so form submissions are posted to a free Google Apps Script web app that writes to a Google Sheet. PILOT pulls them back into your CRM with “Sync leads”.', `<div class="frm" id="le">${fld('Web app URL', inp('leadEndpoint', c.leadEndpoint, 'placeholder="https://script.google.com/macros/s/…/exec"'))}${fld('Read key', inp('leadKey', '', `type="password" placeholder="${c.hasLeadKey ? 'Saved in your encrypted vault' : ''}"`), 'Must match KEY in the script. Tip: the PILOT Hub replaces this.')}</div><div class="row mt16"><button class="btn pri" id="syn" ${c.leadEndpoint ? '' : 'disabled'}>${ic('refresh', 16)} Sync leads now</button><button class="btn" id="scr">${ic('code', 16)} Get the script</button></div>`, c.leadEndpoint)}
    ${card('Webhook (Zapier / Make / n8n)', 'Every new lead and automation “webhook” action POSTs JSON here — connect to Slack, Sheets, Twilio SMS, Mailchimp, anything.', `<div class="frm" id="wh">${fld('Webhook URL', inp('webhook', c.webhook, 'placeholder="https://hooks.zapier.com/…"'))}</div>`, c.webhook)}
    ${card('EmailJS (auto-send email)', 'Send emails straight from the browser with a free EmailJS account. Create a service + a template that uses {{to_email}}, {{to_name}}, {{subject}}, {{message}}.', `<div class="frm" id="ej">${fld('Service ID', inp('service', c.emailjs.service))}${fld('Template ID', inp('template', c.emailjs.template))}${fld('Public key', inp('key', c.emailjs.key))}</div>`, c.emailjs.service && c.emailjs.template && c.emailjs.key)}
    ${card('Booking link', 'Your Calendly / Cal.com / Google Calendar link. Used in emails (<code>{{booking_link}}</code>) and booking blocks.', `<div class="frm" id="bk">${fld('URL', inp('bookingUrl', c.bookingUrl, 'placeholder="https://calendly.com/you/strategy"'))}</div>`, c.bookingUrl)}</div>
    <div class="col">
    ${card('GitHub publishing', 'Publish your websites for free. A short guided setup does it all for you.', `<div class="row jb wrap" style="gap:10px"><span>${githubChip()}</span><a class="btn pri" href="#/settings/github">${ic('github', 16)} ${ghConnected() ? 'Manage' : 'Connect GitHub'}</a></div>`, ghConnected())}
    ${card('Tracking pixels', 'Injected into published/exported pages only (never inside PILOT).', `<div class="frm" id="px">${fld('Meta Pixel ID', inp('meta', c.pixels.meta, 'placeholder="1234567890"'))}${fld('Google Analytics 4 ID', inp('ga4', c.pixels.ga4, 'placeholder="G-XXXXXXX"'))}${fld('TikTok Pixel ID', inp('tiktok', c.pixels.tiktok))}</div>`, c.pixels.meta || c.pixels.ga4 || c.pixels.tiktok)}
    ${aiCard(card)}</div></div>`);
    saveOnInput($('#le'), (s, k, v) => { if (k === 'leadKey') { if (v) { saveSecret('acct:leadKey', v).then(ok => ok && mutate(x => { x.settings.hasLeadKey = true; })); } return; } s.settings[k] = v; if (k === 'leadEndpoint') $('#syn').disabled = !v; });
    saveOnInput($('#wh'), (s, k, v) => { s.settings.webhook = v; }); saveOnInput($('#bk'), (s, k, v) => { s.settings.bookingUrl = v; });
    saveOnInput($('#ej'), (s, k, v) => { s.settings.emailjs[k] = v; }); 
    saveOnInput($('#px'), (s, k, v) => { s.settings.pixels[k] = v; }); if ($('#ai')) saveOnInput($('#ai'), (s, k, v) => { if (k === 'key') { if (v) saveSecret('acct:ai.key', v).then(ok => ok && mutate(x => { x.settings.ai.hasKey = true; x.settings.ai.key = ''; })); return; } s.settings.ai[k] = v; }); on($('#aip'), 'change', 'select[name=provider]', (e, t) => { mutate(s => { s.settings.ai.provider = t.value; }); integ(); });
    const ol = $('#ol'); if (ol) { saveOnInput(ol, (s, k, v) => { (s.settings.ai.ollama = s.settings.ai.ollama || {})[k] = v; }); on(ol, 'change', 'select[name=model]', (e, t) => mutate(s => { (s.settings.ai.ollama = s.settings.ai.ollama || {}).model = t.value; })); }
    const dm = $('#detect'); if (dm) dm.onclick = async () => { dm.disabled = true; dm.textContent = 'Looking…'; try { const list = await ollamaModels(ollamaCfg().base); if (!list.length) throw new Error('Ollama is running but has no models. Run: ollama pull llama3.1'); mutate(s => { const o = s.settings.ai.ollama = s.settings.ai.ollama || {}; if (!o.model || !list.includes(o.model)) o.model = list[0]; o.list = list; }); integ(); toast(list.length + ' model' + (list.length > 1 ? 's' : '') + ' found'); } catch (x) { toast(x.message, 'err'); dm.disabled = false; dm.innerHTML = ic('refresh', 14) + ' Detect models'; } };
    $('#tai').onclick = async e => { e.target.textContent = 'Testing…'; try { const r = await ai('Reply with the single word: ready', { max: 20 }); toast('AI connected: ' + r.slice(0, 30)); } catch (x) { toast(x.message, 'err'); } e.target.textContent = 'Test connection'; };
    $('#scr').onclick = () => { const m = modal({ title: 'Google Apps Script — lead inbox', size: 'lg', body: `<ol class="sm" style="padding-left:18px;line-height:1.7"><li>Create a Google Sheet, then <b>Extensions → Apps Script</b>.</li><li>Paste the code below, change <code>KEY</code> to a secret.</li><li><b>Deploy → New deployment → Web app</b> · Execute as <i>Me</i> · Access <i>Anyone</i>.</li><li>Copy the Web app URL into PILOT, and put the same secret in “Read key”.</li><li>Publish a page, submit a test lead, then click <b>Sync leads now</b>.</li></ol><textarea class="inp code mt8" rows="14" readonly>${esc(APPS_SCRIPT)}</textarea>`, actions: [{ label: 'Close', cls: 'ghost' }, { label: 'Copy code', cls: 'pri', onClick: () => { copy(APPS_SCRIPT); toast('Copied'); return false; } }] }); };
    $('#syn').onclick = async e => {
      const b = e.currentTarget; b.disabled = true; b.textContent = 'Syncing…';
      try { const u = new URL(S().leadEndpoint), lk = await secret('acct:leadKey'); if (lk) u.searchParams.set('key', lk); const r = await fetch(u.toString()), j = await r.json(); if (j.error) throw new Error(j.error === 'bad key' ? 'Wrong read key — it must match KEY in your script.' : j.error);
        const seen = new Set(S().seenLeads || []); let n = 0; for (const d of j) { const id = (d.ts || '') + '|' + (d.map?.email || d.map?.phone || ''); if (seen.has(id)) continue; seen.add(id); handleSubmission({ ...d, page: d.page || 'Published page' }); n++; } mutate(s => { s.settings.seenLeads = [...seen].slice(-3000); }); toast(n ? `${n} new lead${n > 1 ? 's' : ''} synced` : 'Already up to date'); } catch (x) { toast('Sync failed: ' + x.message, 'err'); }
      b.disabled = false; b.innerHTML = ic('refresh', 16) + ' Sync leads now';
    };
  };

  /* ---- connected social / ad accounts ---- */
  const accounts = () => {
    const sc = S().social || {};
    const card = p => { const v = sc[p.id] || {}, linked = !!(v.url || v.handle); return `<div class="card pad soc" data-soc="${p.id}"><div class="row jb mb8"><div class="row" style="gap:12px"><span class="soc-ic" style="--c:${p.color}">${ic(p.icon, 20)}</span><b style="font-size:16px">${p.name}</b></div><span data-st>${linked ? badge('Linked', 'ok') : badge('Not linked')}</span></div>
      <div class="frm">${fld('Profile / page link', inp('url', v.url, `placeholder="${p.ph}"`))}${p.id === 'instagram' ? '' : fld(p.acct, inp('acct', v.acct, 'placeholder="optional — used to open the right Ads Manager"'))}${p.page ? fld('Facebook Page ID', inp('pageId', v.pageId, 'placeholder="optional — needed to post straight to your Page"')) + fld('Page access token', inp('token', v.token, 'type="password" placeholder="optional — lets PILOT publish posts to your Page"'), 'Stays in this browser only. Create it in Meta Graph API Explorer with pages_manage_posts.') : ''}</div>
      <div class="row wrap mt16" style="gap:8px">${v.url ? `<a class="btn sm" href="${esc(v.url)}" target="_blank" rel="noopener">${ic('external', 14)} Open profile</a>` : ''}<a class="btn sm" href="${esc(p.ads(v.acct || ''))}" target="_blank" rel="noopener">${ic('megaphone', 14)} Ads Manager</a></div></div>`; };
    shell(`<div class="callout mb16"><span>${ic('info', 18)}</span><div class="sm">Link the accounts you advertise and post on. PILOT uses them to open the right Ads Manager and to pre-fill your ads when you launch. Social networks do not allow any app to log in for you from a static site, so there is no password to enter here — just your links and IDs.</div></div><div class="grid gauto-m">${SOCIALS.map(card).join('')}</div>`);
    on(root, 'input', '.soc [name]', (e, t) => { const box = t.closest('.soc'), id = box.dataset.soc; mutate(s => { const o = (s.settings.social = s.settings.social || {}); (o[id] = o[id] || {})[t.name] = t.value.trim(); }); const v = S().social[id] || {}; $('[data-st]', box).innerHTML = (v.url || v.handle) ? badge('Linked', 'ok') : badge('Not linked'); });
  };
  /* ---- email / text / call apps ---- */
  const calling = () => {
    const c = S().comms || {}, mine = c.myPhone ? prettyPhone(c.myPhone) : '';
    shell(`<div class="grid g2" style="align-items:start"><div class="col">
    <div class="card pad"><h3 class="mb8">Email</h3><p class="sm mut mb16">“Open in email app” opens a ready-to-send draft in this app. Gmail is the default.</p><div class="frm" id="cm1">${fld('Email app', sel('mailApp', MAIL_APPS, c.mailApp || 'gmail'))}${fld('Sender name', inp('fromName', c.fromName, 'placeholder="Your name or brand"'))}${fld('Signature', txa('signature', c.signature, 3, 'placeholder="Name · Title · phone · website"'))}</div><button class="btn mt16" id="tm">${ic('mail', 16)} Open a test draft</button>${help('Designed HTML emails are copied to your clipboard and your mail app opens — paste (Ctrl/⌘+V) into the body to keep the full formatting. For fully automatic sending, connect EmailJS under Integrations.')}</div>
    <div class="card pad"><h3 class="mb8">Text messages</h3><div class="frm" id="cm2">${fld('Text app', sel('smsApp', SMS_APPS, c.smsApp || 'device'))}</div><button class="btn mt16" id="ts">${ic('message', 16)} Send myself a test text</button>${help('On a phone, “Open in Messages” opens your Messages app with the number and text filled in. On a computer it opens WhatsApp / Google Messages, or shows the text to copy.')}</div></div>
    <div class="col"><div class="card pad"><h3 class="mb8">Calling & your number</h3><p class="sm mut mb16">Tell PILOT which number you call from and how to place calls.</p><div class="frm" id="cm3"><div class="frm c2">${fld('Country code', inp('country', c.country || '1', 'placeholder="1"'), 'US/Canada = 1')}${fld('Your phone number', inp('myPhone', c.myPhone, 'type="tel" placeholder="(555) 123-4567"'))}</div>${fld('How should calls be placed?', sel('callApp', CALL_APPS, c.callApp || 'device'))}<div id="brw" style="${c.callApp === 'bridge' ? '' : 'display:none'}">${fld('Call-bridge webhook URL', inp('bridgeUrl', c.bridgeUrl, 'placeholder="https://hook.make.com/…"'), 'PILOT POSTs {from, to, name}. Your Twilio / Make / Zapier scenario rings your phone first, then connects the lead.')}</div></div><button class="btn mt16" id="tc">${ic('phone', 16)} Test call to my number</button>${mine ? `<p class="sm mut mt8">Calling from <b>${esc(mine)}</b></p>` : ''}${help('A web app cannot dial by itself. On a phone it opens your dialer; on a computer it opens Google Voice, FaceTime or Skype — or uses your bridge so your own phone rings first.')}</div></div></div>`);
    const save = box => on($(box), 'input', '[name]', (e, t) => mutate(s => { (s.settings.comms = s.settings.comms || {})[t.name] = t.value; }));
    save('#cm1'); save('#cm2'); save('#cm3'); on($('#cm3'), 'change', '[name=callApp]', (e, t) => { $('#brw').style.display = t.value === 'bridge' ? '' : 'none'; });
    on($('#cm3'), 'change', '[name=myPhone]', (e, t) => { mutate(s => { s.settings.comms.myPhone = normPhone(t.value); }); t.value = prettyPhone(normPhone(t.value)); });
    $('#tm').onclick = () => openEmail({ to: me().email, subject: 'PILOT test email', body: 'If you can read this, your email app is connected.' });
    $('#ts').onclick = () => { if (!S().comms?.myPhone) return toast('Enter your phone number first', 'err'); openSms({ to: S().comms.myPhone, body: 'PILOT test text' }); };
    $('#tc').onclick = () => { if (!S().comms?.myPhone) return toast('Enter your phone number first', 'err'); placeCall({ to: S().comms.myPhone, name: 'Myself' }); };
  };
  /* ---- command centers ---- */
  const wsTab = () => {
    const cur = activeWorkspace(), list = workspaces();
    shell(`<div class="callout mb16"><span>${ic('layers', 18)}</span><div class="sm">A command center is a fully separate business: its own contacts, pipeline, pages, ads, offers and brand. Make one per offer (trading, fitness…) and switch from the sidebar. Your AI, GitHub, email and connected-account settings are shared across all of them.</div></div>
    <div class="card"><div class="card-b" style="padding:6px 18px">${list.map(w => `<div class="row jb ws-r" style="padding:14px 0;border-bottom:1px solid var(--line)"><div class="row" style="gap:12px;min-width:0"><span class="ws-ic">${ic('layers', 15)}</span><div style="min-width:0"><b class="ell">${esc(w.name)}</b>${w.id === cur ? ' ' + badge('Active', 'ok') : ''}</div></div><div class="row wrap" style="gap:8px">${w.id === cur ? '' : `<button class="btn sm pri" data-sw="${w.id}">Switch</button>`}<button class="btn sm" data-rn="${w.id}">Rename</button>${list.length > 1 ? `<button class="btn sm danger" data-dw="${w.id}">${ic('trash', 14)}</button>` : ''}</div></div>`).join('')}</div></div>
    <button class="btn pri mt16" id="nw">${ic('plus', 16)} New command center</button>`);
    $('#nw').onclick = () => window.pilotNewCenter();
  };
  /* ---- data ---- */
  const data = () => {
    const s = db(), size = Math.round(JSON.stringify(s).length / 1024);
    shell(`<div class="grid g2" style="align-items:start"><div class="card pad"><h3 class="mb8">Backup & restore</h3><p class="sm mut mb16">All your data lives in this browser (${size} KB). Download a backup regularly — clearing browser data deletes it. Backups also move your account to another device.</p><div class="seo-note mb16"><b>Content Library files</b> (images and videos) are stored in this browser only and are not in this backup. Open Content Library and use Download ZIP to keep a copy.</div><div class="row wrap"><button class="btn pri" id="ex">${ic('download', 16)} Download backup</button><button class="btn" id="im">${ic('upload', 16)} Restore from backup</button></div>${help('Auto-backup tip: save the file to a cloud-synced folder (iCloud/Drive/Dropbox).')}</div>
    <div class="col"><div class="card pad"><h3 class="mb8">Sample data</h3><p class="sm mut mb16">Load a realistic trading-education business (contacts, deals, ads, stats) to explore every screen. Only available when your account is empty-ish.</p><button class="btn" id="demo">${ic('sparkles', 16)} Load demo data</button></div>
    <div class="card pad"><h3 class="mb8" style="color:var(--bad)">Danger zone</h3><div class="row wrap"><button class="btn danger" id="rs">Erase all data in this account</button><button class="btn danger" id="del">Delete account</button></div></div></div></div>`);
    $('#ex').onclick = () => { download(`pilot-backup-${new Date().toISOString().slice(0, 10)}.json`, exportData(), 'application/json'); toast('Backup downloaded'); };
    $('#im').onclick = async () => { const f = await pickFile('.json,application/json'); if (!f) return; try { if (!(await confirmBox('Replace everything in this account with the backup?', { yes: 'Restore' }))) return; importData(await readFile(f, 'text')); toast('Restored'); location.reload(); } catch (e) { toast(e.message, 'err'); } };
    $('#demo').onclick = async () => { if (db().contacts.length > 5 && !(await confirmBox('This account already has data. Add demo data on top?', { danger: false, yes: 'Add demo' }))) return; loadDemo(); toast('Demo data loaded'); go('/dashboard'); };
    $('#rs').onclick = async () => { if (await confirmBox('Erase ALL data (contacts, pages, everything) in this account? Download a backup first.', { yes: 'Erase everything' })) { resetData(); location.hash = '#/onboarding'; location.reload(); } };
    $('#del').onclick = async () => { if (await confirmBox('Permanently delete this account and its data from this browser?', { yes: 'Delete account' })) { const id = JSON.parse(localStorage.getItem('forge.accts') || '[]').find(a => a.email === me().email)?.id; auth.logout(); if (id) await auth.remove(id); location.hash = ''; location.reload(); } };
  };
  /* ---- launch setup (business details, socials, booking, sender, domain) ---- */
  const setup = () => {
    shell(`<div id="setup-root">${setupHtml()}</div>`);
    const box = $('#setup-root'); bindSetup(box, setup);
    const f = query && query.focus; if (f) { const el = document.getElementById(f.startsWith('sec-') ? f : 'sec-' + f) || document.getElementById(f); if (el) setTimeout(() => { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1800); }, 150); }
  };
  const pnl = k => () => { shell('<div id="pnl"></div>'); panels[k]($('#pnl'), render, go); };
  const render = () => ({ github: pnl('github'), hub: pnl('hub'), security: pnl('security'), modules: pnl('modules'), setup, account, accounts, calling, workspaces: wsTab, integrations: integ, integ, data }[tab] || account)();
  render();
  on(root, 'click', '[data-sw]', async (e, t) => { await switchWorkspace(t.dataset.sw); window.pilotRemount(); });
  on(root, 'click', '[data-rn]', async (e, t) => { const w = workspaces().find(x => x.id === t.dataset.rn), n = await promptBox('Rename command center', w.name, { label: 'Name', yes: 'Save' }); if (n) { renameWorkspace(w.id, n); window.pilotRemount(); location.hash = '#/settings/workspaces'; } });
  on(root, 'click', '[data-dw]', async (e, t) => { const w = workspaces().find(x => x.id === t.dataset.dw); if (await confirmBox(`Permanently delete “${w.name}” and everything in it? This cannot be undone.`, { yes: 'Delete' })) { await deleteWorkspace(w.id); window.pilotRemount(); location.hash = '#/settings/workspaces'; } });
  on(root, 'click', '[data-tab]', (e, t) => { tab = t.dataset.tab; history.replaceState(null, '', '#/settings/' + tab); render(); });
}
