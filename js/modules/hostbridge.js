import { db, mutate, track } from '../core/store.js';
import { handleSubmission } from '../engine/crm.js';
import { toast } from '../core/ui.js';

/* Messages from pages rendered inside iframes (live preview) → CRM. */
export function handle(d) {
  if (!db()) return;
  if (d.forge === 'submit') { const c = handleSubmission(d.data); toast('New lead captured: ' + (c.name || c.email || 'contact')); }
  else if (d.forge === 'view') { mutate(() => { track('view', { pageId: d.pageId, funnelId: d.funnelId || '' }); const p = db().pages.find(x => x.id === d.pageId); if (p) p.views = (p.views || 0) + 1; }); }
  else if (d.forge === 'click') { mutate(() => track('click', { href: d.href, pageId: d.pageId })); }
}
