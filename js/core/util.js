export const uid = (p = '') => p + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
export const num = v => { const n = parseFloat(String(v ?? '').replace(/[^0-9.\-]/g, '')); return isFinite(n) ? n : 0; };
export const div = (a, b) => (b ? a / b : 0);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const sum = (a, f = x => x) => a.reduce((t, x) => t + (+f(x) || 0), 0);
export const slug = s => String(s || 'page').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'page';
export const initials = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase() || '?';
export const DAY = 864e5;
export const startOfDay = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const fmt = {
  money: (n, c = 0) => (n < 0 ? '-' : '') + '$' + Math.abs(+n || 0).toLocaleString('en-US', { minimumFractionDigits: c, maximumFractionDigits: c }),
  num: n => (+n || 0).toLocaleString('en-US', { maximumFractionDigits: 1 }),
  pct: (n, d = 1) => (isFinite(n) ? n : 0).toFixed(d) + '%',
  date: t => t ? new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—',
  short: t => t ? new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—',
  time: t => t ? new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '',
  ago(t) {
    if (!t) return '—'; const s = (Date.now() - t) / 1000;
    if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + 'm ago'; if (s < 86400) return Math.floor(s / 3600) + 'h ago';
    if (s < 86400 * 30) return Math.floor(s / 86400) + 'd ago'; return fmt.date(t);
  },
  dur: s => { s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); },
};
export const debounce = (fn, ms = 300) => { let t; const f = (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; f.now = (...a) => { clearTimeout(t); fn(...a); }; return f; };
export function download(name, content, type = 'text/plain') {
  const b = content instanceof Blob ? content : new Blob([content], { type });
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
export async function copy(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch { } t.remove(); return ok;
  }
}
export function parseCSV(text) {
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some(x => x !== '')) rows.push(row); row = []; }
    else cur += c;
  }
  row.push(cur); if (row.some(x => x !== '')) rows.push(row); return rows;
}
export const toCSV = rows => rows.map(r => r.map(v => { v = String(v ?? ''); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(',')).join('\n');
export const readFile = (file, as = 'dataURL') => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; as === 'text' ? r.readAsText(file) : r.readAsDataURL(file); });
export async function resizeImage(file, max = 900, q = .86) {
  const url = await readFile(file); if (file.type === 'image/svg+xml' || file.type === 'image/gif') return url;
  return new Promise(res => {
    const im = new Image(); im.onload = () => {
      const s = Math.min(1, max / Math.max(im.width, im.height)), c = document.createElement('canvas');
      c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      res(c.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', q));
    }; im.onerror = () => res(url); im.src = url;
  });
}
export const fill = (str, vars) => String(str ?? '').replace(/\{\{\s*([\w.]+)\s*\}\}/g, (m, k) => (vars[k] ?? m));
export function mdLite(t) {
  return esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n\n+/g, '</p><p>').replace(/\n/g, '<br>').replace(/^/, '<p>').replace(/$/, '</p>');
}
export const wordCount = t => (String(t || '').trim().match(/\S+/g) || []).length;
export const byId = (arr, id) => arr.find(x => x.id === id);
export const hex2rgb = h => { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
export const isDark = h => { try { const [r, g, b] = hex2rgb(h); return (r * 299 + g * 587 + b * 114) / 1000 < 140; } catch { return true; } };
export const shade = (h, amt) => { try { const [r, g, b] = hex2rgb(h).map(v => clamp(Math.round(v + amt * 255), 0, 255)); return '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join(''); } catch { return h; } };
export const parseQuery = q => Object.fromEntries(new URLSearchParams(q || ''));
