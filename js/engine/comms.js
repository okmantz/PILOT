import { db } from '../core/store.js';
import { toast, modal, esc } from '../core/ui.js';
import { ic } from '../core/dom.js';
import { copy } from '../core/util.js';

/* One place that knows how to hand an email, text or call to the app the person actually uses.
   PILOT is a static web app, so it cannot send for you — it opens your own app with everything filled in. */
export const MAIL_APPS = [['gmail', 'Gmail'], ['outlook', 'Outlook.com / Hotmail'], ['o365', 'Outlook (Microsoft 365 / work)'], ['yahoo', 'Yahoo Mail'], ['proton', 'Proton Mail'], ['device', 'Default mail app on this device']];
export const SMS_APPS = [['device', 'Messages app on this device'], ['whatsapp', 'WhatsApp'], ['gmessages', 'Google Messages for web']];
export const CALL_APPS = [['device', 'This device’s phone / dialer'], ['gvoice', 'Google Voice (web)'], ['facetime', 'FaceTime Audio'], ['skype', 'Skype'], ['bridge', 'Call me first (Twilio / Make / Zapier webhook)']];
export const cfg = () => db().settings.comms || {};
export const isMobile = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isIOS = () => /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/* ---------- phone numbers ---------- */
export const digitsOf = p => String(p || '').replace(/\D/g, '');
export function normPhone(p, country = cfg().country || '1') {
  const raw = String(p || '').trim(), d = digitsOf(raw); if (!d) return '';
  if (raw.startsWith('+')) return '+' + d;
  if (raw.startsWith('00')) return '+' + d.slice(2);
  if (country && d.startsWith(country) && d.length >= country.length + 9) return '+' + d;
  if (d.length >= 7) return '+' + (country || '1') + d.replace(/^0+/, '');
  return d;
}
export const prettyPhone = p => { const d = digitsOf(p); if (d.length === 10) return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`; if (d.length === 11 && d[0] === '1') return `+1 (${d.slice(1, 4)}) ${d.slice(4, 7)}-${d.slice(7)}`; return String(p || ''); };

/* ---------- plumbing ---------- */
export function openUrl(url) {
  const w = window.open(url, '_blank', 'noopener');
  if (!w) { const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; document.body.appendChild(a); a.click(); a.remove(); }
}
const navTo = url => { const a = document.createElement('a'); a.href = url; document.body.appendChild(a); a.click(); a.remove(); };
export async function copyRich(html, text = '') {
  try {
    if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) {
      await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([text || html.replace(/<[^>]+>/g, '')], { type: 'text/plain' }) })]); return true;
    }
  } catch { /* fall through to the selection trick */ }
  const d = document.createElement('div'); d.contentEditable = 'true'; d.style.cssText = 'position:fixed;left:-9999px;top:0;background:#fff;color:#000'; d.innerHTML = html; document.body.appendChild(d);
  const r = document.createRange(); r.selectNodeContents(d); const s = getSelection(); s.removeAllRanges(); s.addRange(r); let ok = false; try { ok = document.execCommand('copy'); } catch { } s.removeAllRanges(); d.remove(); return ok;
}

/* ---------- email ---------- */
export function mailUrl(app, { to = '', subject = '', body = '', cc = '', bcc = '' } = {}) {
  const q = (o) => Object.entries(o).filter(([, v]) => v).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&');
  switch (app) {
    case 'gmail': return 'https://mail.google.com/mail/?' + q({ view: 'cm', fs: 1, to, su: subject, body, cc, bcc });
    case 'outlook': return 'https://outlook.live.com/mail/0/deeplink/compose?' + q({ to, subject, body, cc, bcc });
    case 'o365': return 'https://outlook.office.com/mail/deeplink/compose?' + q({ to, subject, body, cc, bcc });
    case 'yahoo': return 'https://compose.mail.yahoo.com/?' + q({ to, subject, body, cc, bcc });
    case 'proton': return 'https://mail.proton.me/compose?' + q({ to, subject, body });
    default: return 'mailto:' + encodeURIComponent(to).replace(/%40/g, '@') + '?' + q({ subject, body, cc, bcc });
  }
}
/* Opens the compose window in the person's mail app. With `html`, the designed email is placed on the clipboard first
   (web mail can't receive HTML through a link) so a single paste drops the full layout into the message. */
export function openEmail({ to, subject, body, html, app } = {}) {
  app = app || cfg().mailApp || 'gmail';
  const sig = cfg().signature ? '\n\n' + cfg().signature : '';
  let msg = body || '', note = '';
  if (html) { copyRich(html, body || ''); msg = ''; note = 'Designed email copied — click the message body and paste (Ctrl/⌘ + V).'; }
  else if (sig && msg && !msg.includes(cfg().signature)) msg += sig;
  const url = mailUrl(app, { to, subject, body: msg });
  if (app === 'device') { if (html) { /* mailto can only carry plain text */ url2(mailUrl('device', { to, subject, body: body || '' })); note = 'Opened your mail app with the plain-text version. The designed version is on your clipboard — paste it over the body.'; } else url2(url); }
  else openUrl(url);
  if (note) toast(note, 'info');
  return true;
}
const url2 = u => { location.href = u; };

/* ---------- SMS ---------- */
export const smsUri = (to, body) => { const n = normPhone(to); return 'sms:' + n + (isIOS() ? '&' : '?') + 'body=' + encodeURIComponent(body || ''); };
export function openSms({ to, body = '', name = '' } = {}) {
  const app = cfg().smsApp || 'device', n = normPhone(to), d = digitsOf(n);
  if (app === 'whatsapp') { openUrl(`https://wa.me/${d}?text=${encodeURIComponent(body)}`); return true; }
  if (app === 'gmessages') { copy(body); openUrl('https://messages.google.com/web/conversations/new'); toast('Message copied — paste it into the new chat with ' + (n || 'your contact') + '.', 'info'); return true; }
  if (isMobile()) { location.href = smsUri(n, body); return true; }
  smsHelper({ to: n, body, name }); return true;
}
/* Desktop browsers usually have no Messages app to hand a text to, so offer every working route. */
function smsHelper({ to, body, name }) {
  const d = digitsOf(to);
  const m = modal({ title: 'Send this text' + (name ? ' to ' + esc(name) : ''), size: 'sm', body: `<div class="comm-sheet"><div class="comm-to">${ic('phone', 15)} <b>${esc(prettyPhone(to) || 'No number')}</b></div><textarea class="inp" id="smsb" rows="5">${esc(body)}</textarea>
    <div class="col" style="gap:8px;margin-top:12px"><button class="btn pri block" id="sm-copy">${ic('copy', 16)} Copy message</button><a class="btn block" id="sm-dev" href="${esc(smsUri(to, body))}">${ic('message', 16)} Open Messages app</a><a class="btn block" target="_blank" rel="noopener" id="sm-wa" href="https://wa.me/${d}?text=${encodeURIComponent(body)}">${ic('whatsapp', 16)} Send with WhatsApp</a><a class="btn block" target="_blank" rel="noopener" href="https://messages.google.com/web/conversations/new" id="sm-gm">${ic('chat', 16)} Google Messages (web)</a></div>
    <p class="xs mut mt16">Texts are sent from your own phone or messaging app. On a phone this button opens Messages directly; on a computer pick the app you use.</p></div>`, actions: [{ label: 'Done', cls: 'ghost' }] });
  const ta = m.el.querySelector('#smsb'), sync = () => { const b = ta.value; m.el.querySelector('#sm-dev').href = smsUri(to, b); m.el.querySelector('#sm-wa').href = `https://wa.me/${d}?text=${encodeURIComponent(b)}`; };
  ta.oninput = sync; m.el.querySelector('#sm-copy').onclick = async () => { await copy(ta.value); toast('Message copied'); };
  m.el.querySelector('#sm-gm').onclick = () => copy(ta.value);
}

/* ---------- calls ---------- */
export function placeCall({ to, name = '', contact = null } = {}) {
  const c = cfg(), app = c.callApp || 'device', n = normPhone(to);
  if (!n) { toast('That contact has no valid phone number.', 'err'); return false; }
  if (app === 'gvoice') { openUrl('https://voice.google.com/u/0/calls?a=nc,' + encodeURIComponent(n)); return true; }
  if (app === 'facetime') { location.href = 'facetime-audio:' + n; return true; }
  if (app === 'skype') { location.href = 'skype:' + n + '?call'; return true; }
  if (app === 'bridge') {
    if (!c.bridgeUrl || !c.myPhone) { toast('Add your phone number and webhook URL in Settings → Calling first.', 'err'); return false; }
    try { fetch(c.bridgeUrl, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ event: 'call', from: normPhone(c.myPhone), to: n, name, contact: contact ? { id: contact.id, name: contact.name, email: contact.email, company: contact.company } : null, at: new Date().toISOString() }) }).catch(() => { }); } catch { }
    toast('Calling your phone (' + prettyPhone(c.myPhone) + ') — answer it and you’ll be connected to ' + (name || n) + '.', 'info'); return true;
  }
  if (isMobile()) { location.href = 'tel:' + n; return true; }
  callHelper({ to: n, name }); return true;
}
function callHelper({ to, name }) {
  const g = 'https://voice.google.com/u/0/calls?a=nc,' + encodeURIComponent(to);
  const m = modal({ title: 'Call ' + esc(name || prettyPhone(to)), size: 'sm', body: `<div class="comm-sheet"><div class="comm-big">${esc(prettyPhone(to))}</div><div class="col" style="gap:8px;margin-top:12px"><a class="btn pri block" href="tel:${esc(to)}">${ic('phone', 16)} Call with this computer’s phone app</a><a class="btn block" target="_blank" rel="noopener" href="${esc(g)}">${ic('phone', 16)} Call with Google Voice</a><button class="btn block" id="cl-copy">${ic('copy', 16)} Copy number</button></div><p class="xs mut mt16">Pick your default calling method (and your own number) in Settings → Calling. “Call me first” rings your phone and connects you automatically.</p></div>`, actions: [{ label: 'Done', cls: 'ghost' }] });
  m.el.querySelector('#cl-copy').onclick = async () => { await copy(to); toast('Number copied'); };
}
