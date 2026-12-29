import { useEffect, useRef, useState } from 'react';
import { useLang } from '../lib/i18n.jsx';
import { TEMPLE_LINGAM, NATARAJA } from '../lib/images.js';

/*
  Divine opening sequence (about 8 seconds, skippable):
  0. The night sky and glowing Om from index.html are already on screen (shown before any JS loads)
  1. The temple's own Swamy rises out of the darkness in golden light as the Om fades
  2. The third eye opens on the eye painted on the lingam's band
  3. The view zooms into the black pupil until it fills the screen
  4. Inside, a Chola bronze of Lord Shiva as Nataraja appears in a ring of white light
  5. The light grows to fill the screen and the website is revealed
  Plays once per browser session. Short fade only if the device asks for reduced motion.
*/
const TOTAL = 8200;

// Load and decode both photos before the sequence starts, so nothing pops in mid-animation.
// Resolves false if they fail or take too long (slow network): the intro is then skipped quietly.
const WAIT_MS = 3500;
function preparePhotos() {
  const load = (src) => { const img = new Image(); img.src = src; return img.decode ? img.decode() : new Promise((ok, no) => { img.onload = ok; img.onerror = no; }); };
  const all = Promise.all([load(TEMPLE_LINGAM), load(NATARAJA)]).then(() => true, () => false);
  const timeout = new Promise((r) => setTimeout(() => r(false), WAIT_MS));
  return Promise.race([all, timeout]);
}

export default function Intro({ onDone }) {
  const { t } = useLang();
  const [ready, setReady] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const done = useRef(false);
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const finish = () => {
    if (done.current) return;
    done.current = true;
    setLeaving(true);
    setTimeout(onDone, 700);
  };

  useEffect(() => {
    let timer;
    let alive = true;
    preparePhotos().then((ok) => {
      if (!alive) return;
      if (!ok) return finish(); // photos unavailable: fade straight to the site instead of a half-drawn intro
      setReady(true);
      timer = setTimeout(finish, reduced ? 1600 : TOTAL); // the clock starts only once the photos are on screen
    });
    const key = (e) => (e.key === 'Escape' || e.key === 'Enter') && finish();
    window.addEventListener('keydown', key);
    document.body.style.overflow = 'hidden';
    return () => { alive = false; clearTimeout(timer); window.removeEventListener('keydown', key); document.body.style.overflow = ''; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`intro ${ready ? 'intro--ready' : ''} ${reduced ? 'intro--reduced' : ''} ${leaving ? 'intro--leaving' : ''}`} role="dialog" aria-label="Om Namah Shivaya">
      <div className="intro__stars" />
      <div className="intro__om" aria-hidden="true"><span className="splash__om">ॐ</span></div>
      <div className="intro__stage">
        <div className="intro__linga">
          <div className="intro__halo" />
          <img src={TEMPLE_LINGAM} alt="" width="600" height="708" draggable="false" />
          {/* Third eye opens over the painted one, then the view zooms into its pupil */}
          <span className="intro__eye"><i /></span>
        </div>
      </div>

      {/* Inside the pupil */}
      <div className="intro__void" />
      <div className="intro__vision">
        <div className="intro__light" />
        <img className="intro__nataraja" src={NATARAJA} alt="" width="760" height="976" draggable="false" />
        <p className="intro__mantra">ॐ नमः शिवाय<span>Om Namah Shivaya</span></p>
      </div>
      <div className="intro__flood" />

      <button className="intro__skip" onClick={finish}>{t('skip')} ›</button>
    </div>
  );
}
