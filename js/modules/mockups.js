import { $, $$, on, ic } from '../core/dom.js';
import { db, mutate, blobs } from '../core/store.js';
import { pageHead, esc, toast, modal, fld, inp, sel, help, empty } from '../core/ui.js';
import { readFile, download, slug, uid } from '../core/util.js';
import * as M from '../engine/mockups.js';
import { addFiles, pickAsset, hostAsset, assetBlob } from './library.js';
import { newBlock } from '../engine/blocks.js';
import { ghConnected, requireGithub } from './githubwizard.js';
import { coreOffer } from '../core/store.js';

/* Mockup Studio: make polished product and service images, then drop them into websites, funnels, ads and emails.
   Saved mockups live in the Content Library (tagged “mockup”), so every image picker in PILOT can use them. */
export default function mockups(root, { query }) {
  const s0 = db(), o = coreOffer(s0), cat = s0.delivery?.catalog || [];
  const items = [...(s0.offers || []).map(x => ({ n: x.name, s: x.promise || '', k: 'offer' })), ...cat.map(x => ({ n: x.name, s: x.desc || '', k: 'catalog' }))];
  const P = { kind: 'phone', variant: 'single', bg: 'brand', size: 'wide', title: o?.name || s0.brand.name || 'Your product', sub: o?.promise || s0.profile.outcome || 'A short line about what it does for the customer', brand: s0.brand.name || '', cta: 'Get started', c1: s0.brand.color || '#7c5cff', c2: s0.brand.accent || '#22d3ee', image: '', points: '', stat: '+212%', statLabel: 'more qualified leads in 90 days' };
  let saved = null;
  const draw = () => {
    const svc = P.kind === 'service';
    root.innerHTML = pageHead('Mockup Studio', 'Make professional product and service images in seconds. Save them to your library, then use them on websites, funnels, ads and emails.', `<a class="btn" href="#/library">${ic('image', 16)} Library</a>`) + `<div class="mk-wrap"><div class="mk-l card pad"><div class="mk-kinds">${M.KINDS.map(([k, l, d, i]) => `<button class="mk-k ${P.kind === k ? 'on' : ''}" data-k="${k}">${ic(i, 20)}<b>${l}</b><span>${d}</span></button>`).join('')}</div>
      <div class="mk-vars mt16" role="radiogroup" aria-label="Style">${(M.VARIANTS[P.kind] || []).map(([k, l]) => `<button class="mk-v ${P.variant === k ? 'on' : ''}" data-v="${k}">${l}</button>`).join('')}</div><div class="frm mt16" id="mf">${items.length ? fld('Start from…', sel('pick', [['', 'Pick one of your offers'], ...items.map((x, i) => [i, x.n])], '')) : ''}${fld(svc ? 'Service name' : 'Product name', inp('title', P.title))}${fld('One-line benefit', inp('sub', P.sub))}<div class="frm c2">${fld('Brand name', inp('brand', P.brand))}${fld('Button text', inp('cta', P.cta))}</div>
      ${svc ? `<div class="frm c2">${fld('Headline result', inp('stat', P.stat))}${fld('…what it means', inp('statLabel', P.statLabel))}</div>${fld('Three promises (one per line)', `<textarea class="inp" name="points" rows="3" placeholder="Done-for-you setup">${esc(P.points)}</textarea>`)}` : ''}
      <div class="frm c2">${fld('Background', sel('bg', M.BGS, P.bg))}${fld('Shape', sel('size', M.SIZES.map(x => [x[0], x[1]]), P.size))}</div><div class="frm c2">${fld('Color 1', `<input class="inp" type="color" name="c1" value="${P.c1}" style="padding:2px;height:42px">`)}${fld('Color 2', `<input class="inp" type="color" name="c2" value="${P.c2}" style="padding:2px;height:42px">`)}</div>
      <div class="row" style="gap:8px"><button class="btn" id="mimg">${ic('image', 16)} ${P.image ? 'Change picture' : 'Add a picture (optional)'}</button>${P.image ? '<button class="btn ghost" id="mrm">Remove</button>' : ''}</div><p class="xs mut">Your own photo or screenshot appears on the screen, label or cover.</p></div></div>
      <div class="mk-r"><div class="card pad"><div class="mk-pv" id="pv"></div><div class="row wrap mt16" style="gap:8px"><button class="btn pri lg" id="msave">${ic('check', 16)} Save to library</button><button class="btn" id="mpack">${ic('layers', 16)} Make a pack (website + ad + email)</button><button class="btn ghost" id="mdl">${ic('download', 16)} Download</button></div>
      ${saved ? `<div class="mk-saved mt16">${help(`<b>Saved.</b> Use it now:<div class="row wrap mt8" style="gap:8px"><button class="btn sm" id="uweb">${ic('globe', 14)} Put on a website page</button><button class="btn sm" id="uhost">${ic('upload', 14)} Host it (for emails &amp; ads)</button><a class="btn sm" href="#/ads">${ic('megaphone', 14)} Use in Ad Studio</a><a class="btn sm" href="#/campaigns">${ic('repeat', 14)} Use in a campaign email</a></div><div class="xs mut mt8">In any image picker, choose it from your Content Library (look for the “mockup” tag). Emails and ads need a hosted image.</div>`, 'ok')}</div>` : ''}</div>
      ${gallery()}</div></div>`;
    preview();
  };
  const gallery = () => { const L = (db().library || []).filter(a => (a.tags || []).includes('mockup')).slice(0, 12); return L.length ? `<div class="card pad mt16"><h3>Your mockups</h3><div class="mk-gal" id="gal">${L.map(a => `<a href="#/library" data-gal="${a.id}" title="${esc(a.name)}"><i data-id="${a.id}"></i></a>`).join('')}</div></div>` : ''; };
  const preview = async () => { const { svg } = M.buildSvg(P); const pv = $('#pv', root); if (pv) pv.innerHTML = `<img alt="Mockup preview" style="width:100%;height:auto;display:block" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}">`; $$('[data-gal]', root).forEach(async a => { const b = await blobs.get('libt:' + a.dataset.gal) || await assetBlob(a.dataset.gal); if (b) $('i', a).style.backgroundImage = `url(${URL.createObjectURL(b)})`; }); };
  const save = async (over = {}, label = '') => { const q = { ...P, ...over }, blob = await M.toPng(q), f = new File([blob], slug(`${q.title}-${q.kind}${label}`) + '.png', { type: 'image/png' }); await addFiles([f], { cat: 'product', tags: ['mockup', q.kind] }); const a = db().library[0]; mutate(s => { (s.mockups = s.mockups || []).unshift({ id: uid('mk'), kind: q.kind, title: q.title, assetId: a.id, at: Date.now() }); }); return a; };
  on(root, 'click', '[data-k]', (e, t) => { P.kind = t.dataset.k; P.variant = M.VARIANTS[P.kind][0][0]; saved = null; draw(); });
  on(root, 'click', '[data-v]', (e, t) => { P.variant = t.dataset.v; saved = null; draw(); });
  on(root, 'input', '#mf [name]', (e, t) => { if (t.name === 'pick') { const x = items[+t.value]; if (x) { P.title = x.n; P.sub = x.s || P.sub; draw(); } return; } P[t.name] = t.value; if (t.tagName === 'SELECT' || t.type === 'color') { if (t.name === 'bg' || t.name === 'size') { preview(); return; } } preview(); });
  on(root, 'change', '#mf [name=size],#mf [name=bg]', (e, t) => { P[t.name] = t.value; preview(); });
  on(root, 'click', '#mimg', async () => { const r = await pickAsset({ kind: 'image', title: 'Pick a picture for the mockup' }); if (!r) return; const b = r.asset ? await assetBlob(r.asset.id) : null; P.image = b ? await readFile(b) : r.src; draw(); });
  on(root, 'click', '#mrm', () => { P.image = ''; draw(); });
  on(root, 'click', '#msave', async t => { try { const a = await save(); saved = a; toast('Saved to your library'); draw(); } catch (x) { toast(x.message, 'err'); } });
  on(root, 'click', '#mpack', async () => { toast('Making your pack…'); try { const a = await save({ size: 'wide' }, '-website'); await save({ size: 'square', bg: P.bg }, '-ad'); await save({ size: 'portrait', bg: P.bg }, '-feed'); await save({ size: 'email' }, '-email'); saved = a; toast('3 mockups saved: website, ad and email'); draw(); } catch (x) { toast(x.message, 'err'); } });
  on(root, 'click', '#mdl', async () => { try { const b = await M.toPng(P); const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = slug(P.title + '-' + P.kind) + '.png'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 3000); } catch (x) { toast(x.message, 'err'); } });
  on(root, 'click', '#uhost', async () => { if (!requireGithub(() => $('#uhost', root)?.click())) return; try { await hostAsset(saved.id); toast('Hosted. Emails and ads can use it now'); } catch (x) { toast(x.message, 'err'); } });
  on(root, 'click', '#uweb', () => {
    const pg = db().pages; if (!pg.length) return toast('Create a page first in Websites', 'err');
    const a = saved, m = modal({ title: 'Put it on a page', body: `<div class="frm">${fld('Page', sel('pg', pg.map(p => [p.id, p.name]), pg[0].id))}${fld('Where', sel('wh', [['hero', 'Hero image (top of the page)'], ['block', 'New image section (below the top)']], 'hero'))}</div><p class="xs mut mt8">${ghConnected() ? 'The image is hosted automatically so the published page can show it.' : 'Connect GitHub to publish pages with images. Preview works right away.'}</p>`, actions: [{ label: 'Add', cls: 'pri', onClick: async c => { const id = $('[name=pg]', c.body).value, wh = $('[name=wh]', c.body).value; let src; try { src = ghConnected() ? await hostAsset(a.id) : await readFile(await assetBlob(a.id)); } catch (x) { toast(x.message, 'err'); return false; } mutate(s => { const p = s.pages.find(x => x.id === id), h = p.blocks.find(b => b.type === 'hero'); if (wh === 'hero' && h) { h.p.image = src; h.p.layout = 'split'; } else { const i = Math.max(1, p.blocks.findIndex(b => b.type === 'hero') + 1); p.blocks.splice(i, 0, newBlock('image', { src, caption: P.title })); } }); toast('Added. Open the page to adjust'); } }] });
  });
  draw();
}
