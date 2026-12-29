import { useEffect, useRef, useState } from 'react';
import { useLang } from '../lib/i18n.jsx';
import { TEMPLE_LINGAM, SHIVA_TANDAVA, HERO_SLIDES } from '../lib/images.js';

/*
  Divine opening sequence (about 9 seconds, skippable):
  0. The night sky and glowing Om from index.html are already on screen (shown before any JS loads)
  1. The temple's own Swamy rises out of the darkness in golden light as the Om fades
  2. The third eye opens on the eye painted on the lingam's band
  3. The view zooms into the eye while the screen goes fully black
  4. Inside, Lord Shiva's cosmic Tandava appears with the mantra and holds for about 4 seconds
  5. A warm glow rises and the website is revealed underneath
  Plays once per browser session. Short fade only if the device asks for reduced motion.

  Rendering rules (Safari drops layers under GPU pressure): only opacity and transform are animated,
  zoom stays at scale(16), no animated filter/mask/blend, and the first scene is unmounted once the
  screen is black. Each phase is switched by a timer below; CSS keys its animations off the phase class.
*/
const PHASES = [
  ['eye', 0],          // lingam rises, eye opens, zoom into it (all CSS, from the moment the photos are ready)
  ['vision', 3800],    // screen is black: first scene unmounted, Tandava + mantra revealed
  ['glow', 8000],      // ~4.2 s hold done: warm glow rises over the scene
  ['leaving', 8500],   // intro fades away, revealing the home page
];
const DONE_AT = 9300;
const REDUCED_DONE_AT = 2200;

// Load and decode the photos before the sequence starts, so nothing pops in mid-animation.
// The decoded images are kept referenced so the browser keeps them ready while the intro runs.
// Resolves false if they fail or take too long (slow network): the intro is then skipped quietly.
const WAIT_MS = 3500;
const keep = [];
function preparePhotos() {
  const load = (src) => {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    keep.push(img);
    return img.decode ? img.decode() : new Promise((ok, no) => { img.onload = ok; img.onerror = no; });
  };
  const needed = Promise.all([load(TEMPLE_LINGAM), load(SHIVA_TANDAVA)]);
  // The first home-page photo, so the site under the intro is complete when it is revealed (not required).
  const hero = load(HERO_SLIDES[0].src).catch(() => {});
  const all = Promise.all([needed, hero]).then(() => true, () => false);
  const timeout = new Promise((r) => setTimeout(() => r(false), WAIT_MS));
  return Promise.race([all, timeout]);
}

export default function Intro({ onDone }) {
  const { t } = useLang();
  const [phase, setPhase] = useState('waiting');
  const done = useRef(false);
  const timers = useRef([]);
  const reached = useRef([]); // phases reached on the timeline (not by skipping); their classes stay on
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  const finish = () => {
    if (done.current) return;
    done.current = true;
    clear();
    setPhase('leaving');
    setTimeout(onDone, 800);
  };

  useEffect(() => {
    let alive = true;
    const root = document.documentElement;
    root.classList.add('intro-active'); // pauses the home page's own background animations underneath
    document.body.style.overflow = 'hidden';

    preparePhotos().then((ok) => {
      if (!alive || done.current) return;
      if (!ok) return finish(); // photos unavailable: fade straight to the site instead of a half-drawn intro
      if (reduced) {
        reached.current.push('vision');
        setPhase('vision');
        timers.current.push(setTimeout(finish, REDUCED_DONE_AT));
        return;
      }
      // The clock starts only once the photos are decoded and on screen.
      PHASES.forEach(([name, at]) => timers.current.push(setTimeout(() => {
        if (done.current) return;
        reached.current.push(name);
        setPhase(name);
      }, at)));
      timers.current.push(setTimeout(() => { if (!done.current) { done.current = true; onDone(); } }, DONE_AT));
    });

    const key = (e) => (e.key === 'Escape' || e.key === 'Enter') && finish();
    window.addEventListener('keydown', key);
    return () => {
      alive = false;
      clear();
      window.removeEventListener('keydown', key);
      document.body.style.overflow = '';
      root.classList.remove('intro-active');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The lingam scene is removed from the page once the screen is black, so the browser stops compositing it.
  const firstScene = !reached.current.includes('vision');
  const cls = ['intro', phase !== 'waiting' && 'intro--ready', phase === 'leaving' && 'intro--leaving', reduced && 'intro--reduced',
    ...reached.current.map((n) => `intro--at-${n}`)].filter(Boolean).join(' ');

  return (
    <div className={cls} role="dialog" aria-label="Om Namah Shivaya">
      <div className="intro__stars" />
      {firstScene && (
        <>
          <div className="intro__om" aria-hidden="true"><span className="splash__om">ॐ</span></div>
          <div className="intro__stage">
            <div className="intro__linga">
              <div className="intro__halo" />
              <img src={TEMPLE_LINGAM} alt="" width="600" height="708" draggable="false" />
              {/* Third eye opens over the painted one, then the view zooms into it */}
              <span className="intro__eye"><i /></span>
            </div>
          </div>
        </>
      )}

      {/* Inside the eye */}
      <div className="intro__void" />
      <div className="intro__vision">
        <div className="intro__light" />
        <div className="intro__reveal">
          <img className="intro__tandava" src={SHIVA_TANDAVA} alt="" width="780" height="720" draggable="false" />
        </div>
        <p className="intro__mantra">ॐ नमः शिवाय<span>Om Namah Shivaya</span></p>
      </div>
      <div className="intro__glow" />

      <button className="intro__skip" onClick={finish}>{t('skip')} ›</button>
    </div>
  );
}
