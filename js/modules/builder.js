import { $, $$, html, on, ic } from '../core/dom.js';
import { db, mutate, save } from '../core/store.js';
import { esc, toast, modal, sortable, reorder, pickFile, confirmBox, fld, inp, sel, txa, menu } from '../core/ui.js';
import { debounce, resizeImage, download, uid, slug } from '../core/util.js';
import { BLOCKS, BLOCK_CATS, newBlock, renderBlock } from '../engine/blocks.js';
import '../engine/blocks2.js';
import { renderBody, renderDoc, pageCSS, editorDoc } from '../engine/render.js';
import { ai, aiReady, COPY_SYS } from '../core/ai.js';
import { exportPage, publishPage } from './publish.js';
import { pickAsset } from './library.js';

const get = (o, path) => path.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
const set = (o, path, v) => { const ks = path.split('.'), last = ks.pop(); const t = ks.reduce((a, k) => a[k], o); t[last] = v; };

export default function builder(root, id, { go }) {
  const page = () => db().pages.find(p => p.id === id);
  if (!page()) { root.innerHTML = '<div class="empty"><h3>Page not found</h3><a class="btn" href="#/sites">Back to websites</a></div>'; return; }
  let selId = null, device = '', pane = 'c', tab = 'add', ready = false, hist = [JSON.stringify(page().blocks)], hi = 0, saved = true;
  const ctx = (edit = true) => { const s = db(); return { edit, mode: 'edit', brand: s.brand, forms: s.forms, settings: s.settings, next: '#', funnelId: '' }; };
  const wrap = html(`<div class="bld-wrap"><div class="bld-top"><button class="icb" id="back" title="Back">${ic('arrowL')}</button><input class="inp" id="pname" style="max-width:240px;font-weight:650" value="${esc(page().name)}"><span class="xs mut" id="sv">Saved</span><div class="sp"></div>
    <div class="seg hm"><button data-dev="" class="on">${ic('monitor', 16)}</button><button data-dev="tablet">${ic('tablet', 16)}</button><button data-dev="mobile">${ic('smartphone', 16)}</button></div>
    <button class="icb" id="undo" title="Undo">${ic('undo')}</button><button class="icb" id="redo" title="Redo">${ic('redo')}</button>
    <button class="btn sm hm" id="live">${ic('eye', 15)} Preview</button><button class="btn sm pri" id="pub">${ic('cloud', 15)} Publish</button></div>
    <div class="bld" data-pane="c"><div class="bld-l" id="L"></div><div class="bld-c" id="C"><iframe id="fr" title="Page canvas"></iframe></div><div class="bld-r" id="R"></div></div>
    <div class="bld-pane-bar"><button data-pane="l">Blocks</button><button data-pane="c" class="on">Canvas</button><button data-pane="r">Edit</button></div></div>`);
  document.body.appendChild(wrap); document.documentElement.style.overflow = 'hidden';
  const fr = $('#fr', wrap), L = $('#L', wrap), R = $('#R', wrap), C = $('#C', wrap), bld = $('.bld', wrap);
  const blocks = () => page().blocks, blk = bid => blocks().find(b => b.id === bid);
  const send = m => fr.contentWindow && fr.contentWindow.postMessage(m, '*');
  const sendAll = () => { const p = page(); send({ t: 'css', css: pageCSS(db().brand, p) }); send({ t: 'root', html: renderBody(p, ctx()) }); send({ t: 'select', id: selId }); };
  const touch = debounce(() => { mutate(s => { const p = s.pages.find(x => x.id === id); p.updated = Date.now(); }); $('#sv', wrap).textContent = 'Saved'; }, 500);
  const dirty = () => { $('#sv', wrap).textContent = 'Saving…'; touch(); };
  const snap = debounce(() => { const j = JSON.stringify(blocks()); if (j !== hist[hi]) { hist = hist.slice(0, hi + 1); hist.push(j); if (hist.length > 60) hist.shift(); hi = hist.length - 1; } }, 700);
  const commit = (structural = true) => { dirty(); snap(); if (structural) { sendAll(); drawL(); } };
  const restore = i => { hi = i; mutate(s => { s.pages.find(x => x.id === id).blocks = JSON.parse(hist[hi]); }); if (selId && !blk(selId)) selId = null; sendAll(); drawL(); drawR(); dirty(); };

  /* ---------- left panel ---------- */
  const drawL = () => {
    const p = page();
    L.innerHTML = `<div class="tabs" style="margin:0;padding:0 8px;position:sticky;top:0;background:var(--bg2);z-index:2"><button class="tab ${tab === 'add' ? 'on' : ''}" data-tab="add">Add</button><button class="tab ${tab === 'layers' ? 'on' : ''}" data-tab="layers">Layers <span class="badge">${p.blocks.length}</span></button><button class="tab ${tab === 'page' ? 'on' : ''}" data-tab="page">Page</button></div>` + (tab === 'add' ? `<p class="bld-hint">${ic('eye', 13)} Hover a block to preview it${'ontouchstart' in window ? ' (press and hold on your phone)' : ''}. Click to add.</p>` + BLOCK_CATS.map(c => `<div class="up" style="padding:14px 14px 0">${c}</div><div class="pal">${Object.entries(BLOCKS).filter(([, d]) => d.cat === c).map(([k, d]) => `<button data-add="${k}" title="${esc(d.desc)}"><span>${ic(d.icon, 20)}</span>${d.name}</button>`).join('')}</div>`).join('') :
      tab === 'layers' ? `<div id="lay" style="padding:8px 0">${p.blocks.map(b => `<div class="lay ${b.id === selId ? 'on' : ''}" data-id="${b.id}" data-sel="${b.id}"><span class="grip" data-grip>${ic('grip', 16)}</span><span style="color:var(--brand)">${ic(BLOCKS[b.type].icon, 16)}</span><span class="ell" style="flex:1">${BLOCKS[b.type].name}</span></div>`).join('') || '<p class="mut sm" style="padding:16px">No blocks yet — add some from the Add tab.</p>'}</div>` :
        `<div class="insp"><label class="fld"><span>Page title (browser tab / SEO)</span><input class="inp" data-ps="title" value="${esc(p.settings.title || '')}"></label><label class="fld"><span>Meta description</span><textarea class="inp" rows="3" data-ps="desc">${esc(p.settings.desc || '')}</textarea></label><label class="fld"><span>URL slug (for publishing)</span><input class="inp" data-slug value="${esc(p.slug)}"></label><label class="fld"><span>Page theme</span><select class="inp" data-ps="theme"><option value="light" ${p.settings.theme !== 'dark' ? 'selected' : ''}>Light</option><option value="dark" ${p.settings.theme === 'dark' ? 'selected' : ''}>Dark</option></select></label><label class="fld"><span>Corner radius: ${p.settings.radius ?? 14}px</span><input type="range" min="0" max="28" value="${p.settings.radius ?? 14}" data-ps="radius"></label><label class="fld"><span>Share image URL (og:image)</span><input class="inp" data-ps="ogImage" value="${esc(p.settings.ogImage || '')}"></label><button class="btn sm" id="expHtml">${ic('download', 15)} Export HTML</button><button class="btn sm" id="seeCode">${ic('code', 15)} View HTML</button></div>`);
    if (tab === 'layers') sortable($('#lay', L), { item: '.lay', handle: '[data-grip]', onSort: ids => { mutate(s => { const pg = s.pages.find(x => x.id === id); pg.blocks = reorder(pg.blocks, ids); }); commit(); } });
  };
  /* ---------- live block previews: hover on desktop, press-and-hold on a phone ---------- */
  const pvCache = new Map(); let pvEl = null, pvTimer = 0, pvLock = 0, pvType = '', lastTouch = 0;
  const pvDoc = type => {
    const p = page(), b = db().brand, key = [type, b.color, b.accent, b.font, p.settings.theme, p.settings.radius, b.name].join('|'); if (pvCache.has(key)) return pvCache.get(key);
    const pg = { id: 'pv', name: 'Preview', slug: 'pv', settings: { ...(p.settings || {}) }, blocks: [newBlock(type)] };
    const html = renderDoc(pg, { ...ctx(false), mode: 'preview' }).replace('</head>', '<style>html,body{overflow:hidden!important}body{pointer-events:none}</style></head>'); pvCache.set(key, html); if (pvCache.size > 80) pvCache.delete(pvCache.keys().next().value); return html;
  };
  const hidePv = () => { clearTimeout(pvTimer); if (pvEl) { pvEl.remove(); pvEl = null; pvType = ''; } };
  const showPv = (btn, touch = false) => {
    const type = btn.dataset.add, d = BLOCKS[type]; if (!d) return; if (pvType === type && pvEl) return; hidePv(); pvType = type;
    const W = touch || innerWidth <= 900 ? Math.min(innerWidth - 24, 460) : 400, VW = 1100, sc = W / VW;
    pvEl = html(`<div class="bld-pv ${touch ? 'touch' : ''}" role="tooltip" style="width:${W}px"><div class="bld-pv-h"><span>${ic(d.icon, 16)}</span><div><b>${esc(d.name)}</b><small>${esc(d.desc || '')}</small></div></div><div class="bld-pv-f" style="height:${Math.round(220)}px"><iframe tabindex="-1" aria-hidden="true" sandbox="allow-same-origin" style="width:${VW}px;transform:scale(${sc});height:900px" ></iframe></div><div class="bld-pv-n">${touch ? 'Release to close. Tap the block to add it.' : 'Click to add this block'}</div></div>`);
    wrap.appendChild(pvEl); const f = pvEl.querySelector('iframe'), box = pvEl.querySelector('.bld-pv-f');
    f.onload = () => { try { const h = Math.max(120, Math.min(1400, f.contentDocument.documentElement.scrollHeight)); f.style.height = h + 'px'; box.style.height = Math.min(440, Math.round(h * sc)) + 'px'; place(); } catch { } };
    f.srcdoc = pvDoc(type);
    const place = () => { if (!pvEl) return; const r = btn.getBoundingClientRect(), hh = pvEl.offsetHeight; if (touch || innerWidth <= 900) { pvEl.style.left = Math.max(12, (innerWidth - W) / 2) + 'px'; pvEl.style.top = Math.max(64, Math.min(innerHeight - hh - 80, r.top - hh - 14 < 64 ? r.bottom + 14 : r.top - hh - 14)) + 'px'; } else { const right = r.right + 14, x = right + W + 12 < innerWidth ? right : Math.max(12, r.left - W - 14); pvEl.style.left = x + 'px'; pvEl.style.top = Math.max(64, Math.min(innerHeight - hh - 12, r.top + r.height / 2 - hh / 2)) + 'px'; } };
    place();
  };
  L.addEventListener('mouseover', e => { if (Date.now() - lastTouch < 900) return; const b = e.target.closest('[data-add]'); if (!b || (e.relatedTarget && b.contains(e.relatedTarget))) return; clearTimeout(pvTimer); pvTimer = setTimeout(() => showPv(b), 200); });
  L.addEventListener('mouseout', e => { const b = e.target.closest('[data-add]'); if (!b || (e.relatedTarget && b.contains(e.relatedTarget))) return; hidePv(); });
  L.addEventListener('focusin', e => { const b = e.target.closest('[data-add]'); if (b) showPv(b); }); L.addEventListener('focusout', hidePv);
  L.addEventListener('scroll', hidePv, { passive: true });
  L.addEventListener('touchstart', e => { lastTouch = Date.now(); const b = e.target.closest('[data-add]'); if (!b) return; clearTimeout(pvTimer); pvTimer = setTimeout(() => { pvLock = Date.now(); showPv(b, true); }, 380); }, { passive: true });
  const endTouch = () => { clearTimeout(pvTimer); if (pvEl && pvEl.classList.contains('touch')) hidePv(); };
  L.addEventListener('touchend', endTouch); L.addEventListener('touchcancel', endTouch); L.addEventListener('touchmove', () => { clearTimeout(pvTimer); }, { passive: true });
  L.addEventListener('contextmenu', e => { if (e.target.closest('[data-add]')) e.preventDefault(); });

  /* ---------- right panel: inspector ---------- */
  const fieldUI = (f, val, path) => {
    const n = `data-p="${path}"`, v = val ?? '';
    if (f.t === 'text') return `<label class="fld"><span>${f.l}</span><input class="inp" ${n} value="${esc(v)}">${f.hint ? `<small>${f.hint}</small>` : ''}</label>`;
    if (f.t === 'area') return `<label class="fld"><span>${f.l}${f.ai && aiReady() ? ` <a href="#" data-ai="${path}" data-kind="${f.ai}" style="color:var(--brand2);float:right">✨ AI rewrite</a>` : ''}</span><textarea class="inp" rows="${f.rows || 3}" ${n}>${esc(v)}</textarea>${f.hint ? `<small>${f.hint}</small>` : ''}</label>`;
    if (f.t === 'num') return `<label class="fld"><span>${f.l}</span><input class="inp" type="number" ${n} data-num value="${esc(v)}"></label>`;
    if (f.t === 'bool') return `<label class="row jb"><span class="sm b">${f.l}</span><span class="switch"><input type="checkbox" ${n} data-bool ${v ? 'checked' : ''}><i></i></span></label>`;
    if (f.t === 'select') return `<label class="fld"><span>${f.l}</span><select class="inp" ${n}>${f.o.map(o => { const [a, b] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(a)}" ${String(a) === String(v) ? 'selected' : ''}>${esc(b)}</option>`; }).join('')}</select></label>`;
    if (f.t === 'forms') return `<label class="fld"><span>${f.l}</span><select class="inp" ${n}><option value="">Default / first form</option>${db().forms.map(x => `<option value="${x.id}" ${x.id === v ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select><small><a href="#/forms" style="color:var(--brand2)">Manage forms →</a></small></label>`;
    if (f.t === 'img') return `<div class="fld"><span>${f.l}</span><div class="row">${v ? `<img src="${esc(v)}" style="width:54px;height:54px;object-fit:cover;border-radius:10px;border:1px solid var(--line)">` : ''}<button class="btn sm" data-up="${path}">${ic('upload', 14)} Upload</button><button class="btn sm" data-lib="${path}">${ic('image', 14)} Library</button>${v ? `<button class="btn sm ghost" data-clr="${path}">Clear</button>` : ''}</div><input class="inp mt8" ${n} value="${esc(String(v).startsWith('data:') ? '' : v)}" placeholder="…or paste an image URL"></div>`;
    if (f.t === 'list') return `<div class="fld"><span>${f.l}</span><div class="col" style="gap:8px">${(v || []).map((it, i) => `<div class="lst-i" data-li="${path}.${i}"><div class="row jb"><b class="sm ell">${esc(it[f.label] || f.l + ' ' + (i + 1))}</b><span class="row" style="gap:0"><button class="icb" data-mv="${path}.${i}.-1" style="width:28px;height:28px">${ic('arrowU', 14)}</button><button class="icb" data-mv="${path}.${i}.1" style="width:28px;height:28px">${ic('arrowD', 14)}</button><button class="icb" data-rm="${path}.${i}" style="width:28px;height:28px">${ic('trash', 14)}</button></span></div>${f.f.map(sf => fieldUI(sf, it[sf.k], `${path}.${i}.${sf.k}`)).join('')}</div>`).join('')}<button class="btn sm" data-ladd="${path}">${ic('plus', 14)} Add</button></div></div>`;
    return '';
  };
  const drawR = () => {
    const b = selId && blk(selId);
    if (!b) { R.innerHTML = `<div class="insp"><div class="empty" style="padding:30px 10px"><div class="eic">${ic('layout', 24)}</div><h3>Select a block</h3><p class="sm">Click any block on the canvas to edit it. Click text directly to type. Drag blocks in the Layers tab.</p></div></div>`; return; }
    const d = BLOCKS[b.type];
    R.innerHTML = `<div class="insp"><div class="row"><span style="color:var(--brand)">${ic(d.icon, 20)}</span><b style="font-size:16px">${d.name}</b><span class="sp"></span><button class="icb" data-act="dup" title="Duplicate">${ic('copy', 16)}</button><button class="icb" data-act="del" title="Delete">${ic('trash', 16)}</button></div>${d.fields.map(f => fieldUI(f, b.p[f.k], f.k)).join('')}
    ${d.bare && b.type !== 'footer' ? '' : `<div class="hr"></div><h4>Style</h4>${b.type === 'footer' ? '' : `<label class="fld"><span>Background</span><select class="inp" data-p="bg">${[['default', 'Default'], ['alt', 'Soft'], ['brand', 'Brand color'], ['grad', 'Gradient'], ['dark', 'Dark']].map(([a, l]) => `<option value="${a}" ${b.p.bg === a ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`}${b.type === 'spacer' || b.type === 'footer' ? '' : `<label class="fld"><span>Spacing</span><select class="inp" data-p="pad">${[['s', 'Compact'], ['m', 'Regular'], ['l', 'Roomy']].map(([a, l]) => `<option value="${a}" ${b.p.pad === a ? 'selected' : ''}>${l}</option>`).join('')}</select></label><label class="fld"><span>Anchor id (for #links)</span><input class="inp" data-p="anchor" value="${esc(b.p.anchor || '')}" placeholder="e.g. pricing"></label>`}`}</div>`;
  };
  const rerenderBlock = bid => { const b = blk(bid); if (b) send({ t: 'block', id: bid, html: renderBlock(b, ctx()) }); };

  /* ---------- actions ---------- */
  const act = (a, bid) => {
    const i = blocks().findIndex(b => b.id === bid); if (i < 0) return;
    if (a === 'up' && i > 0) mutate(s => { const x = s.pages.find(p => p.id === id).blocks; [x[i - 1], x[i]] = [x[i], x[i - 1]]; });
    else if (a === 'down' && i < blocks().length - 1) mutate(s => { const x = s.pages.find(p => p.id === id).blocks; [x[i + 1], x[i]] = [x[i], x[i + 1]]; });
    else if (a === 'dup') { const c = JSON.parse(JSON.stringify(blocks()[i])); c.id = uid('b'); mutate(s => s.pages.find(p => p.id === id).blocks.splice(i + 1, 0, c)); selId = c.id; }
    else if (a === 'del') { mutate(s => s.pages.find(p => p.id === id).blocks.splice(i, 1)); selId = null; }
    else if (a === 'add') { tab = 'add'; pane = 'l'; setPane(); drawL(); return; }
    commit(); drawR(); send({ t: 'select', id: selId });
  };
  const addBlock = type => { const nb = newBlock(type), i = selId ? blocks().findIndex(b => b.id === selId) : blocks().length - 1; mutate(s => s.pages.find(p => p.id === id).blocks.splice(i + 1, 0, nb)); selId = nb.id; commit(); drawR(); send({ t: 'select', id: nb.id, scroll: 1 }); if (innerWidth <= 900) { pane = 'c'; setPane(); } };
  const select = bid => { selId = bid; send({ t: 'select', id: bid }); if (tab === 'layers') drawL(); drawR(); if (innerWidth <= 900 && bid) { pane = 'r'; setPane(); } };
  const setPane = () => { bld.dataset.pane = pane; $$('.bld-pane-bar button', wrap).forEach(b => b.classList.toggle('on', b.dataset.pane === pane)); };
  const setDev = d => { device = d; C.className = 'bld-c ' + d; $$('[data-dev]', wrap).forEach(b => b.classList.toggle('on', b.dataset.dev === d)); };

  const onMsg = e => {
    const m = e.data; if (!m || m.forge !== 'ed' || e.source !== fr.contentWindow) return;
    if (m.ready) { ready = true; sendAll(); return; }
    if (m.sel) select(m.sel);
    if (m.act) act(m.act, m.id);
    if (m.edit) { const b = blk(m.id); if (!b) return; mutate(() => set(b.p, m.path, m.value)); commit(false); if (selId === m.id) { const ae = document.activeElement; if (!R.contains(ae)) drawR(); } }
  };
  window.addEventListener('message', onMsg);

  /* delegated UI events */
  on(wrap, 'click', '[data-tab]', (e, t) => { tab = t.dataset.tab; drawL(); });
  on(wrap, 'click', '[data-add]', (e, t) => { if (Date.now() - pvLock < 900) { pvLock = 0; return; } hidePv(); addBlock(t.dataset.add); });
  on(wrap, 'click', '[data-sel]', (e, t) => { if (e.target.closest('[data-grip]')) return; select(t.dataset.sel); send({ t: 'select', id: t.dataset.sel, scroll: 1 }); });
  on(wrap, 'click', '[data-act]', (e, t) => act(t.dataset.act, selId));
  on(wrap, 'click', '[data-dev]', (e, t) => setDev(t.dataset.dev));
  on(wrap, 'click', '.bld-pane-bar [data-pane]', (e, t) => { pane = t.dataset.pane; setPane(); });
  const setProp = (path, v) => { const b = blk(selId); if (!b) return; mutate(() => set(b.p, path, v)); };
  on(R, 'input', '[data-p]', (e, t) => { const v = t.dataset.bool !== undefined ? t.checked : t.dataset.num !== undefined ? +t.value : t.value; setProp(t.dataset.p, v); dirty(); snap(); rerenderBlock(selId); if (['bg', 'pad'].includes(t.dataset.p)) { } });
  on(R, 'change', '[data-p]', (e, t) => { if (t.tagName === 'SELECT' || t.type === 'checkbox') { drawR(); } });
  on(R, 'click', '[data-up]', async (e, t) => { const f = await pickFile('image/*'); if (!f) return; const url = await resizeImage(f, 1400); setProp(t.dataset.up, url); commit(false); rerenderBlock(selId); drawR(); });
  on(R, 'click', '[data-lib]', async (e, t) => { const r = await pickAsset({ kind: 'image', title: 'Choose an image' }); if (!r) return; setProp(t.dataset.lib, r.src); commit(false); rerenderBlock(selId); drawR(); });
  on(R, 'click', '[data-clr]', (e, t) => { setProp(t.dataset.clr, ''); commit(false); rerenderBlock(selId); drawR(); });
  on(R, 'click', '[data-ladd]', (e, t) => { const b = blk(selId), path = t.dataset.ladd, def = BLOCKS[b.type].fields.find(f => f.k === path)?.add || {}; mutate(() => { get(b.p, path).push(JSON.parse(JSON.stringify(def))); }); commit(false); rerenderBlock(selId); drawR(); });
  on(R, 'click', '[data-rm]', (e, t) => { const b = blk(selId), ks = t.dataset.rm.split('.'), i = +ks.pop(); mutate(() => get(b.p, ks.join('.')).splice(i, 1)); commit(false); rerenderBlock(selId); drawR(); });
  on(R, 'click', '[data-mv]', (e, t) => { const b = blk(selId), ks = t.dataset.mv.split('.'), dir = +ks.pop(), i = +ks.pop(), arr = get(b.p, ks.join('.')), j = i + dir; if (j < 0 || j >= arr.length) return; mutate(() => { [arr[i], arr[j]] = [arr[j], arr[i]]; }); commit(false); rerenderBlock(selId); drawR(); });
  on(R, 'click', '[data-ai]', async (e, t) => { e.preventDefault(); const b = blk(selId), path = t.dataset.ai, cur = get(b.p, path); t.textContent = '…'; try { const r = await ai(`Rewrite this ${t.dataset.kind} to be clearer, more specific and more compelling. Keep roughly the same length. Keep any *highlighted* words marked with single asterisks.\n\n${cur}`, { system: COPY_SYS() }); setProp(path, r.replace(/^["']|["']$/g, '')); commit(false); rerenderBlock(selId); drawR(); } catch (x) { toast(x.message, 'err'); t.textContent = '✨ AI rewrite'; } });
  on(L, 'input', '[data-ps]', (e, t) => { mutate(s => { const p = s.pages.find(x => x.id === id); p.settings[t.dataset.ps] = t.dataset.ps === 'radius' ? +t.value : t.value; }); dirty(); send({ t: 'css', css: pageCSS(db().brand, page()) }); });
  on(L, 'change', '[data-ps=radius],[data-ps=theme]', () => drawL());
  on(L, 'change', '[data-slug]', (e, t) => { mutate(s => { s.pages.find(x => x.id === id).slug = slug(t.value); }); dirty(); });
  on(L, 'click', '#expHtml', () => exportPage(page()));
  on(L, 'click', '#seeCode', () => modal({ title: 'Page HTML', size: 'xl', body: `<textarea class="inp code" style="height:60vh;white-space:pre" readonly>${esc(renderDoc(page(), { mode: 'export', brand: db().brand, forms: db().forms, settings: db().settings, next: '' }))}</textarea>` }));
  $('#pname', wrap).oninput = e => { mutate(s => { s.pages.find(x => x.id === id).name = e.target.value; }); dirty(); };
  $('#undo', wrap).onclick = () => { snap.now?.(); if (hi > 0) restore(hi - 1); }; $('#redo', wrap).onclick = () => { if (hi < hist.length - 1) restore(hi + 1); };
  $('#live', wrap).onclick = () => { close(); go('/p/' + id); };
  $('#pub', wrap).onclick = e => menu(e.currentTarget, [{ label: 'Publish to GitHub Pages', icon: 'github', onClick: () => publishPage(page()) }, { label: 'Export HTML file', icon: 'download', onClick: () => exportPage(page()) }, { label: 'Open live preview', icon: 'eye', onClick: () => { close(); go('/p/' + id); } }]);
  const keys = e => { if ((e.metaKey || e.ctrlKey) && e.key === 'z') { e.preventDefault(); e.shiftKey ? $('#redo', wrap).click() : $('#undo', wrap).click(); } };
  document.addEventListener('keydown', keys);
  const close = () => { hidePv(); window.removeEventListener('message', onMsg); document.removeEventListener('keydown', keys); wrap.remove(); document.documentElement.style.overflow = ''; save(); };
  $('#back', wrap).onclick = () => { close(); go('/sites'); };
  fr.srcdoc = editorDoc(ctx()); drawL(); drawR();
  return close;
}
