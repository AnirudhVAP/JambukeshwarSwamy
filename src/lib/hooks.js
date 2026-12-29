import { useEffect, useState } from 'react';

// Fade/tilt sections into view as the page scrolls.
export function useReveal(deps = []) {
  useEffect(() => {
    const els = document.querySelectorAll('.reveal:not(.in)');
    if (!('IntersectionObserver' in window)) { els.forEach((e) => e.classList.add('in')); return; }
    const io = new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

// Gentle 3D tilt that follows the mouse. Desktop only: never runs on touch screens.
export function useTilt(deps = []) {
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const els = [...document.querySelectorAll('.tilt')];
    const move = (e) => {
      const el = e.currentTarget, r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      const max = Number(el.dataset.tilt || 6);
      el.style.transform = `perspective(900px) rotateX(${(-y * max).toFixed(2)}deg) rotateY(${(x * max).toFixed(2)}deg)`;
    };
    const leave = (e) => { e.currentTarget.style.transform = ''; };
    els.forEach((el) => { el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave); });
    return () => els.forEach((el) => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

export function useNow(ms = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const id = setInterval(() => setNow(new Date()), ms); return () => clearInterval(id); }, [ms]);
  return now;
}

export function useScrolled(y = 20) {
  const [s, setS] = useState(false);
  useEffect(() => {
    const f = () => setS(window.scrollY > y);
    f(); window.addEventListener('scroll', f, { passive: true });
    return () => window.removeEventListener('scroll', f);
  }, [y]);
  return s;
}
