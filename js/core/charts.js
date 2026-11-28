import { esc, fmt } from './util.js';
export const PAL = ['#7c5cff', '#22d3ee', '#22c55e', '#f59e0b', '#fb7185', '#38bdf8', '#a78bfa', '#facc15'];
const nice = max => { if (max <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(max))), n = max / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; };

/* line / area chart. series: [{name,color,data:[]}], labels: [] */
export function line(series, labels, { h = 220, f = fmt.num, area = true } = {}) {
  const W = 640, H = h, L = 40, R = 10, T = 12, B = 24, iw = W - L - R, ih = H - T - B;
  const max = nice(Math.max(1, ...series.flatMap(s => s.data))), n = Math.max(2, labels.length);
  const X = i => L + (i / (n - 1)) * iw, Y = v => T + ih - (v / max) * ih;
  let g = '';
  for (let i = 0; i <= 4; i++) { const v = max * i / 4, y = Y(v); g += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="var(--line)" stroke-dasharray="3 4"/><text x="${L - 6}" y="${y + 4}" text-anchor="end">${f(v)}</text>`; }
  const step = Math.ceil(n / 7); labels.forEach((l, i) => { if (i % step === 0 || i === n - 1) g += `<text x="${X(i)}" y="${H - 6}" text-anchor="middle">${esc(l)}</text>`; });
  series.forEach((s, k) => {
    const c = s.color || PAL[k % PAL.length], pts = s.data.map((v, i) => [X(i), Y(v)]); if (!pts.length) return;
    const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
    if (area) g += `<defs><linearGradient id="lg${k}${H}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".32"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs><path d="${d}L${pts[pts.length - 1][0]} ${T + ih}L${pts[0][0]} ${T + ih}Z" fill="url(#lg${k}${H})"/>`;
    g += `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>`;
    if (pts.length < 40) pts.forEach(p => g += `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="var(--card)" stroke="${c}" stroke-width="2"/>`);
  });
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" role="img">${g}</svg>`;
}
/* vertical bars. data: [{label,value,color}] */
export function bars(data, { h = 220, f = fmt.num } = {}) {
  const W = 640, H = h, L = 40, R = 10, T = 14, B = 26, iw = W - L - R, ih = H - T - B, max = nice(Math.max(1, ...data.map(d => d.value))), bw = iw / data.length;
  let g = ''; for (let i = 0; i <= 4; i++) { const v = max * i / 4, y = T + ih - v / max * ih; g += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="var(--line)" stroke-dasharray="3 4"/><text x="${L - 6}" y="${y + 4}" text-anchor="end">${f(v)}</text>`; }
  data.forEach((d, i) => { const bh = d.value / max * ih, x = L + i * bw + bw * .18, w = bw * .64; g += `<rect x="${x}" y="${T + ih - bh}" width="${w}" height="${bh}" rx="6" fill="${d.color || PAL[0]}"/><text x="${x + w / 2}" y="${H - 8}" text-anchor="middle">${esc(String(d.label).slice(0, 10))}</text>`; if (bh > 14) g += `<text x="${x + w / 2}" y="${T + ih - bh - 5}" text-anchor="middle" style="fill:var(--txt);font-weight:600">${f(d.value)}</text>`; });
  return `<svg viewBox="0 0 ${W} ${H}" width="100%">${g}</svg>`;
}
/* horizontal funnel: [{label,value}] */
export function funnel(steps, { color = PAL[0] } = {}) {
  const top = Math.max(1, steps[0]?.value || 1);
  return `<div class="col" style="gap:8px">${steps.map((s, i) => {
    const w = Math.max(4, s.value / top * 100), prev = i ? steps[i - 1].value : 0, cv = i && prev ? fmt.pct(s.value / prev * 100, 0) : '';
    return `<div><div class="row jb sm"><span>${esc(s.label)}</span><span class="mut"><b style="color:var(--txt)">${fmt.num(s.value)}</b>${cv ? ` · ${cv}` : ''}</span></div><div class="prog" style="height:12px;margin-top:4px"><i style="width:${w}%;background:${s.color || color};opacity:${1 - i * .1}"></i></div></div>`;
  }).join('')}</div>`;
}
export function donut(data, { size = 150, center = '' } = {}) {
  const tot = data.reduce((a, d) => a + d.value, 0) || 1, r = 52, c = 2 * Math.PI * r; let off = 0;
  const seg = data.map((d, i) => { const l = d.value / tot * c, s = `<circle r="${r}" cx="70" cy="70" fill="none" stroke="${d.color || PAL[i % 8]}" stroke-width="18" stroke-dasharray="${l} ${c - l}" stroke-dashoffset="${-off}" transform="rotate(-90 70 70)"/>`; off += l; return s; }).join('');
  return `<svg viewBox="0 0 140 140" width="${size}" height="${size}"><circle r="${r}" cx="70" cy="70" fill="none" stroke="var(--card2)" stroke-width="18"/>${seg}<text x="70" y="75" text-anchor="middle" style="fill:var(--txt);font-size:18px;font-weight:700">${center}</text></svg>`;
}
export function spark(data, color = PAL[0], w = 90, h = 28) {
  if (data.length < 2) return ''; const max = Math.max(...data), min = Math.min(...data), rg = max - min || 1;
  const d = data.map((v, i) => (i ? 'L' : 'M') + (i / (data.length - 1) * w).toFixed(1) + ' ' + (h - 3 - (v - min) / rg * (h - 6)).toFixed(1)).join('');
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round"/></svg>`;
}
export const legend = items => `<div class="legend">${items.map((l, i) => `<span><i style="background:${l.color || PAL[i % 8]}"></i>${esc(l.label)}${l.value != null ? ` <b style="color:var(--txt)">${l.value}</b>` : ''}</span>`).join('')}</div>`;
