import { $, $$, html, on, ic } from '../core/dom.js';
import { db, mutate, blobs } from '../core/store.js';
import { pageHead, esc, toast, modal, empty, confirmBox, promptBox, fld, inp, sel, sortable, reorder, badge, help } from '../core/ui.js';
import { uid, fmt, wordCount, download, copy } from '../core/util.js';
import { kitVars, vslSections, createPage } from '../data/kit.js';
import { ai, aiReady, COPY_SYS } from '../core/ai.js';

const P = (title, hint, text = '') => ({ id: uid('vs'), title, hint, text });
const TPL = {
  vsl: { name: 'Video sales letter (5–12 min)', mk: k => vslSections(k) },
  short: { name: 'Short-form video / Reel (30–60s)', mk: k => [P('Hook (0–3s)', 'Stop the scroll with the pain, a bold claim or a question', k.hook), P('Value (3–35s)', '1–3 specific, useful points', `1. ${k.desires[0]}\n2. ${k.desires[1]}\n3. ${k.desires[2]}`), P('Proof (35–45s)', 'One specific result or story', '[One quick example with a number or timeframe]'), P('CTA (45–55s)', 'One clear next step', `Follow for more, or tap the link to ${k.cta.toLowerCase()}.`)] },
  ugc: { name: 'UGC / ad script (30s)', mk: k => [P('Problem hook', 'Relatable pain in the first 2 seconds', `I was so tired of ${k.pains[0]}…`), P('Discovery', 'How you found the solution', `Then I found ${k.biz}, and…`), P('Result', 'Specific outcome', '[What changed, in numbers/time]'), P('CTA', 'Where to click', `If you want ${k.desires[0]}, tap below.`)] },
  webinar: { name: 'Webinar / training outline (45 min)', mk: k => [P('Welcome & promise (0–3 min)', 'Set expectations, say what they’ll learn', `Today you’ll learn how ${k.aud} can ${k.out}.`), P('Your story (3–10 min)', 'Why you, origin and credibility', '[Your story]'), P('Teach: 3 secrets (10–35 min)', 'Each secret breaks one belief and gives one action', `1. [Secret one]\n2. [Secret two]\n3. [Secret three]`), P('Transition to offer (35–40 min)', 'Show the gap and the bridge', `The fastest way to apply this is ${k.offer}.`), P('Offer & stack (40–50 min)', 'What’s included, price, bonuses, guarantee', k.guarantee), P('Q&A + CTA', 'Handle objections, repeat the CTA', `Click below to ${k.cta.toLowerCase()}.`)] },
  blank: { name: 'Blank script', mk: () => [P('Section 1', 'What this section should do', '')] },
};
export default function vsl(root, { parts, query, go }) {
  let cur = null;
  const mins = v => { const w = v.sections.reduce((t, s) => t + wordCount(s.text), 0); return { w, t: w / 150 }; };
  const list = () => {
    cur = null; const s = db();
    root.innerHTML = pageHead('VSL Studio', 'Write high-converting video scripts, read them on the teleprompter and record right in your browser.', `<button class="btn pri" id="new">${ic('plus', 16)} New script</button>`) + (s.vsls.length ? `<div class="grid gauto">${s.vsls.map(v => { const m = mins(v); return `<a class="card pad hov" href="#/vsl/${v.id}"><div class="row jb"><b style="font-size:16px">${esc(v.name)}</b>${ic('chevR', 18, 'mut')}</div><div class="row wrap gap6 mt8">${badge(v.sections.length + ' sections')}${badge(m.w + ' words')}${badge('~' + fmt.dur(m.t * 60), 'pri')}${v.videoUrl ? badge('Video linked', 'ok') : ''}</div></a>`; }).join('')}</div>` : empty('video', 'No scripts yet', 'Start from a proven structure — your business details are filled in automatically.', `<button class="btn pri" id="new2">Write my first script</button>`));
  };
  const picker = () => { const m = modal({ title: 'New script', body: `<div class="col">${Object.entries(TPL).map(([k, t]) => `<button class="card pad hov" data-k="${k}" style="text-align:left"><b>${t.name}</b></button>`).join('')}</div>` }); on(m.el, 'click', '[data-k]', (e, t) => { const T = TPL[t.dataset.k], v = { id: uid('vs'), name: T.name.replace(/ \(.*/, '') + ' — ' + (db().brand.name || 'script'), type: t.dataset.k, sections: T.mk(kitVars()), videoUrl: '', created: Date.now() }; mutate(s => s.vsls.unshift(v)); m.close(); go('/vsl/' + v.id); }); };
  const full = v => v.sections.map(s => s.text).join('\n\n');
  const edit = id => {
    const v = db().vsls.find(x => x.id === id); if (!v) return list(); cur = id; const m = mins(v);
    root.innerHTML = pageHead(`<span class="mut" style="cursor:pointer" id="bk">Scripts /</span> <input class="inp" id="nm" value="${esc(v.name)}" style="display:inline-block;width:min(480px,60vw);font-size:20px;font-weight:700;margin-left:6px">`, '', `<button class="btn" id="tp">${ic('play', 16)} Teleprompter</button><button class="btn" id="rec">${ic('mic', 16)} Record</button><button class="btn pri" id="mkpage">${ic('globe', 16)} Make VSL page</button>`) + `
    <div class="grid g4 mb16"><div class="card kpi"><div class="l">Words</div><div class="v" id="wc">${m.w}</div></div><div class="card kpi"><div class="l">Runtime (150 wpm)</div><div class="v" id="rt">${fmt.dur(m.t * 60)}</div></div><div class="card kpi" style="grid-column:span 2"><div class="l">Hosted video URL</div><input class="inp mt8" id="vurl" placeholder="Paste YouTube / Vimeo / Loom / Wistia link after uploading" value="${esc(v.videoUrl)}"></div></div>
    <div id="secs" class="col" style="gap:14px">${v.sections.map(s => `<div class="card pad" data-id="${s.id}"><div class="row mb8"><span class="grip" data-grip>${ic('grip', 16)}</span><input class="inp" data-k="title" value="${esc(s.title)}" style="font-weight:650"><button class="icb" data-ai="${s.id}" title="Improve with AI">${ic('sparkles', 16)}</button><button class="icb" data-rm="${s.id}">${ic('trash', 16)}</button></div><div class="xs mut mb8">${esc(s.hint || '')}</div><textarea class="inp" rows="${Math.max(4, Math.min(12, s.text.split('\n').length + 2))}" data-k="text">${esc(s.text)}</textarea><div class="xs mut2 mt8">${wordCount(s.text)} words</div></div>`).join('')}</div>
    <div class="row mt16 wrap"><button class="btn" id="addsec">${ic('plus', 16)} Add section</button><button class="btn" id="cpall">${ic('copy', 16)} Copy full script</button><button class="btn" id="dl">${ic('download', 16)} Download .txt</button><button class="btn danger" id="del">${ic('trash', 16)} Delete script</button></div>
    <div class="card pad mt24"><div class="row jb mb16"><h3>Recordings</h3><span class="xs mut">Stored privately in this browser. Upload the file to YouTube/Vimeo/Loom to get a link for your page.</span></div><div id="recs"></div></div>`;
    $('#bk').onclick = () => go('/vsl');
    sortable($('#secs', root), { item: '.card', handle: '[data-grip]', onSort: ids => mutate(s => { const x = s.vsls.find(q => q.id === id); x.sections = reorder(x.sections, ids); }) });
    loadRecs(id);
  };
  const loadRecs = async id => { const v = db().vsls.find(x => x.id === id), box = $('#recs', root); if (!box) return; const rs = v.recordings || []; if (!rs.length) { box.innerHTML = '<p class="mut sm">No recordings yet. Hit Record to capture your video with the script on screen.</p>'; return; } box.innerHTML = '<div class="list">' + rs.map(r => `<div class="li"><span class="step-n">${ic('video', 14)}</span><div style="flex:1"><b>${esc(r.name)}</b><div class="xs mut">${fmt.date(r.at)} · ${fmt.dur(r.dur)}</div></div><button class="btn sm" data-play="${r.id}">Play</button><button class="btn sm" data-dlr="${r.id}">${ic('download', 14)}</button><button class="icb" data-rmr="${r.id}">${ic('trash', 14)}</button></div>`).join('') + '</div>'; };
  const upd = () => { const v = db().vsls.find(x => x.id === cur), m = mins(v); $('#wc', root).textContent = m.w; $('#rt', root).textContent = fmt.dur(m.t * 60); };
  on(root, 'input', '#secs [data-k]', (e, t) => { const sid = t.closest('[data-id]').dataset.id; mutate(s => { s.vsls.find(x => x.id === cur).sections.find(q => q.id === sid)[t.dataset.k] = t.value; }); if (t.dataset.k === 'text') { t.nextElementSibling.textContent = wordCount(t.value) + ' words'; upd(); } });
  on(root, 'input', '#nm', (e, t) => mutate(s => { s.vsls.find(x => x.id === cur).name = t.value; })); on(root, 'input', '#vurl', (e, t) => mutate(s => { s.vsls.find(x => x.id === cur).videoUrl = t.value.trim(); }));
  on(root, 'click', '[data-rm]', async (e, t) => { mutate(s => { const x = s.vsls.find(q => q.id === cur); x.sections = x.sections.filter(q => q.id !== t.dataset.rm); }); edit(cur); });
  on(root, 'click', '#addsec', () => { mutate(s => s.vsls.find(x => x.id === cur).sections.push(P('New section', '', ''))); edit(cur); });
  on(root, 'click', '#cpall', () => { copy(full(db().vsls.find(x => x.id === cur))); toast('Script copied'); });
  on(root, 'click', '#dl', () => { const v = db().vsls.find(x => x.id === cur); download(v.name.replace(/\W+/g, '-') + '.txt', v.sections.map(s => `## ${s.title}\n${s.text}`).join('\n\n')); });
  on(root, 'click', '#del', async () => { if (await confirmBox('Delete this script and its recordings?', { yes: 'Delete' })) { const v = db().vsls.find(x => x.id === cur); (v.recordings || []).forEach(r => blobs.del(r.id).catch(() => { })); mutate(s => { s.vsls = s.vsls.filter(x => x.id !== cur); }); go('/vsl'); } });
  on(root, 'click', '[data-ai]', async (e, t) => { if (!aiReady()) return toast('Add an AI key in Settings → Integrations to use AI polish', 'info'); const sid = t.dataset.ai, v = db().vsls.find(x => x.id === cur), s = v.sections.find(q => q.id === sid); t.disabled = true; try { const r = await ai(`Improve this "${s.title}" section of a video script. Keep it conversational, specific and spoken-word. Keep any [BRACKETED] placeholders.\n\n${s.text}`, { system: COPY_SYS(), max: 700 }); mutate(() => { s.text = r; }); edit(cur); } catch (x) { toast(x.message, 'err'); t.disabled = false; } });
  on(root, 'click', '#mkpage', () => { const v = db().vsls.find(x => x.id === cur), p = createPage('vsl', v.name.replace(/ — .*/, '') + ' — VSL page'); mutate(() => { const b = p.blocks.find(x => x.type === 'vsl'); if (b) b.p.video = v.videoUrl; }); toast('VSL page created'); go('/sites/' + p.id); });
  on(root, 'click', '#tp', () => teleprompter(db().vsls.find(x => x.id === cur), false)); on(root, 'click', '#rec', () => teleprompter(db().vsls.find(x => x.id === cur), true));
  on(root, 'click', '[data-play]', async (e, t) => { const b = await blobs.get(t.dataset.play); if (!b) return toast('Recording not found', 'err'); const url = URL.createObjectURL(b); modal({ title: 'Recording', size: 'lg', body: `<video src="${url}" controls autoplay style="width:100%;border-radius:12px;background:#000"></video>`, onClose: () => URL.revokeObjectURL(url) }); });
  on(root, 'click', '[data-dlr]', async (e, t) => { const b = await blobs.get(t.dataset.dlr), r = db().vsls.find(x => x.id === cur).recordings.find(x => x.id === t.dataset.dlr); if (b) download((r.name || 'recording') + '.webm', b); });
  on(root, 'click', '[data-rmr]', async (e, t) => { await blobs.del(t.dataset.rmr).catch(() => { }); mutate(s => { const v = s.vsls.find(x => x.id === cur); v.recordings = v.recordings.filter(r => r.id !== t.dataset.rmr); }); loadRecs(cur); });
  on(root, 'click', '#new,#new2', picker);

  /* ---------- teleprompter + recorder ---------- */
  function teleprompter(v, record) {
    const text = full(v).replace(/\[[^\]]*\]/g, m => m), ov = html(`<div style="position:fixed;inset:0;z-index:120;background:#000;color:#fff;display:flex;flex-direction:column"><video id="cam" muted playsinline style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.28;transform:scaleX(-1)"></video>
    <div style="position:relative;display:flex;gap:10px;align-items:center;padding:10px 14px;background:rgba(0,0,0,.6);flex-wrap:wrap"><button class="btn sm" id="tpx">${ic('x', 15)} Exit</button><button class="btn sm pri" id="tpp">${ic('play', 15)} Start</button><label class="row sm">Speed <input type="range" id="tps" min="10" max="140" value="45" style="width:110px"></label><label class="row sm">Size <input type="range" id="tpz" min="26" max="90" value="46" style="width:100px"></label><label class="row sm"><input type="checkbox" id="tpm"> Mirror</label><span class="sp"></span>${record ? `<span id="rinfo" class="badge">Camera off</span><button class="btn sm danger" id="rbtn">${ic('mic', 15)} Record</button>` : ''}</div>
    <div id="tpv" style="position:relative;flex:1;overflow:hidden;display:flex;justify-content:center"><div id="tpt" style="max-width:900px;padding:42vh 24px 60vh;font-weight:650;line-height:1.35;text-align:center;white-space:pre-wrap;text-shadow:0 2px 12px #000;font-size:46px;will-change:transform"></div><div style="position:absolute;left:0;right:0;top:42%;height:2px;background:rgba(124,92,255,.7)"></div></div></div>`);
    document.body.appendChild(ov); $('#tpt', ov).textContent = text;
    let y = 0, run = false, raf, last = 0, stream, mr, chunks = [], t0 = 0, tmr;
    const box = $('#tpv', ov), tt = $('#tpt', ov), tick = ts => { if (run) { y += (ts - last) / 1000 * +$('#tps', ov).value; box.scrollTop = y; if (box.scrollTop + box.clientHeight >= box.scrollHeight - 2) run = false; } last = ts; raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    $('#tpz', ov).oninput = e => tt.style.fontSize = e.target.value + 'px'; $('#tpm', ov).onchange = e => tt.style.transform = e.target.checked ? 'scaleX(-1)' : '';
    box.addEventListener('wheel', () => { y = box.scrollTop; }); box.addEventListener('touchmove', () => { y = box.scrollTop; });
    const begin = async () => { for (let i = 3; i > 0; i--) { $('#tpp', ov).textContent = i; await new Promise(r => setTimeout(r, 800)); } run = true; $('#tpp', ov).innerHTML = ic('pause', 15) + ' Pause'; };
    $('#tpp', ov).onclick = () => { if (run) { run = false; $('#tpp', ov).innerHTML = ic('play', 15) + ' Resume'; } else begin(); };
    const stopAll = () => { cancelAnimationFrame(raf); clearInterval(tmr); stream?.getTracks().forEach(t => t.stop()); ov.remove(); };
    $('#tpx', ov).onclick = () => { if (mr && mr.state === 'recording') { mr.onstop = null; mr.stop(); } stopAll(); };
    if (record) {
      navigator.mediaDevices?.getUserMedia({ video: { facingMode: 'user', width: 1280, height: 720 }, audio: true }).then(s => { stream = s; $('#cam', ov).srcObject = s; $('#cam', ov).play(); $('#rinfo', ov).textContent = 'Camera ready'; }).catch(() => { $('#rinfo', ov).textContent = 'Camera blocked — allow access'; });
      $('#rbtn', ov).onclick = async () => {
        if (!stream) return toast('Allow camera & mic access first', 'err');
        if (mr && mr.state === 'recording') { mr.stop(); return; }
        const type = ['video/webm;codecs=vp9,opus', 'video/webm', 'video/mp4'].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)); if (!type) return toast('Recording isn’t supported in this browser', 'err');
        chunks = []; mr = new MediaRecorder(stream, { mimeType: type }); mr.ondataavailable = e => e.data.size && chunks.push(e.data);
        mr.onstop = async () => { const blob = new Blob(chunks, { type: 'video/webm' }), rid = uid('rec'), dur = (Date.now() - t0) / 1000; try { await blobs.put(rid, blob); mutate(s => { const x = s.vsls.find(q => q.id === v.id); (x.recordings = x.recordings || []).push({ id: rid, name: 'Take ' + ((x.recordings || []).length + 1), at: Date.now(), dur }); }); toast('Recording saved'); } catch { download('recording.webm', blob); } stopAll(); if (cur === v.id) edit(v.id); };
        await begin(); t0 = Date.now(); mr.start(1000); $('#rbtn', ov).innerHTML = ic('stop', 15) + ' Stop & save'; tmr = setInterval(() => { $('#rinfo', ov).textContent = '● REC ' + fmt.dur((Date.now() - t0) / 1000); }, 500);
      };
    }
  }
  if (parts[0]) edit(parts[0]); else list();
  if (query.new) picker();
}
