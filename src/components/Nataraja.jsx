// Stylised Lord Shiva as Nataraja (Ananda Tandava) inside a ring of fire, drawn as luminous strokes.
// Original line artwork made for this app.
const FLAMES = Array.from({ length: 30 }, (_, i) => (i * 360) / 30);

export default function Nataraja({ className = '', color = '#fff', ring = '#ffe3a1' }) {
  return (
    <svg className={className} viewBox="0 0 400 420" aria-hidden="true">
      <defs>
        <filter id="nt-glow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="5" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <radialGradient id="nt-core" cx="50%" cy="48%" r="50%">
          <stop offset="0" stopColor="#3a1d00" stopOpacity=".55" />
          <stop offset=".8" stopColor="#ffd77a" stopOpacity=".12" />
          <stop offset="1" stopColor="#ffd77a" stopOpacity="0" />
        </radialGradient>
        {/* warm amber edge so the white figure reads clearly against the light */}
        <filter id="nt-edge" x="-30%" y="-30%" width="160%" height="160%">
          <feMorphology in="SourceAlpha" operator="dilate" radius="2.5" result="d" />
          <feFlood floodColor="#7a3a00" floodOpacity=".9" />
          <feComposite in2="d" operator="in" result="o" />
          <feGaussianBlur in="o" stdDeviation="1.2" result="ob" />
          <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="g" />
          <feMerge><feMergeNode in="g" /><feMergeNode in="ob" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>

      <circle cx="200" cy="200" r="160" fill="url(#nt-core)" />

      <g filter="url(#nt-glow)" fill="none" stroke={ring} strokeLinecap="round" strokeLinejoin="round">
        {/* Prabha mandala: ring of fire */}
        <g className="nt-ring" stroke={ring}>
          <circle cx="200" cy="200" r="168" strokeWidth="5" />
          <circle cx="200" cy="200" r="158" strokeWidth="1.5" strokeOpacity=".6" />
          {FLAMES.map((a) => (
            <path key={a} transform={`rotate(${a} 200 200)`} d="M200 32 C194 24 196 14 200 6 C204 14 206 24 200 32 Z" fill={ring} stroke="none" />
          ))}
        </g>
      </g>

      <g filter="url(#nt-edge)" fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round">

        {/* Flowing jata (matted locks) streaming out sideways */}
        <g strokeWidth="2.4" strokeOpacity=".9" className="nt-jata">
          <path d="M188 104 C160 92 130 110 100 96 C80 88 64 98 46 92" />
          <path d="M188 110 C158 108 132 126 100 116 C78 110 62 122 42 118" />
          <path d="M189 117 C162 124 140 142 112 136 C90 132 74 146 52 146" />
          <path d="M212 104 C240 92 270 110 300 96 C320 88 336 98 354 92" />
          <path d="M212 110 C242 108 268 126 300 116 C322 110 338 122 358 118" />
          <path d="M211 117 C238 124 260 142 288 136 C310 132 326 146 348 146" />
        </g>

        {/* Crown */}
        <path d="M188 100 C190 78 196 66 200 56 C204 66 210 78 212 100 Z" fill={color} stroke="none" />
        <path d="M206 70 a10 10 0 0 1 10 -6" strokeWidth="2.5" />{/* crescent moon */}

        {/* Head and neck */}
        <circle cx="200" cy="113" r="13" fill={color} stroke="none" />
        <path d="M200 126 V136" strokeWidth="9" />

        {/* Torso: broad chest tapering to a narrow waist */}
        <path d="M172 140 Q200 130 228 140 Q226 158 216 176 Q212 190 210 198 L190 198 Q188 190 184 176 Q174 158 172 140 Z" fill={color} stroke="none" />
        <path d="M178 150 Q200 160 222 150" stroke="#7a3a00" strokeOpacity=".35" strokeWidth="2" />{/* sacred thread hint */}

        {/* Upper right hand (viewer's left): damaru */}
        <path d="M176 146 L142 130" strokeWidth="10" />
        <path d="M142 130 L131 98" strokeWidth="7" />
        <path d="M120 78 L140 78 L130 88 Z M120 98 L140 98 L130 88 Z" fill={color} stroke="none" />

        {/* Upper left hand (viewer's right): agni (fire) */}
        <path d="M224 146 L258 130" strokeWidth="10" />
        <path d="M258 130 L269 100" strokeWidth="7" />
        <path d="M270 94 C262 86 266 74 272 66 C272 76 282 78 278 88 C284 84 284 78 284 74 C292 86 284 98 270 94 Z" fill={color} stroke="none" />

        {/* Front right hand: abhaya mudra (fear not) */}
        <path d="M178 156 L154 174" strokeWidth="9" />
        <path d="M154 174 L159 150" strokeWidth="6.5" />
        <path d="M153 150 Q152 136 160 133 Q168 136 166 150 Z" fill={color} stroke="none" />

        {/* Front left hand: gaja hasta, hanging like an elephant's trunk towards the lifted foot */}
        <path d="M222 156 L244 178" strokeWidth="9" />
        <path d="M244 178 Q258 194 270 200" strokeWidth="6.5" />

        {/* Dhoti flaring in the dance */}
        <path d="M186 196 L214 196 Q232 210 240 226 Q218 222 206 214 Q196 226 172 232 Q176 214 186 196 Z" fill={color} stroke="none" />
        {/* Waist sash streaming out */}
        <path d="M188 202 C162 196 140 210 112 202 C98 198 90 206 78 202" strokeWidth="3" strokeOpacity=".9" />
        <path d="M212 202 C234 208 250 200 266 212" strokeWidth="3" strokeOpacity=".9" />

        {/* Standing right leg, knee bent outward, on Apasmara */}
        <path d="M184 222 L160 256" strokeWidth="14" />
        <path d="M160 256 L176 302" strokeWidth="10" />
        <path d="M176 302 L160 310" strokeWidth="7" />
        {/* Lifted left leg swung across */}
        <path d="M216 220 L250 226" strokeWidth="14" />
        <path d="M250 226 L284 244" strokeWidth="10" />
        <path d="M284 244 L300 240" strokeWidth="7" />

        {/* Apasmara (dwarf of ignorance) under the foot */}
        <path d="M128 322 C150 310 196 310 230 320" strokeWidth="10" />
        <circle cx="121" cy="321" r="9" fill={color} stroke="none" />

        {/* Lotus pedestal (double row of petals) */}
        <g fill={color} stroke="none" opacity=".95">
          {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={`M${200 + i * 26} 350 q-11 -6 0 -22 q11 16 0 22 z`} />
          ))}
        </g>
        <path d="M84 352 Q200 362 316 352" strokeWidth="4" />
        <path d="M100 368 H300" strokeWidth="5" />
      </g>
    </svg>
  );
}
