# PILOT — the business launch system

A complete CRM + funnel builder + ad studio + guided launch roadmap that runs **entirely in the browser** and deploys on **GitHub Pages**. No server, no database, no build step. All data is stored locally (IndexedDB) in each user's browser.

Built for turning an idea (e.g. a trading-education business) into a working revenue machine: *offer → pages → funnel → ads → leads → follow-up → calls → sales → optimise.*

## Deploy (2 minutes)
1. Upload everything in this folder to the root of your repo (`okmantz/CRM`, or rename it to `pilot`).
2. **Settings → Pages → Build and deployment → Deploy from a branch → `main` / root → Save.**
3. Open `https://<you>.github.io/<repo>/`, create an account, and follow the **Launch Roadmap**.

Run locally: `python3 -m http.server 8000` then open http://localhost:8000 (the service worker and ES modules need http, not `file://`).

## What's inside
| Area | What you get |
|---|---|
| **Guided path** | Onboarding that generates a full *Launch Kit*; 9-phase / 35-step Roadmap that auto-detects progress; always-on **Coach** (offline playbooks, optional AI); 24 playbook articles |
| **Brand & Offers** | Brand kit, offer builder with scoring (dream outcome / likelihood / time / effort), guarantee + value stack |
| **Websites & Funnels** | Drag-and-drop block builder (24 blocks, inline editing, undo/redo, device preview, themes), 9 page templates, 5 funnel templates, A/B-ready copy, one-click GitHub publish, HTML / ZIP export |
| **Forms** | Scored qualification forms, field logic, templates, webhook + lead endpoint |
| **VSL Studio** | Proven script structure, word count / runtime, teleprompter, in-browser recorder, VSL page generator |
| **Ad Studio** | Creative editor with live Facebook / Instagram / Stories / Google previews, **policy linter**, canvas image maker, campaign tracker with daily stats, CPL / CPC / CTR / CPM / ROAS / CPA, automatic diagnosis, UTM builder, pixel setup |
| **Research** | One-click Meta Ad Library, TikTok Creative Center, Google Transparency, YouTube, Trends searches; optional Meta Ad Library API pull; swipe file; competitor teardowns; personas; keyword & angle bank |
| **CRM** | Contacts (CSV import/export, tags, scoring, timeline), Kanban pipeline, tasks, calendar with show/no-show tracking |
| **Selling** | **Today** queue (speed-to-lead + due follow-ups), **Power dialer** with script and one-tap outcomes, email & SMS broadcasts, multi-step sequences, cold-outreach prospecting, automations |
| **Grow** | Analytics (funnel, sources, ROI, page stats), Goal Planner (reverse-engineers leads, calls and ad budget from your revenue goal) |
| **Platform** | Local accounts (PBKDF2), dark/light, mobile-first layout, ⌘K command palette, PWA/offline, full backup & restore |

## Honest limits (it's a static app)
There is no backend, so some things are done differently from GoHighLevel-style SaaS:
- **Sending email/SMS** — opens your own email/messages app with each message ready (queue + one tap), or auto-sends email through your free **EmailJS** account. Real bulk SMS/dialing needs a provider (Twilio, etc.) via the **webhook** (Zapier/Make). Calls use your phone's dialer (`tel:`).
- **Leads from published pages** — pages are static, so forms post to a free **Google Apps Script** web app (script included in *Settings → Integrations → Get the script*) which writes to a Google Sheet. **Sync leads** pulls them into the CRM. Leads from the in-app preview are captured instantly.
- **Automations** run while the app is open (and on synced leads). For 24/7 automation, use the webhook action with Zapier/Make/n8n.
- **Facebook Ad Library** — deep links open the official library searches. The public API only returns non-political ads for the EU/UK, so API pulls are optional and region-limited.
- **Data lives in the browser.** Use *Settings → Data & backup* regularly. Clearing site data erases it.
- **API keys** (GitHub token, AI key) are stored locally and readable by scripts on the page. Use fine-grained tokens limited to one repo and low-limit AI keys.
- Ad copy linter and benchmarks are rules of thumb, not guarantees of approval or results. Finance/trading advertising is regulated — include real risk disclosures.

## Publishing your pages
*Settings → Integrations → GitHub publishing:* paste a fine-grained token (Contents: read/write on one repo), owner, repo, branch, folder. Then **Publish** in the builder pushes `sites/<page>/index.html`. Or export HTML / a funnel ZIP and upload anywhere (Netlify, Cloudflare Pages…).

## Structure
```
index.html  manifest.webmanifest  sw.js
css/        app.css (design system) · modules.css
js/core/    store (IndexedDB, auth) · ui · dom · charts · ai · zip · util
js/engine/  blocks · render · crm · metrics
js/data/    niches · page & funnel templates · launch kit · roadmap · playbooks · demo
js/modules/ one file per screen
```
Vanilla ES modules — no framework, no bundler. Edit a file, refresh.

## What's new
- **Command centers** — keep a separate business (trading, fitness…) in each; switch from the sidebar. AI, GitHub, email and account settings are shared.
- **Connected accounts** — link Facebook, Instagram, TikTok, YouTube, Reddit, X, LinkedIn, Pinterest and Google Ads. The Ad Studio **Launch** button opens the right Ads Manager with your copy ready, shares to X / LinkedIn / Reddit / Pinterest, and can publish straight to a Facebook Page with a Page token.
- **Ollama** — run AI locally and free. Settings → Integrations → AI assistant → Ollama. Start Ollama with `OLLAMA_ORIGINS=*` so the browser may call it.
- **Email, text & calls** — choose Gmail (default), Outlook, Yahoo, Proton or your device's mail app; designed HTML email templates; texts via Messages / WhatsApp / Google Messages; an in-app dial pad with your own number and optional call-bridge webhook.
- **Eden Studio** — one click from the sidebar (Content) to https://okmantz.github.io/EDEN-VIDEO/.
- **Launch setup** (Settings → Launch setup) — business details, social links, booking link, sender, phone, disclaimer and an optional custom domain, with a readiness meter. Mirrored in the roadmap.
- **Roadmap v2** — 14 phases and 67 ordered steps from setup to go-live, including filming your VSL, email, text, website and funnel steps. Existing progress is preserved.
- **Premium email templates** — 26 ready-written emails filled in for your business in seven premium layouts that work in Gmail, Outlook and Apple Mail (Messages → Templates).
- **Offer ladder** — freebie, entry, core and upsell lanes with ladder math.
- **Content Library** — upload images and videos, tag them, optionally host them on your site, and use them in ads, pages and emails.
- **Ad Image Studio** — 11 layouts, 6 sizes, auto-fit type, safe zones, a conversion checklist, variants and one-click export of every size.
- **Audience & persona presets** — by business type, plus saved ad audiences and a preset picker in campaigns.
- **SEO studio** (Research → Angles & keywords) — keyword explorer, briefs, on-page checker, site audit, competitor X-ray, schema and sitemap, paid-search helpers and a content plan.
- **Calendar** — month, week and agenda views with a time grid.
- **Playbooks** — a readable article view with callouts, steps and next-step buttons.
- **Emblem avatars** — 20 premium emblems.

## License
Proprietary. Copyright (c) 2026 okmantz. All rights reserved. See [LICENSE](LICENSE). Unauthorized use, copying or access is not permitted.
