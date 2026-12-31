import { useEffect, useState } from 'react';
import { NavLink, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import './admin.css';
import * as api from '../lib/api.js';
import Overview from './Overview.jsx';
import Payments from './Payments.jsx';
import Settings from './Settings.jsx';
import GalleryAdmin from './GalleryAdmin.jsx';
import Manager from './Manager.jsx';
import { DAYS, fmtTime, fmtDateTime, inr } from '../lib/time.js';
import { parsePost } from '../lib/links.js';
import { ConfirmHost, ask } from '../lib/confirm.jsx';

// Where "View website" points: VITE_SITE_URL on the separate admin deployment, otherwise the
// value admin.html sets before the app loads, otherwise the site in this same build.
const SITE = import.meta.env.VITE_SITE_URL || (typeof window !== 'undefined' && window.SJS_SITE_URL) || '#/';

/* Field schemas for the simple list-and-edit screens */
const EVENT_FIELDS = [
  { k: 'title', label: 'Title', req: true },
  { k: 'starts_at', label: 'Starts', type: 'datetime', req: true },
  { k: 'ends_at', label: 'Ends', type: 'datetime' },
  { k: 'description', label: 'Description', type: 'textarea', full: true },
  { k: 'image_url', label: 'Poster / photo', type: 'image', full: true },
  { k: 'featured', label: 'Featured (shows countdown & big card)', type: 'bool' },
  { k: 'published', label: 'Published (visible on website)', type: 'bool', def: true },
];
const EVENT_TEMPLATES = [
  { title: 'Maha Shivaratri', description: 'Night-long abhishekam, Lingodbhava kala pooja at midnight, jagarana and annadanam.', featured: true },
  { title: 'Maha Shivaratri Homam', description: 'Rudra Homam for loka kalyanam.' },
  { title: 'Rudrabhishekam', description: 'Abhishekam to Swamy with Sri Rudram chanting.' },
  { title: 'Chandi Homam', description: 'Sri Chandi Homam with Durga Saptashati parayanam.' },
  { title: 'Pradosha Pooja', description: 'Pradosha kala abhishekam to Swamy and Nandi.' },
  { title: 'Masik Shivaratri', description: 'Monthly Shivaratri abhishekam and night pooja.' },
  { title: 'Karthika Deepotsavam', description: 'Lighting of lamps and special poojas during Karthika Masam.' },
  { title: 'Annadanam', description: 'Free meals for all devotees.' },
];
const POOJA_FIELDS = [
  { k: 'name', label: 'Name', req: true },
  { k: 'kind', label: 'Type', type: 'select', def: 'seva', full: true, options: [
    ['seva', 'Pooja / Seva: shown in "Poojas & Sevas" and in the donation form'],
    ['donation', 'Donation fund (e.g. General Donation, Annadanam): only in the donation form'],
  ] },
  { k: 'amount', label: 'Suggested amount (₹), empty = any', type: 'number' },
  { k: 'schedule', label: 'When (shown to devotees)', placeholder: 'Every Monday, 6:30 AM' },
  { k: 'sort', label: 'Order', type: 'number', def: 0 },
  { k: 'days', label: "Weekdays (shows under \"Today's Poojas\")", type: 'days', full: true, def: [] },
  { k: 'description', label: 'Description', type: 'textarea', full: true },
  { k: 'active', label: 'Active (shown on the website and in the donation form)', type: 'bool', def: true },
];
const TIMING_FIELDS = [
  { k: 'label', label: 'Session name', req: true, placeholder: 'Morning Darshan' },
  { k: 'sort', label: 'Order', type: 'number', def: 0 },
  { k: 'open_time', label: 'Opens', type: 'time', req: true },
  { k: 'close_time', label: 'Closes', type: 'time', req: true },
  { k: 'days', label: 'Days', type: 'days', full: true, def: [0, 1, 2, 3, 4, 5, 6] },
  { k: 'note', label: 'Note (optional)', full: true },
];
const POST_FIELDS = [
  { k: 'url', label: 'Post link (YouTube, Shorts, Instagram, Facebook or any website)', req: true, full: true, placeholder: 'https://youtube.com/shorts/…' },
  { k: 'caption', label: 'Title shown on the website', full: true, placeholder: 'Karthika Pournami Deepotsavam highlights' },
  { k: 'active', label: 'Show on website', type: 'bool', def: true },
];

const NAV = [
  ['', '📊', 'Overview'], ['payments', '💰', 'Payments'], ['events', '🪔', 'Events'], ['poojas', '🌺', 'Poojas'],
  ['timings', '🕰️', 'Timings'], ['gallery', '🖼️', 'Gallery'], ['posts', '📌', 'Posts'], ['settings', '⚙️', 'Settings'],
];

export default function Admin() {
  const [user, setUser] = useState(undefined);
  const [pending, setPending] = useState(0);
  const nav = useNavigate();
  const loc = useLocation();
  // Phones / narrow windows: the sidebar becomes a slide-in menu opened from the ☰ header button.
  const [menu, setMenu] = useState(false);
  useEffect(() => setMenu(false), [loc.pathname]); // close after picking a section
  useEffect(() => {
    if (!menu) return undefined;
    const key = (e) => e.key === 'Escape' && setMenu(false);
    window.addEventListener('keydown', key);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', key); document.body.style.overflow = ''; };
  }, [menu]);

  useEffect(() => { api.currentAdmin().then(setUser).catch(() => setUser(null)); }, []);
  const refreshPending = () => api.list('payments').then((p) => setPending(p.filter((x) => x.status === 'pending').length)).catch(() => {});
  useEffect(() => { if (user) refreshPending(); }, [user]);

  if (user === undefined) return <div className="page-loading">Loading…</div>;
  if (!user) return <Login onIn={setUser} />;

  const logout = async () => { await api.signOut(); setUser(null); nav('/admin'); };
  const link = ([to, ic, label]) => (
    <NavLink key={to} to={`/admin/${to}`} end={to === ''} className={({ isActive }) => (isActive ? 'active' : '')}>
      <span>{ic}</span>{label}{to === 'payments' && pending > 0 && <i className="badge-n">{pending}</i>}
    </NavLink>
  );

  const path = loc.pathname.replace(/\/+$/, '');
  const current = NAV.find(([to]) => (to ? path.startsWith(`/admin/${to}`) : path === '/admin'));

  return (
    <>
      <div className="cosmos"><div className="orb orb--a" /></div>
      <header className="adm-head">
        <button className="adm-burger" aria-label="Open menu" aria-expanded={menu} aria-controls="adm-menu" onClick={() => setMenu(true)}>
          ☰{pending > 0 && <i className="badge-n" aria-label={`${pending} pending payments`}>{pending}</i>}
        </button>
        <b>{current ? <><span aria-hidden="true">{current[1]}</span> {current[2]}</> : 'Temple Admin'}</b>
        <a href={SITE} aria-label="View website"><img src="./logo.webp" alt="" /></a>
      </header>
      {menu && <div className="adm-scrim" onClick={() => setMenu(false)} />}
      <div className="adm">
        <aside id="adm-menu" className={`adm-side ${menu ? 'open' : ''}`}>
          <button className="adm-close" aria-label="Close menu" onClick={() => setMenu(false)}>✕</button>
          <a className="brand" href={SITE}><img src="./logo.webp" alt="" /><span><b>Temple Admin</b><small>{user.email}</small></span></a>
          {NAV.map(link)}
          <div className="spacer" />
          <a href={SITE}><span>🌐</span>View website</a>
          <a href="#/admin" onClick={(e) => { e.preventDefault(); logout(); }}><span>🚪</span>Sign out</a>
        </aside>
        <main className="adm-main">
          {api.DEMO && (
            <div className="demo-banner">
              <span>⚠️ <b>Demo mode:</b> changes are saved only in this browser. Connect Supabase (see README) to go live.</span>
              <button className="btn btn--sm" onClick={async () => { if (await ask('Reset all demo data? Your test entries will be removed.', { ok: 'Reset' })) { api.resetDemo(); location.reload(); } }}>Reset demo data</button>
            </div>
          )}
          <Routes>
            <Route index element={<Overview />} />
            <Route path="payments" element={<Payments onChange={refreshPending} />} />
            <Route path="events" element={
              <Manager table="events" title="Events & Festivals" fields={EVENT_FIELDS} templates={EVENT_TEMPLATES}
                render={(r) => ({ t: <>{r.title} {r.featured && <span className="tag">★ Featured</span>} {!r.published && <span className="st rejected">Hidden</span>}</>, s: fmtDateTime(r.starts_at), img: r.image_url })} />} />
            <Route path="poojas" element={
              <Manager table="poojas" title="Poojas, Sevas & Donation funds" fields={POOJA_FIELDS}
                render={(r) => ({ t: <>{r.name} {r.kind === 'donation' && <span className="tag">Donation fund</span>} {!r.active && <span className="st rejected">Hidden</span>}</>, s: r.schedule, right: r.amount ? inr(r.amount) : 'Any' })} />} />
            <Route path="timings" element={
              <Manager table="timings" title="Darshan Timings" fields={TIMING_FIELDS}
                render={(r) => ({ t: r.label, s: (r.days?.length === 7 ? 'All days' : (r.days || []).map((d) => DAYS[d]).join(', ')), right: `${fmtTime(r.open_time)} – ${fmtTime(r.close_time)}` })} />} />
            <Route path="gallery" element={<GalleryAdmin />} />
            <Route path="posts" element={
              <Manager table="posts" title="Posts" fields={POST_FIELDS}
                hint="Paste the link of any video, Short or post you want to highlight (on YouTube: Share → Copy link). YouTube links play on the website, Instagram links show as posts, other links show as cards. The newest 9 active posts appear. Your channel's latest and most-liked videos are also shown automatically."
                validate={(r) => (parsePost(r.url) ? null : 'Please paste a full link starting with https://')}
                render={(r) => { const i = parsePost(r.url); return { t: <>{r.caption || 'Untitled post'} <span className="tag">{i?.short ? 'Short' : i?.label || 'Link'}</span></>, s: r.url, right: r.active ? '' : 'Hidden' }; }} />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        </main>
      </div>
      <ConfirmHost />
    </>
  );
}

function Login({ onIn }) {
  const [email, setEmail] = useState(api.DEMO ? 'admin@temple.demo' : '');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const go = async (e) => {
    e.preventDefault(); setErr(''); setBusy(true);
    try { onIn(await api.signIn(email, pw)); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  return (
    <div className="login">
      <div className="cosmos"><div className="orb orb--a" /></div>
      <form className="card glass" onSubmit={go} style={{ display: 'grid', gap: 14 }}>
        <div style={{ textAlign: 'center' }}><img src="./logo.webp" alt="" style={{ width: 64, margin: '0 auto 10px', borderRadius: 16 }} /><h2 style={{ fontSize: '1.8rem' }}>Temple Admin</h2></div>
        {api.DEMO && <p className="demo-banner" style={{ margin: 0 }}><span>Demo mode: any email, password <b>demo</b></span></p>}
        <label className="f"><span>Login ID</span><input type="text" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" autoCapitalize="characters" autoCorrect="off" spellCheck={false} /></label>
        <label className="f"><span>Password</span><input type="password" required value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" /></label>
        {err && <p className="error">{err}</p>}
        <button className="btn btn--gold" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
        <a href={SITE} className="muted" style={{ textAlign: 'center', fontSize: '.9rem' }}>← Back to website</a>
      </form>
    </div>
  );
}
