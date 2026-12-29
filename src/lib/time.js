// Helpers for "today" widgets, countdowns and Indian formatting.
export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function fmtTime(t) {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  const ap = h >= 12 ? 'PM' : 'AM';
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${ap}`;
}
const mins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };

export function todayTimings(timings, now = new Date()) {
  const d = now.getDay();
  return timings.filter((t) => !t.days || t.days.length === 0 || t.days.includes(d));
}

// Returns { open: bool, label: 'Open now · closes 12:00 PM' }
export function templeStatus(timings, now = new Date()) {
  const today = todayTimings(timings, now);
  const n = now.getHours() * 60 + now.getMinutes();
  const cur = today.find((t) => n >= mins(t.open_time) && n < mins(t.close_time));
  if (cur) return { open: true, label: `Open now · closes ${fmtTime(cur.close_time)}` };
  const next = today.filter((t) => mins(t.open_time) > n).sort((a, b) => mins(a.open_time) - mins(b.open_time))[0];
  if (next) return { open: false, label: `Closed · opens ${fmtTime(next.open_time)}` };
  return { open: false, label: 'Closed for today' };
}

export function upcoming(events, now = new Date()) {
  return events
    .filter((e) => new Date(e.ends_at || e.starts_at) >= now)
    .sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at));
}
export function nextFeatured(events, now = new Date()) {
  const up = upcoming(events, now).filter((e) => new Date(e.starts_at) > now);
  return up.find((e) => e.featured) || up[0] || null;
}
export function splitCountdown(target, now = Date.now()) {
  let s = Math.max(0, Math.floor((new Date(target) - now) / 1000));
  const d = Math.floor(s / 86400); s -= d * 86400;
  const h = Math.floor(s / 3600); s -= h * 3600;
  const m = Math.floor(s / 60); s -= m * 60;
  return { d, h, m, s };
}
export const fmtDate = (v, opts = {}) =>
  new Date(v).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', ...opts });
export const fmtDateTime = (v) =>
  new Date(v).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
export const inr = (n) => (n == null || n === '' ? '' : '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 }));
export const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
