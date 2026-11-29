/* The guided path: idea → paying customers, in the order a real launch happens.
   `check` auto-detects completion from real app data; steps without one are ticked manually.
   `how` = the exact sub-steps, `tip` = a pro tip, `opt` = optional (skippable without hurting the launch).
   Step ids are permanent: users' progress is stored against them. */
import { offerScore } from '../engine/metrics.js';
import { setupChecks } from '../modules/setup.js';
const n = (a, m = 1) => (a || []).length >= m;
const hasStats = s => s.campaigns.some(c => (c.entries || []).length);
const tier = (s, t) => (s.offers || []).some(o => o.tier === t);
const setupOk = id => s => !!setupChecks(s).find(x => x.id === id)?.ok;
const St = (id, title, why, route, cta, est, x = {}) => ({ id, title, why, route, cta, est, ...x });

export const ROADMAP = [
  {
    id: 'clarify', title: 'Clarify the business', icon: 'target', blurb: 'Know exactly who you help, with what, and why they would pay.', steps: [
      St('idea', 'Describe your idea, audience and promise', 'Every page, ad and email is built from this. Vague input makes vague marketing.', '/brand', 'Open Strategy', '10 min', { check: s => !!(s.profile.idea && s.profile.audience), how: ['Pick the business type that fits best.', 'Write one sentence: “I help [who] get [result] without [pain].”', 'Set your price. A rough number is fine and you can change it later.'], tip: 'Be narrow. “Busy dentists who want more implant patients” beats “small businesses”.' }),
      St('persona', 'Pick your ideal-customer profile', 'Pains, desires and objections are the raw material of copy that converts.', '/research/audience', 'Choose personas', '10 min', { check: s => n(s.personas), how: ['Open the persona presets for your business type.', 'Add the 1–2 that look most like your best buyer.', 'Edit the pains and desires into the words your customers really use.'] }),
      St('audience', 'Save your ad audiences', 'Ready-made targeting (interests, age, lookalikes) saves hours inside Ads Manager.', '/research/audience', 'Pick audiences', '5 min', { check: s => n(s.audiences), how: ['Open the audience presets for your business type.', 'Save 2–3 to test against each other.', 'They appear as one-click options when you plan a campaign.'] }),
      St('competitors', 'Study 3 competitors', 'You will find what the market already pays for and the gaps you can own.', '/research/competitors', 'Add competitors', '30 min', { check: s => n(s.competitors, 3), how: ['Paste 3 competitor website links.', 'Note their offer, price and promise.', 'Write down one thing none of them does.'] }),
      St('swipe', 'Save 5 winning ads to your swipe file', 'Ads that run for months are profitable. Model their angles, not their words.', '/research/ads', 'Open Ad Research', '30 min', { check: s => n(s.swipes, 5), how: ['Open the Meta Ad Library from Ad Research.', 'Search your niche and look for ads running 30+ days.', 'Save five, noting the hook and the angle.'] }),
      St('opp', 'Check your Opportunity Scorecard', 'See demand, competition, startup cost and profit potential for your idea, backed by evidence, before you spend money.', '/scorecard', 'Open Scorecard', '10 min', { opt: true, check: s => !!s.opportunity.done, how: ['Answer the short questions (skills, interests, budget).', 'Review the evidence behind each score. Estimates are labeled.', 'Use the suggestions to sharpen your idea.'], tip: 'A weak score is useful. It tells you what to change before you build.' }),
    ],
  },
  {
    id: 'brand', title: 'Build the brand', icon: 'palette', blurb: 'Look credible in the first 3 seconds.', steps: [
      St('brandname', 'Name, colors, font and logo', 'Consistent branding lifts trust and conversion on every asset you make.', '/brand', 'Open Brand Kit', '15 min', { check: s => !!(s.brand.name && s.brand.logo), how: ['Enter your business name.', 'Choose 1 main color and 1 font. Fewer is better.', 'Upload a logo, or generate a simple text logo.'] }),
      St('voice', 'Set your tone of voice and mission line', 'It keeps your copy consistent and is what you feed AI tools.', '/brand', 'Set voice', '5 min', { check: s => !!(s.brand.mission && s.brand.tagline) }),
    ],
  },
  {
    id: 'setup', title: 'Update your settings', icon: 'settings', blurb: 'Enter your links and details once. Emails, pages, ads and footers fill themselves in.', steps: [
      St('setup-biz', 'Add your business email, phone and address', 'These go in your email footers and website contact section. Marketing email law requires a real address.', '/settings/setup?focus=biz', 'Open Launch setup', '5 min', { check: setupOk('contact'), how: ['Open Settings → Launch setup.', 'Fill in business email, phone and address.', 'A PO box or registered-agent address is fine.'] }),
      St('setup-social', 'Add your social media links', 'Instagram, Facebook, TikTok, YouTube, X and LinkedIn appear in your site and email footers.', '/settings/setup?focus=social', 'Add social links', '5 min', { check: setupOk('social'), how: ['Paste the full profile link for each network you use.', 'Skip the ones you do not use, but add at least 2.', 'No profile yet? Create it now. Use your business name and logo.'], tip: 'Use the same name and photo everywhere so people recognise you.' }),
      St('booking', 'Connect your Calendly (booking) link', 'Qualified leads self-book instantly. This link feeds your booking page and every email and text.', '/settings/setup?focus=booking', 'Add booking link', '10 min', { check: s => !!s.settings.bookingUrl, how: ['Create a free Calendly account.', 'Make one 30-minute event called “Strategy Call”.', 'Add 2–3 screening questions and turn on reminders.', 'Paste the event link into Launch setup.'] }),
      St('setup-sender', 'Set your email sender name and signature', 'Every email you send uses them, so it looks like it comes from a person, not a tool.', '/settings/setup?focus=email', 'Set sender', '3 min', { check: setupOk('sender') }),
      St('setup-phone', 'Add your phone number for texts and calls', 'Used when you text or call leads from PILOT.', '/settings/setup?focus=phone', 'Add number', '2 min', { check: setupOk('phone') }),
      St('setup-disc', 'Review your compliance footer', 'The risk or income disclaimer shown on every page. Important for trading, finance, coaching and health.', '/settings/setup?focus=disc', 'Review', '5 min', { check: setupOk('disc') }),
      St('setup-git', 'Connect GitHub so you can publish', 'Publishing puts your pages on a real public link, free, in one click.', '/settings/integrations', 'Connect GitHub', '10 min', { check: setupOk('git'), how: ['Create a free GitHub account and a new public repository.', 'Turn on GitHub Pages in the repo settings.', 'Create a fine-grained token limited to that repo (Contents: read and write).', 'Paste the token, your username and the repo name into Integrations.'] }),
      St('setup-leads', 'Connect lead capture (so form leads reach your CRM)', 'Published pages are static. A free Google Apps Script collects each form submission for PILOT to pull in.', '/settings/integrations', 'Set up capture', '15 min', { check: s => !!s.settings.leadEndpoint, how: ['Follow the one-time Apps Script steps shown in Integrations.', 'Paste the web app URL and read key.', 'You will test it with a real submission later in Go live.'] }),
      St('domain', 'Connect your own domain', 'Pages live on yourbrand.com instead of a GitHub address. Totally optional. Skip it and everything still works.', '/settings/setup?focus=dom', 'Connect domain', '15 min', { opt: true, check: s => !!s.settings.domain?.name && s.settings.domain.ok === true, how: ['Buy a domain at any registrar if you do not have one.', 'Enter it in Launch setup and copy the DNS records shown.', 'Add them at your registrar, then click Check DNS.'], tip: 'Not ready? Skip it. You can connect a domain any time without redoing pages.' }),
    ],
  },
  {
    id: 'offer', title: 'Craft an irresistible offer', icon: 'dollar', blurb: 'The offer matters more than the funnel, the ads or the design.', steps: [
      St('offer1', 'Create your core (main) offer', 'A clear promise, price and stack. This is what you are really selling.', '/offers', 'Build offer', '20 min', { check: s => (s.offers || []).some(o => !o.tier || o.tier === 'core'), how: ['Name the result, not the features.', 'Set a price you can defend.', 'List what is included and why each part matters.'] }),
      St('offerscore', 'Score it 7+ with the Value Equation', 'High dream outcome and high likelihood, with low time and low effort, makes an easy sale.', '/offers', 'Improve score', '15 min', { check: s => s.offers.some(o => offerScore(o) >= 7) }),
      St('guarantee', 'Add a guarantee and a checkout link', 'Risk reversal and a way to pay. No link means no revenue.', '/offers', 'Add link', '10 min', { check: s => s.offers.some(o => o.guarantee && o.link) }),
      St('freebie', 'Create your freebie (lead magnet)', 'A free, useful asset trades for an email address. It fills your list before you ask for money.', '/offers?tier=freebie', 'Build freebie', '20 min', { check: s => tier(s, 'freebie'), how: ['Pick one specific quick win your buyer wants today.', 'Make it a checklist, short video, template or mini-guide.', 'Name it by the result: “The 5-Minute [Result] Checklist”.'], tip: 'The best freebie solves a small problem fast and points to your main offer as the next step.' }),
      St('entryoffer', 'Create your entry offer (low-ticket)', 'A small first purchase ($7–$97) turns a subscriber into a buyer and often pays for your ads.', '/offers?tier=entry', 'Build entry offer', '20 min', { check: s => tier(s, 'entry'), how: ['Package one small, finished piece of your method.', 'Price it low enough for an impulse yes.', 'Add a clear checkout link.'] }),
      St('upsell', 'Create your upsell or premium offer', 'Customers who buy once buy again. This lifts how much each customer is worth.', '/offers?tier=upsell', 'Build upsell', '20 min', { opt: true, check: s => tier(s, 'upsell'), how: ['Ask: what is the next problem after my main offer is solved?', 'Offer faster, done-for-you or higher-touch help.'] }),
      St('ladder', 'Review your full offer ladder', 'Freebie, entry, core, upsell. Each step should be an obvious next step from the last.', '/offers', 'Open ladder', '10 min', { check: s => tier(s, 'freebie') && tier(s, 'core') && (tier(s, 'entry') || tier(s, 'upsell')), how: ['Open the ladder view.', 'Check each offer’s price rises and its promise gets bigger.'] }),
    ],
  },
  {
    id: 'library', title: 'Gather your content', icon: 'image', blurb: 'Upload your photos, videos and logos once and use them everywhere.', steps: [
      St('lib-photos', 'Upload your headshot and 5+ photos', 'Real faces and real places beat stock photos on pages and ads.', '/library', 'Open library', '15 min', { check: s => (s.library || []).filter(a => a.kind === 'image').length >= 5, how: ['Gather a clear headshot, 2–3 working photos and your logo.', 'Drag them into the Content Library.', 'Tag the best ones “hero” so they are easy to find.'] }),
      St('lib-video', 'Add any existing videos (intro, b-roll, testimonials)', 'Short clips make ads, pages and emails feel alive.', '/library', 'Add videos', '10 min', { opt: true, check: s => (s.library || []).some(a => a.kind === 'video') }),
      St('lib-public', 'Host your images publicly (for email)', 'Email apps cannot show images stored only in your browser. This puts the ones you pick on your free GitHub site.', '/library', 'Host images', '5 min', { opt: true, check: s => (s.library || []).some(a => a.url), how: ['Select the images you will use in emails.', 'Click “Host on GitHub”. You get a public link for each.'] }),
    ],
  },
  {
    id: 'vsl', title: 'Make your video sales letter', icon: 'video', blurb: 'The video that pre-sells your offer. Script, film, edit, upload, then build the page.', steps: [
      St('vsl-script', 'Write your VSL script', 'A tested structure (hook, problem, story, solution, proof, offer, call to action) does the heavy lifting.', '/vsl', 'Open VSL Studio', '60 min', { check: s => n(s.vsls), how: ['Pick the VSL template in VSL Studio.', 'Fill each section. Your niche’s pains and promise are pre-filled.', 'Read it out loud and cut anything that sounds stiff.'], tip: 'Aim for 5–10 minutes. Shorter wins for cold traffic under $500.' }),
      St('vsl-gear', 'Set up your filming space', 'Good audio and light matter more than an expensive camera.', '/learn/vslfilm', 'Read the filming guide', '30 min', { how: ['Face a window for soft light, or use 2 cheap lamps.', 'Use a lavalier or USB mic. Bad audio loses viewers fast.', 'Record in a quiet room with a plain, tidy background.', 'Phone on a tripod, camera at eye level, landscape or vertical to match where you will run it.'] }),
      St('vsl-film', 'Film your VSL', 'Read from the teleprompter and record in sections so mistakes are easy to redo.', '/vsl', 'Open teleprompter', '90 min', { how: ['Open your script and tap Teleprompter.', 'Record one section at a time. Pause, then restart a line if you stumble.', 'Look at the lens, smile on the first line and slow down.'], tip: 'Record the hook 3 times. It decides whether anyone watches the rest.' }),
      St('vsl-edit', 'Edit it (cuts, captions, b-roll)', 'Tight cuts and captions raise watch time.', '/vsl', 'Edit with Eden Studio', '60 min', { how: ['Cut pauses and flubs.', 'Add captions. Most people watch with sound off.', 'Insert b-roll or screenshots on the key points.', 'Export as MP4.'] }),
      St('vsl-upload', 'Upload the video and copy its link', 'Host on YouTube (unlisted), Vimeo or Wistia, then paste the link into your VSL page.', '/library', 'Add video', '15 min', { how: ['Upload to YouTube as Unlisted (or Vimeo / Wistia).', 'Copy the share link.', 'Optional: also save the file in your Content Library.'] }),
      St('vsl1', 'Attach the video to your VSL', 'Your script and video live together, and your VSL page can embed it.', '/vsl', 'Attach video', '5 min', { check: s => n(s.vsls) && s.vsls.some(v => v.videoUrl) }),
      St('vsl-thumb', 'Make a thumbnail that gets the click', 'The first frame decides if people press play.', '/ads?tab=images', 'Make thumbnail', '15 min', { opt: true, how: ['Open the Image Maker and pick a thumbnail layout.', 'Use a close-up of your face and 4 words of text.'] }),
      St('vsl-page', 'Build the VSL page', 'Video on top, headline above it, a booking or buy button below.', '/funnels', 'Use the VSL funnel', '20 min', { check: s => s.pages.some(p => p.tpl === 'vsl'), how: ['Create a funnel from the “VSL to call” template.', 'Paste your video link into the video block.', 'Check the headline and button text.'] }),
    ],
  },
  {
    id: 'funnel', title: 'Build the website and funnel', icon: 'funnel', blurb: 'A path from stranger to booked call or customer.', steps: [
      St('form1', 'Create a lead-capture form', 'Forms turn visitors into contacts you can follow up with.', '/forms', 'Open Forms', '10 min', { check: s => n(s.forms) }),
      St('funnel1', 'Launch a funnel from a template', 'Pages designed to work together convert better than random pages.', '/funnels', 'Pick a funnel', '10 min', { check: s => n(s.funnels), how: ['Pick the funnel that matches how you sell (call, course, webinar, local).', 'PILOT fills every page with your offer and brand.'] }),
      St('edit', 'Customize every page with your brand and proof', 'Replace placeholders with your real story, testimonials and photos.', '/sites', 'Open Site Builder', '60 min', { how: ['Open each page and read it top to bottom.', 'Swap in photos from your Content Library.', 'Add your real results or testimonials.', 'Check it on a phone preview.'] }),
      St('thanks', 'Check the thank-you page', 'The page after sign-up should tell people exactly what happens next and ask for the booking.', '/funnels', 'Review', '10 min', { opt: true }),
      St('seo-page', 'Set each page’s SEO title and description', 'This is what Google and link previews show.', '/research/keywords?tool=audit', 'Run the page audit', '15 min', { opt: true, how: ['Open the SEO page audit.', 'Apply the suggested title and description for each page.'] }),
    ],
  },
  {
    id: 'email', title: 'Set up email, text and automation', icon: 'mail', blurb: 'Before traffic arrives, make sure every new lead is greeted and followed up.', steps: [
      St('emailkit', 'Add your premium email templates', 'Ready-to-send, branded emails filled out for your business: welcome, nurture, offer, booking reminders and more.', '/messages/templates', 'Open template gallery', '10 min', { check: s => (s.emailTemplates || []).length >= 6, how: ['Open Messages → Templates.', 'Preview them, then click “Add all to my templates”.', 'Edit any line that does not sound like you.'] }),
      St('email-test', 'Send yourself a test email', 'See exactly how it looks in Gmail or Outlook before a customer does.', '/messages/templates', 'Send test', '5 min', { how: ['Open a template and use “Copy for Gmail”.', 'Paste it into a new email to yourself.', 'Check it on your phone too.'] }),
      St('speed', 'Turn on speed-to-lead automation', 'Contacting a lead in 5 minutes makes you far more likely to reach them.', '/automations', 'Open Automations', '5 min', { check: s => s.automations.some(a => a.on) }),
      St('seq', 'Activate an email nurture sequence', 'Warm leads that are not ready today buy later if you stay in touch.', '/outreach/sequences', 'Open Sequences', '30 min', { check: s => s.sequences.some(q => q.steps.some(x => x.channel === 'email')) }),
      St('sms', 'Set up an SMS follow-up', 'Texts get read. Use them for reminders and speed-to-lead (with consent).', '/messages/sms', 'Open SMS', '15 min', { check: s => s.sequences.some(q => q.steps.some(x => x.channel === 'sms')) }),
      St('reminders', 'Set booking reminders (email + text)', 'Reminders cut no-shows. Send one the day before and one an hour before.', '/automations', 'Add reminders', '10 min', { opt: true }),
      St('welcome-chain', 'Turn on your welcome email chain', 'A built-for-you chain sends a welcome email right away, then follow-ups on day 1, day 3 and an offer on day 5. It works 24/7.', '/campaigns', 'Open Campaigns', '10 min', { check: s => (s.journeys || []).some(j => j.status === 'live'), how: ['Pick the Welcome chain. It is already written for your business.', 'Read the 4 emails and edit anything you like.', 'Press Go live and connect your Hub so emails send automatically.'], tip: 'No Hub yet? PILOT queues emails in Today so you can send them in two clicks.' }),
      St('booking-page', 'Set up your booking page', 'Let leads book a call in seconds and get reminders. Replaces Calendly or Zoom scheduling.', '/booking', 'Open Booking Pages', '15 min', { opt: true, check: s => !!s.booking.published || !!s.settings.bookingUrl, how: ['Add a meeting type, for example a 15-minute intro call.', 'Connect your calendar through the PILOT Hub.', 'Publish and copy your link.'] }),
    ],
  },
  {
    id: 'golive', title: 'Go live', icon: 'rocket', blurb: 'Publish, test every link, install tracking.', steps: [
      St('publish', 'Publish your funnel live', 'Nothing counts until real people can see it.', '/funnels', 'Publish', '15 min', { check: s => s.pages.some(p => p.published) }),
      St('pixels', 'Install your tracking pixels', 'Without a pixel, ad platforms cannot optimise and you cannot retarget.', '/settings/integrations', 'Add pixel IDs', '10 min', { check: s => !!(s.settings.pixels.meta || s.settings.pixels.ga4 || s.settings.pixels.tiktok) }),
      St('golive-test', 'Submit a test lead and watch it arrive', 'Proves the whole chain works: page, form, CRM, automation.', '/contacts', 'Check CRM', '10 min', { how: ['Open your live page in a private window.', 'Fill the form with a test name and your own email.', 'Confirm the contact shows in Contacts and the welcome email arrives.'] }),
      St('golive-phone', 'Test every button on your phone', 'Most visitors will see it on mobile.', '/funnels', 'Open pages', '10 min', { how: ['Tap through each page and button.', 'Make sure video plays, booking opens and nothing is cut off.'] }),
      St('cro', 'Run the Conversion Optimizer', 'Finds what stops visitors from acting (no proof, long forms, unfinished text) and fixes most of it in one click.', '/optimize', 'Open Optimizer', '10 min', { opt: true, how: ['Open the optimizer and review the lowest-scoring page.', 'Press Fix on each item, then fill in your real details.', 'Check the page on your phone.'] }),
    ],
  },
  {
    id: 'traffic', title: 'Get traffic', icon: 'megaphone', blurb: 'Put the offer in front of the right people on purpose.', steps: [
      St('creatives', 'Create 3+ ad creatives with different angles', 'Creative is the #1 lever on ad performance. Test angles, not tweaks.', '/ads', 'Open Ad Studio', '45 min', { check: s => n(s.creatives, 3), how: ['Make one image per angle: pain, result, proof.', 'Use the Image Maker’s conversion checklist until it passes.'] }),
      St('utm', 'Tag every ad link with UTMs', 'So every lead tells you which ad and campaign it came from.', '/ads/utm', 'UTM builder', '5 min'),
      St('campaign', 'Plan a campaign with a test budget', 'Decide budget, audience, objective and your kill and scale rules in advance.', '/ads/campaigns', 'Plan campaign', '20 min', { check: s => n(s.campaigns) }),
      St('launchads', 'Launch ads and log your first day of stats', 'Logging spend, clicks and leads lets PILOT diagnose problems for you.', '/ads/campaigns', 'Log stats', '15 min', { check: hasStats }),
      St('outreach', 'Start outbound: import 50 prospects', 'Outreach brings customers while ads are learning, with no waiting.', '/outreach', 'Start outreach', '45 min', { check: s => n(s.contacts, 50) }),
      St('seo-keywords', 'Find your keywords and plan content', 'Search traffic is free and compounds. Pick 10 keywords your buyers search.', '/research/keywords', 'Open SEO tool', '30 min', { opt: true, check: s => n(s.seo?.keywords, 10), how: ['Open the Keyword Explorer and type a seed phrase.', 'Save the 10 best (high intent, low competition).', 'Turn them into a content plan.'] }),
      St('prospect', 'Find and contact ideal prospects', 'Direct outreach gets customers faster than waiting for traffic. Build a prospect list from your ideal customer profile.', '/prospecting', 'Open Prospecting', '30 min', { opt: true, check: s => n(s.prospecting.prospects, 10), how: ['Describe who you sell to in one sentence.', 'Search a city and industry and review the scored list.', 'Add the best to your CRM and start the outreach sequence.'] }),
      St('growth', 'Plan your content and campaigns', 'A two-week calendar and weekly checklist keep marketing consistent.', '/growth', 'Open Growth Engine', '15 min', { opt: true, check: s => n(s.growth.calendar) || !!s.growth.strategy }),
    ],
  },
  {
    id: 'convert', title: 'Capture and convert', icon: 'phone', blurb: 'Speed and follow-up turn leads into revenue.', steps: [
      St('contacts', 'Get your first 10 leads in the CRM', 'Real leads reveal what to fix in your funnel.', '/contacts', 'Open CRM', 'ongoing', { check: s => n(s.contacts, 10) }),
      St('dials', 'Make your first 20 dials', 'Phone conversations close. The Dialer keeps you fast and organised.', '/dialer', 'Start dialing', '60 min', { check: s => n(s.calls, 20) }),
      St('appt', 'Book your first appointment', 'The call is where the sale happens.', '/calendar', 'Open Calendar', 'ongoing', { check: s => n(s.appointments) }),
      St('firstsale', 'Close your first customer', 'Proof of concept. Everything after this is scaling.', '/pipeline', 'Open Pipeline', 'ongoing', { check: s => s.deals.some(d => d.stage === 'won') }),
      St('next-actions', 'Work your Next best actions list', 'Every lead has a recommended next move with the reason. Start each day here.', '/today', 'Open Today', '10 min/day', { opt: true }),
      St('proposal', 'Send a proposal and get it signed', 'Create the proposal, send one link, and the client signs on their phone. The deal moves to Won automatically.', '/proposals', 'Open Proposals', '20 min', { opt: true, check: s => s.proposals.some(p => p.sentAt) }),
    ],
  },
  {
    id: 'nurture', title: 'Nurture and retain', icon: 'mail', blurb: 'Most buyers need 5–12 touches. Keep showing up.', steps: [
      St('broadcast', 'Send your first newsletter', 'A weekly email builds trust and brings buyers back.', '/messages', 'Compose', '30 min', { check: s => s.emailCampaigns.some(c => c.sent) }),
      St('testimonials', 'Collect 3 real testimonials', 'Proof is the strongest conversion lever you have.', '/messages', 'Send request', 'ongoing'),
      St('upsell-live', 'Offer the next step to every customer', 'Past customers are your cheapest sales.', '/offers', 'Review ladder', 'ongoing', { opt: true }),
      St('referral', 'Launch a referral program', 'Customers refer people who trust them. You pay only when a referral becomes a customer.', '/referrals', 'Open Referrals', '15 min', { opt: true, check: s => n(s.referral.programs) }),
    ],
  },
  {
    id: 'deliver', title: 'Deliver and get paid', icon: 'briefcase', blurb: 'Optional. Run client work, invoices and recurring revenue once sales start.', steps: [
      St('portal', 'Give clients a portal link', 'One branded link to see proposals, invoices, progress and files, and to message you.', '/portal', 'Open Client Portal', '15 min', { opt: true, check: s => n(s.portals) }),
      St('project', 'Run your first project', 'Projects are created when a proposal is signed. Track stages, tasks and time.', '/delivery', 'Open Delivery', '10 min', { opt: true, check: s => n(s.delivery.projects) }),
      St('invoice', 'Send your first invoice', 'Invoices with a pay link, tracked until paid. Cash and P&L update automatically.', '/finance/invoices', 'Open Finance', '10 min', { opt: true, check: s => n(s.finance.invoices) }),
      St('cashflow', 'Check your 90-day cash forecast', 'Know about a cash gap before it happens. The forecast is labeled as an estimate.', '/finance/forecast', 'Open Forecast', '5 min', { opt: true }),
    ],
  },
  {
    id: 'optimize', title: 'Measure and optimise', icon: 'chart', blurb: 'Fix the weakest step in the funnel, one at a time.', steps: [
      St('goal', 'Run the Goal Planner', 'Reverse-engineer how many leads, calls and ad dollars your revenue goal needs.', '/planner', 'Open Planner', '10 min', { check: s => !!s.planner }),
      St('review', 'Review analytics weekly', 'Find the one bottleneck: traffic, page conversion, show rate or close rate.', '/analytics', 'Open Analytics', '15 min/wk'),
      St('test', 'Test a second headline, page or ad', 'Winning ads and pages come from testing, not guessing.', '/ads', 'Create variant', '30 min', { check: s => n(s.pages, 6) || n(s.creatives, 6) }),
    ],
  },
  {
    id: 'scale', title: 'Scale', icon: 'trend', blurb: 'Double down on what is working.', steps: [
      St('roas', 'Reach a positive return on ad spend', 'When revenue exceeds spend you can scale budget with confidence.', '/analytics', 'View ROAS', 'ongoing', { check: s => s.campaigns.some(c => { const sp = (c.entries || []).reduce((t, e) => t + (+e.spend || 0), 0), rv = (c.entries || []).reduce((t, e) => t + (+e.revenue || 0), 0); return sp > 0 && rv > sp; }) }),
      St('scalebudget', 'Scale budget 20% every few days on winners', 'Gradual increases keep ad algorithms stable.', '/ads/campaigns', 'Open Campaigns', 'ongoing'),
    ],
  },
];
export const allSteps = () => ROADMAP.flatMap(p => p.steps.map(s => ({ ...s, phase: p })));
export const stepDone = (st, s) => !!(s.roadmap.done[st.id] || (st.check && st.check(s)));
export function progress(s) { const all = allSteps(), d = all.filter(x => stepDone(x, s)); return { done: d.length, total: all.length, pct: Math.round(d.length / all.length * 100), next: all.find(x => !stepDone(x, s) && !x.opt) || all.find(x => !stepDone(x, s)) }; }
