// Map, phone, UPI and social link builders.
export const hasCoords = (s) => s && s.map_lat != null && s.map_lng != null && s.map_lat !== '' && s.map_lng !== '';

export function mapEmbed(s) {
  if (hasCoords(s)) return `https://www.google.com/maps?q=${s.map_lat},${s.map_lng}&z=15&output=embed`;
  if (s?.address) return `https://www.google.com/maps?q=${encodeURIComponent(s.address)}&output=embed`;
  return null;
}
export function directions(s) {
  if (hasCoords(s)) return `https://www.google.com/maps/dir/?api=1&destination=${s.map_lat},${s.map_lng}`;
  if (s?.address) return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(s.address)}`;
  return null;
}
export const tel = (p) => (p ? `tel:${p.replace(/[^\d+]/g, '')}` : null);
export const wa = (p, text = '') => (p ? `https://wa.me/${p.replace(/\D/g, '')}${text ? `?text=${encodeURIComponent(text)}` : ''}` : null);

// Opens the devotee's UPI app (GPay, PhonePe, Paytm, BHIM…) with details pre-filled. Works on phones.
export function upiLink({ upi_id, payee_name }, amount, note) {
  if (!upi_id) return null;
  const p = new URLSearchParams({ pa: upi_id, pn: payee_name || 'Temple', cu: 'INR' });
  if (amount) p.set('am', Number(amount).toFixed(2));
  if (note) p.set('tn', note.slice(0, 50));
  return `upi://pay?${p.toString()}`;
}

// Works out how to show any pasted post link: YouTube video/Short/live, Instagram, Facebook, or a plain link.
export function parsePost(url) {
  const u = String(url || '').trim();
  if (!/^https?:\/\//i.test(u)) return null;
  const yt = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  if (yt) return { kind: 'youtube', id: yt[1], short: /\/shorts\//.test(u), thumb: `https://i.ytimg.com/vi/${yt[1]}/hqdefault.jpg`, label: 'YouTube' };
  const ig = instaEmbed(u);
  if (ig) return { kind: 'instagram', embed: ig, label: 'Instagram' };
  let host = '';
  try { host = new URL(u).hostname.replace(/^www\./, ''); } catch { return null; }
  const label = /facebook\.com|fb\.watch/.test(host) ? 'Facebook' : /whatsapp\.com/.test(host) ? 'WhatsApp' : /x\.com|twitter\.com/.test(host) ? 'X' : host;
  return { kind: 'link', host, label };
}

// Accepts any Instagram post / reel URL and returns its embeddable URL.
export function instaEmbed(url) {
  const m = String(url).match(/instagram\.com\/(p|reel|reels|tv)\/([A-Za-z0-9_-]+)/);
  if (!m) return null;
  const kind = m[1] === 'reels' ? 'reel' : m[1];
  return `https://www.instagram.com/${kind}/${m[2]}/embed`;
}
export const isMobile = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
