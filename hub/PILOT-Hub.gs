/**
 * PILOT Hub — your own free back end, running in YOUR Google account.
 * It gives PILOT the things a static website cannot do on its own:
 *   • send email campaigns on a schedule (even when PILOT is closed), with open / click / unsubscribe tracking
 *   • public booking pages with real Google Calendar availability + Google Meet links
 *   • e-signature, client-portal requests / messages / file uploads, referral click tracking, lead capture
 *   • real payments: creates Stripe payment links and pulls payments back for reconciliation
 *   • prospecting: Google Places search, Apollo / Hunter lookups, company-website enrichment
 *   • AI calls, so your AI key never has to be in the browser
 * Secrets live in Script Properties (File → Project settings), NOT in PILOT and NOT in any web page.
 *
 * SETUP (about 5 minutes — PILOT walks you through it in Settings → Hub):
 *  1. script.google.com → New project → paste this whole file → Save.
 *  2. Edit the values in setSecrets() below, select setSecrets in the toolbar and press Run (approve the permissions). Then delete your secrets from the code.
 *  3. Deploy → New deployment → type Web app → Execute as: Me → Who has access: Anyone → Deploy. Copy the Web app URL into PILOT.
 *  4. Run installTriggers() once (it starts the scheduled email sender and reminders).
 *  5. Optional: Services (＋) → add "Google Calendar API" to get automatic Google Meet links on bookings.
 */

/* ───────── one-time secrets (run setSecrets once, then wipe the values) ───────── */
function setSecrets() {
  PropertiesService.getScriptProperties().setProperties({
    KEY: 'CHANGE-ME-TO-A-LONG-RANDOM-SECRET',   // the same value goes in PILOT → Settings → Hub → Hub key
    OWNER_EMAIL: '',                             // where notifications go (defaults to your Google account)
    FROM_NAME: '',                               // sender name on emails
    STRIPE_KEY: '',                              // optional: sk_live_… or rk_live_… (restricted key recommended)
    PLACES_KEY: '',                              // optional: Google Places API key (official, permitted way to search Google Maps businesses)
    APOLLO_KEY: '', HUNTER_KEY: '',              // optional: your own Apollo / Hunter API keys
    AI_PROVIDER: 'anthropic', AI_KEY: '', AI_MODEL: 'claude-sonnet-5-5'   // optional: server-side AI
  }, false);
}
var P = function (k) { return PropertiesService.getScriptProperties().getProperty(k) || ''; };
var OK = function (o) { return ContentService.createTextOutput(JSON.stringify(Object.assign({ ok: true }, o || {}))).setMimeType(ContentService.MimeType.JSON); };
var ERR = function (m) { return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(m) })).setMimeType(ContentService.MimeType.JSON); };
var DAYMS = 864e5;

/* ───────── sheet helpers ───────── */
function sh_(name, head) {
  var ss = SpreadsheetApp.getActiveSpreadsheet() || SpreadsheetApp.openById(P('SHEET_ID') || (function () { var n = SpreadsheetApp.create('PILOT Hub data'); PropertiesService.getScriptProperties().setProperty('SHEET_ID', n.getId()); return n.getId(); })());
  var s = ss.getSheetByName(name); if (!s) { s = ss.insertSheet(name); s.appendRow(head); s.setFrozenRows(1); } return s;
}
var HEAD = { Events: ['ts', 'type', 'ref', 'data'], Leads: ['ts', 'json', 'name', 'email', 'phone', 'page'], Bookings: ['id', 'created', 'start', 'end', 'type', 'name', 'email', 'phone', 'answers', 'status', 'token', 'meet', 'eventId'], Signatures: ['ts', 'docId', 'docHash', 'name', 'email', 'signature', 'ua', 'version'], Portal: ['ts', 'portal', 'kind', 'text', 'link'], Queue: ['id', 'contact', 'email', 'subject', 'html', 'text', 'due', 'status', 'campaign', 'step'], Unsub: ['ts', 'email'] };
function S(n) { return sh_(n, HEAD[n]); }
function log_(type, ref, data) { S('Events').appendRow([Date.now(), type, ref || '', typeof data === 'string' ? data : JSON.stringify(data || {})]); }
function cfg_() { try { return JSON.parse(P('CONFIG') || '{}'); } catch (e) { return {}; } }

/* ───────── router ───────── */
function doPost(e) {
  var d = {}; try { d = JSON.parse(e.postData.contents); } catch (x) { }
  return route_(d.action || (d.fields ? 'lead' : ''), d);
}
function doGet(e) {
  var q = e.parameter || {};
  if (q.t === 'o') { log_('open', q.c, { e: q.e, s: q.s }); return ContentService.createTextOutput('').setMimeType(ContentService.MimeType.TEXT); }
  if (q.t === 'c') { log_('click', q.c, { e: q.e, u: q.u, s: q.s }); return HtmlService.createHtmlOutput('<script>location.replace(' + JSON.stringify(String(q.u || '')) + ')</script>'); }
  if (q.t === 'u') { S('Unsub').appendRow([Date.now(), q.e || '']); log_('unsub', q.c, { e: q.e }); return HtmlService.createHtmlOutput('<p style="font-family:sans-serif;padding:40px">You have been unsubscribed. You will not receive more emails.</p>'); }
  var p = {}; for (var k in q) p[k] = q[k];
  if (p.payload) { try { var j = JSON.parse(p.payload); for (var k2 in j) p[k2] = j[k2]; } catch (x) { } }
  return route_(p.action || 'ping', p);
}
var PUBLIC = { lead: 1, 'booking.slots': 1, 'booking.create': 1, 'booking.get': 1, 'booking.cancel': 1, 'booking.reschedule': 1, 'esign.submit': 1, 'portal.send': 1, 'ref.hit': 1, ping: 0 };
function route_(action, d) {
  try {
    if (!PUBLIC[action]) { if (!P('KEY') || d.key !== P('KEY')) return ERR('bad key'); }
    var fn = ACTIONS[action]; if (!fn) return ERR('unknown action ' + action);
    return OK(fn(d) || {});
  } catch (e) { return ERR(e && e.message || e); }
}

var ACTIONS = {
  ping: function () { return { hub: 'PILOT Hub', version: 3, mail: MailApp.getRemainingDailyQuota(), stripe: !!P('STRIPE_KEY'), places: !!P('PLACES_KEY'), apollo: !!P('APOLLO_KEY'), hunter: !!P('HUNTER_KEY'), ai: !!P('AI_KEY'), meet: typeof Calendar !== 'undefined' }; },

  /* config pushed from PILOT: meeting types, availability, portals, tokens */
  'config.sync': function (d) { PropertiesService.getScriptProperties().setProperty('CONFIG', JSON.stringify(d.config || {})); return { saved: true }; },

  /* everything new since a timestamp: leads, bookings, signatures, portal messages, email events */
  'events.pull': function (d) {
    var since = +d.since || 0, out = { events: [], leads: [], bookings: [], signatures: [], portal: [] };
    function rows(n, f) { var v = S(n).getDataRange().getValues(); v.shift(); v.forEach(function (r) { f(r); }); }
    rows('Events', function (r) { if (+r[0] > since) out.events.push({ ts: +r[0], type: r[1], ref: r[2], data: r[3] }); });
    rows('Leads', function (r) { var t = new Date(r[0]).getTime(); if (t > since) out.leads.push({ ts: t, json: r[1] }); });
    rows('Bookings', function (r) { var t = +r[1]; if (t > since || String(r[9]).indexOf('changed') >= 0) out.bookings.push({ id: r[0], created: t, start: +r[2], end: +r[3], type: r[4], name: r[5], email: r[6], phone: r[7], answers: r[8], status: r[9], token: r[10], meet: r[11] }); });
    rows('Signatures', function (r) { if (+r[0] > since) out.signatures.push({ ts: +r[0], docId: r[1], hash: r[2], name: r[3], email: r[4], signature: r[5], ua: r[6], version: r[7] }); });
    rows('Portal', function (r) { if (+r[0] > since) out.portal.push({ ts: +r[0], portal: r[1], kind: r[2], text: r[3], link: r[4] }); });
    out.now = Date.now(); return out;
  },

  lead: function (d) { var f = d.fields || {}; S('Leads').appendRow([new Date(), JSON.stringify(d), (d.map && d.map.name) || '', (d.map && d.map.email) || '', (d.map && d.map.phone) || '', d.page || '']); if (P('OWNER_EMAIL') || Session.getEffectiveUser().getEmail()) notify_('New lead: ' + ((d.map && d.map.name) || (d.map && d.map.email) || 'someone'), JSON.stringify(f, null, 1)); return {}; },
  'ref.hit': function (d) { log_('ref', String(d.code || '').slice(0, 40), { page: d.page }); return {}; },

  /* ───── email ───── */
  'mail.send': function (d) { sendMail_(d.to, d.subject, d.html, d.text, d.replyTo); return { sent: true }; },
  'campaign.sync': function (d) {          // PILOT pushes the next batch of scheduled emails; the trigger sends them when due
    var q = S('Queue'), have = {}; var v = q.getDataRange().getValues(); v.shift().length; v.forEach(function (r) { have[r[0]] = 1; });
    var add = 0; (d.items || []).forEach(function (it) { if (!have[it.id]) { q.appendRow([it.id, it.contact || '', it.email, it.subject, it.html, it.text || '', +it.due, 'pending', it.campaign || '', it.step || '']); add++; } });
    return { queued: add };
  },
  'campaign.cancel': function (d) { var q = S('Queue'), v = q.getDataRange().getValues(), n = 0; for (var i = 1; i < v.length; i++) { if (v[i][7] === 'pending' && ((d.contact && v[i][1] === d.contact) || (d.campaign && v[i][8] === d.campaign && !d.contact))) { q.getRange(i + 1, 8).setValue('cancelled'); n++; } } return { cancelled: n }; },
  'triggers.install': function () { installTriggers(); return { installed: true }; },

  /* ───── booking (real Google Calendar availability) ───── */
  'booking.slots': function (d) { return { slots: slots_(d.type, +d.from, +d.to), tz: Session.getScriptTimeZone() }; },
  'booking.create': function (d) { return book_(d); },
  'booking.get': function (d) { var b = findBooking_(d.token); if (!b) throw new Error('Booking not found'); return { booking: b }; },
  'booking.cancel': function (d) { var b = findBooking_(d.token, true); if (!b) throw new Error('Booking not found'); try { if (b.eventId) CalendarApp.getEventById(b.eventId).deleteEvent(); } catch (e) { } b.row.getCell(1, 10).setValue('cancelled (changed)'); notify_('Booking cancelled: ' + b.name, b.name + ' cancelled ' + new Date(b.start)); return {}; },
  'booking.reschedule': function (d) { var b = findBooking_(d.token, true); if (!b) throw new Error('Booking not found'); var t = (cfg_().types || []).filter(function (x) { return x.id === b.type; })[0]; if (!t) throw new Error('Unknown type'); var ok = slots_(b.type, +d.start - 1000, +d.start + 1000).some(function (s) { return s === +d.start; }); if (!ok) throw new Error('That time is no longer free.'); var end = +d.start + t.mins * 60000; try { if (b.eventId) { var ev = CalendarApp.getEventById(b.eventId); ev.setTime(new Date(+d.start), new Date(end)); } } catch (e) { } b.row.getCell(1, 3).setValue(+d.start); b.row.getCell(1, 4).setValue(end); b.row.getCell(1, 10).setValue('rescheduled (changed)'); notify_('Booking rescheduled: ' + b.name, b.name + ' → ' + new Date(+d.start)); return {}; },

  /* ───── e-signature & portal ───── */
  'esign.submit': function (d) { if (!d.docId || !d.name || !d.consent) throw new Error('Missing signature details'); S('Signatures').appendRow([Date.now(), d.docId, d.hash || '', d.name, d.email || '', String(d.signature || '').slice(0, 45000), String(d.ua || '').slice(0, 300), d.version || '']); log_('signed', d.docId, { name: d.name }); notify_('Document signed: ' + d.name, d.name + ' signed ' + d.docId); return { at: Date.now() }; },
  'portal.send': function (d) {
    var ok = (cfg_().portals || []).indexOf(d.portal) >= 0; if (!ok) throw new Error('Unknown portal');
    var link = ''; if (d.file && d.file.data) { var folder = folder_('PILOT client uploads'); var f = folder.createFile(Utilities.newBlob(Utilities.base64Decode(String(d.file.data).split(',').pop()), d.file.type || 'application/octet-stream', d.file.name || 'upload')); link = f.getUrl(); }
    S('Portal').appendRow([Date.now(), d.portal, d.kind || 'message', String(d.text || '').slice(0, 5000), link]); notify_('Client portal ' + (d.kind || 'message'), String(d.text || '') + '\n' + link); return { link: link };
  },

  /* ───── payments (Stripe) ───── */
  'stripe.link': function (d) {
    var amount = Math.round(+d.amount * 100); if (!(amount > 0)) throw new Error('Amount required');
    var price = { 'currency': d.currency || 'usd', 'unit_amount': amount, 'product_data[name]': d.name || 'Invoice' };
    if (d.interval) price['recurring[interval]'] = d.interval;
    var pr = stripe_('prices', price);
    var body = { 'line_items[0][price]': pr.id, 'line_items[0][quantity]': 1, 'metadata[ref]': d.ref || '', 'after_completion[type]': 'redirect', 'after_completion[redirect][url]': d.successUrl || 'https://stripe.com' };
    if (!d.successUrl) { delete body['after_completion[type]']; delete body['after_completion[redirect][url]']; }
    var pl = stripe_('payment_links', body); return { url: pl.url, id: pl.id };
  },
  'stripe.sync': function (d) {
    var since = Math.floor((+d.since || Date.now() - 30 * DAYMS) / 1000);
    var ch = stripeGet_('charges?limit=100&created[gte]=' + since), ev = stripeGet_('events?limit=100&types[]=invoice.payment_failed&types[]=customer.subscription.deleted&types[]=checkout.session.completed&created[gte]=' + since);
    return { charges: (ch.data || []).map(function (c) { return { id: c.id, amount: c.amount / 100, fee: 0, refunded: c.amount_refunded / 100, paid: c.paid, created: c.created * 1000, desc: c.description || '', email: (c.billing_details || {}).email || '', ref: (c.metadata || {}).ref || '', status: c.status }; }), events: (ev.data || []).map(function (e) { return { id: e.id, type: e.type, created: e.created * 1000, obj: { email: (e.data.object.customer_email || (e.data.object.customer_details || {}).email || ''), amount: (e.data.object.amount_due || e.data.object.amount_total || 0) / 100, ref: (e.data.object.metadata || {}).ref || '' } }; }) };
  },

  /* ───── prospecting ───── */
  'places.search': function (d) {
    if (!P('PLACES_KEY')) throw new Error('Add PLACES_KEY in the Hub to use Google Places (the official, permitted way to search Google Maps).');
    var r = UrlFetchApp.fetch('https://places.googleapis.com/v1/places:searchText', { method: 'post', contentType: 'application/json', headers: { 'X-Goog-Api-Key': P('PLACES_KEY'), 'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.websiteUri,places.rating,places.userRatingCount,places.primaryTypeDisplayName,places.googleMapsUri,places.location,nextPageToken' }, payload: JSON.stringify({ textQuery: d.query, pageSize: 20, pageToken: d.pageToken || undefined }), muteHttpExceptions: true });
    var j = JSON.parse(r.getContentText()); if (j.error) throw new Error(j.error.message); return { places: j.places || [], next: j.nextPageToken || '' };
  },
  'apollo.search': function (d) {
    if (!P('APOLLO_KEY')) throw new Error('Add APOLLO_KEY in the Hub (your own Apollo account) to search its database.');
    var r = UrlFetchApp.fetch('https://api.apollo.io/api/v1/mixed_people/search', { method: 'post', contentType: 'application/json', headers: { 'X-Api-Key': P('APOLLO_KEY'), 'Cache-Control': 'no-cache' }, payload: JSON.stringify(d.query || {}), muteHttpExceptions: true });
    return JSON.parse(r.getContentText());
  },
  'hunter.domain': function (d) {
    if (!P('HUNTER_KEY')) throw new Error('Add HUNTER_KEY in the Hub to find people at a company.');
    var r = UrlFetchApp.fetch('https://api.hunter.io/v2/domain-search?domain=' + encodeURIComponent(d.domain) + '&limit=10&api_key=' + P('HUNTER_KEY'), { muteHttpExceptions: true });
    return JSON.parse(r.getContentText());
  },
  'enrich.site': function (d) {
    var url = String(d.url || ''); if (!/^https?:\/\//i.test(url)) url = 'https://' + url; var out = { url: url, emails: [], phones: [], social: {}, title: '', desc: '', tech: [] }, seen = {};
    [url, url.replace(/\/+$/, '') + '/contact', url.replace(/\/+$/, '') + '/about'].forEach(function (u, i) {
      try { var r = UrlFetchApp.fetch(u, { muteHttpExceptions: true, followRedirects: true, headers: { 'User-Agent': 'Mozilla/5.0 PILOT-Hub' } }); if (r.getResponseCode() >= 400) return; var h = r.getContentText();
        if (i === 0) { var t = h.match(/<title[^>]*>([^<]*)/i); out.title = t ? t[1].trim() : ''; var m = h.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)/i); out.desc = m ? m[1] : ''; if (/wp-content/i.test(h)) out.tech.push('WordPress'); if (/shopify/i.test(h)) out.tech.push('Shopify'); if (/wix\.com/i.test(h)) out.tech.push('Wix'); if (/squarespace/i.test(h)) out.tech.push('Squarespace'); if (/hubspot/i.test(h)) out.tech.push('HubSpot'); if (/fbq\(/.test(h)) out.tech.push('Meta Pixel'); if (/gtag\(|googletagmanager/.test(h)) out.tech.push('Google Analytics'); }
        (h.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || []).forEach(function (x) { x = x.toLowerCase(); if (!seen[x] && !/\.(png|jpg|gif|svg|webp)$/.test(x) && !/(sentry|example|wixpress)/.test(x)) { seen[x] = 1; out.emails.push(x); } });
        (h.match(/\(?\b\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b/g) || []).slice(0, 3).forEach(function (x) { if (out.phones.indexOf(x) < 0) out.phones.push(x); });
        ['linkedin.com/company', 'facebook.com', 'instagram.com', 'twitter.com', 'x.com', 'youtube.com'].forEach(function (s) { var m = h.match(new RegExp('https?://(?:www\\.)?' + s.replace('.', '\\.') + '/[A-Za-z0-9_./-]+')); if (m && !out.social[s]) out.social[s] = m[0]; });
      } catch (e) { }
    }); out.emails = out.emails.slice(0, 6); return out;
  },

  /* ───── server-side AI (so the key never touches the browser) ───── */
  'ai.complete': function (d) {
    var prov = P('AI_PROVIDER') || 'anthropic', key = P('AI_KEY'); if (!key) throw new Error('Add AI_KEY in the Hub.');
    if (prov === 'anthropic') { var r = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', { method: 'post', contentType: 'application/json', headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' }, payload: JSON.stringify({ model: P('AI_MODEL') || 'claude-sonnet-5-5', max_tokens: +d.max || 900, system: d.system || '', messages: d.messages || [] }), muteHttpExceptions: true }); var j = JSON.parse(r.getContentText()); if (j.error) throw new Error(j.error.message); return { text: (j.content || []).map(function (c) { return c.text || ''; }).join('') }; }
    var r2 = UrlFetchApp.fetch('https://api.openai.com/v1/chat/completions', { method: 'post', contentType: 'application/json', headers: { Authorization: 'Bearer ' + key }, payload: JSON.stringify({ model: P('AI_MODEL') || 'gpt-4o-mini', max_tokens: +d.max || 900, messages: [{ role: 'system', content: d.system || '' }].concat(d.messages || []) }), muteHttpExceptions: true }); var j2 = JSON.parse(r2.getContentText()); if (j2.error) throw new Error(j2.error.message); return { text: j2.choices[0].message.content };
  }
};

/* ───────── helpers ───────── */
function notify_(subject, body) { var to = P('OWNER_EMAIL') || Session.getEffectiveUser().getEmail(); try { MailApp.sendEmail({ to: to, subject: '[PILOT] ' + subject, body: String(body || ''), name: 'PILOT Hub' }); } catch (e) { } }
function folder_(name) { var it = DriveApp.getFoldersByName(name); return it.hasNext() ? it.next() : DriveApp.createFolder(name); }
function sendMail_(to, subject, html, text, replyTo) {
  if (!to) throw new Error('No recipient');
  var un = S('Unsub').getDataRange().getValues().map(function (r) { return String(r[1]).toLowerCase(); }); if (un.indexOf(String(to).toLowerCase()) >= 0) return false;
  var o = { to: to, subject: subject, body: text || String(html || '').replace(/<[^>]+>/g, ' '), htmlBody: html || undefined, name: P('FROM_NAME') || undefined, replyTo: replyTo || undefined }; MailApp.sendEmail(o); return true;
}
function stripe_(path, body) { var r = UrlFetchApp.fetch('https://api.stripe.com/v1/' + path, { method: 'post', headers: { Authorization: 'Bearer ' + P('STRIPE_KEY') }, payload: body, muteHttpExceptions: true }); var j = JSON.parse(r.getContentText()); if (j.error) throw new Error(j.error.message); return j; }
function stripeGet_(path) { if (!P('STRIPE_KEY')) throw new Error('Add STRIPE_KEY in the Hub to take real payments.'); var r = UrlFetchApp.fetch('https://api.stripe.com/v1/' + path, { headers: { Authorization: 'Bearer ' + P('STRIPE_KEY') }, muteHttpExceptions: true }); var j = JSON.parse(r.getContentText()); if (j.error) throw new Error(j.error.message); return j; }

/* ───────── scheduling: Google Calendar availability ───────── */
function slots_(typeId, from, to) {
  var c = cfg_(), t = (c.types || []).filter(function (x) { return x.id === typeId; })[0]; if (!t) throw new Error('Unknown meeting type');
  var tz = Session.getScriptTimeZone(), now = Date.now(), minNotice = (+t.notice || 4) * 3600000, maxDays = +t.maxDays || 60;
  from = Math.max(from, now + minNotice); to = Math.min(to, now + maxDays * DAYMS);
  var busy = CalendarApp.getDefaultCalendar().getEvents(new Date(from - DAYMS), new Date(to + DAYMS)).filter(function (e) { return e.getMyStatus() !== CalendarApp.GuestStatus.NO; }).map(function (e) { return [e.getStartTime().getTime(), e.getEndTime().getTime()]; });
  var bks = S('Bookings').getDataRange().getValues(); bks.shift(); var perDay = {}; bks.forEach(function (r) { if (String(r[9]).indexOf('cancelled') < 0) { busy.push([+r[2], +r[3]]); if (r[4] === typeId) { var k = Utilities.formatDate(new Date(+r[2]), tz, 'yyyy-MM-dd'); perDay[k] = (perDay[k] || 0) + 1; } } });
  var out = [], step = (+t.step || 15) * 60000, dur = t.mins * 60000, buf = (+t.buffer || 0) * 60000;
  for (var day = Math.floor(from / DAYMS) * DAYMS - DAYMS; day <= to + DAYMS; day += DAYMS) {
    var d0 = new Date(day), dow = +Utilities.formatDate(d0, tz, 'u') % 7, ds = Utilities.formatDate(d0, tz, 'yyyy-MM-dd');
    if ((c.off || []).indexOf(ds) >= 0) continue; var hours = ((c.hours || {})[dow] || []);
    hours.forEach(function (h) {
      var s0 = new Date(ds + 'T' + h[0] + ':00').getTime(), e0 = new Date(ds + 'T' + h[1] + ':00').getTime();
      var offset = Utilities.parseDate(ds + ' ' + h[0], tz, 'yyyy-MM-dd HH:mm').getTime() - s0; s0 += offset; e0 += offset;
      for (var s = s0; s + dur <= e0; s += step) {
        if (s < from || s > to) continue; if (t.cap && (perDay[ds] || 0) >= t.cap) continue;
        var clash = busy.some(function (b) { return s < b[1] + buf && s + dur + buf > b[0]; }); if (!clash) out.push(s);
      }
    });
  } return out;
}
function book_(d) {
  var c = cfg_(), t = (c.types || []).filter(function (x) { return x.id === d.type; })[0]; if (!t) throw new Error('Unknown meeting type');
  if (!d.name || !/@/.test(d.email || '')) throw new Error('Name and email are required');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var start = +d.start; if (slots_(d.type, start - 1000, start + 1000).indexOf(start) < 0) throw new Error('Sorry, that time was just taken. Please pick another.');
    var end = start + t.mins * 60000, token = Utilities.getUuid().replace(/-/g, ''), id = 'bk' + Date.now().toString(36), meet = '', eventId = '';
    var title = t.name + ' — ' + d.name, desc = 'Booked via PILOT\n' + d.name + ' <' + d.email + '>' + (d.phone ? '\n' + d.phone : '') + '\n\n' + String(d.answers || '') + (t.where === 'zoom' || t.where === 'custom' ? '\n\nJoin: ' + (t.link || '') : '');
    var ev = CalendarApp.getDefaultCalendar().createEvent(title, new Date(start), new Date(end), { description: desc, location: t.where === 'phone' ? 'Phone call' : t.where === 'inperson' ? (t.link || '') : (t.link || 'Online'), guests: d.email, sendInvites: true }); eventId = ev.getId();
    if (t.where === 'meet' && typeof Calendar !== 'undefined') { try { var e2 = Calendar.Events.patch({ conferenceData: { createRequest: { requestId: id, conferenceSolutionKey: { type: 'hangoutsMeet' } } } }, 'primary', eventId.replace('@google.com', ''), { conferenceDataVersion: 1 }); meet = e2.hangoutLink || ''; } catch (x) { } }
    if (t.where === 'jitsi') meet = 'https://meet.jit.si/' + (t.room || 'pilot') + '-' + id;
    if (t.where === 'zoom' || t.where === 'custom') meet = t.link || '';
    S('Bookings').appendRow([id, Date.now(), start, end, t.id, d.name, d.email, d.phone || '', String(d.answers || ''), 'confirmed', token, meet, eventId]);
    var when = Utilities.formatDate(new Date(start), Session.getScriptTimeZone(), "EEEE, MMM d 'at' h:mm a z");
    var base = d.manageBase || '';
    var html = '<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto"><h2>You\'re booked ✔</h2><p><b>' + esc_(t.name) + '</b><br>' + when + '</p>' + (meet ? '<p><a href="' + esc_(meet) + '" style="background:#111;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;display:inline-block">Join meeting</a></p>' : '') + (base ? '<p style="font-size:13px;color:#666"><a href="' + esc_(base + '?manage=' + token) + '">Reschedule or cancel</a></p>' : '') + '<p style="font-size:13px;color:#666">' + esc_(t.confirmNote || '') + '</p></div>';
    sendMail_(d.email, 'Confirmed: ' + t.name + ' on ' + when, html, '');
    notify_('New booking: ' + d.name, t.name + ' — ' + when + '\n' + d.email + '\n' + String(d.answers || ''));
    log_('booking', id, { name: d.name, email: d.email, type: t.id, start: start });
    return { id: id, token: token, meet: meet, start: start, end: end };
  } finally { lock.releaseLock(); }
}
function findBooking_(token, withRow) {
  if (!token) return null; var s = S('Bookings'), v = s.getDataRange().getValues();
  for (var i = 1; i < v.length; i++) if (v[i][10] === token) { var o = { id: v[i][0], start: +v[i][2], end: +v[i][3], type: v[i][4], name: v[i][5], email: v[i][6], status: v[i][9], meet: v[i][11], eventId: v[i][12] }; if (withRow) o.row = s.getRange(i + 1, 1, 1, 13); return o; }
  return null;
}
function esc_(s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

/* ───────── scheduled jobs ───────── */
function installTriggers() {
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('tick').timeBased().everyMinutes(15).create();
  ScriptApp.newTrigger('reminders').timeBased().everyMinutes(30).create();
}
/* sends every queued email whose time has come (respects Gmail's daily limit and unsubscribes) */
function tick() {
  var q = S('Queue'), v = q.getDataRange().getValues(), now = Date.now(), quota = MailApp.getRemainingDailyQuota(), sent = 0;
  for (var i = 1; i < v.length && quota - sent > 5; i++) {
    if (v[i][7] !== 'pending' || +v[i][6] > now) continue;
    try { var ok = sendMail_(v[i][2], v[i][3], v[i][4], v[i][5]); q.getRange(i + 1, 8).setValue(ok ? 'sent' : 'skipped'); if (ok) { sent++; log_('sent', v[i][8], { e: v[i][2], s: v[i][9], contact: v[i][1] }); } } catch (e) { q.getRange(i + 1, 8).setValue('error: ' + e.message); log_('error', v[i][8], { e: v[i][2], m: e.message }); }
  }
}
/* booking reminders: 24 h and 1 h before */
function reminders() {
  var c = cfg_(), v = S('Bookings').getDataRange().getValues(), now = Date.now(), pr = PropertiesService.getScriptProperties();
  for (var i = 1; i < v.length; i++) {
    if (String(v[i][9]).indexOf('cancelled') >= 0) continue; var start = +v[i][2];
    [[24, 'tomorrow'], [1, 'in about an hour']].forEach(function (r) {
      var key = 'R' + v[i][0] + r[0], at = start - r[0] * 3600000; if (now >= at && now < at + 40 * 60000 && !pr.getProperty(key)) {
        pr.setProperty(key, '1'); var meet = v[i][11]; sendMail_(v[i][6], 'Reminder: your call is ' + r[1], '<div style="font-family:Arial,sans-serif"><p>Hi ' + esc_(String(v[i][5]).split(' ')[0]) + ', a quick reminder about your call <b>' + r[1] + '</b> (' + Utilities.formatDate(new Date(start), Session.getScriptTimeZone(), "EEE MMM d, h:mm a z") + ').</p>' + (meet ? '<p><a href="' + esc_(meet) + '">Join here</a></p>' : '') + '</div>', '');
      }
    });
  }
}
