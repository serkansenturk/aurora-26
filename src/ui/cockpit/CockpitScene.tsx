// Decorative layers of the cockpit stage (1440 × 810): panoramic space and Earth outside,
// sleek expanded canopy frame and dashboard shell inside. Everything here is aria-hidden.
import { artUrl } from '../art';
import { CosmicSnow, OrbitalSleigh } from './ChristmasMagic';
import { EarthCanvas } from './EarthCanvas';

/** Expanded panoramic window panes cut out of the cabin interior (stage coordinates). */
const PANES = [
  'M364 150 L1076 150 Q1098 152 1102 174 L1118 444 L322 444 L338 174 Q342 152 364 150 Z', // wide centre
  'M24 186 Q26 166 48 164 L316 152 L298 448 L24 468 Z', // wide left wing
  'M1124 152 L1392 164 Q1414 166 1416 186 L1416 468 L1142 448 Z', // wide right wing
  'M92 52 L532 24 L520 132 L114 146 Z', // panoramic top left
  'M556 22 L884 22 L896 130 L544 130 Z', // panoramic top centre
  'M908 24 L1348 52 L1326 146 L920 132 Z', // panoramic top right
];

export function SpaceBackdrop({ reducedMotion = false }: { reducedMotion?: boolean }) {
  return (
    <div className="space-view absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="space-nebula absolute inset-0" />
      <img src={artUrl('space-aurora.jpg')} alt="" className="space-aurora-img" decoding="async" />
      <div className="space-aurora-veil absolute inset-0" />
      <div className="space-stars absolute inset-0" />
      <div className="space-stars space-stars-2 absolute inset-0" />
      {!reducedMotion && (
        <div className="shooting-stars absolute inset-0">
          <span className="meteor meteor-1" />
          <span className="meteor meteor-2" />
          <span className="meteor meteor-3" />
        </div>
      )}
      {!reducedMotion && (
        <div className="ambient-traffic pointer-events-none absolute inset-x-0 top-0 overflow-hidden" style={{ height: 280 }}>
          <img src={artUrl('escort-shuttle.png')} alt="" className="ambient-shuttle" decoding="async" />
        </div>
      )}
      <OrbitalSleigh reducedMotion={reducedMotion} />
      <CosmicSnow reducedMotion={reducedMotion} />
      <div className="warp-lines absolute inset-0" />
      <div className="earth">
        <EarthCanvas reducedMotion={reducedMotion} />
        <div className="earth-aurora" />
        <div className="earth-shade" />
      </div>
    </div>
  );
}

/** Part of Aurora-26 seen through the upper left windows: truss and a solar array wing. */
export function StationTruss() {
  const cells = Array.from({ length: 7 }, (_, i) => i);
  return (
    <svg className="truss absolute" aria-hidden="true" style={{ left: 0, top: 0 }} width="760" height="240" viewBox="0 0 760 240">
      <defs>
        <linearGradient id="solar" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1d3a6e" />
          <stop offset="0.45" stopColor="#2d5aa8" />
          <stop offset="0.5" stopColor="#8fb3ec" />
          <stop offset="0.56" stopColor="#2a4f94" />
          <stop offset="1" stopColor="#13284f" />
        </linearGradient>
        <linearGradient id="metal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c9ced6" />
          <stop offset="1" stopColor="#5b6472" />
        </linearGradient>
      </defs>
      <g transform="rotate(-10 0 120) translate(0 -24)">
        <rect x="-20" y="108" width="490" height="16" fill="url(#metal)" />
        {cells.map((i) => (
          <path key={i} d={`M${i * 68} 108 L${i * 68 + 34} 124 L${i * 68 + 68} 108`} fill="none" stroke="#3f4754" strokeWidth="1.8" />
        ))}
        <rect x="460" y="101" width="30" height="30" rx="4" fill="#9aa3b0" stroke="#4b5563" />
        {/* solar wing */}
        <g transform="translate(210 28) rotate(4)">
          <rect x="0" y="0" width="196" height="72" fill="url(#solar)" stroke="#c7d2fe" strokeOpacity="0.4" />
          {Array.from({ length: 8 }, (_, i) => (
            <line key={`v${i}`} x1={i * 24.5 + 24} y1="0" x2={i * 24.5 + 24} y2="72" stroke="#0b1530" strokeWidth="1.4" />
          ))}
          {[24, 48].map((y) => (
            <line key={y} x1="0" y1={y} x2="196" y2={y} stroke="#0b1530" strokeWidth="1" />
          ))}
          <rect x="94" y="72" width="8" height="10" fill="#8b93a1" />
        </g>
        <circle cx="475" cy="116" r="3" className="truss-beacon" />
      </g>
    </svg>
  );
}

export function CanopyFrame() {
  const cut = PANES.join(' ');
  return (
    <svg className="absolute inset-0" width="1440" height="810" viewBox="0 0 1440 810" aria-hidden="true">
      <defs>
        <linearGradient id="cabin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a1f29" />
          <stop offset="0.6" stopColor="#11151d" />
          <stop offset="1" stopColor="#0a0d12" />
        </linearGradient>
        <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#bae6fd" stopOpacity="0.06" />
          <stop offset="0.32" stopColor="#bae6fd" stopOpacity="0" />
          <stop offset="0.46" stopColor="#e0f2fe" stopOpacity="0.05" />
          <stop offset="0.52" stopColor="#e0f2fe" stopOpacity="0" />
          <stop offset="1" stopColor="#0c4a6e" stopOpacity="0.1" />
        </linearGradient>
        <linearGradient id="glass-sheen" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0" stopColor="#e0f2fe" stopOpacity="0" />
          <stop offset="0.46" stopColor="#bae6fd" stopOpacity="0.09" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.14" />
          <stop offset="0.54" stopColor="#bae6fd" stopOpacity="0.07" />
          <stop offset="1" stopColor="#e0f2fe" stopOpacity="0" />
        </linearGradient>
        <clipPath id="panes-clip">
          <path d={cut} />
        </clipPath>
        <pattern id="hazard" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="7" height="14" fill="#facc15" />
          <rect x="7" width="7" height="14" fill="#111" />
        </pattern>
        <linearGradient id="rim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#64748b" />
          <stop offset="1" stopColor="#283140" />
        </linearGradient>
        <pattern id="plates" width="180" height="120" patternUnits="userSpaceOnUse">
          <rect width="180" height="120" fill="none" stroke="#05070a" strokeWidth="2" />
          <line x1="0" y1="1.5" x2="180" y2="1.5" stroke="#2f3746" strokeWidth="1" />
          <circle cx="8" cy="8" r="1.5" fill="#3a4352" />
          <circle cx="172" cy="8" r="1.5" fill="#3a4352" />
          <circle cx="8" cy="112" r="1.5" fill="#3a4352" />
          <circle cx="172" cy="112" r="1.5" fill="#3a4352" />
        </pattern>
        <linearGradient id="dash" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a313d" />
          <stop offset="0.08" stopColor="#1b212b" />
          <stop offset="1" stopColor="#0b0e13" />
        </linearGradient>
      </defs>

      {/* Glass base tint + animated sweeping starlight reflection */}
      {PANES.map((d, i) => (
        <path key={`g${i}`} d={d} fill="url(#glass)" />
      ))}
      <g clipPath="url(#panes-clip)">
        <rect x="-420" y="0" width="420" height="500" fill="url(#glass-sheen)" className="canopy-glass-sheen" />
        {/* Delicate winter frost crystals in the outer canopy corners */}
        <g className="window-frost" stroke="#bae6fd" strokeWidth="1.2" fill="none" strokeLinecap="round">
          <path d="M26 196 L56 174 M34 188 L46 198 M44 182 L40 168 M54 176 L72 172" />
          <path d="M1414 196 L1384 174 M1406 188 L1394 198 M1396 182 L1400 168 M1386 176 L1368 172" />
          <path d="M104 62 L132 52 M116 58 L120 72 M1336 62 L1308 52 M1324 58 L1320 72" />
        </g>
      </g>

      {/* Slim aerodynamic cabin interior with expanded window panes cut out */}
      <path d={`M0 0 H1440 V810 H0 Z ${cut}`} fill="url(#cabin)" fillRule="evenodd" />
      <path d={`M0 0 H1440 V810 H0 Z ${cut}`} fill="url(#plates)" fillRule="evenodd" opacity="0.5" />
      <CabinDetail />

      {/* Sleek pane rims with subtle rivets */}
      {PANES.map((d, i) => (
        <g key={i}>
          <path d={d} fill="none" stroke="#06080c" strokeWidth="11" strokeLinejoin="round" opacity="0.55" />
          <path d={d} fill="none" stroke="url(#rim)" strokeWidth="6.5" strokeLinejoin="round" />
          <path d={d} fill="none" stroke="#07090d" strokeWidth="2" strokeLinejoin="round" />
          <path d={d} fill="none" stroke="#7b8596" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="0 24" />
        </g>
      ))}

      {/* Compact overhead crown strip & edge cabin lights */}
      <rect x="612" y="0" width="216" height="22" rx="5" fill="#0d1016" stroke="#2c3442" />
      <rect x="8" y="88" width="68" height="7" rx="3" className="cabin-light" transform="rotate(-12 8 88)" />
      <rect x="1364" y="74" width="68" height="7" rx="3" className="cabin-light" transform="rotate(12 1432 74)" />
      {[
        [324, 146],
        [1108, 146],
        [534, 132],
        [898, 132],
        [314, 304],
        [1118, 304],
      ].map(([x, y], i) => (
        <rect key={i} x={x} y={y} width="6" height="14" rx="2" className="amber-light" />
      ))}
      {[640, 668, 696, 744, 772, 800].map((x, i) => (
        <circle key={x} cx={x} cy="11" r="3" className={i % 3 === 0 ? 'fill-red-400' : 'fill-cyan-300'} />
      ))}

      {/* Dashboard shell with padded glare shield */}
      <path d="M0 486 L250 470 Q720 432 1190 470 L1440 486 V810 H0 Z" fill="url(#dash)" />
      <path d="M0 486 L250 470 Q720 432 1190 470 L1440 486 V810 H0 Z" fill="url(#plates)" opacity="0.35" />
      <path d="M0 474 L250 458 Q720 420 1190 458 L1440 474 L1440 488 L1190 472 Q720 434 250 472 L0 488 Z" fill="#161b24" stroke="#4b5566" strokeWidth="1.5" />
      <path d="M0 486 L250 470 Q720 432 1190 470 L1440 486" fill="none" stroke="#5b6577" strokeWidth="2" />
      <path d="M0 492 L250 476 Q720 438 1190 476 L1440 492" fill="none" stroke="#06080b" strokeWidth="2" />
      {[362, 1078].map((x) => (
        <g key={x}>
          <rect x={x - 4} y="502" width="8" height="298" rx="3" fill="#0d1117" stroke="#2a313d" />
          {[522, 602, 682, 762].map((y) => (
            <circle key={y} cx={x} cy={y} r="2" fill="#4b5566" />
          ))}
        </g>
      ))}
    </svg>
  );
}

/** Slim cabin greebles tucked into the narrow framing beams so maximum space shows through. */
function CabinDetail() {
  return (
    <g>
      {/* Slim header band between upper and main panoramic windows */}
      <rect x="590" y="133" width="260" height="15" rx="3" fill="#0f131a" stroke="#2c3442" />
      <text x="720" y="144" textAnchor="middle" className="cabin-text">GNC · AURORA-26 · DOCK-B</text>

      {/* Compact LED status clusters on the slim left/right upper corners */}
      {[12, 26, 40, 54].map((x, i) => (
        <circle key={`l${x}`} cx={x} cy={136} r="2.2" className={i % 2 === 0 ? 'panel-led' : 'panel-led-amber'} />
      ))}
      {[1386, 1400, 1414, 1428].map((x, i) => (
        <circle key={`r${x}`} cx={x} cy={136} r="2.2" className={i % 2 === 0 ? 'panel-led' : 'panel-led-amber'} />
      ))}

      {/* Subtle hazard stripes under the expanded side windows */}
      <path d="M26 470 L296 451 L296 459 L26 478 Z" fill="url(#hazard)" opacity="0.52" />
      <path d="M1144 451 L1414 470 L1414 478 L1144 459 Z" fill="url(#hazard)" opacity="0.52" />
    </g>
  );
}

/** Animated multi-ring holographic centre-glass flight HUD reticle. */
export function Reticle() {
  return (
    <svg className="reticle absolute" style={{ left: 626, top: 244, width: 188, height: 84 }} viewBox="0 0 220 130" aria-hidden="true">
      {/* Outer pitch arcs */}
      <path d="M36 12 Q8 65 36 118" className="reticle-arc" />
      <path d="M184 12 Q212 65 184 118" className="reticle-arc" />
      {/* Slowly rotating orbital target ring */}
      <circle cx="110" cy="65" r="32" strokeDasharray="8 8" className="reticle-ring-outer" />
      <circle cx="110" cy="65" r="18" strokeDasharray="4 6" className="reticle-ring-inner" />
      {/* Center diamond lock */}
      <polygon points="110,55 120,65 110,75 100,65" className="reticle-core" />
      <circle cx="110" cy="65" r="2.5" className="reticle-dot" />
      {/* Horizon crosshairs */}
      <line x1="60" y1="65" x2="90" y2="65" />
      <line x1="130" y1="65" x2="160" y2="65" />
      <line x1="110" y1="22" x2="110" y2="45" />
      <line x1="110" y1="85" x2="110" y2="108" />
      {/* Altitude / pitch ticks */}
      {[24, 44, 65, 86, 106].map((y) => (
        <g key={y}>
          <line x1="20" y1={y} x2="29" y2={y} opacity="0.7" />
          <line x1="191" y1={y} x2="200" y2={y} opacity="0.7" />
        </g>
      ))}
    </svg>
  );
}
