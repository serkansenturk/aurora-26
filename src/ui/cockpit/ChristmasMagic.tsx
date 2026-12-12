import { artUrl } from '../art';

// Deterministic space-Christmas snow / stardust motes (no Math.random so SSR stays pure).
const MOTES = Array.from({ length: 34 }, (_, i) => {
  const s1 = ((i * 73 + 19) % 97) / 97;
  const s2 = ((i * 41 + 11) % 89) / 89;
  const s3 = ((i * 29 + 7) % 53) / 53;
  return {
    id: i,
    left: `${(s1 * 96 + 2).toFixed(2)}%`,
    size: i % 5 === 0 ? 4 : i % 2 === 0 ? 2.5 : 1.8,
    duration: `${(9 + s2 * 11).toFixed(1)}s`,
    delay: `${(-s3 * 16).toFixed(1)}s`,
    drift: `${((s3 - 0.5) * 44).toFixed(0)}px`,
    gold: i % 4 === 0,
  };
});

/** Soft cosmic snow & golden stardust drifting outside the cockpit windows. */
export function CosmicSnow({ reducedMotion = false }: { reducedMotion?: boolean }) {
  if (reducedMotion) return null;
  return (
    <div className="cosmic-snow pointer-events-none absolute inset-x-0 top-0 overflow-hidden" style={{ height: 470 }} aria-hidden="true">
      {MOTES.map((m) => (
        <span
          key={m.id}
          className={`snow-mote ${m.gold ? 'snow-mote-gold' : ''}`}
          style={{
            left: m.left,
            width: m.size,
            height: m.size,
            animationDuration: m.duration,
            animationDelay: m.delay,
            ['--drift' as string]: m.drift,
          }}
        />
      ))}
    </div>
  );
}

/** Luminous orbital Santa sleigh gliding periodically across the starry canopy horizon. */
export function OrbitalSleigh({ reducedMotion = false }: { reducedMotion?: boolean }) {
  if (reducedMotion) return null;
  return (
    <div className="sleigh-track pointer-events-none absolute inset-x-0 top-0 overflow-hidden" style={{ height: 340 }} aria-hidden="true">
      <div className="sleigh-glide">
        <img src={artUrl('santa-sleigh.png')} alt="" className="sleigh-sprite" decoding="async" />
      </div>
    </div>
  );
}

// Festive string lights draped along the expanded panoramic cockpit canopy arch.
const ARCH_LIGHTS: Array<{ x: number; y: number; color: string; delay: string }> = [
  { x: 356, y: 152, color: '#f87171', delay: '0s' },
  { x: 416, y: 150, color: '#fde047', delay: '0.35s' },
  { x: 476, y: 150, color: '#34d399', delay: '0.7s' },
  { x: 536, y: 150, color: '#38bdf8', delay: '1.05s' },
  { x: 596, y: 150, color: '#f87171', delay: '1.4s' },
  { x: 656, y: 150, color: '#fde047', delay: '1.75s' },
  { x: 720, y: 150, color: '#34d399', delay: '0.2s' },
  { x: 784, y: 150, color: '#38bdf8', delay: '0.55s' },
  { x: 844, y: 150, color: '#f87171', delay: '0.9s' },
  { x: 904, y: 150, color: '#fde047', delay: '1.25s' },
  { x: 964, y: 150, color: '#34d399', delay: '1.6s' },
  { x: 1024, y: 150, color: '#38bdf8', delay: '1.95s' },
  { x: 1084, y: 152, color: '#f87171', delay: '0.4s' },
  // Left & right expanded panoramic wing window festive accents
  { x: 56, y: 168, color: '#fde047', delay: '0.3s' },
  { x: 122, y: 164, color: '#34d399', delay: '0.9s' },
  { x: 194, y: 160, color: '#f87171', delay: '1.5s' },
  { x: 268, y: 156, color: '#38bdf8', delay: '0.6s' },
  { x: 1172, y: 156, color: '#38bdf8', delay: '0.6s' },
  { x: 1246, y: 160, color: '#f87171', delay: '1.5s' },
  { x: 1318, y: 164, color: '#34d399', delay: '0.9s' },
  { x: 1384, y: 168, color: '#fde047', delay: '0.3s' },
];

/** String of warm Christmas fairy lights tucked along the panoramic cockpit window rims. */
export function CockpitGarland() {
  return (
    <svg className="cockpit-garland pointer-events-none absolute inset-0" width="1440" height="810" viewBox="0 0 1440 810" aria-hidden="true">
      <path d="M352 154 Q720 146 1088 154" fill="none" stroke="#1e293b" strokeWidth="1.8" opacity="0.85" />
      <path d="M44 170 Q180 160 314 152" fill="none" stroke="#1e293b" strokeWidth="1.6" opacity="0.8" />
      <path d="M1126 152 Q1260 160 1396 170" fill="none" stroke="#1e293b" strokeWidth="1.6" opacity="0.8" />
      {ARCH_LIGHTS.map((b, i) => (
        <g key={i} className="garland-bulb" style={{ ['--bulb' as string]: b.color, animationDelay: b.delay }}>
          <circle cx={b.x} cy={b.y} r="9" className="garland-halo" />
          <circle cx={b.x} cy={b.y} r="3.4" className="garland-core" />
        </g>
      ))}
    </svg>
  );
}

/**
 * Mini holographic Christmas tree projected on the upper-right center cockpit glass.
 * Flickers dimly while power is out; radiates brightly once station power is restored.
 */
export function HoloTree() {
  return (
    <div className="holo-tree-wrap pointer-events-none absolute" style={{ left: 928, top: 174, width: 132, height: 138 }} aria-hidden="true">
      <div className="holo-tree-beam" />
      <img src={artUrl('holo-tree.png')} alt="" className="holo-tree-img" decoding="async" />
      <div className="holo-tree-base" />
    </div>
  );
}
