import { db, mutate } from '../core/store.js';
import { modal, toast, esc } from '../core/ui.js';
import { download, slug } from '../core/util.js';
import { renderDoc } from '../engine/render.js';
import { $ } from '../core/dom.js';

export function exportCtx(extra = {}) { const s = db(); return { mode: 'export', brand: s.brand, forms: s.forms, settings: s.settings, next: '', funnelId: '', ...extra }; }
export const pageHtml = (page, extra) => renderDoc(page, exportCtx(extra));
export function exportPage(page) { download((page.slug || 'page') + '.html', pageHtml(page), 'text/html'); toast('HTML exported — upload it to any host'); }

/* Funnel → folder of pages with relative next-step links. Returns [{path, html}] */
export function funnelFiles(fn) {
  const s = db(), used = new Set(); const slugs = fn.steps.map(st => { const p = s.pages.find(x => x.id === st.pageId); let sl = slug(p?.slug || st.name), n = 1; while (used.has(sl)) sl = slug(p?.slug || st.name) + '-' + (++n); used.add(sl); return sl; });
  return fn.steps.map((st, i) => { const p = s.pages.find(x => x.id === st.pageId); if (!p) return null; const first = i === 0, next = fn.steps[i + 1] ? (first ? `${slugs[i + 1]}/` : `../${slugs[i + 1]}/`) : ''; return { path: first ? 'index.html' : `${slugs[i]}/index.html`, html: pageHtml(p, { next, funnelId: fn.id }), page: p }; }).filter(Boolean);
}
const b64 = s => btoa(unescape(encodeURIComponent(s)));
async function gh(path, opt = {}) {
  const g = db().settings.github, r = await fetch(`https://api.github.com/repos/${g.owner}/${g.repo}/contents/${path}`, { ...opt, headers: { Authorization: 'Bearer ' + g.token, Accept: 'application/vnd.github+json', ...(opt.headers || {}) } });
  if (r.status === 404 && !opt.method) return null; const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.message || 'GitHub error ' + r.status); return j;
}
/* The public address of the repo's GitHub Pages site. If a custom domain is connected, pages live there instead. */
export function siteBase() {
  const st = db().settings, g = st.github, d = st.domain || {};
  if (d.name && d.host === 'github') return `https://${d.www ? 'www.' : ''}${d.name}`;
  return `https://${g.owner}.github.io/${g.repo}`;
}
const cnameValue = () => { const d = db().settings.domain || {}; return d.name ? (d.www ? 'www.' : '') + d.name : ''; };
const needGit = () => { const g = db().settings.github; if (!g.token || !g.owner || !g.repo) throw new Error('Add your GitHub token, owner and repo in Settings → Integrations first.'); return g; };
/* Create or update one file in the repo. `b64` is already base64. */
export async function putBase64(path, b64, message) {
  const g = needGit(), ex = await gh(path + '?ref=' + g.branch);
  return gh(path, { method: 'PUT', body: JSON.stringify({ message: message || `PILOT: update ${path}`, content: b64, branch: g.branch, ...(ex?.sha ? { sha: ex.sha } : {}) }) });
}
/* Custom domain on GitHub Pages = a CNAME file at the root of the published branch. */
export async function writeCname() {
  const v = cnameValue(); if (!v) throw new Error('Enter your domain first.');
  await putBase64('CNAME', b64(v + '\n'), 'PILOT: connect custom domain ' + v);
  mutate(s => { s.settings.domain.wrote = true; }); return v;
}
export async function removeCname() {
  const g = needGit(), ex = await gh('CNAME?ref=' + g.branch);
  if (ex?.sha) await gh('CNAME', { method: 'DELETE', body: JSON.stringify({ message: 'PILOT: remove custom domain', sha: ex.sha, branch: g.branch }) });
  mutate(s => { s.settings.domain.wrote = false; });
}
export async function pushFiles(files, base) {
  const g = needGit();
  for (const f of files) {
    const path = [g.dir, base, f.path].filter(Boolean).join('/').replace(/\/+/g, '/');
    await putBase64(path, b64(f.html), `PILOT: publish ${path}`);
  }
  if (cnameValue() && db().settings.domain.host === 'github' && !db().settings.domain.wrote) { try { await writeCname(); } catch { /* the page is live either way; Settings shows a retry */ } }
  return `${siteBase()}/${[g.dir, base].filter(Boolean).join('/')}/`.replace(/([^:])\/+/g, '$1/');
}
export function publishPage(page) {
  const g = db().settings.github;
  if (!g.token) return modal({ title: 'Connect GitHub to publish', body: `<p class="mut">One-time setup (2 minutes): create a repo for your published sites, enable <b>GitHub Pages</b> on it, then add a fine-grained token with <b>Contents: read & write</b> in <a href="#/settings/integrations" style="color:var(--brand2)">Settings → Integrations</a>.</p><p class="mut mt8">No GitHub? Use <b>Export HTML</b> and drop the file on Netlify, Cloudflare Pages or Vercel.</p>`, actions: [{ label: 'Export HTML instead', cls: 'ghost', onClick: () => exportPage(page) }, { label: 'Open settings', cls: 'pri', onClick: () => { location.hash = '#/settings/integrations'; } }] });
  const m = modal({ title: 'Publishing…', body: '<p class="mut">Committing your page to GitHub…</p>' });
  pushFiles([{ path: 'index.html', html: pageHtml(page) }], page.slug).then(url => { mutate(s => { s.pages.find(p => p.id === page.id).published = { url, at: Date.now() }; }); m.setTitle('Published'); m.body.innerHTML = `<p>Your page is committed. GitHub Pages can take a minute to update.</p><p class="mt8"><a href="${esc(url)}" target="_blank" rel="noopener" style="color:var(--brand2);font-weight:650">${esc(url)}</a></p>`; }).catch(e => { m.setTitle('Publish failed'); m.body.innerHTML = `<p style="color:var(--bad)">${esc(e.message)}</p>`; });
}
export function publishFunnel(fn) {
  const g = db().settings.github; if (!g.token) return publishPage({ id: '', slug: '' });
  const files = funnelFiles(fn), m = modal({ title: 'Publishing funnel…', body: `<p class="mut">Committing ${files.length} pages…</p>` });
  pushFiles(files, slug(fn.name)).then(url => { mutate(s => { files.forEach(f => { const p = s.pages.find(x => x.id === f.page.id); if (p) p.published = { url, at: Date.now() }; }); }); m.setTitle('Funnel published'); m.body.innerHTML = `<p>All ${files.length} pages were committed.</p><p class="mt8"><a href="${esc(url)}" target="_blank" rel="noopener" style="color:var(--brand2);font-weight:650">${esc(url)}</a></p>`; }).catch(e => { m.setTitle('Publish failed'); m.body.innerHTML = `<p style="color:var(--bad)">${esc(e.message)}</p>`; });
}
