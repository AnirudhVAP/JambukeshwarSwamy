// Photos used across the site (files live in public/images/).

// The temple's own Swamy, from photos shared by the temple (WhatsApp status chrome and captions cropped off).
// Used by the opening animation. Its painted third eye sits at 51.8% across, 53.4% down (see .intro__linga in global.css).
export const TEMPLE_LINGAM = './images/temple-lingam.webp';

// Home page card: one alankaram after another, cross-fading. Change SLIDE_MS to make each photo stay longer or shorter.
export const SLIDE_MS = 15000;
export const HERO_SLIDES = [
  { src: './images/temple/hero-01.webp', alt: 'Swamy with Om alankaram' },
  { src: './images/temple/hero-02.webp', alt: 'Swamy with vibhuti tripundra' },
  { src: './images/temple/hero-03.webp', alt: 'Harihara alankaram on Shravana nakshatra day' },
  { src: './images/temple/hero-04.webp', alt: 'Rudraksha alankaram, 2nd Karthika Monday' },
  { src: './images/temple/hero-05.webp', alt: 'Sindhuram alankaram, 4th Karthika Monday' },
  { src: './images/temple/hero-06.webp', alt: 'Special alankaram' },
  { src: './images/temple/hero-07.webp', alt: 'Shell alankaram' },
  { src: './images/temple/hero-08.webp', alt: 'Swamy with namam alankaram' },
  { src: './images/temple/hero-09.webp', alt: 'Swamy in the sannidhi' },
  { src: './images/temple/hero-10.webp', alt: 'Sindhuram alankaram in the sannidhi' },
  { src: './images/temple/hero-11.webp', alt: 'Swamy in the sannidhi with offerings' },
];

// Chola bronze Nataraja, photographed by LACMA (public domain). Used inside the opening animation and the donation thank-you.
export const NATARAJA = './images/nataraja.webp';

export const PHOTO_CREDITS = [
  { what: 'Nataraja bronze', who: 'LACMA', license: 'Public domain', source: 'https://commons.wikimedia.org/wiki/File:Shiva_as_the_Lord_of_Dance_LACMA_edit.jpg' },
];
