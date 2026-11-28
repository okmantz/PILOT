import { db, auth } from '../core/store.js';
import { renderDoc } from '../engine/render.js';
import { parseQuery, esc } from '../core/util.js';

/* Full-screen live view of a page (this browser only). Form posts and views are recorded in the CRM. */
export function liveCtx(page, { funnelId = '', utm = {} } = {}) {
  const s = db(), fn = s.funnels.find(f => f.id === funnelId);
  let next = '';
  if (fn) { const i = fn.steps.findIndex(x => x.pageId === page.id); if (i >= 0 && fn.steps[i + 1]) next = `#/p/${fn.steps[i + 1].pageId}?f=${fn.id}`; }
  return { mode: 'live', brand: s.brand, forms: s.forms, settings: s.settings, next, funnelId, utm };
}
export default async function view(root, id, query) {
  if (!db()) await auth.resume();
  const s = db(), q = parseQuery(query), page = s?.pages.find(p => p.id === id);
  document.documentElement.dataset.theme = 'dark';
  if (!page) { root.innerHTML = `<div class="empty" style="min-height:100vh;justify-content:center"><h3>Page not found</h3><p>Live previews only work in the browser where the page was created. To share it, publish or export the page.</p><a class="btn" href="#/dashboard">Open PILOT</a></div>`; return; }
  const utm = {}; ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'ref'].forEach(k => { if (q[k]) utm[k] = q[k]; });
  const ctx = liveCtx(page, { funnelId: q.f || '', utm });
  root.innerHTML = `<div style="position:fixed;inset:0;display:flex;flex-direction:column;background:#0a0c11"><div style="display:flex;align-items:center;gap:12px;padding:8px 14px;font-size:12.5px;color:#9aa5ba;background:#10131a;border-bottom:1px solid #252c3b"><a href="#/sites/${esc(page.id)}" style="color:#b6a5ff;font-weight:600">← Back to editor</a><span style="flex:1;text-align:center">Live preview — submissions & views are saved to your CRM in this browser</span><a href="#/dashboard" style="color:#9aa5ba">Dashboard</a></div><iframe id="lv" style="flex:1;border:0;width:100%;background:#fff"></iframe></div>`;
  root.querySelector('#lv').srcdoc = renderDoc(page, ctx);
}
