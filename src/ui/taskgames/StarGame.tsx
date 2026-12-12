import { useRef, useState } from 'react';
import type { MiniGameProps } from '../../minigame/contract';
import { artUrl } from '../art';
import { GameShell, type ShellApi } from './GameShell';
import { STARS, STAR_ORDER, nextStar } from './games';

/** calibrate: connect the stars of the "Çam" constellation in order to lock the attitude. */
export function StarGame(props: MiniGameProps) {
  return <GameShell gameId="stars" {...props}>{(api) => <StarBoard api={api} />}</GameShell>;
}

// Celestial observatory viewport (640 × 380)
const VW = 640;
const VH = 380;
const sx = (x: number) => 44 + (x / 100) * (VW - 88);
const sy = (y: number) => 36 + (y / 100) * (VH - 78);
const pos = (id: number) => {
  const s = STARS.find((t) => t.id === id)!;
  return { x: sx(s.x), y: sy(s.y) };
};

/** Deterministic rich multi-depth background starfield (no Math.random). */
const SKY = (() => {
  let seed = 26;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  return Array.from({ length: 190 }, (_, idx) => {
    const x = rnd() * VW;
    const band = rnd() < 0.48;
    const y = band ? (VH - x * 0.48) * 0.88 + (rnd() - 0.5) * 86 : rnd() * VH;
    const tint = ['#ffffff', '#bae6fd', '#fef08a', '#ddd6fe', '#fbcfe8'][Math.floor(rnd() * 5)]!;
    const bright = rnd() < 0.1;
    return {
      id: idx,
      x,
      y,
      r: bright ? 1.8 : rnd() * 0.95 + 0.35,
      o: bright ? 0.92 : rnd() * 0.55 + 0.25,
      tint,
      bright,
      delay: `${(rnd() * 4.5).toFixed(2)}s`,
      dur: `${(1.8 + rnd() * 2.6).toFixed(2)}s`,
    };
  });
})();

/** Festive glowing ornaments hung across the completed Christmas tree. */
const ORNAMENTS: Array<{ x: number; y: number; color: string; shine: string }> = [
  { x: 46, y: 26, color: '#f87171', shine: '#fecaca' },
  { x: 55, y: 29, color: '#facc15', shine: '#fef9c3' },
  { x: 39, y: 40, color: '#38bdf8', shine: '#e0f2fe' },
  { x: 51, y: 44, color: '#f472b6', shine: '#fce7f3' },
  { x: 61, y: 41, color: '#4ade80', shine: '#dcfce7' },
  { x: 35, y: 58, color: '#fb923c', shine: '#ffedd5' },
  { x: 48, y: 57, color: '#facc15', shine: '#fef9c3' },
  { x: 62, y: 58, color: '#a78bfa', shine: '#ede9fe' },
  { x: 31, y: 69, color: '#f87171', shine: '#fecaca' },
  { x: 54, y: 68, color: '#38bdf8', shine: '#e0f2fe' },
  { x: 68, y: 69, color: '#4ade80', shine: '#dcfce7' },
];

/** Celebratory stardust snowflakes falling on tree completion. */
const TREE_SNOW = Array.from({ length: 22 }, (_, i) => ({
  id: i,
  left: `${(6 + ((i * 43 + 11) % 88)).toFixed(1)}%`,
  size: i % 3 === 0 ? 4 : 2.5,
  delay: `${((i * 0.27) % 3.2).toFixed(2)}s`,
  dur: `${(3.8 + (i % 4) * 1.1).toFixed(1)}s`,
  gold: i % 3 === 0,
}));

interface Burst {
  seq: number;
  x: number;
  y: number;
  gold: boolean;
}

const BURST_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

/** Multi-layered luminous celestial star with 8-point diffraction spikes & targeting ring. */
function CelestialStar({
  x,
  y,
  isTop,
  isVisited,
  isNext,
  isDone,
}: {
  x: number;
  y: number;
  isTop: boolean;
  isVisited: boolean;
  isNext: boolean;
  isDone: boolean;
}) {
  const s = isTop ? (isDone ? 1.45 : 1.25) : isNext ? 1.15 : isVisited ? 1.05 : 0.9;
  const primaryFill = isTop && isDone ? '#fef08a' : isVisited ? '#fde68a' : isNext ? '#67e8f9' : '#e0f2fe';
  const haloColor = isTop && isDone ? '#facc15' : isVisited ? '#f59e0b' : isNext ? '#22d3ee' : '#7dd3fc';

  return (
    <g
      className={`cstar-node ${isVisited ? 'is-visited' : ''} ${isNext ? 'is-next' : ''} ${isTop && isDone ? 'is-top-done' : ''}`}
      transform={`translate(${x} ${y})`}
    >
      {/* Expanding sonar pulse on next target star */}
      {isNext && <circle r={24} className="cstar-sonar" />}

      {/* Rotating astrolabe target reticle on next star */}
      {isNext && (
        <g className="cstar-reticle">
          <circle r={19} fill="none" stroke="#67e8f9" strokeWidth="1.5" strokeDasharray="6 5" opacity="0.85" />
          <circle r={14} fill="none" stroke="#fde047" strokeWidth="1" strokeDasharray="3 7" opacity="0.7" />
        </g>
      )}

      {/* Wide soft nebula halo */}
      <circle r={22 * s} fill={haloColor} opacity={isDone && isTop ? 0.42 : isNext ? 0.3 : isVisited ? 0.24 : 0.12} className="cstar-glow" />

      {/* Rotated secondary 4-point crystal flares */}
      <g transform={`scale(${s}) rotate(45)`} opacity={isVisited || isNext ? 0.8 : 0.42}>
        <path d="M0 -13 L1.5 0 L0 13 L-1.5 0 Z M-13 0 L0 1.5 L13 0 L0 -1.5 Z" fill={primaryFill} />
      </g>

      {/* Primary long 4-point diffraction spikes */}
      <g transform={`scale(${s})`} className="cstar-rays">
        <path d="M0 -21 L2.1 0 L0 21 L-2.1 0 Z M-21 0 L0 2.1 L21 0 L0 -2.1 Z" fill={primaryFill} />
      </g>

      {/* Incandescent star core */}
      <circle r={6.2 * s} fill={primaryFill} opacity="0.65" />
      <circle r={3.6 * s} fill="#ffffff" />
    </g>
  );
}

function StarBoard({ api }: { api: ShellApi }) {
  const [progress, setProgress] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [wrong, setWrong] = useState<number | null>(null);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const seqRef = useRef(1);
  const skyRef = useRef<HTMLDivElement>(null);

  const target = nextStar(progress);
  const done = target === null;
  const visitedIds = STAR_ORDER.slice(0, progress);
  const deviation = Math.max(0, Math.round(12 * (1 - progress / STAR_ORDER.length)));

  const spawnBurst = (x: number, y: number, gold: boolean) => {
    const seq = seqRef.current++;
    setBursts((prev) => [...prev.slice(-4), { seq, x, y, gold }]);
    window.setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.seq !== seq));
    }, 750);
  };

  const pick = (id: number) => {
    if (done) return;
    if (id !== target) {
      setMistakes((m) => m + 1);
      setWrong(id);
      window.setTimeout(() => setWrong(null), 420);
      return;
    }
    const p = progress + 1;
    const pt = pos(id);
    spawnBurst(pt.x, pt.y, p === STAR_ORDER.length);
    setProgress(p);
    api.progress(p / STAR_ORDER.length);
    if (p === STAR_ORDER.length) api.solve(mistakes);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (done || progress === 0 || api.reducedMotion) return;
    const el = skyRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setCursor({
      x: ((e.clientX - rect.left) / rect.width) * VW,
      y: ((e.clientY - rect.top) / rect.height) * VH,
    });
  };

  const segments = visitedIds.slice(1).map((id, i) => [visitedIds[i]!, id] as const);
  const last = visitedIds.at(-1);
  const outline = STARS.map((s) => `${sx(s.x)},${sy(s.y)}`).join(' ');

  return (
    <div>
      <div
        ref={skyRef}
        onPointerMove={onPointerMove}
        onPointerLeave={() => setCursor(null)}
        className={`star-sky star-observatory relative mx-auto aspect-[640/380] w-full overflow-hidden rounded-xl border border-cyan-300/35 ${done ? 'is-done' : ''}`}
      >
        {/* Breathing Aurora Borealis deep-space backdrop */}
        <img
          src={artUrl('space-aurora.jpg')}
          alt=""
          className="star-sky-aurora pointer-events-none absolute inset-0 h-full w-full object-cover"
          aria-hidden="true"
          decoding="async"
        />
        <div className="star-aurora-glow pointer-events-none absolute inset-0" aria-hidden="true" />

        {/* Shooting stars */}
        {!api.reducedMotion && (
          <>
            <span className="star-meteor star-meteor-a pointer-events-none" aria-hidden="true" />
            <span className="star-meteor star-meteor-b pointer-events-none" aria-hidden="true" />
            <span className="star-meteor star-meteor-c pointer-events-none" aria-hidden="true" />
          </>
        )}

        {/* Celebratory snow & golden stardust shower on completion */}
        {done && !api.reducedMotion && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
            {TREE_SNOW.map((f) => (
              <span
                key={f.id}
                className={`star-celebrate-flake ${f.gold ? 'is-gold' : ''}`}
                style={{
                  left: f.left,
                  width: f.size,
                  height: f.size,
                  animationDelay: f.delay,
                  animationDuration: f.dur,
                }}
              />
            ))}
          </div>
        )}

        {/* Main Celestial Observatory SVG */}
        <svg className="absolute inset-0 h-full w-full" viewBox={`0 0 ${VW} ${VH}`} aria-hidden="true">
          <defs>
            <radialGradient id="obs-vignette" cx="50%" cy="50%" r="72%">
              <stop offset="0%" stopColor="#0f1d45" stopOpacity="0.18" />
              <stop offset="68%" stopColor="#040a1f" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#01030b" stopOpacity="0.88" />
            </radialGradient>
            <linearGradient id="obs-milky" x1="0" y1="1" x2="1" y2="0">
              <stop offset="15%" stopColor="#a5b4fc" stopOpacity="0" />
              <stop offset="50%" stopColor="#c7d2fe" stopOpacity="0.14" />
              <stop offset="85%" stopColor="#a5b4fc" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="pine-nebula" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6ee7b7" stopOpacity="0.46" />
              <stop offset="55%" stopColor="#10b981" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#064e3b" stopOpacity="0.52" />
            </linearGradient>
            <linearGradient id="beam-grad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="50%" stopColor="#6ee7b7" />
              <stop offset="100%" stopColor="#fde047" />
            </linearGradient>
            <filter id="star-soft-blur" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="3.5" />
            </filter>
          </defs>

          <rect width={VW} height={VH} fill="url(#obs-vignette)" />
          <path d={`M0 ${VH} L0 ${VH - 135} L${VW} ${-30} L${VW} 95 Z`} fill="url(#obs-milky)" />

          {/* Slowly rotating celestial astrolabe rings */}
          <g className={`astrolabe-outer ${done ? 'is-locked' : ''}`} transform={`translate(${VW / 2} ${VH / 2 + 4})`}>
            <circle r="168" fill="none" stroke="#67e8f9" strokeOpacity="0.14" strokeWidth="1" strokeDasharray="3 9" />
            <circle r="134" fill="none" stroke="#fde68a" strokeOpacity="0.12" strokeWidth="1" strokeDasharray="16 10" />
            {Array.from({ length: 24 }, (_, i) => {
              const a = (i * 15 * Math.PI) / 180;
              const r1 = 162;
              const r2 = i % 3 === 0 ? 172 : 167;
              return (
                <line
                  key={i}
                  x1={Math.cos(a) * r1}
                  y1={Math.sin(a) * r1}
                  x2={Math.cos(a) * r2}
                  y2={Math.sin(a) * r2}
                  stroke="#94a3b8"
                  strokeOpacity="0.22"
                  strokeWidth="1"
                />
              );
            })}
          </g>
          <g className={`astrolabe-inner ${done ? 'is-locked' : ''}`} transform={`translate(${VW / 2} ${VH / 2 + 4})`}>
            <circle r="92" fill="none" stroke="#67e8f9" strokeOpacity="0.15" strokeWidth="1" strokeDasharray="5 8" />
          </g>

          {/* Twinkling background starfield */}
          {SKY.map((s) => (
            <circle
              key={s.id}
              cx={s.x}
              cy={s.y}
              r={s.r}
              fill={s.tint}
              opacity={s.o}
              className={s.id % 5 === 0 ? 'sky-twinkle' : ''}
              style={{ animationDelay: s.delay, animationDuration: s.dur }}
            />
          ))}

          {/* Completed Christmas Tree: luminous pine nebula, trunk, golden tinsel garlands & glowing ornaments */}
          {done && (
            <g className="tree-done">
              {/* Outer emerald aura */}
              <polygon points={outline} fill="#34d399" opacity="0.22" filter="url(#star-soft-blur)" />
              {/* Main translucent pine tree body */}
              <polygon points={outline} fill="url(#pine-nebula)" />
              {/* Glowing golden-rimmed tree trunk */}
              <rect
                x={sx(44)}
                y={sy(74)}
                width={sx(56) - sx(44)}
                height={34}
                rx="4"
                fill="#78350f"
                stroke="#fde68a"
                strokeWidth="2"
              />
              {/* Shimmering golden tinsel garlands sweeping across the tree */}
              <path
                d={`M ${sx(34)} ${sy(37)} Q ${sx(50)} ${sy(48)} ${sx(66)} ${sy(37)}`}
                fill="none"
                stroke="#fde047"
                strokeWidth="2.4"
                strokeDasharray="3 7"
                strokeLinecap="round"
                className="tinsel-garland"
              />
              <path
                d={`M ${sx(26)} ${sy(66)} Q ${sx(50)} ${sy(78)} ${sx(74)} ${sy(66)}`}
                fill="none"
                stroke="#fde047"
                strokeWidth="2.6"
                strokeDasharray="3 7"
                strokeLinecap="round"
                className="tinsel-garland"
              />
              {/* Sparkling glass ornaments */}
              {ORNAMENTS.map((o, i) => (
                <g
                  key={i}
                  transform={`translate(${sx(o.x)} ${sy(o.y)})`}
                  className="tree-ornament-pop"
                  style={{ animationDelay: `${0.08 + i * 0.08}s` }}
                >
                  <circle r="9" fill={o.color} opacity="0.26" />
                  <circle r="5.5" fill={o.color} stroke="#0f172a" strokeWidth="1" className="ornament" style={{ animationDelay: `${i * 0.16}s` }} />
                  <circle cx="-1.8" cy="-1.8" r="1.7" fill={o.shine} opacity="0.9" />
                </g>
              ))}
            </g>
          )}

          {/* Subtle dotted guide from last star to next target star */}
          {last !== undefined && target !== null && (
            <line
              x1={pos(last).x}
              y1={pos(last).y}
              x2={pos(target).x}
              y2={pos(target).y}
              className="star-guide-pulse"
            />
          )}

          {/* Live interactive cursor starlight tether */}
          {last !== undefined && cursor && !done && (
            <line
              x1={pos(last).x}
              y1={pos(last).y}
              x2={cursor.x}
              y2={cursor.y}
              stroke="#67e8f9"
              strokeWidth="1.6"
              strokeDasharray="5 5"
              opacity="0.48"
            />
          )}

          {/* Connected constellation beams (3 layers: soft aura + crisp laser + flowing stardust pulses) */}
          {segments.map(([a, b], i) => {
            const pa = pos(a);
            const pb = pos(b);
            return (
              <g key={`${a}-${b}-${i}`}>
                <line
                  x1={pa.x}
                  y1={pa.y}
                  x2={pb.x}
                  y2={pb.y}
                  stroke={done ? '#34d399' : '#f59e0b'}
                  strokeWidth="9"
                  strokeLinecap="round"
                  opacity="0.34"
                  filter="url(#star-soft-blur)"
                />
                <line
                  x1={pa.x}
                  y1={pa.y}
                  x2={pb.x}
                  y2={pb.y}
                  stroke={done ? 'url(#beam-grad)' : '#fde68a'}
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  pathLength={1}
                  className="star-line"
                />
                <line
                  x1={pa.x}
                  y1={pa.y}
                  x2={pb.x}
                  y2={pb.y}
                  stroke="#ffffff"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  className="star-beam-flow"
                />
              </g>
            );
          })}

          {/* Radial starburst particle explosions when a star connects */}
          {bursts.map((b) => (
            <g key={b.seq} transform={`translate(${b.x} ${b.y})`}>
              <circle r="10" fill="none" stroke={b.gold ? '#fde047' : '#67e8f9'} strokeWidth="2.5" className="star-shockwave" />
              {BURST_ANGLES.map((deg) => {
                const rad = (deg * Math.PI) / 180;
                const dx = Math.cos(rad) * (b.gold ? 38 : 26);
                const dy = Math.sin(rad) * (b.gold ? 38 : 26);
                return (
                  <circle
                    key={deg}
                    cx="0"
                    cy="0"
                    r={b.gold ? 2.8 : 2.1}
                    fill={b.gold ? '#fef08a' : '#bae6fd'}
                    className="star-spark-particle"
                    style={{ ['--dx' as string]: `${dx.toFixed(1)}px`, ['--dy' as string]: `${dy.toFixed(1)}px` }}
                  />
                );
              })}
            </g>
          ))}

          {/* Radiant constellation stars */}
          {STARS.map((s) => {
            const p = pos(s.id);
            const visited = visitedIds.includes(s.id);
            return (
              <CelestialStar
                key={s.id}
                x={p.x}
                y={p.y}
                isTop={s.id === 1}
                isVisited={visited}
                isNext={target === s.id}
                isDone={done}
              />
            );
          })}
        </svg>

        {/* Compact HUD Calibration Compass tucked neatly in top-right corner */}
        <div
          className="pointer-events-none absolute right-2.5 top-2.5 flex items-center gap-2 rounded-lg border border-cyan-300/35 bg-slate-950/85 px-2.5 py-1.5"
          aria-hidden="true"
        >
          <svg viewBox="0 0 36 36" className="h-7 w-7">
            <circle cx="18" cy="18" r="15" fill="#071226" stroke="#334155" strokeWidth="1.8" />
            <path d="M13 3.8 A15 15 0 0 1 23 3.8" fill="none" stroke="#34d399" strokeWidth="2.4" strokeLinecap="round" />
            <g style={{ transform: `rotate(${deviation * 4.2}deg)`, transformOrigin: '18px 18px', transition: 'transform 450ms ease-out' }}>
              <line x1="18" y1="18" x2="18" y2="6" stroke={done ? '#34d399' : '#fbbf24'} strokeWidth="2.2" strokeLinecap="round" />
            </g>
            <circle cx="18" cy="18" r="2" fill="#e2e8f0" />
          </svg>
          <div className="leading-tight">
            <p className="text-[9px] font-bold uppercase tracking-widest text-cyan-200/80">Sapma</p>
            <p className={`font-mono text-xs font-extrabold ${done ? 'text-emerald-300' : 'text-amber-300'}`}>
              {deviation}°
            </p>
          </div>
        </div>

        {/* Interactive accessible star hit targets & jewel number pills */}
        {STARS.map((s) => {
          const p = pos(s.id);
          const visited = visitedIds.includes(s.id);
          const isNext = target === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => pick(s.id)}
              aria-label={`Yıldız ${s.id}${visited ? ', bağlandı' : ''}${isNext ? ', sıradaki' : ''}`}
              className={`star-btn-v2 absolute ${wrong === s.id ? 'shake is-wrong' : ''}`}
              style={{ left: `${(p.x / VW) * 100}%`, top: `${(p.y / VH) * 100}%` }}
            >
              {!done && (
                <span
                  className={`star-pill ${isNext ? 'is-next' : ''} ${visited ? 'is-visited' : ''}`}
                  aria-hidden="true"
                >
                  {s.id}
                </span>
              )}
            </button>
          );
        })}

        {/* Celebratory title banner when constellation completes */}
        {done && (
          <p className="star-title-v2 pointer-events-none absolute inset-x-0 bottom-2.5 text-center text-sm font-black tracking-[0.38em] text-amber-100">
            ✦ ÇAM TAKIMYILDIZI ✦
          </p>
        )}
      </div>

      <p className="mt-2.5 text-center text-sm text-slate-200" aria-live="polite">
        {done
          ? '✔ Çam takımyıldızı tamamlandı, yönelim 0° kilitlendi!'
          : `Sıradaki yıldız: ${target}${progress === STAR_ORDER.length - 1 ? ' (ağacı tamamlamak için 1. yıldıza dönün)' : ''} · Hata: ${mistakes}`}
      </p>
    </div>
  );
}
