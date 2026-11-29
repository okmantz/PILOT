import { $, $$, on, ic } from '../core/dom.js';
import { db, mutate, blobs } from '../core/store.js';
import { pageHead, esc, toast, modal, confirmBox, promptBox, fld, inp, sel, badge, empty, pickFile } from '../core/ui.js';
import { uid, download, copy } from '../core/util.js';
import { makeZip } from '../core/zip.js';
import { putBase64, siteBase } from './publish.js';
import { ghConnected, requireGithub } from './githubwizard.js';

/* Content Library: photos, videos and links, uploaded once and reused in ads, websites, emails and the VSL.
   File bytes live in IndexedDB (blobs store, keys lib:<id> and libt:<id> for the thumbnail). Only small metadata is kept in the app state.
   A file can optionally be "hosted" on the user's GitHub Pages site, which gives it a public link that emails and ads can use. */
export const CATS = [['logo', 'Logo'], ['headshot', 'Headshot'], ['product', 'Product / service'], ['proof', 'Proof & results'], ['broll', 'B-roll'], ['ad', 'Ad creative'], ['thumb', 'Thumbnail'], ['other', 'Other']];
const catName = id => CATS.find(c => c[0] === id)?.[1] || 'Other';
const MAX_BYTES = 400 * 1024 * 1024, HOST_MAX = 24 * 1024 * 1024;
const fmtSize = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
const fmtDur = s => s ? Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0') : '';
const kindOf = f => f.type.startsWith('video/') ? 'video' : f.type.startsWith('image/') ? 'image' : '';
const safeName = n => n.toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^-+|-+$/g, '').slice(-60) || 'file';

/* ---------- object-URL cache so thumbnails and previews do not reload ---------- */
const urls = new Map();
async function objUrl(key) { if (urls.has(key)) return urls.get(key); const b = await blobs.get(key); if (!b) return ''; const u = URL.createObjectURL(b); urls.set(key, u); return u; }
export async function assetBlob(id) { return blobs.get('lib:' + id); }

/* ---------- thumbnails ---------- */
const drawThumb = (src, w, h, max = 360) => { const k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height); return new Promise(r => c.toBlob(r, 'image/jpeg', .78)); };
async function analyse(file, kind) {
  const url = URL.createObjectURL(file);
  try {
    if (kind === 'image') { const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; }); return { w: im.naturalWidth, h: im.naturalHeight, thumb: file.type === 'image/svg+xml' ? file : await drawThumb(im, im.naturalWidth, im.naturalHeight) }; }
    const v = document.createElement('video'); v.muted = true; v.preload = 'metadata'; v.src = url; v.playsInline = true;
    await new Promise((res, rej) => { v.onloadeddata = res; v.onerror = rej; setTimeout(rej, 8000); });
    try { v.currentTime = Math.min(1, (v.duration || 2) / 3); await new Promise(r => { v.onseeked = r; setTimeout(r, 1500); }); } catch { /* keep first frame */ }
    return { w: v.videoWidth, h: v.videoHeight, dur: v.duration || 0, thumb: await drawThumb(v, v.videoWidth || 640, v.videoHeight || 360) };
  } catch { return { w: 0, h: 0, thumb: null }; } finally { URL.revokeObjectURL(url); }
}
export async function addFiles(files, extra = {}) {
  let n = 0, skipped = 0;
  for (const f of files) {
    const kind = kindOf(f); if (!kind || f.size > MAX_BYTES) { skipped++; continue; }
    const id = uid('lb'), info = await analyse(f, kind);
    await blobs.put('lib:' + id, f); if (info.thumb) await blobs.put('libt:' + id, info.thumb);
    mutate(s => { (s.library = s.library || []).unshift({ id, name: f.name.replace(/\.[^.]+$/, ''), file: f.name, kind, mime: f.type, size: f.size, w: info.w, h: info.h, dur: info.dur || 0, hasThumb: !!info.thumb, cat: extra.cat || (kind === 'video' ? 'broll' : 'other'), tags: extra.tags || [], url: '', created: Date.now() }); });
    n++;
  }
  return { n, skipped };
}

/* ---------- hosting on the user's GitHub Pages site ---------- */
export async function hostAsset(id) {
  const a = db().library.find(x => x.id === id), b = await assetBlob(id); if (!a || !b) throw new Error('File not found.');
  if (b.size > HOST_MAX) throw new Error('This file is over 24 MB. Upload videos to YouTube or Vimeo instead and add the link here.');
  const g = db().settings.github, path = [g.dir, 'assets', a.id + '-' + safeName(a.file || a.name)].filter(Boolean).join('/').replace(/\/+/g, '/');
  const b64 = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1]); r.onerror = rej; r.readAsDataURL(b); });
  await putBase64(path, b64, 'PILOT: add asset ' + a.name);
  const url = siteBase() + '/' + path; mutate(s => { s.library.find(x => x.id === id).url = url; }); return url;
}

/* ---------- picker used by ads, builder, brand, VSL and email ---------- */
/* Resolves { src, asset } (src = public URL if hosted, otherwise a data URL for images) or null. */
export function pickAsset({ kind = 'image', title = 'Choose from your library', tag = '' } = {}) {
  return new Promise(res => {
    let done = false, f = 'all'; const fin = v => { if (!done) { done = true; res(v); } };
    const items = () => (db().library || []).filter(a => (kind === 'any' || a.kind === kind || (kind === 'media' && a.kind !== 'link')) && (f === 'all' || a.cat === f) && (!tag || (a.tags || []).includes(tag)));
    const m = modal({ title, size: 'xl', onClose: () => fin(null), body: `<div class="row jb wrap mb16" style="gap:10px"><div class="seg lib-pf"><button data-pf="all" class="on">All</button>${CATS.map(c => `<button data-pf="${c[0]}">${c[1]}</button>`).join('')}</div><button class="btn sm" id="pk-up">${ic('upload', 14)} Upload new</button></div><div class="lib-grid sm" id="pk-g"></div>`, actions: [{ label: 'Cancel', cls: 'ghost' }] });
    const draw = async () => { const g = $('#pk-g', m.el), list = items(); g.innerHTML = list.length ? list.map(a => `<button class="lib-c" data-pk="${a.id}"><div class="lib-t" data-th="${a.id}">${a.kind === 'video' ? `<span class="lib-play">${ic('play', 18)}</span>` : ''}</div><div class="lib-n ell">${esc(a.name)}</div></button>`).join('') : `<p class="mut sm" style="grid-column:1/-1;padding:24px 0;text-align:center">Nothing here yet. Upload a file to your library first.</p>`; for (const a of list) { const el = $(`[data-th="${a.id}"]`, g); if (el && a.hasThumb) { const u = await objUrl('libt:' + a.id); if (u && el.isConnected) el.style.backgroundImage = `url(${u})`; } } };
    draw();
    on(m.el, 'click', '[data-pf]', (e, t) => { f = t.dataset.pf; $$('[data-pf]', m.el).forEach(b => b.classList.toggle('on', b === t)); draw(); });
    $('#pk-up', m.el).onclick = async () => { const file = await pickFile(kind === 'video' ? 'video/*' : kind === 'image' ? 'image/*' : 'image/*,video/*'); if (!file) return; await addFiles([file]); draw(); };
    on(m.el, 'click', '[data-pk]', async (e, t) => {
      const a = db().library.find(x => x.id === t.dataset.pk); if (!a) return;
      if (a.url) { m.close(); return fin({ src: a.url, asset: a }); }
      if (a.kind === 'video') { toast('That video is only stored in this browser. Host it on GitHub from the library, or paste a YouTube link.', 'err'); return; }
      const b = await assetBlob(a.id); const src = await new Promise((r, j) => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.onerror = j; fr.readAsDataURL(b); });
      m.close(); fin({ src, asset: a });
    });
  });
}

/* ---------- page ---------- */
export default function view(root, { go, query }) {
  const S = { kind: 'all', cat: 'all', q: '', sel: new Set(), sort: 'new' };
  let alive = true;
  const filtered = () => {
    let l = (db().library || []).filter(a => (S.kind === 'all' || a.kind === S.kind) && (S.cat === 'all' || a.cat === S.cat) && (!S.q || (a.name + ' ' + (a.tags || []).join(' ') + ' ' + catName(a.cat)).toLowerCase().includes(S.q.toLowerCase())));
    if (S.sort === 'name') l = [...l].sort((a, b) => a.name.localeCompare(b.name)); else if (S.sort === 'size') l = [...l].sort((a, b) => b.size - a.size);
    return l;
  };
  const storage = async () => { try { const e = await navigator.storage.estimate(); const el = $('#lib-st'); if (el && e.quota) el.textContent = `${fmtSize(e.usage)} used of about ${fmtSize(e.quota)} available in this browser`; } catch { /* not supported */ } };
  const card = a => { const sel_ = S.sel.has(a.id); return `<div class="lib-c ${sel_ ? 'sel' : ''}" data-id="${a.id}"><label class="lib-ck"><input type="checkbox" data-ck="${a.id}" ${sel_ ? 'checked' : ''}><i>${ic('check', 12)}</i></label><button class="lib-t" data-open="${a.id}" aria-label="Open ${esc(a.name)}">${a.kind === 'video' ? `<span class="lib-play">${ic('play', 20)}</span><em class="lib-dur">${fmtDur(a.dur)}</em>` : ''}${a.kind === 'link' ? `<span class="lib-link">${ic('link', 26)}</span>` : ''}</button><div class="lib-m"><div style="min-width:0"><div class="lib-n ell" title="${esc(a.name)}">${esc(a.name)}</div><div class="xs mut ell">${a.kind === 'link' ? esc(a.url.replace(/^https?:\/\//, '')) : `${catName(a.cat)} · ${fmtSize(a.size)}${a.w ? ' · ' + a.w + '×' + a.h : ''}`}</div></div>${a.url && a.kind !== 'link' ? `<span class="lib-pub" title="Hosted: has a public link">${ic('globe', 13)}</span>` : ''}</div></div>`; };
  const hydrate = async () => { for (const a of filtered()) { if (!alive) return; const el = $(`[data-open="${a.id}"]`, root); if (el && a.hasThumb) { const u = await objUrl('libt:' + a.id); if (u && el.isConnected) el.style.backgroundImage = `url(${u})`; } } };
  const draw = () => {
    const s = db(), all = s.library || [], list = filtered(), imgs = all.filter(a => a.kind === 'image').length, vids = all.filter(a => a.kind === 'video').length, pub = all.filter(a => a.url && a.kind !== 'link').length;
    root.innerHTML = pageHead('Content Library', 'Upload your photos, videos and links once. Pick them from here in ads, websites, emails and your VSL.', `<button class="btn" id="lk">${ic('link', 16)} Add link</button><button class="btn pri" id="up">${ic('upload', 16)} Upload</button>`) +
      `<div class="lib-stats mb16"><div class="card pad lib-stat"><b>${all.length}</b><span>Items</span></div><div class="card pad lib-stat"><b>${imgs}</b><span>Images</span></div><div class="card pad lib-stat"><b>${vids}</b><span>Videos</span></div><div class="card pad lib-stat"><b>${pub}</b><span>Public links</span></div></div>
      <div class="lib-drop" id="drop"><span>${ic('upload', 22)}</span><div><b>Drag photos and videos here</b><div class="xs mut">or click Upload. You can also paste an image from your clipboard. <span id="lib-st"></span></div></div></div>
      <div class="callout mb16"><span>${ic('info', 18)}</span><div class="sm"><b>Where files live:</b> in this browser, so they open instantly and stay private. JSON backups do <b>not</b> include them, so use <b>Download all</b> below to keep a copy. Emails and ads need a public link: select images and choose <b>Host on GitHub</b> to put them on your free site.</div></div>
      <div class="row wrap mb16" style="gap:10px"><div class="seg">${[['all', 'All'], ['image', 'Images'], ['video', 'Videos'], ['link', 'Links']].map(([k, l]) => `<button data-k="${k}" class="${S.kind === k ? 'on' : ''}">${l}</button>`).join('')}</div><select class="inp" id="cat" style="max-width:190px"><option value="all">All categories</option>${CATS.map(c => `<option value="${c[0]}" ${S.cat === c[0] ? 'selected' : ''}>${c[1]}</option>`).join('')}</select><input class="inp" id="q" placeholder="Search name or tag" value="${esc(S.q)}" style="max-width:220px"><select class="inp" id="sort" style="max-width:150px"><option value="new">Newest</option><option value="name" ${S.sort === 'name' ? 'selected' : ''}>Name</option><option value="size" ${S.sort === 'size' ? 'selected' : ''}>Largest</option></select><span style="flex:1"></span>${all.length ? `<button class="btn sm" id="zip">${ic('download', 14)} Download all (ZIP)</button>` : ''}</div>
      ${S.sel.size ? `<div class="lib-bulk"><b>${S.sel.size} selected</b><button class="btn sm" id="b-host">${ic('globe', 14)} Host on GitHub</button><button class="btn sm" id="b-cat">${ic('tag', 14)} Set category</button><button class="btn sm danger" id="b-del">${ic('trash', 14)} Delete</button><button class="btn sm ghost" id="b-x">Clear</button></div>` : ''}
      ${list.length ? `<div class="lib-grid">${list.map(card).join('')}</div>` : all.length ? empty('search', 'No matches', 'Try a different filter or search.') : `<div class="card pad" style="text-align:center;padding:48px 20px"><div class="eic" style="margin:0 auto 14px">${ic('image', 26)}</div><h3>Your library is empty</h3><p class="mut sm mt8" style="max-width:440px;margin:8px auto 18px">Start with your logo, a clear headshot and 3–5 photos of you, your work or your product. Real images beat stock photos.</p><button class="btn pri" id="up2">${ic('upload', 16)} Upload your first files</button></div>`}`;
    hydrate(); storage();
  };
  const doUpload = async files => { if (!files.length) return; toast('Uploading…', 'info'); const r = await addFiles(files); toast(`${r.n} added${r.skipped ? `, ${r.skipped} skipped (unsupported or over 400 MB)` : ''}`); draw(); };
  draw();
  const up = async () => { const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.accept = 'image/*,video/*'; i.onchange = () => doUpload([...i.files]); i.click(); };
  on(root, 'click', '#up,#up2', up);
  on(root, 'click', '#lk', async () => { const m = modal({ title: 'Add a link', body: `<div class="frm" id="lkf">${fld('Link', inp('url', '', 'placeholder="https://youtube.com/watch?v=…"'), 'YouTube, Vimeo, Wistia, a Drive file or any web address.')}${fld('Name', inp('name', ''))}${fld('Category', sel('cat', CATS, 'broll'))}</div>`, actions: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Add', cls: 'pri', onClick: () => { const v = Object.fromEntries($$('#lkf [name]', m.el).map(i => [i.name, i.value.trim()])); if (!/^https?:\/\//i.test(v.url)) { toast('Enter a full link starting with https://', 'err'); return false; } mutate(s => { (s.library = s.library || []).unshift({ id: uid('lb'), name: v.name || v.url.replace(/^https?:\/\/(www\.)?/, '').slice(0, 40), kind: 'link', mime: '', size: 0, w: 0, h: 0, dur: 0, hasThumb: false, cat: v.cat, tags: [], url: v.url, created: Date.now() }); }); draw(); } }] }); });
  on(root, 'click', '[data-k]', (e, t) => { S.kind = t.dataset.k; draw(); });
  on(root, 'change', '#cat', (e, t) => { S.cat = t.value; draw(); }); on(root, 'change', '#sort', (e, t) => { S.sort = t.value; draw(); });
  on(root, 'input', '#q', (e, t) => { S.q = t.value; clearTimeout(draw._t); draw._t = setTimeout(() => { draw(); const q = $('#q', root); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }, 220); });
  on(root, 'change', '[data-ck]', (e, t) => { t.checked ? S.sel.add(t.dataset.ck) : S.sel.delete(t.dataset.ck); draw(); });
  on(root, 'click', '#b-x', () => { S.sel.clear(); draw(); });
  on(root, 'click', '#b-del', async () => { if (!(await confirmBox(`Delete ${S.sel.size} item(s) from your library? This cannot be undone.`, { yes: 'Delete' }))) return; for (const id of S.sel) { await blobs.del('lib:' + id); await blobs.del('libt:' + id); } mutate(s => { s.library = s.library.filter(a => !S.sel.has(a.id)); }); S.sel.clear(); draw(); });
  on(root, 'click', '#b-cat', () => { const m = modal({ title: 'Set category', body: `<div class="frm" id="bc">${fld('Category', sel('cat', CATS, 'other'))}</div>`, actions: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Apply', cls: 'pri', onClick: () => { const c = $('#bc [name=cat]', m.el).value; mutate(s => s.library.forEach(a => { if (S.sel.has(a.id)) a.cat = c; })); draw(); } }] }); });
  on(root, 'click', '#b-host', async () => { const g = db().settings.github; if (!requireGithub(() => document.getElementById('b-host')?.click())) return; let ok = 0, bad = 0; const b = $('#b-host', root); b.disabled = true; for (const id of S.sel) { const a = db().library.find(x => x.id === id); if (!a || a.kind === 'link' || a.url) continue; b.textContent = `Hosting… ${ok + bad + 1}/${S.sel.size}`; try { await hostAsset(id); ok++; } catch (e) { bad++; toast(e.message, 'err'); } } toast(`${ok} hosted${bad ? `, ${bad} failed` : ''}. Links go live in about a minute.`); draw(); });
  on(root, 'click', '#zip', async () => { const list = db().library.filter(a => a.kind !== 'link'); if (!list.length) return toast('Nothing to download', 'err'); toast('Building ZIP…', 'info'); const files = []; for (const a of list) { const b = await assetBlob(a.id); if (b) files.push({ path: `${a.kind}s/${a.id.slice(-5)}-${safeName(a.file || a.name)}`, content: new Uint8Array(await b.arrayBuffer()) }); } download('content-library.zip', makeZip(files), 'application/zip'); });
  /* drag & drop + paste */
  const drop = () => $('#drop', root);
  const over = e => { e.preventDefault(); drop()?.classList.add('on'); }, leave = () => drop()?.classList.remove('on'), dropped = e => { e.preventDefault(); leave(); doUpload([...e.dataTransfer.files]); };
  root.addEventListener('dragover', over); root.addEventListener('dragleave', e => { if (!root.contains(e.relatedTarget)) leave(); }); root.addEventListener('drop', dropped);
  const paste = e => { const fs = [...(e.clipboardData?.files || [])].filter(f => kindOf(f)); if (fs.length) doUpload(fs); }; document.addEventListener('paste', paste);
  on(root, 'click', '#drop', e => { if (!e.target.closest('button')) up(); });
  /* detail view */
  on(root, 'click', '[data-open]', async (e, t) => {
    const a = db().library.find(x => x.id === t.dataset.open); if (!a) return;
    if (a.kind === 'link') { window.open(a.url, '_blank', 'noopener'); return; }
    const u = await objUrl('lib:' + a.id), g = db().settings.github, canHost = ghConnected() && !a.url;
    const m = modal({ title: esc(a.name), size: 'xl', body: `<div class="lib-dt"><div class="lib-pv">${a.kind === 'video' ? `<video src="${u}" controls playsinline></video>` : `<img src="${u}" alt="${esc(a.name)}">`}</div><div class="lib-side"><div class="frm" id="ed">${fld('Name', inp('name', a.name))}${fld('Category', sel('cat', CATS, a.cat))}${fld('Tags (comma separated)', inp('tags', (a.tags || []).join(', '), 'placeholder="hero, dark, vertical"'), 'Tip: tag a logo “logo” so emails use it automatically once it is hosted.')}</div>
      <div class="xs mut mt16">${esc(a.mime)} · ${fmtSize(a.size)}${a.w ? ' · ' + a.w + '×' + a.h : ''}${a.dur ? ' · ' + fmtDur(a.dur) : ''}</div>
      <div class="up mt16 mb8">Public link</div>${a.url ? `<div class="row" style="gap:6px"><input class="inp" readonly value="${esc(a.url)}" id="pu"><button class="btn sm" id="cpu">${ic('copy', 14)}</button></div><p class="xs mut mt8">Live in about a minute after hosting. Use this in emails and ads.</p>` : `<p class="xs mut mb8">Only stored in this browser. Host it to get a link emails and ads can use.</p><button class="btn sm" id="ht" ${canHost ? '' : 'disabled'}>${ic('globe', 14)} Host on GitHub</button>${canHost ? '' : '<p class="xs mut mt8">Connect GitHub in Settings → Integrations to enable.</p>'}`}
      <div class="row wrap mt16" style="gap:8px"><button class="btn sm" id="dl">${ic('download', 14)} Download</button><button class="btn sm danger" id="rm">${ic('trash', 14)} Delete</button></div></div></div>`, actions: [{ label: 'Close', cls: 'ghost' }, { label: 'Save', cls: 'pri', onClick: () => { const v = Object.fromEntries($$('#ed [name]', m.el).map(i => [i.name, i.value.trim()])); mutate(s => { const x = s.library.find(y => y.id === a.id); x.name = v.name || x.name; x.cat = v.cat; x.tags = v.tags.split(',').map(z => z.trim().toLowerCase()).filter(Boolean); }); draw(); } }] });
    const ht = $('#ht', m.el); if (ht) ht.onclick = async () => { ht.disabled = true; ht.textContent = 'Hosting…'; try { await hostAsset(a.id); toast('Hosted. Live in about a minute.'); m.close(); draw(); } catch (x) { toast(x.message, 'err'); ht.disabled = false; ht.textContent = 'Host on GitHub'; } };
    const cp = $('#cpu', m.el); if (cp) cp.onclick = () => { copy(a.url); toast('Link copied'); };
    $('#dl', m.el).onclick = async () => { const b = await assetBlob(a.id); if (b) download(a.file || a.name, b, a.mime); };
    $('#rm', m.el).onclick = async () => { if (!(await confirmBox('Delete this file from your library?', { yes: 'Delete' }))) return; await blobs.del('lib:' + a.id); await blobs.del('libt:' + a.id); mutate(s => { s.library = s.library.filter(y => y.id !== a.id); }); m.close(); draw(); };
  });
  return () => { alive = false; document.removeEventListener('paste', paste); for (const u of urls.values()) URL.revokeObjectURL(u); urls.clear(); };
}
