import { db } from '../core/store.js';
import { hub } from '../core/hub.js';
import { uid } from '../core/util.js';

/* Industry presets: label, OpenStreetMap tag, typical decision-maker titles, outreach angle. */
export const INDUSTRIES = {
  restaurant: ['Restaurants', 'amenity=restaurant', ['owner', 'general manager'], 'fill slow nights and grow repeat guests'],
  cafe: ['Cafes', 'amenity=cafe', ['owner'], 'build a loyal morning crowd'],
  dentist: ['Dentists', 'amenity=dentist', ['owner', 'practice manager'], 'book more new patients'],
  doctors: ['Clinics & doctors', 'amenity=doctors', ['practice manager', 'owner'], 'fill the schedule with ideal patients'],
  gym: ['Gyms & studios', 'leisure=fitness_centre', ['owner', 'general manager'], 'sign up more members'],
  salon: ['Salons & barbers', 'shop=hairdresser', ['owner'], 'keep chairs full'],
  plumber: ['Plumbers', 'craft=plumber', ['owner'], 'win more local jobs'],
  electrician: ['Electricians', 'craft=electrician', ['owner'], 'win more local jobs'],
  builder: ['Contractors & builders', 'craft=builder', ['owner'], 'get higher-value project inquiries'],
  roofer: ['Roofers', 'craft=roofer', ['owner'], 'win more local jobs'],
  realestate: ['Real estate agents', 'office=estate_agent', ['broker', 'owner'], 'generate more listings and buyers'],
  lawyer: ['Law firms', 'office=lawyer', ['managing partner', 'partner'], 'attract better-fit clients'],
  accountant: ['Accountants', 'office=accountant', ['partner', 'owner'], 'win more recurring clients'],
  insurance: ['Insurance agencies', 'office=insurance', ['agency owner', 'principal'], 'get more qualified inquiries'],
  autorepair: ['Auto repair', 'shop=car_repair', ['owner'], 'fill the bays'],
  vet: ['Veterinarians', 'amenity=veterinary', ['owner', 'practice manager'], 'book more new clients'],
  hotel: ['Hotels & stays', 'tourism=hotel', ['general manager'], 'lift direct bookings'],
  agency: ['Marketing agencies', 'office=advertising_agency', ['founder', 'owner'], 'add a profitable service line'],
  it: ['IT & software firms', 'office=it', ['founder', 'ceo', 'owner'], 'win better clients'],
  hvac: ['HVAC & heating', 'craft=hvac', ['owner'], 'win more local jobs'],
  painter: ['Painters', 'craft=painter', ['owner'], 'win more local jobs'],
  florist: ['Florists', 'shop=florist', ['owner'], 'sell more everyday and event orders'],
  jewelry: ['Jewelry stores', 'shop=jewelry', ['owner', 'buyer'], 'grow repeat customers'],
  furniture: ['Furniture & home stores', 'shop=furniture', ['owner', 'buyer'], 'lift store traffic and online sales'],
  physio: ['Physio & chiropractors', 'healthcare=physiotherapist', ['owner', 'practice manager'], 'book more new patients'],
  spa: ['Spas & beauty', 'shop=beauty', ['owner'], 'fill the appointment book'],
  coworking: ['Coworking spaces', 'office=coworking', ['owner', 'community manager'], 'fill desks and run member events'],
};
const STOP = new Set('the and for with that this your you our are can how from into will have more get all new best want help need make their about when what who why'.split(' '));
export function icpFromText(txt) {
  const t = String(txt || '').toLowerCase(), words = t.match(/[a-z]{3,}/g) || [];
  const inds = Object.entries(INDUSTRIES).filter(([k, v]) => t.includes(k) || v[0].toLowerCase().split(/[ &]+/).some(w => w.length > 3 && t.includes(w.replace(/s$/, '')))).map(([k]) => k);
  const loc = (txt.match(/\b(?:in|near|around)\s+([A-Z][A-Za-z.]+(?:[ ,]+[A-Z][A-Za-z.]+){0,2})/) || [])[1] || '';
  const size = /solo|freelanc|small|local|owner/i.test(t) ? 'small' : /enterprise|large|corporate/i.test(t) ? 'large' : 'any';
  const kw = [...new Set(words.filter(w => !STOP.has(w)))].slice(0, 8);
  return { industries: inds.slice(0, 3), location: loc.trim(), size, titles: [...new Set(inds.flatMap(k => INDUSTRIES[k][2]))].slice(0, 4), keywords: kw, needWebsite: true, needPhone: false };
}
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
export const domainOf = u => { try { return new URL(/^https?:/.test(u) ? u : 'https://' + u).hostname.replace(/^www\./, ''); } catch { return ''; } };
export const keyOf = p => domainOf(p.website) || (String(p.phone || '').replace(/\D/g, '').length >= 7 ? 'ph' + String(p.phone).replace(/\D/g, '').slice(-10) : norm(p.name) + norm(p.city || p.address).slice(0, 12));
export function dedupe(existing, found) { const seen = new Set(existing.map(keyOf)), out = []; let dup = 0; found.forEach(p => { const k = keyOf(p); if (!k || seen.has(k)) { dup++; return; } seen.add(k); out.push(p); }); return { fresh: out, dup }; }
/* Fit score: transparent, 0-100, with the reasons shown to the user. */
export function fit(p, icp = {}) {
  let sc = 0; const why = [];
  const add = (n, t) => { sc += n; why.push((n > 0 ? '+' : '') + n + ' ' + t); };
  if (p.website) add(15, 'has a website'); else if (icp.needWebsite) add(-5, 'no website');
  if (p.phone) add(10, 'phone on file');
  if (p.email) add(20, 'email found'); if (p.contactName) add(10, 'decision-maker named');
  if (p.title && (icp.titles || []).some(t => String(p.title).toLowerCase().includes(t))) add(15, 'title matches your buyer');
  if (p.industry && (icp.industries || []).includes(p.industry)) add(15, 'industry match');
  if (icp.location && norm(p.address || p.city).includes(norm(icp.location).slice(0, 6))) add(10, 'in your target area');
  if (p.rating >= 4) add(5, 'strong reviews'); if (p.reviews > 30) add(5, 'established (many reviews)');
  if (p.tech?.length) add(3, 'site tech detected');
  return { score: Math.max(0, Math.min(100, sc)), why };
}
export async function geocode(place) {
  const r = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(place)); const j = await r.json(); if (!j[0]) throw new Error('Could not find that place. Try "City, State".'); const b = j[0].boundingbox.map(Number); return { south: b[0], north: b[1], west: b[2], east: b[3], name: j[0].display_name };
}
export async function searchOSM(industry, place, limit = 60) {
  const [, tag] = INDUSTRIES[industry]; const [k, v] = tag.split('='), g = await geocode(place);
  const q = `[out:json][timeout:25];(node["${k}"="${v}"]["name"](${g.south},${g.west},${g.north},${g.east});way["${k}"="${v}"]["name"](${g.south},${g.west},${g.north},${g.east}););out center ${limit};`;
  const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: 'data=' + encodeURIComponent(q) }); if (!r.ok) throw new Error('The free map service is busy. Try again in a minute.'); const j = await r.json();
  return (j.elements || []).map(e => { const t = e.tags || {}; return { name: t.name, phone: t.phone || t['contact:phone'] || '', website: t.website || t['contact:website'] || '', email: t.email || t['contact:email'] || '', address: [t['addr:housenumber'], t['addr:street'], t['addr:city']].filter(Boolean).join(' ') || place, city: t['addr:city'] || place, industry, source: 'OpenStreetMap', lat: e.lat || e.center?.lat, lon: e.lon || e.center?.lon }; }).filter(p => p.name);
}
export async function searchPlaces(query) {
  const r = await hub.call('places.search', { query }); return (r.places || []).map(p => ({ name: p.displayName?.text, phone: p.nationalPhoneNumber || '', website: p.websiteUri || '', address: p.formattedAddress || '', city: (p.formattedAddress || '').split(',')[1]?.trim() || '', rating: p.rating, reviews: p.userRatingCount, source: 'Google Places', mapsUrl: p.googleMapsUri, category: p.primaryTypeDisplayName?.text })).filter(p => p.name);
}
export async function searchApollo(icp) {
  const r = await hub.call('apollo.search', { query: { person_titles: icp.titles, person_locations: icp.location ? [icp.location] : undefined, q_keywords: (icp.keywords || []).join(' '), per_page: 25 } });
  return (r.people || []).map(p => ({ name: p.organization?.name || '', contactName: p.name, title: p.title, email: p.email && !/not_unlocked/.test(p.email) ? p.email : '', phone: p.organization?.phone || '', website: p.organization?.website_url || '', address: [p.city, p.state].filter(Boolean).join(', '), city: p.city || '', linkedin: p.linkedin_url, source: 'Apollo' })).filter(p => p.name);
}
export async function hunter(domain) { const r = await hub.call('hunter.domain', { domain }); return ((r.data || {}).emails || []).map(e => ({ email: e.value, name: [e.first_name, e.last_name].filter(Boolean).join(' '), title: e.position || '', confidence: e.confidence })); }
export async function enrich(p) { if (!p.website) throw new Error('No website to read'); const r = await hub.call('enrich.site', { url: p.website }); return { email: p.email || (r.emails || [])[0] || '', phone: p.phone || (r.phones || [])[0] || '', tech: r.tech || [], desc: r.desc || '', social: r.social || {}, enriched: Date.now() }; }
export const STATUS = [['new', 'New'], ['contacted', 'Contacted'], ['replied', 'Replied'], ['meeting', 'Meeting'], ['won', 'Won'], ['nofit', 'Not a fit']];
export const newProspect = o => ({ id: uid('pp'), status: 'new', outreach: [], created: Date.now(), tags: [], ...o });
/* Short, human cold-outreach angles per industry. Edit before sending. B2B email must follow CAN-SPAM / GDPR (identify yourself, include opt-out). */
export function playbook(ind, biz) {
  const i = INDUSTRIES[ind] || ['businesses', '', [], 'grow'], b = db().brand.name || 'we', off = biz || 'a simple system';
  return [
    { wait: { d: 0, h: 0 }, subject: `Quick idea for {{company}}`, body: `Hi {{first_name}},\n\nI came across {{company}} and had an idea to help you ${i[3]}. ${b} helps ${i[0].toLowerCase()} with ${off}.\n\nWould it be useful if I sent over a two-minute breakdown?\n\n${b}` },
    { wait: { d: 3, h: 0 }, subject: `Re: Quick idea for {{company}}`, body: `Hi {{first_name}},\n\nJust floating this back up. A few ${i[0].toLowerCase()} we work with use it to ${i[3]}. Happy to share how it would look for {{company}}.\n\nWorth a quick chat? {{booking_link}}\n\n${b}` },
    { wait: { d: 5, h: 0 }, subject: `Should I close your file?`, body: `Hi {{first_name}},\n\nI will stop emailing after this. If ${i[3]} is a priority this quarter, grab a time here: {{booking_link}}\n\nIf not, no hard feelings. Reply "no" and I will not follow up.\n\n${b}` },
  ];
}
