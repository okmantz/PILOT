import { $, on, ic } from '../core/dom.js';
import { db, mutate } from '../core/store.js';
import { esc, toast, fld, inp, sel, badge, confirmBox } from '../core/ui.js';
import { copy } from '../core/util.js';
import { writeCname, removeCname, siteBase } from './publish.js';
import { ghConnected } from './githubwizard.js';

/* Custom domain card. Entirely optional: with no domain, pages publish to the free GitHub address and everything works. */
export const GH_IPV4 = ['185.199.108.153', '185.199.109.153', '185.199.110.153', '185.199.111.153'];
export const GH_IPV6 = ['2606:50c0:8000::153', '2606:50c0:8001::153', '2606:50c0:8002::153', '2606:50c0:8003::153'];
const HOSTS = [['github', 'GitHub Pages (PILOT’s one-click publish)'], ['netlify', 'Netlify'], ['vercel', 'Vercel'], ['cloudflare', 'Cloudflare Pages'], ['other', 'Another host']];

/* "https://WWW.MyBrand.com/page" → "mybrand.com". Returns '' if it is not a plausible domain. */
export function cleanDomain(v) {
  let d = String(v || '').trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/[/?#].*$/, '').replace(/:\d+$/, '').replace(/^www\./, '').replace(/\.$/, '');
  return /^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(d) ? d : '';
}
export const domainStatus = s => { const d = s.settings.domain || {}; return !d.name ? 'none' : d.ok === true ? 'live' : d.wrote ? 'pending' : 'saved'; };

/* DNS over HTTPS (Google, then Cloudflare). Both allow browser requests, so no server is needed. */
async function doh(name, type) {
  const urls = [`https://dns.google/resolve?name=${encodeURIComponent(name)}&type=${type}`, `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${type}`];
  for (const u of urls) { try { const r = await fetch(u, { headers: { accept: 'application/dns-json' } }); if (!r.ok) continue; const j = await r.json(); return (j.Answer || []).map(a => ({ t: a.type, v: String(a.data).replace(/\.$/, '') })); } catch { /* try the next resolver */ } }
  throw new Error('DNS lookup is unavailable right now.');
}
export async function checkDns(domain, host, owner) {
  const apex = await doh(domain, 'A'), www = await doh('www.' + domain, 'CNAME'), apexC = await doh(domain, 'CNAME').catch(() => []);
  const ips = apex.filter(r => r.t === 1).map(r => r.v), wcn = www.filter(r => r.t === 5).map(r => r.v.toLowerCase());
  const out = { ips, wcn, apexCname: apexC.filter(r => r.t === 5).map(r => r.v) };
  if (host === 'github') {
    out.apexOk = ips.some(i => GH_IPV4.includes(i)); out.wwwOk = !!owner && wcn.includes((owner + '.github.io').toLowerCase());
    out.ok = out.apexOk || out.wwwOk;
  } else { out.apexOk = ips.length > 0; out.wwwOk = wcn.length > 0; out.ok = out.apexOk || out.wwwOk; }
  return out;
}

const rec = (type, name, value, note = '') => `<tr><td><span class="badge">${type}</span></td><td><code>${esc(name)}</code></td><td><code>${esc(value)}</code></td><td class="xs mut">${note}</td><td><button class="icb" data-cpv="${esc(value)}" aria-label="Copy value">${ic('copy', 14)}</button></td></tr>`;
function dnsTable(d, g) {
  const owner = g.owner || 'YOUR-GITHUB-USERNAME';
  if (d.host === 'github') return `<div class="tbl-w" style="box-shadow:none"><table class="tbl dns-t"><thead><tr><th>Type</th><th>Name / Host</th><th>Value</th><th></th><th></th></tr></thead><tbody>${GH_IPV4.map(ip => rec('A', '@', ip)).join('')}${rec('CNAME', 'www', owner + '.github.io', 'No repo name here')}</tbody></table></div><p class="xs mut mt8">Optional IPv6: ${GH_IPV6.map(x => `<code>${x}</code>`).join(' · ')} (AAAA, name <code>@</code>). Remove any other A / AAAA / CNAME records on <code>@</code> and <code>www</code> first.</p>`;
  const tips = { netlify: 'In Netlify: Site configuration → Domain management → Add a domain. Netlify then shows the exact records (or nameservers) to enter at your registrar.', vercel: 'In Vercel: Project → Settings → Domains → Add. Vercel shows the exact A / CNAME records to enter at your registrar.', cloudflare: 'In Cloudflare Pages: your project → Custom domains → Set up a domain. If the domain is already on Cloudflare DNS, it adds the record for you.', other: 'Your host’s “custom domain” page lists the exact records. Typically: an A record (or ALIAS) for <code>@</code> and a CNAME for <code>www</code>.' };
  return `<div class="callout"><span>${ic('info', 18)}</span><div class="sm">${tips[d.host] || tips.other}<br><br>Pages exported from PILOT (Funnels → Export ZIP) can be uploaded to this host. One-click GitHub publishing only writes the domain file for GitHub Pages.</div></div>`;
}

export function domainHtml() {
  const s = db(), d = s.settings.domain, g = s.settings.github, st = domainStatus(s), gh = ghConnected();
  const badgeHtml = { none: badge('Optional'), saved: badge('Domain saved', 'info'), pending: badge('Waiting for DNS', 'warn'), live: badge('Connected', 'ok') }[st];
  return `<div class="card pad dom-card" id="dom"><div class="row jb mb8"><div class="row" style="gap:12px"><span class="step-n" style="color:var(--brand2)">${ic('globe', 15)}</span><h3>Custom domain</h3></div>${badgeHtml}</div>
  <p class="sm mut mb16">Got a domain like <b>yourbrand.com</b>? Connect it so your pages live on your own address. <b>No domain? Skip this.</b> Your pages publish to a free GitHub address and everything works the same.</p>
  <div class="frm" id="domf"><div class="frm c2">${fld('Your domain', inp('name', d.name, 'placeholder="yourbrand.com"'), 'Just the name, no https:// and no page path.')}${fld('Where are your pages hosted?', sel('host', HOSTS, d.host))}</div>
  <label class="row" style="gap:10px"><span class="switch"><input type="checkbox" name="www" ${d.www ? 'checked' : ''}><i></i></span><span class="sm">Use <b>www.${esc(d.name || 'yourbrand.com')}</b> as the main address <span class="mut">(otherwise the bare domain is used)</span></span></label></div>
  ${d.name ? `<div class="mt16"><div class="up mb8">DNS records to add at your registrar (GoDaddy, Namecheap, Cloudflare, Google Domains…)</div>${dnsTable(d, g)}
  <div class="row wrap mt16" style="gap:8px">${d.host === 'github' ? `<button class="btn pri" id="dwrite" ${gh ? '' : 'disabled'}>${ic('github', 16)} Add domain to my GitHub site</button>` : ''}<button class="btn" id="dcheck">${ic('refresh', 16)} Check DNS</button><a class="btn" href="https://${esc(d.www ? 'www.' : '')}${esc(d.name)}" target="_blank" rel="noopener">${ic('external', 16)} Open ${esc(d.name)}</a><button class="btn ghost danger" id="drm">Remove domain</button></div>
  ${d.host === 'github' && !gh ? `<p class="xs mut mt8">Connect GitHub in <a href="#/settings/github" style="color:var(--brand2)">Settings → GitHub</a> first so PILOT can save the domain file for you.</p>` : ''}
  <div id="dres" class="mt16">${d.checkedAt ? `<p class="xs mut">Last checked ${new Date(d.checkedAt).toLocaleString()}: ${esc(d.note || '')}</p>` : ''}</div>
  <ol class="sm dom-steps"><li>Add the DNS records above at your registrar. <span class="mut">Changes can take up to 24 hours (usually minutes).</span></li>${d.host === 'github' ? `<li>Click <b>Add domain to my GitHub site</b>. PILOT saves the domain file in your repo. (It does this automatically on your next publish too.)</li><li>In GitHub: repo <b>Settings → Pages</b>, tick <b>Enforce HTTPS</b> once it appears${gh ? ` <a href="https://github.com/${esc(g.owner)}/${esc(g.repo)}/settings/pages" target="_blank" rel="noopener" style="color:var(--brand2)">(open it)</a>` : ''}.</li>` : '<li>Add the domain inside your host’s dashboard, then turn on HTTPS there.</li>'}<li>Click <b>Check DNS</b>. When it shows a green tick, your pages are live at <code>${esc(siteBase().replace(/^https:\/\//, '') || d.name)}</code>.</li></ol></div>` : ''}</div>`;
}

/* box = the element containing domainHtml(); refresh = redraw the surrounding screen */
export function bindDomain(box, refresh) {
  const save = (k, v) => mutate(s => { s.settings.domain[k] = v; });
  on(box, 'change', '#domf [name=name]', (e, t) => { const v = cleanDomain(t.value); if (t.value.trim() && !v) { toast('That doesn’t look like a domain. Try yourbrand.com', 'err'); return; } mutate(s => { const d = s.settings.domain; if (d.name !== v) { d.name = v; d.wrote = false; d.ok = null; d.checkedAt = 0; d.note = ''; } }); refresh(); });
  on(box, 'change', '#domf [name=host]', (e, t) => { save('host', t.value); save('ok', null); refresh(); });
  on(box, 'change', '#domf [name=www]', (e, t) => { save('www', t.checked); save('wrote', false); save('ok', null); refresh(); });
  on(box, 'click', '[data-cpv]', (e, t) => { copy(t.dataset.cpv); toast('Copied'); });
  const w = $('#dwrite', box); if (w) w.onclick = async () => { w.disabled = true; w.textContent = 'Saving…'; try { const v = await writeCname(); toast('Domain file saved to your repo (' + v + ')'); } catch (x) { toast(x.message, 'err'); } refresh(); };
  const c = $('#dcheck', box); if (c) c.onclick = async () => {
    const d = db().settings.domain, g = db().settings.github; c.disabled = true; c.textContent = 'Checking…'; const out = $('#dres', box);
    try {
      const r = await checkDns(d.name, d.host, g.owner), note = r.ok ? 'DNS points to your host.' : r.ips.length || r.wcn.length ? 'DNS is set, but not to the right place yet.' : 'No records found yet.';
      mutate(s => { s.settings.domain.ok = r.ok; s.settings.domain.checkedAt = Date.now(); s.settings.domain.note = note; });
      out.innerHTML = `<div class="callout ${r.ok ? 'ok' : 'warn'}"><span>${ic(r.ok ? 'check' : 'alert', 18)}</span><div class="sm"><b>${r.ok ? 'Looks good. Your domain points at your site.' : note}</b><br>${d.name}: ${r.ips.length ? r.ips.map(x => `<code>${esc(x)}</code>`).join(' ') : '<span class="mut">no A records</span>'}<br>www.${d.name}: ${r.wcn.length ? r.wcn.map(x => `<code>${esc(x)}</code>`).join(' ') : '<span class="mut">no CNAME</span>'}${r.ok ? '' : '<br><span class="mut">If you just added the records, wait a few minutes and check again.</span>'}</div></div>`;
      c.disabled = false; c.innerHTML = ic('refresh', 16) + ' Check DNS'; if (r.ok) setTimeout(refresh, 1600);
    } catch (x) { out.innerHTML = `<div class="callout warn"><span>${ic('alert', 18)}</span><div class="sm">${esc(x.message)} You can also test it by opening your domain in a new tab.</div></div>`; c.disabled = false; c.innerHTML = ic('refresh', 16) + ' Check DNS'; }
  };
  const r = $('#drm', box); if (r) r.onclick = async () => {
    if (!(await confirmBox('Remove this domain from PILOT? Your pages go back to the free GitHub address. (Remember to remove the DNS records at your registrar too.)', { yes: 'Remove domain' }))) return;
    const d = db().settings.domain; if (d.wrote && d.host === 'github') { try { await removeCname(); } catch { toast('Removed here. Delete the CNAME file in your repo by hand.', 'info'); } }
    mutate(s => { s.settings.domain = { name: '', www: false, host: 'github', wrote: false, checkedAt: 0, ok: null, note: '' }; }); refresh();
  };
}
