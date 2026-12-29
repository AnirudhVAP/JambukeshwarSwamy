// Golden Shivalingam emblem used in the hero.
export default function Linga({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 400 420" aria-hidden="true">
      <defs>
        <linearGradient id="lg-gold" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7a4a10" /><stop offset=".3" stopColor="#f2c14e" />
          <stop offset=".5" stopColor="#fff1c2" /><stop offset=".75" stopColor="#e0a43a" /><stop offset="1" stopColor="#6a3c0a" />
        </linearGradient>
        <linearGradient id="lg-base" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffd77a" /><stop offset="1" stopColor="#8a5410" />
        </linearGradient>
        <radialGradient id="lg-glow" cx="50%" cy="40%" r="50%">
          <stop offset="0" stopColor="#ffd77a" stopOpacity=".5" /><stop offset="1" stopColor="#ffd77a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="200" cy="190" r="190" fill="url(#lg-glow)" />
      <path d="M50 320 Q200 292 350 320 L360 342 Q200 372 40 342 Z" fill="url(#lg-base)" />
      <path d="M350 320 L392 312 Q398 322 390 330 L360 342 Z" fill="#c78a2a" />
      <path d="M70 350 Q200 376 330 350 L320 392 Q200 414 80 392 Z" fill="url(#lg-base)" opacity=".85" />
      <path d="M128 322 V170 C128 72 272 72 272 170 V322 Z" fill="url(#lg-gold)" />
      <g stroke="#fffaf0" strokeWidth="7" strokeLinecap="round" fill="none" opacity=".95">
        <path d="M146 182 Q200 191 254 182" /><path d="M144 200 Q200 209 256 200" /><path d="M146 218 Q200 227 254 218" />
      </g>
      <circle cx="200" cy="200" r="7" fill="#c2185b" />
      <path d="M200 120 C210 132 210 152 200 164 C190 152 190 132 200 120 Z" fill="#3a1a00" stroke="#fff1c2" strokeWidth="2" />
      <circle cx="200" cy="142" r="5" fill="#ff7a1a" />
      {/* Bilva leaves */}
      <g fill="#3f8f3a" stroke="#1f5a1c" strokeWidth="1.5">
        <path d="M200 92 C188 70 196 56 200 50 C204 56 212 70 200 92 Z" />
        <path d="M200 92 C178 86 170 70 170 64 C178 64 194 70 200 92 Z" />
        <path d="M200 92 C222 86 230 70 230 64 C222 64 206 70 200 92 Z" />
      </g>
    </svg>
  );
}
