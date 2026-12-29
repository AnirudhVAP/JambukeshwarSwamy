import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import * as api from '../lib/api.js';
import { DAYS, fmtTime, fmtDate, upcoming, inr } from '../lib/time.js';
import { mapEmbed, directions, tel, wa, upiLink, parsePost, isMobile } from '../lib/links.js';
import { SHIVA_TANDAVA, PHOTO_CREDITS } from '../lib/images.js';

// Footer "Admin" link: the admin deployment's URL (VITE_ADMIN_URL) when the site is hosted on its own,
// the in-app admin route when both are built together (local dev, Android app), hidden otherwise.
const ADMIN_LINK = import.meta.env.VITE_ADMIN_URL || (__WITH_ADMIN__ ? '#/admin' : '');

const Head = ({ eyebrow, title, sub }) => (
  <div className="section-head reveal"><span className="eyebrow">{eyebrow}</span><h2>{title}</h2>{sub && <p>{sub}</p>}</div>
);

/* ------------------------------ About ------------------------------ */
export function About({ s, t }) {
  const features = (s.about_features || '').split('\n').map((x) => x.trim()).filter(Boolean);
  return (
    <section id="about">
      <div className="wrap">
        <Head eyebrow={t('about')} title={s.temple_name} />
        <div className="grid g2">
          <div className="card glass tilt reveal">
            <h3>📜 {t('history')}</h3>
            <p style={{ whiteSpace: 'pre-line' }}>{s.about_history}</p>
            <div className="stats">
              <div className="card glass"><b>{s.devotees_count || '10000+'}</b><small>{t('devotees')}</small></div>
              <div className="card glass"><b>365</b><small>{t('days')}</small></div>
              <div className="card glass"><b>∞</b><small>Blessings</small></div>
            </div>
          </div>
          <div className="card glass tilt reveal">
            <h3>🔱 {t('features')}</h3>
            <ul className="feature-list">{features.map((f) => <li key={f}>{f}</li>)}</ul>
            {s.notice && <div className="notice glass"><span>📢</span><span>{s.notice}</span></div>}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ Timings ---------------------------- */
export function Timings({ timings, t }) {
  const now = new Date();
  const n = now.getHours() * 60 + now.getMinutes();
  const isNow = (x) => {
    const [oh, om] = x.open_time.split(':').map(Number), [ch, cm] = x.close_time.split(':').map(Number);
    return (!x.days?.length || x.days.includes(now.getDay())) && n >= oh * 60 + om && n < ch * 60 + cm;
  };
  const dayText = (d) => (!d || d.length === 0 || d.length === 7 ? t('allDays') : d.map((i) => DAYS[i]).join(', '));
  return (
    <section id="timings">
      <div className="wrap">
        <Head eyebrow={t('timings')} title={t('darshanTimings')} />
        <div className="glass reveal table-wrap" style={{ maxWidth: 820, margin: '0 auto' }}>
          <table className="table">
            <thead><tr><th>{t('session')}</th><th>{t('days')}</th><th>{t('openTime')}</th><th>{t('closeTime')}</th></tr></thead>
            <tbody>
              {timings.map((x) => (
                <tr key={x.id} className={isNow(x) ? 'now' : ''}>
                  <td><b>{x.label}</b>{isNow(x) && <> <span className="tag">● Open now</span></>}{x.note && <div className="muted" style={{ fontSize: '.85rem' }}>{x.note}</div>}</td>
                  <td>{dayText(x.days)}</td><td>{fmtTime(x.open_time)}</td><td>{fmtTime(x.close_time)}</td>
                </tr>
              ))}
              {!timings.length && <tr><td colSpan="4" className="muted">Timings will be updated soon.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ Poojas ----------------------------- */
const ICONS = ['🪔', '🌺', '🔥', '🍚', '🐚', '🌿', '🕉️', '📿'];
export function Poojas({ poojas, t, onBook }) {
  return (
    <section id="poojas">
      <div className="wrap">
        <Head eyebrow={t('poojas')} title={t('specialPoojas')} />
        <div className="grid g3">
          {poojas.map((p, i) => (
            <div key={p.id} className="card glass tilt pooja reveal">
              <div className="icon">{ICONS[i % ICONS.length]}</div>
              <h3>{p.name}</h3>
              <div className="when">🕰️ {p.schedule}</div>
              <p className="muted">{p.description}</p>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <span className="price">{p.amount ? inr(p.amount) : <small className="muted" style={{ fontSize: '.9rem' }}>{t('anyAmount')}</small>}</span>
                <button className="btn btn--sm btn--gold" onClick={() => onBook(p.name)}>{t('bookPooja')}</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ Events ----------------------------- */
export function Events({ events, t, onOffer }) {
  const list = upcoming(events);
  const feat = list.find((e) => e.featured && e.image_url);
  const rest = list.filter((e) => e !== feat);
  const dt = (v) => new Date(v);
  return (
    <section id="events">
      <div className="wrap">
        <Head eyebrow={t('events')} title={t('upcomingEvents')} />
        {feat && (
          <div className="featured-event glass reveal">
            <img src={feat.image_url} alt={feat.title} loading="lazy" />
            <div className="body">
              <span className="tag">★ Featured</span>
              <h3 style={{ fontSize: '2rem', marginTop: 10 }}>{feat.title}</h3>
              <p className="gold">{fmtDate(feat.starts_at, { weekday: 'long' })} · {fmtTime(dt(feat.starts_at).toTimeString().slice(0, 5))}{feat.ends_at && ` – ${fmtDate(feat.ends_at, { year: undefined })} ${fmtTime(dt(feat.ends_at).toTimeString().slice(0, 5))}`}</p>
              <p className="muted" style={{ whiteSpace: 'pre-line' }}>{feat.description}</p>
              <button className="btn btn--gold" onClick={() => onOffer?.(feat.title)}>🙏 {t('payNow')}</button>
            </div>
          </div>
        )}
        <div className="grid g2">
          {rest.map((e) => (
            <div key={e.id} className="card glass tilt event reveal">
              <div className="date"><small>{dt(e.starts_at).toLocaleString('en-IN', { month: 'short' })}</small><b>{dt(e.starts_at).getDate()}</b><small>{dt(e.starts_at).getFullYear()}</small></div>
              <div>
                <h3>{e.title} {e.featured && <span className="tag">★</span>}</h3>
                <div className="meta">🕰️ {DAYS[dt(e.starts_at).getDay()]}, {fmtTime(dt(e.starts_at).toTimeString().slice(0, 5))}</div>
                <p className="muted" style={{ margin: 0, whiteSpace: 'pre-line' }}>{e.description}</p>
                {onOffer && <button className="btn btn--sm" style={{ marginTop: 10 }} onClick={() => onOffer(e.title)}>🙏 {t('payNow')}</button>}
              </div>
            </div>
          ))}
        </div>
        {!list.length && <p className="muted" style={{ textAlign: 'center' }}>{t('noEvents')}</p>}
      </div>
    </section>
  );
}

/* ------------------------------ Gallery ---------------------------- */
export function Gallery({ items, t }) {
  const cats = useMemo(() => ['All', ...new Set(items.map((i) => i.category).filter(Boolean))], [items]);
  const [cat, setCat] = useState('All');
  const [open, setOpen] = useState(-1);
  const shown = cat === 'All' ? items : items.filter((i) => i.category === cat);

  useEffect(() => {
    if (open < 0) return;
    const k = (e) => {
      if (e.key === 'Escape') setOpen(-1);
      if (e.key === 'ArrowRight') setOpen((o) => (o + 1) % shown.length);
      if (e.key === 'ArrowLeft') setOpen((o) => (o - 1 + shown.length) % shown.length);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, shown.length]);

  // swipe on phones
  const [x0, setX0] = useState(null);
  const swipe = (x1) => { if (x0 == null) return; const d = x1 - x0; if (Math.abs(d) > 50) setOpen((o) => (o + (d < 0 ? 1 : -1) + shown.length) % shown.length); setX0(null); };

  if (!items.length) return null;
  return (
    <section id="gallery">
      <div className="wrap">
        <Head eyebrow={t('gallery')} title="Photo Gallery" />
        <div className="filters reveal">
          {cats.map((c) => <button key={c} className={`chip ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>{c === 'All' ? t('all') : c}</button>)}
        </div>
        <div className="masonry">
          {shown.map((g, i) => (
            <button key={g.id} onClick={() => setOpen(i)} aria-label={`Open photo: ${g.caption || g.category}`}>
              <figure style={{ margin: 0 }}>
                <img src={g.image_url} alt={g.caption || `${g.category} photo`} loading="lazy" />
                {g.caption && <figcaption>{g.caption}</figcaption>}
              </figure>
            </button>
          ))}
        </div>
      </div>
      {open >= 0 && shown[open] && (
        <div className="lightbox" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && setOpen(-1)}
          onTouchStart={(e) => setX0(e.touches[0].clientX)} onTouchEnd={(e) => swipe(e.changedTouches[0].clientX)}>
          <div>
            <img src={shown[open].image_url} alt={shown[open].caption || ''} />
            <p>{shown[open].caption} · {open + 1}/{shown.length}</p>
          </div>
          <button className="btn x" onClick={() => setOpen(-1)} aria-label="Close">✕</button>
          {shown.length > 1 && <>
            <button className="btn nav-l" onClick={() => setOpen((open - 1 + shown.length) % shown.length)} aria-label="Previous">‹</button>
            <button className="btn nav-r" onClick={() => setOpen((open + 1) % shown.length)} aria-label="Next">›</button>
          </>}
        </div>
      )}
    </section>
  );
}

/* ------------------------------ Videos ----------------------------- */
function VideoCard({ v, onPlay }) {
  return (
    <button className="video glass tilt" onClick={() => onPlay(v)} data-tilt="5">
      <div className="thumb">
        <img src={v.thumb} alt="" loading="lazy" />
        <div className="play"><span>▶</span></div>
        {v.short && <span className="tag" style={{ position: 'absolute', top: 10, left: 10 }}>Short</span>}
      </div>
      <div className="info">
        <b>{v.title}</b>
        <small>{v.likes != null && `👍 ${Number(v.likes).toLocaleString('en-IN')}`}{v.published && ` · ${fmtDate(v.published)}`}</small>
      </div>
    </button>
  );
}
export function Player({ v, onClose }) {
  if (!v) return null;
  const sample = String(v.id).startsWith('sample') || String(v.id).startsWith('pop');
  return (
    <div className="lightbox" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && onClose()}>
      {sample ? <div className="card glass" style={{ maxWidth: 420, textAlign: 'center' }}><h3>Sample video</h3><p className="muted">Connect the temple's YouTube channel in Admin → Settings and real videos will play here.</p></div>
        : <iframe className="player" src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0`} title={v.title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />}
      <button className="btn x" onClick={onClose} aria-label="Close">✕</button>
    </div>
  );
}
export function Videos({ yt, s, t }) {
  const [tab, setTab] = useState('latest');
  const [play, setPlay] = useState(null);
  const list = yt?.[tab] || [];
  if (yt && !yt.latest?.length && !yt.popular?.length && !s.youtube_channel_url) return null;
  return (
    <section id="videos">
      <div className="wrap">
        <Head eyebrow="YouTube" title={t('videos')} />
        <div className="tabs reveal">
          <button className={`chip ${tab === 'latest' ? 'on' : ''}`} onClick={() => setTab('latest')}>🆕 {t('latestVideos')}</button>
          <button className={`chip ${tab === 'popular' ? 'on' : ''}`} onClick={() => setTab('popular')}>❤️ {t('mostLiked')}</button>
          {s.youtube_channel_url && <a className="btn btn--sm" href={s.youtube_channel_url} target="_blank" rel="noreferrer">▶ {t('subscribe')}</a>}
        </div>
        {!yt ? <p className="muted" style={{ textAlign: 'center' }}>{t('loading')}</p> : (
          <div className="rail reveal">{list.map((v) => <VideoCard key={v.id} v={v} onPlay={setPlay} />)}</div>
        )}
      </div>
      <Player v={play} onClose={() => setPlay(null)} />
    </section>
  );
}

// Small floating card announcing the newest video, once per visit.
export function VideoToast({ yt, t }) {
  const v = yt?.latest?.[0];
  const [show, setShow] = useState(false);
  const [play, setPlay] = useState(null);
  useEffect(() => {
    if (!v) return;
    try { if (sessionStorage.getItem('sjs-toast') === v.id) return; } catch { /* ignore */ }
    const a = setTimeout(() => setShow(true), 5000);
    const b = setTimeout(() => setShow(false), 20000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [v]);
  const close = () => { setShow(false); try { sessionStorage.setItem('sjs-toast', v.id); } catch { /* ignore */ } };
  if (!v) return null;
  return (
    <>
      {show && (
        <div className="toast glass" role="status">
          <img src={v.thumb} alt="" />
          <div style={{ minWidth: 0 }}>
            <small>● New on YouTube</small>
            <b>{v.title}</b>
            <button className="btn btn--sm" style={{ marginTop: 6, minHeight: 30, padding: '4px 12px' }} onClick={() => { setPlay(v); close(); }}>▶ {t('watch')}</button>
          </div>
          <button className="btn close" onClick={close} aria-label="Dismiss">✕</button>
        </div>
      )}
      <Player v={play} onClose={() => setPlay(null)} />
    </>
  );
}

/* ------------------------------ Posts (any pasted link) ------------- */
// Admin pastes links (mostly YouTube). YouTube plays here, Instagram embeds, anything else is a link card.
const POST_ART = 'data:image/svg+xml;utf8,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'><defs><radialGradient id='g' cx='50%' cy='40%' r='80%'><stop offset='0' stop-color='#5a2f9e'/><stop offset='1' stop-color='#140c26'/></radialGradient></defs><rect width='16' height='9' fill='url(#g)'/></svg>");
export function Posts({ posts, s, t }) {
  const [play, setPlay] = useState(null);
  const items = posts.map((p) => ({ ...p, info: parsePost(p.url) })).filter((p) => p.info).slice(0, 9);
  if (!items.length) return null;
  const vids = items.filter((p) => p.info.kind === 'youtube');
  const insta = items.filter((p) => p.info.kind === 'instagram');
  const links = items.filter((p) => p.info.kind === 'link');
  return (
    <section id="posts" style={{ paddingTop: 0 }}>
      <div className="wrap">
        <Head eyebrow="📌 Posts" title={t('fromInstagram')} sub={t('postsSub')} />
        {vids.length > 0 && (
          <div className="grid posts-grid reveal" style={{ marginBottom: 20 }}>
            {vids.map((p) => (
              <button key={p.id} className="video glass tilt" data-tilt="5" onClick={() => setPlay({ id: p.info.id, title: p.caption || 'Temple video' })}>
                <div className="thumb">
                  <img src={p.info.thumb} alt="" loading="lazy" onError={(e) => { e.currentTarget.src = POST_ART; }} />
                  <div className="play"><span>▶</span></div>
                  <span className="tag" style={{ position: 'absolute', top: 10, left: 10 }}>{p.info.short ? 'Short' : 'YouTube'}</span>
                </div>
                <div className="info"><b>{p.caption || 'Watch on YouTube'}</b><small>{fmtDate(p.created_at)}</small></div>
              </button>
            ))}
          </div>
        )}
        {insta.length > 0 && <div className="insta-grid reveal" style={{ marginBottom: 20 }}>{insta.map((p) => <iframe key={p.id} src={p.info.embed} title={p.caption || 'Instagram post'} loading="lazy" />)}</div>}
        {links.length > 0 && (
          <div className="grid posts-grid reveal">
            {links.map((p) => (
              <a key={p.id} className="card glass tilt post-link" href={p.url} target="_blank" rel="noreferrer">
                <span className="tag">{p.info.label}</span>
                <b>{p.caption || p.info.host}</b>
                <small className="muted">{fmtDate(p.created_at)} · {t('open')} ↗</small>
              </a>
            ))}
          </div>
        )}
        <p style={{ textAlign: 'center', marginTop: 20, display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          {s.youtube_channel_url && <a className="btn" href={s.youtube_channel_url} target="_blank" rel="noreferrer">▶ {t('subscribe')}</a>}
          {s.instagram_url && <a className="btn" href={s.instagram_url} target="_blank" rel="noreferrer">📸 {t('followUs')}</a>}
        </p>
      </div>
      <Player v={play} onClose={() => setPlay(null)} />
    </section>
  );
}

/* ------------------------------ Donate ----------------------------- */
const today = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
// Purposes come only from what the admin has switched on: active donation funds (e.g. General Donation),
// active poojas & sevas, and upcoming published events / festivals. Nothing is hard-coded.
const FALLBACK_PURPOSE = 'Offering'; // used only if the admin has nothing active, so the payment can still be recorded
export function Donate({ s, poojas, events = [], t, preset }) {
  const purposes = useMemo(() => {
    const funds = poojas.filter((p) => p.kind === 'donation').map((p) => p.name);
    const sevas = poojas.filter((p) => p.kind !== 'donation').map((p) => p.name);
    const evs = upcoming(events).map((e) => e.title);
    return [...new Set([...funds, ...sevas, ...evs])];
  }, [poojas, events]);
  const general = purposes[0] || FALLBACK_PURPOSE;
  const blank = () => ({ payer_name: '', phone: '', email: '', gotram: '', amount: '', purpose: general, method: 'UPI', txn_ref: '', paid_at: today(), pooja_date: '', note: '' });
  const [f, setF] = useState(blank);
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [ref, setRef] = useState(null);
  const [qr, setQr] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!preset) return;
    const p = poojas.find((x) => x.name === preset.name);
    setF((o) => ({ ...o, purpose: purposes.includes(preset.name) ? preset.name : general, amount: p?.amount ? String(p.amount) : o.amount }));
    setRef(null);
  }, [preset]); // eslint-disable-line react-hooks/exhaustive-deps

  const upi = upiLink(s, f.amount, `${f.purpose}${f.payer_name ? ' - ' + f.payer_name : ''}`);
  // Use the uploaded QR if there is one, otherwise generate a UPI QR (with the chosen amount) on the fly.
  useEffect(() => {
    if (s.qr_image_url || !upi) { setQr(null); return; }
    QRCode.toDataURL(upi, { margin: 1, width: 480, color: { dark: '#1a0f2e', light: '#ffffff' } }).then(setQr).catch(() => setQr(null));
  }, [upi, s.qr_image_url]);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const copy = async () => { try { await navigator.clipboard.writeText(s.upi_id); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* ignore */ } };

  const submit = async (e) => {
    e.preventDefault(); setErr('');
    if (!/^[+\d][\d\s-]{8,}$/.test(f.phone.trim())) return setErr('Please enter a valid phone number.');
    if (!(Number(f.amount) > 0)) return setErr('Please enter the amount you paid.');
    if (f.method !== 'Cash' && !f.txn_ref.trim() && !file) return setErr('Please add the UPI transaction ID / UTR or attach a screenshot.');
    setBusy(true);
    try { setRef(await api.submitPayment(f, file)); setF(blank()); setFile(null); }
    catch (x) { setErr(x.message); }
    finally { setBusy(false); }
  };

  const quick = [101, 251, 501, 1116];
  return (
    <section id="donate">
      <div className="wrap">
        <Head eyebrow={t('donate')} title={t('donationsTitle')} sub={s.donation_note} />
        <div className="donate-grid">
          <div className="card glass reveal" style={{ textAlign: 'center' }}>
            <h3>📱 {t('scanToPay')}</h3>
            {s.qr_image_url ? <img className="qr" src={s.qr_image_url} alt="Temple UPI QR code" />
              : qr ? <img className="qr" src={qr} alt="Temple UPI QR code" />
              : <div className="qr-empty">QR code will appear once the UPI ID is added in Admin → Settings.</div>}
            {s.payee_name && <p style={{ margin: '0 0 8px' }}><b>{s.payee_name}</b></p>}
            {s.upi_id && (
              <div className="upi-row">
                <code>{s.upi_id}</code>
                <button className="btn btn--sm" onClick={copy}>{copied ? `✓ ${t('copied')}` : t('copy')}</button>
              </div>
            )}
            {upi && <p style={{ marginTop: 14 }}><a className="btn btn--gold" href={upi}>⚡ {t('payWithUpi')}{f.amount ? ` · ${inr(f.amount)}` : ''}</a></p>}
            {upi && !isMobile() && <p className="muted" style={{ fontSize: '.8rem' }}>On a computer? Scan the QR with your phone.</p>}
            {s.bank_details && (
              <div style={{ textAlign: 'left', marginTop: 18 }}>
                <h3 style={{ fontSize: '1.1rem', fontFamily: 'var(--sans)' }}>🏦 {t('bankTransfer')}</h3>
                <div className="bank">{s.bank_details}</div>
              </div>
            )}
          </div>

          <div className="card glass reveal">
            {ref ? (
              <div className="success">
                <img className="success-art" src={SHIVA_TANDAVA} alt="" width="780" height="720" />
                <h3>🙏 {t('thanks')}</h3>
                <p className="muted">{t('yourRef')}</p>
                <div className="ref">{ref}</div>
                <p className="muted">{t('thanksSub')}</p>
                {s.whatsapp && <p><a className="btn" href={wa(s.whatsapp, `Namaskaram. I have submitted my offering. Reference: ${ref}`)} target="_blank" rel="noreferrer">💬 {t('whatsapp')}</a></p>}
                <button className="btn btn--sm" onClick={() => setRef(null)}>{t('another')}</button>
              </div>
            ) : (
              <>
                <h3>✍️ {t('afterPaying')}</h3>
                <p className="muted">{t('afterPayingSub')}</p>
                <form className="form" onSubmit={submit}>
                  <label className="f"><span className="req">{t('name')}</span><input required value={f.payer_name} onChange={set('payer_name')} autoComplete="name" /></label>
                  <label className="f"><span className="req">{t('phone')}</span><input required type="tel" inputMode="tel" value={f.phone} onChange={set('phone')} autoComplete="tel" /></label>
                  {purposes.length > 0 && <label className="f"><span className="req">{t('purpose')}</span>
                    <select value={f.purpose} onChange={(e) => { const p = poojas.find((x) => x.name === e.target.value); setF({ ...f, purpose: e.target.value, amount: p?.amount ? String(p.amount) : f.amount }); }}>
                      {purposes.map((p) => <option key={p}>{p}</option>)}
                    </select>
                  </label>}
                  <label className="f"><span className="req">{t('amount')}</span><input required type="number" min="1" step="1" inputMode="numeric" value={f.amount} onChange={set('amount')} /></label>
                  <div className="full amounts">{quick.map((a) => <button type="button" key={a} className={`chip ${Number(f.amount) === a ? 'on' : ''}`} onClick={() => setF({ ...f, amount: String(a) })}>{inr(a)}</button>)}</div>
                  <label className="f"><span>{t('method')}</span>
                    <select value={f.method} onChange={set('method')}>{['UPI', 'QR', 'Bank Transfer', 'Cash'].map((m) => <option key={m}>{m}</option>)}</select>
                  </label>
                  <label className="f"><span>{t('txnRef')}</span><input value={f.txn_ref} onChange={set('txn_ref')} placeholder="e.g. 433812345678" /></label>
                  <label className="f"><span>{t('paidAt')}</span><input type="datetime-local" value={f.paid_at} onChange={set('paid_at')} /></label>
                  <label className="f"><span>{t('poojaDate')}</span><input type="date" value={f.pooja_date} onChange={set('pooja_date')} /></label>
                  <label className="f"><span>{t('gotram')}</span><input value={f.gotram} onChange={set('gotram')} /></label>
                  <label className="f"><span>{t('email')}</span><input type="email" value={f.email} onChange={set('email')} autoComplete="email" /></label>
                  <label className="f full"><span>{t('screenshot')}</span><input type="file" accept="image/*" onChange={(e) => setFile(e.target.files[0] || null)} /></label>
                  <label className="f full"><span>{t('note')}</span><textarea value={f.note} onChange={set('note')} /></label>
                  {err && <p className="error full">{err}</p>}
                  <div className="full"><button className="btn btn--gold" disabled={busy} style={{ width: '100%' }}>{busy ? t('submitting') : `🙏 ${t('submit')}`}</button></div>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ Location & contact ----------------- */
export function Location({ s, t }) {
  const embed = mapEmbed(s), dir = directions(s);
  return (
    <section id="location">
      <div className="wrap">
        <Head eyebrow={t('location')} title={`${t('location')} & ${t('contact')}`} />
        <div className="grid g2">
          <div className="glass reveal" style={{ padding: 8, minHeight: 360 }}>
            {embed ? <iframe className="map" src={embed} title="Temple location map" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
              : <div className="qr-empty" style={{ width: '100%', height: '100%' }}>Map will appear once the location is set in Admin → Settings.</div>}
          </div>
          <div id="contact" className="card glass tilt reveal">
            <ul className="contact-list">
              {s.address && <li><span className="ic">📍</span><div><b>Address</b><div className="muted" style={{ whiteSpace: 'pre-line' }}>{s.address}</div></div></li>}
              {s.phone && <li><span className="ic">📞</span><div><b>{t('phone')}</b><div><a href={tel(s.phone)}>{s.phone}</a></div></div></li>}
              {s.whatsapp && <li><span className="ic">💬</span><div><b>{t('whatsapp')}</b><div><a href={wa(s.whatsapp)} target="_blank" rel="noreferrer">{s.whatsapp}</a></div></div></li>}
              {s.email && <li><span className="ic">✉️</span><div><b>Email</b><div><a href={`mailto:${s.email}`}>{s.email}</a></div></div></li>}
              <li><span className="ic">🛕</span><div><b>Alaya Committee</b><div className="muted">{s.village}</div></div></li>
            </ul>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {dir && <a className="btn btn--gold" href={dir} target="_blank" rel="noreferrer">🧭 {t('getDirections')}</a>}
              {s.phone && <a className="btn" href={tel(s.phone)}>📞 {t('phoneLabel')}</a>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Footer({ s, t }) {
  return (
    <footer>
      <div className="wrap">
        <div>
          <b style={{ fontFamily: 'var(--serif)', fontSize: '1.2rem', color: 'var(--ink)' }}>ॐ {s.temple_name}</b>
          <div>© {new Date().getFullYear()} {s.village}. Har Har Mahadev.</div>
        </div>
        <div className="socials">
          {s.youtube_channel_url && <a href={s.youtube_channel_url} target="_blank" rel="noreferrer" aria-label="YouTube" title="YouTube"><YouTubeIcon /></a>}
          {s.instagram_url && <a href={s.instagram_url} target="_blank" rel="noreferrer" aria-label="Instagram">📸</a>}
          {s.facebook_url && <a href={s.facebook_url} target="_blank" rel="noreferrer" aria-label="Facebook">f</a>}
          {s.whatsapp && <a href={wa(s.whatsapp)} target="_blank" rel="noreferrer" aria-label="WhatsApp">💬</a>}
          <a href="#top" aria-label="Back to top">↑</a>
        </div>
        {ADMIN_LINK && <a href={ADMIN_LINK} className="muted" style={{ fontSize: '.8rem' }}>Admin</a>}
        {PHOTO_CREDITS.length > 0 && <div className="photo-credits">
          Photos:{' '}
          {PHOTO_CREDITS.map((c, i) => (
            <span key={c.source}>
              {i > 0 && ' · '}
              <a href={c.source} target="_blank" rel="noreferrer">{c.what}</a> by {c.who},{' '}
              {c.licenseUrl ? <a href={c.licenseUrl} target="_blank" rel="noreferrer">{c.license}</a> : c.license}
              {c.note && ` (${c.note})`}
            </span>
          ))}
        </div>}
      </div>
    </footer>
  );
}

// YouTube logo as inline SVG: part of the page itself, so it shows instantly with no file to download.
function YouTubeIcon() {
  return (
    <svg className="yt-icon" viewBox="0 0 28 20" width="24" height="17" aria-hidden="true" focusable="false">
      <path fill="#FF0000" d="M27.4 3.1A3.5 3.5 0 0 0 24.9.6C22.7 0 14 0 14 0S5.3 0 3.1.6A3.5 3.5 0 0 0 .6 3.1C0 5.3 0 10 0 10s0 4.7.6 6.9a3.5 3.5 0 0 0 2.5 2.5C5.3 20 14 20 14 20s8.7 0 10.9-.6a3.5 3.5 0 0 0 2.5-2.5c.6-2.2.6-6.9.6-6.9s0-4.7-.6-6.9Z" />
      <path fill="#FFFFFF" d="M11.2 14.3 18.4 10l-7.2-4.3v8.6Z" />
    </svg>
  );
}
