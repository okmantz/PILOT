import { $, $$, html, on, ic } from '../core/dom.js';
import { db, mutate } from '../core/store.js';
import { pageHead, esc, toast, modal, empty, confirmBox, promptBox, menu, badge } from '../core/ui.js';
import { fmt, uid, slug, download } from '../core/util.js';
import { PAGE_TPL } from '../data/pagetpl.js';
import { kitVars, createPage } from '../data/kit.js';
import { pageHtml, exportPage, publishPage } from './publish.js';
import { pageStats } from '../engine/crm.js';
import { newBlock } from '../engine/blocks.js';
import builder from './builder.js';

const FAKE = { optin: '', apply: '', webinar: '', quote: '' };
export function previewFrame(page) { return `<div class="pv"><iframe loading="lazy" tabindex="-1" srcdoc="${esc(pageHtml(page))}"></iframe></div>`; }
export function scalePreviews(root) { $$('.pv', root).forEach(pv => { const f = $('iframe', pv); if (f) f.style.transform = `scale(${pv.clientWidth / 1200})`; }); }
export function tplPreviewPage(tpl) { const k = kitVars(); return { id: 'x', name: PAGE_TPL[tpl].name, blocks: PAGE_TPL[tpl].build(k, FAKE), settings: { theme: 'light', radius: 14 } }; }

export function templatePicker(onPick, { filter } = {}) {
  const k = kitVars(), list = Object.entries(PAGE_TPL).filter(([id]) => !filter || filter(id));
  const m = modal({ title: 'Start from a template', size: 'xl', body: `<p class="mut mb16">Every template is pre-written for your business type and uses your brand colors. Change anything.</p><div class="grid gauto"><button class="card tplc hov" data-t="__blank" style="text-align:left"><div class="pv" style="display:grid;place-items:center;color:var(--mut)">${ic('plus', 36)}</div><div class="info"><b>Blank page</b><div class="xs mut">Start from scratch</div></div></button>${list.map(([id, t]) => `<button class="card tplc hov" data-t="${id}" style="text-align:left">${previewFrame(tplPreviewPage(id))}<div class="info"><b>${t.name}</b><div class="xs mut">${t.desc}</div></div></button>`).join('')}</div>` });
  setTimeout(() => scalePreviews(m.el), 60);
  on(m.el, 'click', '[data-t]', (e, t) => { m.close(); onPick(t.dataset.t); });
}
export default function sites(root, { parts, query, go }) {
  if (parts[0]) return builder(root, parts[0], { go });
  const draw = () => {
    const s = db();
    root.innerHTML = pageHead('Websites & Pages', 'Drag-and-drop pages with inline editing. Publish with one click or export clean HTML.', `<button class="btn" id="imp">${ic('upload', 16)} Import HTML block</button><button class="btn pri" id="new">${ic('plus', 16)} New page</button>`) + (s.pages.length ? `<div class="grid gauto">${s.pages.map(p => { const st = pageStats(p.id); return `<div class="card tplc"><a href="#/sites/${p.id}" style="display:block">${previewFrame(p)}</a><div class="info"><div class="row jb"><b class="ell">${esc(p.name)}</b><button class="icb" data-menu="${p.id}">${ic('more', 18)}</button></div><div class="row wrap gap6 mt8">${p.published ? badge('Published', 'ok') : badge('Draft')}${badge(p.blocks.length + ' blocks')}${st.views ? badge(st.views + ' views · ' + fmt.pct(st.cr) + ' CR', 'pri') : ''}</div><div class="xs mut mt8">Edited ${fmt.ago(p.updated)}</div></div></div>`; }).join('')}</div>` : empty('globe', 'No pages yet', 'Pick a template written for your business, or start blank.', `<button class="btn pri" id="new2">${ic('plus', 16)} Create your first page</button>`));
    setTimeout(() => scalePreviews(root), 40);
  };
  const create = tpl => { const p = tpl === '__blank' ? (() => { const pg = { id: uid('pg'), name: 'Untitled page', slug: 'untitled', tpl: 'blank', blocks: [newBlock('nav'), newBlock('hero'), newBlock('form'), newBlock('footer')], settings: { title: '', desc: '', theme: 'light', radius: 14 }, created: Date.now(), updated: Date.now(), published: null }; mutate(s => s.pages.unshift(pg)); return pg; })() : createPage(tpl); toast('Page created'); go('/sites/' + p.id); };
  draw();
  on(root, 'click', '#new,#new2', () => templatePicker(create));
  on(root, 'click', '#imp', () => { const m = modal({ title: 'Import custom HTML', body: `<p class="mut mb16">Paste any HTML (a widget, a section from another tool). It becomes a Custom Code block on a new page.</p><textarea class="inp code" rows="10" id="ih" placeholder="<div>…</div>"></textarea>`, actions: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Create page', cls: 'pri', onClick: () => { const pg = { id: uid('pg'), name: 'Imported page', slug: 'imported', tpl: 'blank', blocks: [newBlock('embed', { code: $('#ih', m.el).value })], settings: { title: '', desc: '', theme: 'light', radius: 14 }, created: Date.now(), updated: Date.now(), published: null }; mutate(s => s.pages.unshift(pg)); go('/sites/' + pg.id); } }] }); });
  on(root, 'click', '[data-menu]', (e, t) => {
    e.preventDefault(); const id = t.dataset.menu, p = db().pages.find(x => x.id === id);
    menu(t, [{ label: 'Edit', icon: 'edit', onClick: () => go('/sites/' + id) }, { label: 'Live preview', icon: 'eye', onClick: () => go('/p/' + id) }, { label: 'Rename', icon: 'type', onClick: async () => { const n = await promptBox('Rename page', p.name); if (n) { mutate(s => { const pg = s.pages.find(x => x.id === id); pg.name = n; pg.slug = slug(n); }); draw(); } } }, { label: 'Duplicate', icon: 'copy', onClick: () => { const c = JSON.parse(JSON.stringify(p)); c.id = uid('pg'); c.name += ' (copy)'; c.slug += '-copy'; c.published = null; c.created = c.updated = Date.now(); c.blocks.forEach(b => b.id = uid('b')); mutate(s => s.pages.unshift(c)); draw(); } }, '-', { label: 'Export HTML', icon: 'download', onClick: () => exportPage(p) }, { label: 'Publish to GitHub', icon: 'cloud', onClick: () => publishPage(p) }, '-', { label: 'Delete', icon: 'trash', danger: true, onClick: async () => { if (await confirmBox(`Delete “${esc(p.name)}”? This can’t be undone.`, { yes: 'Delete' })) { mutate(s => { s.pages = s.pages.filter(x => x.id !== id); s.funnels.forEach(f => { f.steps = f.steps.filter(st => st.pageId !== id); }); }); draw(); } } }]);
  });
  if (query.new) templatePicker(create);
}
