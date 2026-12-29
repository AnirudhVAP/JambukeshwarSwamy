// Data layer. Always uses the live Supabase project (src/lib/config.js, or VITE_SUPABASE_* if set).
// Demo mode (sample data kept in this browser only) is for local testing and runs ONLY when started
// with VITE_DEMO=true, e.g. `VITE_DEMO=true npm run dev`. Deployed builds and the APK never use it.
import { createClient } from '@supabase/supabase-js';
import { seed } from './demoData.js';
import { compressImage } from './image.js';
import { SUPABASE_URL, SUPABASE_ANON_KEY, ADMIN_LOGIN_ID, ADMIN_LOGIN_EMAIL, ADMIN_PASSWORD_SUFFIX } from './config.js';

const URL_ = import.meta.env.VITE_SUPABASE_URL || SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || SUPABASE_ANON_KEY;
export const DEMO = import.meta.env.VITE_DEMO === 'true';
export const supabase = DEMO ? null : createClient(URL_, KEY);

const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());
export const makeRef = () => {
  const d = new Date();
  const ymd = `${d.getFullYear() % 100}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  return `SJS-${ymd}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
};

/* ------------------------------------------------------------------ */
/* Demo store                                                          */
/* ------------------------------------------------------------------ */
const LS = 'sjs-demo-db-v2';
let mem = null;
function db() {
  if (mem) return mem;
  try { mem = JSON.parse(localStorage.getItem(LS)); } catch { mem = null; }
  if (!mem) mem = seed();
  return mem;
}
function persist() { try { localStorage.setItem(LS, JSON.stringify(mem)); } catch { /* storage full or blocked */ } }
export function resetDemo() { mem = seed(); persist(); }
const delay = (v) => new Promise((r) => setTimeout(() => r(structuredClone(v)), 120));
const fail = (error) => { if (error) throw new Error(error.message || String(error)); };

const ORDER = {
  timings: ['sort', true], poojas: ['sort', true], gallery: ['sort', true],
  events: ['starts_at', true], posts: ['created_at', false], payments: ['created_at', false],
};

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */
export async function getSettings() {
  if (DEMO) return delay(db().settings);
  const { data, error } = await supabase.from('site_settings').select('*').eq('id', 1).single();
  fail(error); return data;
}
export async function saveSettings(patch) {
  if (DEMO) { Object.assign(db().settings, patch); persist(); return delay(db().settings); }
  const { data, error } = await supabase.from('site_settings')
    .update({ ...patch, updated_at: new Date().toISOString() }).eq('id', 1).select().single();
  fail(error); return data;
}

/* ------------------------------------------------------------------ */
/* Generic tables                                                      */
/* ------------------------------------------------------------------ */
export async function list(table, { publicOnly = false } = {}) {
  const [col, asc] = ORDER[table] || ['created_at', false];
  if (DEMO) {
    let rows = [...(db()[table] || [])];
    if (publicOnly && table === 'events') rows = rows.filter((r) => r.published);
    if (publicOnly && (table === 'poojas' || table === 'posts')) rows = rows.filter((r) => r.active);
    rows.sort((a, b) => (a[col] > b[col] ? 1 : a[col] < b[col] ? -1 : 0) * (asc ? 1 : -1));
    return delay(rows);
  }
  let q = supabase.from(table).select('*').order(col, { ascending: asc });
  if (publicOnly && table === 'events') q = q.eq('published', true);
  if (publicOnly && (table === 'poojas' || table === 'posts')) q = q.eq('active', true);
  const { data, error } = await q; fail(error); return data;
}
export async function save(table, row) {
  if (DEMO) {
    const rows = db()[table];
    if (row.id) { const i = rows.findIndex((r) => r.id === row.id); rows[i] = { ...rows[i], ...row }; }
    else rows.push({ ...row, id: uid(), created_at: new Date().toISOString() });
    persist(); return delay(row);
  }
  const { id, created_at, ...rest } = row; // eslint-disable-line no-unused-vars
  const q = id ? supabase.from(table).update(rest).eq('id', id) : supabase.from(table).insert(rest);
  const { data, error } = await q.select().single();
  fail(error); return data;
}
export async function remove(table, id) {
  if (DEMO) { db()[table] = db()[table].filter((r) => r.id !== id); persist(); return delay(true); }
  const { error } = await supabase.from(table).delete().eq('id', id); fail(error); return true;
}

/* ------------------------------------------------------------------ */
/* Media upload (compressed in the browser to keep storage small)     */
/* ------------------------------------------------------------------ */
export async function uploadMedia(file, folder = 'gallery') {
  const blob = await compressImage(file, 1600, 0.8);
  if (DEMO) return blobToDataUrl(await compressImage(file, 900, 0.7)); // smaller for localStorage
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.webp`;
  const { error } = await supabase.storage.from('media').upload(path, blob, { contentType: 'image/webp' });
  fail(error);
  return supabase.storage.from('media').getPublicUrl(path).data.publicUrl;
}
const blobToDataUrl = (b) => new Promise((r) => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });

/* ------------------------------------------------------------------ */
/* Payments                                                            */
/* ------------------------------------------------------------------ */
export async function submitPayment(p, screenshot) {
  const ref = makeRef();
  const row = {
    ref, payer_name: p.payer_name.trim(), phone: p.phone.trim(), email: p.email || null,
    gotram: p.gotram || null, amount: Number(p.amount), purpose: p.purpose, method: p.method,
    txn_ref: p.txn_ref || null, paid_at: p.paid_at ? new Date(p.paid_at).toISOString() : new Date().toISOString(),
    pooja_date: p.pooja_date || null, note: p.note || null, status: 'pending',
  };
  if (DEMO) {
    if (screenshot) row.screenshot_path = await blobToDataUrl(await compressImage(screenshot, 900, 0.7));
    db().payments.push({ ...row, id: uid(), created_at: new Date().toISOString() }); persist();
    return delay(ref);
  }
  if (screenshot) {
    const blob = await compressImage(screenshot, 1400, 0.75);
    const path = `${new Date().toISOString().slice(0, 7)}/${ref}.webp`;
    const { error } = await supabase.storage.from('payment-proofs').upload(path, blob, { contentType: 'image/webp' });
    if (!error) row.screenshot_path = path;
  }
  const { error } = await supabase.from('payments').insert(row);
  fail(error); return ref;
}
export async function proofUrl(path) {
  if (!path) return null;
  if (DEMO || path.startsWith('data:')) return path;
  const { data } = await supabase.storage.from('payment-proofs').createSignedUrl(path, 600);
  return data?.signedUrl || null;
}

/* ------------------------------------------------------------------ */
/* YouTube (latest + most liked) via edge function with DB cache      */
/* ------------------------------------------------------------------ */
export async function getYouTube(refresh = false) {
  if (DEMO) return delay(db().youtube);
  try {
    const { data, error } = await supabase.functions.invoke('youtube-feed', { body: { refresh } });
    if (refresh && error) throw error;
    if (!error && data && (data.latest || data.popular)) return data;
  } catch (e) { if (refresh) throw new Error(e.message || 'Could not refresh videos'); }
  const { data } = await supabase.from('youtube_cache').select('data').eq('id', 1).maybeSingle();
  return data?.data || { latest: [], popular: [] };
}

/* ------------------------------------------------------------------ */
/* Auth (admin)                                                        */
/* ------------------------------------------------------------------ */
const DEMO_AUTH = 'sjs-demo-admin';
export async function signIn(email, password) {
  if (DEMO) {
    if (password !== 'demo') throw new Error('Demo mode: use password "demo"');
    try { sessionStorage.setItem(DEMO_AUTH, email || 'admin@demo'); } catch { /* ignore */ }
    return { email };
  }
  // Login ID "ADMIN" maps to the temple's shared admin account; an email address signs in as itself.
  const id = String(email || '').trim();
  const shared = id.toLowerCase() === ADMIN_LOGIN_ID;
  const { data, error } = await supabase.auth.signInWithPassword(shared
    ? { email: ADMIN_LOGIN_EMAIL, password: password + ADMIN_PASSWORD_SUFFIX }
    : { email: id, password });
  if (error && /invalid login credentials/i.test(error.message)) throw new Error('Wrong login ID or password.');
  fail(error);
  const { data: ok } = await supabase.rpc('is_admin');
  if (!ok) { await supabase.auth.signOut(); throw new Error('This account is not an admin.'); }
  return data.user;
}
export async function signOut() {
  if (DEMO) { try { sessionStorage.removeItem(DEMO_AUTH); } catch { /* ignore */ } return; }
  await supabase.auth.signOut();
}
export async function currentAdmin() {
  if (DEMO) { try { const e = sessionStorage.getItem(DEMO_AUTH); return e ? { email: e } : null; } catch { return null; } }
  const { data } = await supabase.auth.getSession();
  if (!data.session) return null;
  const { data: ok } = await supabase.rpc('is_admin');
  return ok ? data.session.user : null;
}
