import { $, $$, on, ic } from '../core/dom.js';
import { db } from '../core/store.js';
import { esc, toast, modal, fld, inp, txa, pickFile } from '../core/ui.js';
import { download, resizeImage } from '../core/util.js';
import { makeZip } from '../core/zip.js';
import { SIZES, LAYOUTS, THEMES, STYLES, TREATS, defaults, renderAd, scoreAd, variants, toBlob } from '../engine/adimage.js';
import { kitVars, hooks } from '../data/kit.js';
import { pickAsset, addFiles } from './library.js';

/* Ad image studio: pick a layout, edit the words, drop in a photo, see the conversion checklist, export every size. */
const slug = s => String(s || 'ad').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'ad';
const dataBlob = u => { const [h, b] = u.split(','), mime = (h.match(/:(.*?);/) || [])[1] || 'image/jpeg', bin = atob(b), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type: mime }); };

const S0 = t => String(t || '').replace(/\.$/, '').slice(0, 90);
export function openAdStudio(c = {}, onUse = null) {
  const brand = db().brand, k = kitVars();
  const D = defaults(brand, { headline: c.headline || `Stop *${(k.pains[0] || 'guessing').split(' ').slice(0, 3).join(' ')}*`, sub: c.sub || S0(k.out), cta: c.cta || k.cta || 'Learn More', layout: c.layout || 'bold', size: c.size || 'square', theme: c.theme || (brand.color ? 'dark' : 'brand'), badge: c.badge || '', points: c.points || k.desires.slice(0, 3), img: c.img || '' });
  let tab = 'layout', token = 0, hi2x = false, dirty = true;
  const m = modal({ title: 'Ad image studio', size: 'xl', onClose: () => { token++; }, body: `<div class="as"><div class="as-l">
    <div class="as-tabs seg"><button data-tab="layout" class="on">Layout</button><button data-tab="text">Words</button><button data-tab="style">Style</button><button data-tab="photo">Photo</button></div><div id="as-p" class="as-p"></div></div>
    <div class="as-r"><div class="as-stage" id="as-st"><canvas id="as-cv"></canvas></div><div class="as-bar"><span class="xs mut" id="as-meta"></span><label class="row xs mut" style="gap:6px"><input type="checkbox" id="as-2x"> 2x sharp export</label></div>
    <div class="as-score" id="as-sc"></div></div></div>`, actions: [{ label: 'Variants', cls: 'ghost', onClick: () => { showVariants(); return false; } }, { label: 'Export all sizes', cls: 'ghost', onClick: () => { exportAll(); return false; } }, { label: 'Save to library', cls: 'ghost', onClick: () => { saveLib(); return false; } }, { label: 'Download PNG', cls: 'ghost', onClick: () => { dl(); return false; } }, ...(onUse ? [{ label: 'Use as ad image', cls: 'pri', onClick: async () => { onUse(await jpeg()); } }] : [])] });
  const cv = $('#as-cv', m.el);
  const draw = async () => { const my = ++token; const sz = SIZES.find(s => s.id === D.size); await renderAd(D, brand, { canvas: cv, scale: 1 }); if (my !== token) return; $('#as-meta', m.el).textContent = `${sz.label} · ${sz.w}×${sz.h}${hi2x ? ' (exports at ' + sz.w * 2 + '×' + sz.h * 2 + ')' : ''}`; score(); };
  const redraw = () => { clearTimeout(redraw.t); redraw.t = setTimeout(draw, 90); };
  const score = () => {
    const r = scoreAd(D, brand), col = r.score >= 85 ? 'var(--ok)' : r.score >= 60 ? 'var(--warn)' : 'var(--bad)';
    $('#as-sc', m.el).innerHTML = `<div class="as-sh"><div class="as-ring" style="--p:${r.score};--c:${col}"><b>${r.score}</b></div><div><b>Conversion checklist</b><div class="xs mut">${r.score >= 85 ? 'Ready to run.' : r.score >= 60 ? 'Good. A couple of quick fixes will lift it.' : 'Needs work before you spend money on it.'}</div></div></div><div class="as-ck">${r.items.map(i => `<div class="${i.ok ? 'ok' : 'no'}" title="${esc(i.hint)}"><span>${ic(i.ok ? 'check' : 'x', 12)}</span><div><b>${i.label}</b>${i.ok ? '' : `<small>${esc(i.hint)}</small>`}</div></div>`).join('')}</div>`;
  };
  const jpeg = async () => { const c2 = await renderAd({ ...D, guides: false }, brand, { scale: 1 }); return c2.toDataURL('image/jpeg', .92); };
  const dl = async () => { const sz = SIZES.find(s => s.id === D.size), c2 = await renderAd({ ...D, guides: false }, brand, { scale: hi2x ? 2 : 1 }); download(`${slug(D.headline)}-${sz.id}${hi2x ? '@2x' : ''}.png`, await toBlob(c2), 'image/png'); toast('Downloaded'); };
  const saveLib = async () => { const c2 = await renderAd({ ...D, guides: false }, brand, { scale: hi2x ? 2 : 1 }), b = await toBlob(c2), f = new File([b], `${slug(D.headline)}-${D.size}.png`, { type: 'image/png' }); const r = await addFiles([f], { cat: 'ad', tags: ['ad-image'] }); toast(r.n ? 'Saved to your Content Library' : 'Could not save', r.n ? 'ok' : 'err'); };
  const exportAll = async () => {
    toast('Rendering every size…', 'info'); const files = [];
    for (const sz of SIZES) { const c2 = await renderAd({ ...D, size: sz.id, guides: false }, brand, { scale: hi2x ? 2 : 1 }), b = await toBlob(c2); files.push({ path: `${slug(D.headline)}-${sz.id}-${c2.width}x${c2.height}.png`, content: new Uint8Array(await b.arrayBuffer()) }); }
    download(`${slug(D.headline)}-all-sizes.zip`, makeZip(files), 'application/zip'); toast('Downloaded 6 sizes');
  };
  const showVariants = async () => {
    const vm = modal({ title: 'Variants to test', size: 'xl', body: '<p class="sm mut mb16">Same words, different looks. Pick one, or run several against each other. Creative is the biggest lever on ad cost.</p><div class="as-vg" id="vg"></div>', actions: [{ label: 'Close', cls: 'ghost' }] });
    const vs = variants(D), g = $('#vg', vm.el); g.innerHTML = vs.map((v, i) => `<button class="as-v" data-vi="${i}"><canvas></canvas><span>${LAYOUTS.find(l => l.id === v.layout)?.name} · ${THEMES.find(t => t[0] === v.theme)?.[1]}</span></button>`).join('');
    for (let i = 0; i < vs.length; i++) { const el = $$('.as-v canvas', g)[i]; if (el) await renderAd(vs[i], brand, { canvas: el, scale: .32 }); }
    on(vm.el, 'click', '[data-vi]', (e, t) => { Object.assign(D, { layout: vs[+t.dataset.vi].layout, theme: vs[+t.dataset.vi].theme }); vm.close(); panel(); redraw(); });
  };
  /* ---- left panel ---- */
  const thumbs = async () => { const box = $('#as-lt', m.el); if (!box) return; const my = (thumbs.t = (thumbs.t || 0) + 1); for (const q of STYLES) { if (my !== thumbs.t) return; const el = $(`[data-qs="${q.id}"] canvas`, box.parentNode); if (el) await renderAd({ ...D, layout: q.layout, theme: q.theme, treat: q.treat, badge: q.layout === 'price' ? (D.badge || '$97') : D.badge, size: 'square', guides: false }, brand, { canvas: el, scale: .22 }); } for (const l of LAYOUTS) { if (my !== thumbs.t) return; const el = $(`[data-lay="${l.id}"] canvas`, box); if (el) await renderAd({ ...D, layout: l.id, size: 'square', guides: false }, brand, { canvas: el, scale: .22 }); } };
  const panel = () => {
    $$('.as-tabs [data-tab]', m.el).forEach(b => b.classList.toggle('on', b.dataset.tab === tab)); const p = $('#as-p', m.el);
    if (tab === 'layout') { p.innerHTML = `<div class="up mb8">Quick styles <span class="xs mut">· one click, clean and ready to run</span></div><div class="as-lg as-qs">${STYLES.map(q => `<button class="as-lay" data-qs="${q.id}"><canvas></canvas><b>${q.name}</b></button>`).join('')}</div><div class="up mt16 mb8">All layouts</div><div class="as-lg" id="as-lt">${LAYOUTS.map(l => `<button class="as-lay ${D.layout === l.id ? 'on' : ''}" data-lay="${l.id}" title="${esc(l.tip)}"><canvas></canvas><b>${l.name}</b><span>${l.best}</span></button>`).join('')}</div>`; thumbs(); }
    else if (tab === 'text') {
      const lay = D.layout, needBadge = ['offer', 'stat'].includes(lay), needPts = ['list', 'ba'].includes(lay);
      p.innerHTML = `<div class="frm" id="as-f">${fld('Headline', txa('headline', D.headline, 3), 'Put *asterisks* around the words to highlight. Keep it under 9 words.')}${fld(lay === 'proof' ? 'Name and title' : 'Supporting line (optional)', inp('sub', D.sub, lay === 'proof' ? 'placeholder="Jordan P., verified customer"' : ''))}${fld('Button text', inp('cta', D.cta))}${fld(lay === 'stat' ? 'Big number' : lay === 'offer' ? 'Badge text' : lay === 'luxe' ? 'Small label above' : 'Label chip (optional)', inp('badge', D.badge, lay === 'stat' ? 'placeholder="3x"' : lay === 'offer' ? 'placeholder="50% OFF"' : 'placeholder="Free guide"'))}${needPts ? fld(lay === 'ba' ? 'Before (line 1) and After (line 2)' : 'Bullet points (one per line)', txa('points', D.points.join('\n'), 4)) : ''}</div>
      <div class="up mt16 mb8">Headline ideas for ${esc(brand.name || 'your business')}</div><div class="as-ideas">${hooks(k).slice(0, 6).map((h, i) => `<button data-idea="${i}">${esc(h)}</button>`).join('')}</div>`;
    } else if (tab === 'style') {
      p.innerHTML = `<div class="up mb8">Size</div><div class="as-sz">${SIZES.map(s => `<button class="${D.size === s.id ? 'on' : ''}" data-size="${s.id}"><b>${s.label}</b><span>${s.w}×${s.h}</span><em>${s.note}</em></button>`).join('')}</div><div class="up mt16 mb8">Look</div><div class="seg">${THEMES.map(t => `<button data-theme="${t[0]}" class="${D.theme === t[0] ? 'on' : ''}">${t[1]}</button>`).join('')}</div>
      <div class="col mt16" style="gap:10px"><label class="row sm" style="gap:10px"><input type="checkbox" name="showLogo" ${D.showLogo ? 'checked' : ''}> Show my logo / business name</label>${D.size === 'story' ? `<label class="row sm" style="gap:10px"><input type="checkbox" name="guides" ${D.guides ? 'checked' : ''}> Show Story safe-zone guides (not exported)</label>` : ''}</div>
      <p class="xs mut mt16">Colors and font come from your Brand Kit. Change them there and every ad updates.</p>`;
    } else {
      p.innerHTML = `<div class="as-ph">${D.img ? `<img src="${D.img}" alt="">` : `<div class="as-ph0">${ic('image', 26)}<span>No photo yet</span></div>`}</div><div class="row wrap mt16" style="gap:8px"><button class="btn sm pri" id="ph-mk">${ic('package', 14)} From my mockups</button><button class="btn sm" id="ph-lib">${ic('image', 14)} From library</button><button class="btn sm" id="ph-up">${ic('upload', 14)} Upload</button>${D.img ? `<button class="btn sm ghost" id="ph-rm">Remove</button>` : ''}</div>
      ${D.img ? `<div class="frm mt16" id="as-tr"><label class="fld"><span>How the picture is shown</span><select class="inp" name="treat">${TREATS.map(([k2, l2]) => `<option value="${k2}" ${D.treat === k2 ? 'selected' : ''}>${l2}</option>`).join('')}</select></label></div>` : ''}${D.img ? `<div class="frm mt16" id="as-ph"><label class="fld"><span>Focus left to right</span><input type="range" min="0" max="1" step=".01" value="${D.fx}" name="fx"></label><label class="fld"><span>Focus top to bottom</span><input type="range" min="0" max="1" step=".01" value="${D.fy}" name="fy"></label><label class="fld"><span>Darken for readability</span><input type="range" min="0" max="1" step=".01" value="${D.overlay}" name="overlay"></label></div>` : ''}
      <p class="xs mut mt16">Best results: a clear, well-lit photo of a real person or your actual work, with space around the subject. Stock-looking photos lower trust.</p>`;
    }
  };
  panel(); draw();
  on(m.el, 'click', '[data-tab]', (e, t) => { tab = t.dataset.tab; panel(); });
  on(m.el, 'click', '[data-lay]', (e, t) => { D.layout = t.dataset.lay; if (['offer', 'stat'].includes(D.layout) && !D.badge) D.badge = D.layout === 'offer' ? 'FREE' : '3x'; panel(); redraw(); });
  on(m.el, 'input', '#as-f [name]', (e, t) => { D[t.name] = t.name === 'points' ? t.value.split('\n').map(x => x.trim()).filter(Boolean) : t.value; redraw(); });
  on(m.el, 'click', '[data-idea]', (e, t) => { D.headline = hooks(k)[+t.dataset.idea]; panel(); redraw(); });
  on(m.el, 'click', '[data-size]', (e, t) => { D.size = t.dataset.size; panel(); redraw(); });
  on(m.el, 'click', '[data-theme]', (e, t) => { D.theme = t.dataset.theme; panel(); redraw(); });
  on(m.el, 'change', '.as-p input[type=checkbox]', (e, t) => { D[t.name] = t.checked; panel(); redraw(); });
  on(m.el, 'input', '#as-ph [name]', (e, t) => { D[t.name] = +t.value; redraw(); });
  on(m.el, 'change', '#as-2x', (e, t) => { hi2x = t.checked; draw(); });
  on(m.el, 'click', '#ph-up', async () => { const f = await pickFile('image/*'); if (f) { D.img = await resizeImage(f, 1800, .9); panel(); redraw(); } });
  on(m.el, 'click', '[data-qs]', (e, t) => { const q = STYLES.find(x => x.id === t.dataset.qs); Object.assign(D, { layout: q.layout, theme: q.theme, treat: q.treat }); if (q.layout === 'price' && !D.badge) D.badge = '$97'; if (!['price', 'offer', 'stat'].includes(q.layout) && /^[$\d]/.test(D.badge || '') && D.badge.length < 6) D.badge = ''; panel(); redraw(); });
  on(m.el, 'change', '#as-tr [name=treat]', (e, t) => { D.treat = t.value; redraw(); });
  on(m.el, 'click', '#ph-mk', async () => { const r = await pickAsset({ kind: 'image', title: 'Choose a mockup', tag: 'mockup' }); if (r) { D.img = r.src; if (['bold', 'photo', 'split', 'native'].includes(D.layout)) { D.layout = 'product'; D.treat = 'float'; } panel(); redraw(); } });
  on(m.el, 'click', '#ph-lib', async () => { const r = await pickAsset({ kind: 'image', title: 'Choose a photo' }); if (r) { D.img = r.src; panel(); redraw(); } });
  on(m.el, 'click', '#ph-rm', () => { D.img = ''; panel(); redraw(); });
  return m;
}
