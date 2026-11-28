import { db } from './store.js';

export const aiReady = () => !!db().settings.ai.key;

/* Optional "bring your own key" AI. Calls go straight from the browser to the provider you configure; nothing passes through any FORGE server. */
export async function ai(messages, { system = '', max = 900 } = {}) {
  const c = db().settings.ai; if (!c.key) throw new Error('Add an AI key in Settings → Integrations to enable AI.');
  if (typeof messages === 'string') messages = [{ role: 'user', content: messages }];
  if (c.provider === 'anthropic') {
    const r = await fetch((c.base || 'https://api.anthropic.com') + '/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': c.key, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify({ model: c.model || 'claude-sonnet-5-5', max_tokens: max, system, messages }),
    });
    const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || 'AI request failed (' + r.status + ')');
    return (j.content || []).map(b => b.text || '').join('').trim();
  }
  const r = await fetch((c.base || 'https://api.openai.com/v1') + '/chat/completions', {
    method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + c.key },
    body: JSON.stringify({ model: c.model || 'gpt-4o-mini', max_tokens: max, messages: [...(system ? [{ role: 'system', content: system }] : []), ...messages] }),
  });
  const j = await r.json(); if (!r.ok) throw new Error(j.error?.message || 'AI request failed (' + r.status + ')');
  return (j.choices?.[0]?.message?.content || '').trim();
}

export function bizContext() {
  const s = db(), p = s.profile, b = s.brand, o = s.offers[0];
  return `Business: ${b.name || '(unnamed)'} — ${b.tagline || ''}\nIdea: ${p.idea || 'n/a'}\nAudience: ${p.audience || 'n/a'}\nOutcome promised: ${p.outcome || 'n/a'}\nPrice: $${p.price}\nMonthly revenue goal: $${p.goal}\nTone: ${b.tone}\nOffer: ${o ? o.name + ' — ' + (o.promise || '') : 'none yet'}\nContacts: ${s.contacts.length}, Pages: ${s.pages.length}, Funnels: ${s.funnels.length}, Ads: ${s.creatives.length}`;
}
export const COPY_SYS = () => `You are a direct-response copywriter and marketing strategist helping build a real business. Write clear, specific, benefit-led copy with no hype clichés, no invented statistics, and no guaranteed-income claims. Business context:\n${bizContext()}\nReturn only the requested text.`;
