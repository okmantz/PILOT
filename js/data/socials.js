/* Social / ad platforms PILOT knows how to link to. Everything stays in this browser. */
export const SOCIALS = [
  { id: 'facebook', name: 'Facebook', icon: 'facebook', color: '#1877f2', ph: 'https://facebook.com/yourpage', acct: 'Ad account ID (digits)', page: true, token: true, ads: a => a ? `https://adsmanager.facebook.com/adsmanager/manage/campaigns?act=${a.replace(/\D/g, '')}` : 'https://adsmanager.facebook.com/', create: a => a ? `https://adsmanager.facebook.com/adsmanager/manage/campaigns?act=${a.replace(/\D/g, '')}&nav_source=no_referrer` : 'https://adsmanager.facebook.com/' },
  { id: 'instagram', name: 'Instagram', icon: 'instagram', color: '#e1306c', ph: 'https://instagram.com/yourhandle', acct: 'Linked via your Facebook ad account', ads: () => 'https://adsmanager.facebook.com/', create: () => 'https://adsmanager.facebook.com/' },
  { id: 'tiktok', name: 'TikTok', icon: 'tiktok', color: '#25f4ee', ph: 'https://tiktok.com/@yourhandle', acct: 'TikTok Ads advertiser ID', ads: () => 'https://ads.tiktok.com/i18n/dashboard', create: () => 'https://ads.tiktok.com/i18n/creation/campaign' },
  { id: 'youtube', name: 'YouTube', icon: 'youtube', color: '#ff0000', ph: 'https://youtube.com/@yourchannel', acct: 'Google Ads customer ID', ads: () => 'https://ads.google.com/aw/campaigns', create: () => 'https://ads.google.com/aw/campaigns/new', upload: 'https://studio.youtube.com/channel/UC/videos/upload?d=ud' },
  { id: 'reddit', name: 'Reddit', icon: 'reddit', color: '#ff4500', ph: 'https://reddit.com/user/yourname', acct: 'Reddit Ads account ID', ads: () => 'https://ads.reddit.com/', create: () => 'https://ads.reddit.com/' },
  { id: 'x', name: 'X (Twitter)', icon: 'x', color: '#8b95a8', ph: 'https://x.com/yourhandle', acct: 'X Ads account ID', ads: () => 'https://ads.x.com/', create: () => 'https://ads.x.com/campaign_form' },
  { id: 'linkedin', name: 'LinkedIn', icon: 'linkedin', color: '#0a66c2', ph: 'https://linkedin.com/company/yourco', acct: 'Campaign Manager account ID', ads: a => a ? `https://www.linkedin.com/campaignmanager/accounts/${a.replace(/\D/g, '')}/campaign-groups` : 'https://www.linkedin.com/campaignmanager/', create: a => a ? `https://www.linkedin.com/campaignmanager/accounts/${a.replace(/\D/g, '')}/campaign-groups` : 'https://www.linkedin.com/campaignmanager/' },
  { id: 'pinterest', name: 'Pinterest', icon: 'pinterest', color: '#e60023', ph: 'https://pinterest.com/yourname', acct: 'Pinterest Ads account ID', ads: () => 'https://ads.pinterest.com/', create: () => 'https://ads.pinterest.com/' },
  { id: 'google', name: 'Google Ads', icon: 'search', color: '#4285f4', ph: 'https://business.google.com/…', acct: 'Customer ID (123-456-7890)', ads: a => a ? `https://ads.google.com/aw/campaigns?ocid=${a.replace(/\D/g, '')}` : 'https://ads.google.com/aw/campaigns', create: () => 'https://ads.google.com/aw/campaigns/new' },
];
export const social = id => SOCIALS.find(s => s.id === id);

/* One-click "post it" links: opens the platform's own composer with the copy + link already filled in. */
export const shareUrl = (id, { text = '', url = '', title = '' } = {}) => {
  const e = encodeURIComponent;
  switch (id) {
    case 'x': return `https://x.com/intent/post?text=${e(text)}${url ? '&url=' + e(url) : ''}`;
    case 'facebook': return `https://www.facebook.com/sharer/sharer.php?u=${e(url)}&quote=${e(text)}`;
    case 'linkedin': return `https://www.linkedin.com/feed/?shareActive=true&text=${e(text + (url ? '\n\n' + url : ''))}`;
    case 'reddit': return `https://www.reddit.com/submit?${url ? 'url=' + e(url) : 'selftext=true&text=' + e(text)}&title=${e(title || text.slice(0, 120))}`;
    case 'pinterest': return `https://www.pinterest.com/pin/create/button/?url=${e(url)}&description=${e(text)}`;
    case 'whatsapp': return `https://wa.me/?text=${e(text + (url ? '\n' + url : ''))}`;
    default: return '';
  }
};
