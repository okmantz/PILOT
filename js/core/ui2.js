import { $, $$, on, ic } from './dom.js';
import { esc, toast, modal, fld, inp, txa, sel } from './ui.js';
import { fmt } from './util.js';

/* Small shared building blocks for the v2 modules so every screen looks and behaves the same. */
export const money = n => (n < 0 ? '-' : '') + '$' + Math.abs(Math.round((+n || 0) * 100) / 100).toLocaleString(undefined, { minimumFractionDigits: Math.abs(n) % 1 ? 2 : 0, maximumFractionDigits: 2 });
export const dateIn = t => t ? new Date(t - new Date(t).getTimezoneOffset() * 6e4).toISOString().slice(0, 10) : '';
export const dateOut = v => v ? new Date(v + 'T12:00:00').getTime() : 0;
export const ago = t => { if (!t) return ''; const d = Date.now() - t, m = d / 6e4; return m < 1 ? 'just now' : m < 60 ? Math.round(m) + 'm ago' : m < 1440 ? Math.round(m / 60) + 'h ago' : Math.round(m / 1440) + 'd ago'; };
export const day = t => t ? new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '';

export const kpis = items => `<div class="kpi-row">${items.map(([l, v, sub, tone]) => `<div class="card kpi"><div class="l">${l}</div><div class="v" ${tone ? `style="color:var(--${tone})"` : ''}>${v}</div>${sub ? `<div class="xs mut">${sub}</div>` : ''}</div>`).join('')}</div>`;
export const tabs = (list, cur) => `<div class="tabs sc-tabs">${list.map(([id, l, i]) => `<button class="tab ${cur === id ? 'on' : ''}" data-tab="${id}">${i ? ic(i, 16) : ''}${l}</button>`).join('')}</div>`;
export const stepsBar = (steps, cur) => `<div class="stp-bar">${steps.map(([id, l], n) => `<span class="${id === cur ? 'on' : steps.findIndex(s => s[0] === cur) > n ? 'done' : ''}"><i>${steps.findIndex(s => s[0] === cur) > n ? '✓' : n + 1}</i>${l}</span>`).join('')}</div>`;
export const guide = (title, text, id = '') => `<div class="guide-b"><span class="ico-tile">${ic('bulb', 18)}</span><div><b>${title}</b><div class="sm mut">${text}</div></div></div>`;
export const statusPill = (s, map = {}) => { const [l, c] = map[s] || [s, '']; return `<span class="badge ${c}">${esc(l)}</span>`; };

/* Build a form from a short field list. t: text | number | select | area | date | check | color | email | url */
export function fieldHtml(f, v) {
  const val = v?.[f.k] ?? f.d ?? '';
  const t = f.t || 'text';
  const inner = t === 'area' ? txa(f.k, val, f.rows || 3, f.ph ? `placeholder="${esc(f.ph)}"` : '')
    : t === 'select' ? sel(f.k, f.o, val)
      : t === 'check' ? `<label class="row" style="gap:8px"><input type="checkbox" name="${f.k}" ${val ? 'checked' : ''}> <span class="sm">${f.ph || ''}</span></label>`
        : t === 'date' ? inp(f.k, dateIn(val), 'type="date"')
          : t === 'color' ? `<input class="inp" type="color" name="${f.k}" value="${esc(val || '#7c5cff')}" style="padding:2px;height:42px">`
            : inp(f.k, val, `type="${t === 'number' ? 'number" step="any' : t}"${f.ph ? ` placeholder="${esc(f.ph)}"` : ''}`);
  return fld(f.l, inner, f.hint || '');
}
export function readForm(root, fields) {
  const out = {};
  fields.forEach(f => { const el = $(`[name="${f.k}"]`, root); if (!el) return; const t = f.t || 'text'; out[f.k] = t === 'check' ? el.checked : t === 'number' ? (el.value === '' ? '' : +el.value) : t === 'date' ? dateOut(el.value) : el.value.trim(); });
  return out;
}
export function formModal({ title, fields, values = {}, onSave, save = 'Save', extra = '', del, size = '' }) {
  const rows = []; let i = 0; while (i < fields.length) { const f = fields[i], g = fields[i + 1]; if (f.half && g?.half) { rows.push(`<div class="frm c2">${fieldHtml(f, values)}${fieldHtml(g, values)}</div>`); i += 2; } else { rows.push(fieldHtml(f, values)); i++; } }
  const m = modal({
    title, size, body: `<div class="frm" id="fm-${Math.random().toString(36).slice(2, 6)}">${rows.join('')}${extra}</div>`,
    actions: [del ? { label: 'Delete', cls: 'ghost danger', onClick: async c => { await del(c); } } : null, { label: save, cls: 'pri', onClick: async c => { const d = readForm(c.body, fields); const miss = fields.find(f => f.req && !String(d[f.k] ?? '').trim()); if (miss) { toast(`${miss.l} is required`, 'err'); return false; } const r = await onSave(d, c); return r; } }].filter(Boolean),
  });
  return m;
}
/* A simple table with row click */
export const table = (cols, rows, { empty: e = 'Nothing here yet.', rowAttr = '' } = {}) => rows.length ? `<div class="sc-tbl"><table class="tbl"><thead><tr>${cols.map(c => `<th ${c.r ? 'style="text-align:right"' : ''}>${c.h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr ${rowAttr && r._id ? `${rowAttr}="${r._id}" style="cursor:pointer"` : ''}>${cols.map(c => `<td ${c.r ? 'style="text-align:right"' : ''}>${typeof c.v === 'function' ? c.v(r) : esc(r[c.v] ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : `<p class="mut sm" style="padding:16px 0">${e}</p>`;
export { on, $, $$, ic, esc, toast, modal, fmt };
