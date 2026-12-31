import { useEffect, useMemo, useState } from 'react';
import Intro from '../components/Intro.jsx';
import { HERO_SLIDES, SLIDE_MS } from '../lib/images.js';
import { useLang, LANGS } from '../lib/i18n.jsx';
import { useReveal, useTilt, useNow, useScrolled } from '../lib/hooks.js';
import * as api from '../lib/api.js';
import { templeStatus, todayTimings, fmtTime, nextFeatured, splitCountdown, fmtDate, sameDay } from '../lib/time.js';
import { directions, tel, wa } from '../lib/links.js';
import { About, Timings, Poojas, Events, Gallery, Videos, Posts, Donate, Location, Footer, VideoToast } from './Sections.jsx';

const INTRO_KEY = 'sjs-intro-seen';
const introSeen = () => { try { return sessionStorage.getItem(INTRO_KEY) === '1'; } catch { return false; } };

export default function Home() {
  const { t, lang, setLang } = useLang();
  const [intro, setIntro] = useState(() => !introSeen());
  const [data, setData] = useState(null);
  const [yt, setYt] = useState(null);
  const [menu, setMenu] = useState(false);
  const [purpose, setPurpose] = useState(null); // preselected pooja for the payment form
  const scrolled = useScrolled();

  useEffect(() => {
    Promise.all([
      api.getSettings(), api.list('timings'), api.list('poojas', { publicOnly: true }),
      api.list('events', { publicOnly: true }), api.list('gallery'), api.list('posts', { publicOnly: true }),
    ]).then(([settings, timings, poojas, events, gallery, insta]) => setData({ settings, timings, poojas, events, gallery, insta }))
      .catch((e) => setData({ error: e.message }));
    api.getYouTube().then(setYt).catch(() => setYt({ latest: [], popular: [] }));
  }, []);

  // In-page links (#donate, #timings…) scroll smoothly instead of changing the router hash.
  useEffect(() => {
    const onClick = (e) => {
      const a = e.target.closest?.('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute('href').slice(1);
      if (!id || id.startsWith('/')) return;
      const el = document.getElementById(id);
      if (el) { e.preventDefault(); el.scrollIntoView({ behavior: 'smooth' }); }
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);

  useReveal([data, intro]);
  useTilt([data, intro]);

  const endIntro = () => { try { sessionStorage.setItem(INTRO_KEY, '1'); } catch { /* ignore */ } setIntro(false); };
  const book = (name) => { setPurpose({ name, at: Date.now() }); document.getElementById('donate')?.scrollIntoView({ behavior: 'smooth' }); };

  const s = data?.settings || {};
  const sevas = (data?.poojas || []).filter((p) => p.kind !== 'donation'); // donation funds only appear in the donation form
  const nav = [['about', t('about')], ['timings', t('timings')], ...(data && !sevas.length ? [] : [['poojas', t('poojas')]]), ['events', t('events')],
    ['gallery', t('gallery')], ['videos', t('videos')], ['location', t('location')], ['contact', t('contact')]];

  return (
    <>
      {intro && <Intro onDone={endIntro} />}
      <div className="cosmos"><div className="orb orb--a" /><div className="orb orb--b" /></div>

      {api.DEMO && <div className="demo-ribbon">Demo preview · sample data · payments are not real</div>}
      <TopBar data={data} t={t} lang={lang} setLang={setLang} />

      <header className={`nav ${scrolled ? 'scrolled' : ''}`}>
        <div className="wrap">
          <a href="#top" className="brand" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>
            <img src="./logo.webp" alt="" width="40" height="40" />
            <span><b>{s.temple_name || 'Sri Jambukeswara Swamy Sivalayam'}</b><small>{s.village || 'Mangalam Gramam'}</small></span>
          </a>
          <nav className={`links ${menu ? 'open' : ''}`} onClick={() => setMenu(false)}>
            {nav.map(([id, label]) => <a key={id} href={`#${id}`} onClick={(e) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); }}>{label}</a>)}
          </nav>
          <div style={{ display: 'flex', gap: 8 }}>
            <a className="btn btn--gold btn--sm donate-top" href="#donate" onClick={(e) => { e.preventDefault(); book(null); }}>🙏 {t('donate')}</a>
            <button className="btn btn--sm burger" aria-expanded={menu} aria-label={t('menu')} onClick={() => setMenu((m) => !m)}>{menu ? '✕' : '☰'} </button>
          </div>
        </div>
      </header>

      <main id="top">
        <Hero s={s} t={t} />
        <LiveStrip data={data} t={t} />
        {data?.error && <div className="wrap"><p className="error">Could not load temple data: {data.error}</p></div>}
        {data && !data.error && (
          <>
            <About s={s} t={t} />
            <Timings timings={data.timings} t={t} />
            {sevas.length > 0 && <Poojas poojas={sevas} t={t} onBook={book} />}
            <Events events={data.events} t={t} onOffer={book} />
            <Gallery items={data.gallery} t={t} />
            <Videos yt={yt} s={s} t={t} />
            <Posts posts={data.insta} s={s} t={t} />
            <Donate s={s} poojas={data.poojas} events={data.events} t={t} preset={purpose} />
            <Location s={s} t={t} />
          </>
        )}
      </main>
      <Footer s={s} t={t} />

      <nav className="mbar glass" aria-label="Quick actions">
        <a href={tel(s.phone) || '#contact'}><span>📞</span>{t('phoneLabel')}</a>
        <a href={directions(s) || '#location'} target="_blank" rel="noreferrer"><span>🧭</span>{t('location')}</a>
        <a href="#events" onClick={(e) => { e.preventDefault(); document.getElementById('events')?.scrollIntoView({ behavior: 'smooth' }); }}><span>🪔</span>{t('events')}</a>
        <a className="hl" href="#donate" onClick={(e) => { e.preventDefault(); book(null); }}><span>🙏</span>{t('donate')}</a>
      </nav>

      {!intro && yt && <VideoToast yt={yt} t={t} />}
    </>
  );
}

function TopBar({ data, t, lang, setLang }) {
  const now = useNow(30000);
  const st = data?.timings ? templeStatus(data.timings, now) : null;
  const nf = data?.events ? nextFeatured(data.events, now) : null;
  return (
    <div className="topbar">
      <div className="wrap">
        <div className="live">
          <span><i className={`dot ${st?.open ? 'open' : ''}`} />{st ? st.label : t('loading')}</span>
          {nf && <span>🪔 {t('nextFestival')}: <b className="gold">{nf.title}</b> · {fmtDate(nf.starts_at, { year: undefined })}</span>}
        </div>
        <select className="lang" value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Language">
          {LANGS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
    </div>
  );
}

function Hero({ s, t }) {
  const dir = directions(s);
  return (
    <section className="hero">
      <div className="wrap">
        <div className="reveal">
          <span className="eyebrow">{s.village || 'Mangalam Gramam'}</span>
          <h1>{s.tagline || 'Om Namah Shivaya'}</h1>
          <p className="te">{s.temple_name_te || 'శ్రీ జంబుకేశ్వర స్వామి శివాలయం'}</p>
          <p className="lead">{s.temple_name || 'Sri Jambukeswara Swamy Sivalayam'}. Darshan, abhishekam, festivals and offerings, now online for every devotee.</p>
          <div className="cta">
            <a className="btn btn--gold" href="#timings">🕉️ {t('viewTimings')}</a>
            <a className="btn" href="#donate">🙏 {t('payNow')}</a>
            {dir && <a className="btn" href={dir} target="_blank" rel="noreferrer">🧭 {t('getDirections')}</a>}
          </div>
        </div>
        <div className="hero-art reveal">
          <div className="plate glass tilt" data-tilt="10"><HeroSlides /></div>
          <div className="badge badge--a glass depth"><b>{s.devotees_count || '10000+'}</b>{t('devotees')}</div>
          <div className="badge badge--b glass depth"><b>ॐ</b>Har Har Mahadev</div>
        </div>
      </div>
    </section>
  );
}

function LiveStrip({ data, t }) {
  const now = useNow(1000);
  const timings = data?.timings || [];
  const today = useMemo(() => todayTimings(timings, now), [timings, now.getDate()]); // eslint-disable-line react-hooks/exhaustive-deps
  const d = now.getDay();
  const todaysPoojas = (data?.poojas || []).filter((p) => p.kind !== 'donation' && p.days?.includes(d));
  const todaysEvents = (data?.events || []).filter((e) => sameDay(e.starts_at, now));
  const nf = data?.events ? nextFeatured(data.events, now) : null;
  const c = nf ? splitCountdown(nf.starts_at, now) : null;
  const L = !data;
  return (
    <div className="live-strip">
      <div className="wrap grid g3">
        <div className="card glass tilt reveal">
          <h3>🕰️ {t('todayTimings')}</h3>
          {L ? <p className="muted">{t('loading')}</p> : today.length ? (
            <ul>{today.map((x) => <li key={x.id}><span>{x.label}</span><b>{fmtTime(x.open_time)} – {fmtTime(x.close_time)}</b></li>)}</ul>
          ) : <p className="muted">{t('closedToday')}</p>}
        </div>
        <div className="card glass tilt reveal">
          <h3>🪔 {t('todayPoojas')}</h3>
          {L ? <p className="muted">{t('loading')}</p> : (todaysEvents.length + todaysPoojas.length) ? (
            <ul>
              {todaysEvents.map((e) => <li key={e.id}><span>{e.title}</span><b>{fmtTime(new Date(e.starts_at).toTimeString().slice(0, 5))}</b></li>)}
              {todaysPoojas.map((p) => <li key={p.id}><span>{p.name}</span><small className="muted">{p.schedule}</small></li>)}
            </ul>
          ) : <p className="muted">{t('none')}</p>}
        </div>
        <div className="card glass tilt reveal">
          <h3>🔱 {t('nextFestival')}</h3>
          {L ? <p className="muted">{t('loading')}</p> : nf ? (
            <>
              <div><b style={{ fontFamily: 'var(--serif)', fontSize: '1.3rem' }}>{nf.title}</b> <small className="muted">· {fmtDate(nf.starts_at)}</small></div>
              <div className="count" aria-live="off">
                <div><b>{c.d}</b><small>{t('days')}</small></div><div><b>{c.h}</b><small>{t('hrs')}</small></div>
                <div><b>{c.m}</b><small>{t('min')}</small></div><div><b>{String(c.s).padStart(2, '0')}</b><small>{t('sec')}</small></div>
              </div>
            </>
          ) : <p className="muted">{t('noEvents')}</p>}
        </div>
      </div>
    </div>
  );
}


// The temple's alankaram photos, cross-fading one after another (each stays SLIDE_MS).
// Only the photo on screen and the next one are downloaded; the next is decoded before the fade so it never pops in.
function HeroSlides() {
  const [cur, setCur] = useState(0);
  const [tick, setTick] = useState(0); // re-arms the timer when a round is skipped
  const [shown, setShown] = useState([0]); // indexes that have been loaded, so they stay in the DOM for the fade
  useEffect(() => {
    if (HERO_SLIDES.length < 2) return;
    let alive = true;
    const timer = setTimeout(() => {
      if (document.hidden) { setTick((t) => t + 1); return; } // tab in background: skip this round
      const next = (cur + 1) % HERO_SLIDES.length;
      const img = new Image();
      img.src = HERO_SLIDES[next].src;
      (img.decode ? img.decode() : Promise.resolve()).catch(() => {}).then(() => {
        if (!alive) return;
        setShown((s) => (s.includes(next) ? s : [...s, next]));
        requestAnimationFrame(() => alive && setCur(next));
      });
    }, SLIDE_MS);
    return () => { alive = false; clearTimeout(timer); };
  }, [cur, tick]);
  return (
    <div className="hero-slides">
      {HERO_SLIDES.map((p, i) => shown.includes(i) && (
        <img key={p.src} src={p.src} alt={i === cur ? p.alt : ''} aria-hidden={i !== cur} className={i === cur ? 'on' : ''}
          width="640" height="640" decoding="async" draggable="false" />
      ))}
    </div>
  );
}
