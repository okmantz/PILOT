import { db, coreOffer } from './store.js';
import { secret } from './vault.js';
import { hub, hubCap } from './hub.js';

/* Optional "bring your own model" AI. Calls go straight from the browser to the provider you configure
   (Anthropic, an OpenAI-compatible API, or Ollama running on your own computer). Nothing passes through any PILOT server. */
export const PROVIDERS = [['anthropic', 'Anthropic (Claude)'], ['hub', 'Through my PILOT Hub (key stays on your server)'], ['openai', 'OpenAI-compatible'], ['ollama', 'Ollama (local, free)']];
export const ollamaCfg = () => { const o = db().settings.ai.ollama || {}; return { base: (o.base || 'http://localhost:11434').replace(/\/+$/, ''), model: o.model || '' }; };
export const aiReady = () => { const c = db().settings.ai; return c.provider === 'ollama' ? !!ollamaCfg().model : c.provider === 'hub' ? hubCap('ai') : !!(c.hasKey || c.key); };
export const aiLabel = () => { const c = db().settings.ai; return c.provider === 'ollama' ? 'Ollama · ' + (ollamaCfg().model || 'no model chosen') : c.provider === 'openai' ? 'OpenAI-compatible' : 'Claude'; };

/* List the models installed in a local Ollama server (used by Settings → "Detect models"). */
export async function ollamaModels(base) {
  const b = (base || ollamaCfg().base).replace(/\/+$/, '');
  let r; try { r = await fetch(b + '/api/tags'); } catch { throw new Error('Could not reach Ollama at ' + b + '. Is it running? If it is, allow this site with OLLAMA_ORIGINS (see the setup steps in Settings).'); }
  if (!r.ok) throw new Error('Ollama answered with an error (' + r.status + ').');
  const j = await r.json(); return (j.models || []).map(m => m.name).sort();
}

export async function ai(messages, { system = '', max = 900 } = {}) {
  const c = db().settings.ai;
  if (typeof messages === 'string') messages = [{ role: 'user', content: messages }];
  if (c.provider === 'ollama') {
    const o = ollamaCfg(); if (!o.model) throw new Error('Choose an Ollama model in Settings → Integrations.');
    let r; try {
      r = await fetch(o.base + '/api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model: o.model, stream: false, options: { num_predict: max }, messages: [...(system ? [{ role: 'system', content: system }] : []), ...messages] }) });
    } catch { throw new Error('Could not reach Ollama at ' + o.base + '. Start it, and allow this site with OLLAMA_ORIGINS.'); }
    const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'Ollama request failed (' + r.status + ')');
    return String(j.message?.content || '').trim();
  }
  if (c.provider === 'hub') { const j = await hub.call('ai.complete', { system, messages, max }); return String(j.text || '').trim(); }
  const key = c.key || await secret('acct:ai.key'); if (!key) throw new Error('Add an AI key (or choose Ollama) in Settings → Integrations to enable AI.');
  if (c.provider === 'anthropic') {
    const r = await fetch((c.base || 'https://api.anthropic.com') + '/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify({ model: c.model || 'claude-sonnet-5-5', max_tokens: max, system, messages }),
    });
    const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || 'AI request failed (' + r.status + ')');
    return (j.content || []).map(b => b.text || '').join('').trim();
  }
  const r = await fetch((c.base || 'https://api.openai.com/v1') + '/chat/completions', {
    method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key },
    body: JSON.stringify({ model: c.model || 'gpt-4o-mini', max_tokens: max, messages: [...(system ? [{ role: 'system', content: system }] : []), ...messages] }),
  });
  const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || 'AI request failed (' + r.status + ')');
  return (j.choices?.[0]?.message?.content || '').trim();
}

/* Ask for JSON and parse it forgivingly (models love to wrap it in prose or code fences). */
export async function aiJSON(prompt, opts = {}) {
  const t = await ai(prompt, { max: 1800, ...opts }), m = t.match(/[\[{][\s\S]*[\]}]/);
  if (!m) throw new Error('The AI did not return structured data. Try again.');
  try { return JSON.parse(m[0]); } catch { throw new Error('The AI returned malformed data. Try again.'); }
}

export function bizContext() {
  const s = db(), p = s.profile, b = s.brand, o = coreOffer(s);
  return `Business: ${b.name || '(unnamed)'} — ${b.tagline || ''}\nIdea: ${p.idea || 'n/a'}\nAudience: ${p.audience || 'n/a'}\nOutcome promised: ${p.outcome || 'n/a'}\nPrice: $${p.price}\nMonthly revenue goal: $${p.goal}\nTone: ${b.tone}\nOffer: ${o ? o.name + ' — ' + (o.promise || '') : 'none yet'}\nContacts: ${s.contacts.length}, Pages: ${s.pages.length}, Funnels: ${s.funnels.length}, Ads: ${s.creatives.length}`;
}
export const COPY_SYS = () => `You are a direct-response copywriter and marketing strategist helping build a real business. Write clear, specific, benefit-led copy with no hype clichés, no invented statistics, and no guaranteed-income claims. Business context:\n${bizContext()}\nReturn only the requested text.`;
