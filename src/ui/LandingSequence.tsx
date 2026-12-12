import { useEffect, useState } from 'react';
import { artUrl } from './art';
import { formatClock } from './labels';

type LandingStage = 'reentry' | 'chute' | 'touchdown';

const STAGE_INFO: Record<
  LandingStage,
  {
    badge: string;
    headline: string;
    altitude: string;
    speed: string;
    status: string;
    statusTone: string;
  }
> = {
  reentry: {
    badge: 'ATMOSFERE GİRİŞ',
    headline: "Aurora-26 kapsülü Dünya atmosferine girdi",
    altitude: '120 km',
    speed: '28.000 km/sa',
    status: 'Isı kalkanı aktif',
    statusTone: 'text-amber-300',
  },
  chute: {
    badge: 'PARAŞÜT AÇILDI',
    headline: 'Ana paraşütler açıldı · Noel sabahına süzülüyor',
    altitude: '18 km',
    speed: '320 km/sa',
    status: 'Paraşütler açık',
    statusTone: 'text-cyan-300',
  },
  touchdown: {
    badge: 'İNİŞ TAMAMLANDI',
    headline: 'Kapsül karlı Noel sabahına güvenle indi!',
    altitude: '0 km',
    speed: '0 km/sa',
    status: 'Güvenli iniş ✔',
    statusTone: 'text-emerald-300',
  },
};

const LANDING_FLAKES = Array.from({ length: 14 }, (_, i) => {
  const s1 = ((i * 71 + 17) % 97) / 97;
  const s2 = ((i * 41 + 11) % 83) / 83;
  const s3 = ((i * 59 + 19) % 73) / 73;
  return {
    id: i,
    left: `${(s1 * 96 + 2).toFixed(2)}%`,
    size: i % 4 === 0 ? 4 : 2.5,
    duration: `${(7.5 + s2 * 7).toFixed(1)}s`,
    delay: `${(-s3 * 9).toFixed(1)}s`,
    drift: `${((s3 - 0.5) * 44).toFixed(0)}px`,
    gold: i % 5 === 0,
  };
});

// Distant festive pine trees flanking the snowy landing zone.
const PINE_TREES = [
  { x: 110, y: 432, s: 0.95 },
  { x: 162, y: 440, s: 0.72 },
  { x: 228, y: 436, s: 1.05 },
  { x: 294, y: 444, s: 0.76 },
  { x: 356, y: 446, s: 0.62 },
  { x: 848, y: 446, s: 0.65 },
  { x: 906, y: 442, s: 0.85 },
  { x: 968, y: 436, s: 1.08 },
  { x: 1036, y: 440, s: 0.78 },
  { x: 1094, y: 432, s: 0.96 },
];

const LANDING_DURATION_MS = 8400;

interface Props {
  arrivalTime: string;
  onComplete: () => void;
  reducedMotion?: boolean;
}

/**
 * Cinematic capsule Earth landing sequence played right after the return-voyage dialogues:
 * 1. Atmospheric re-entry with plasma bow-wave glow
 * 2. Festive red-and-white triple parachute deployment
 * 3. Soft retro-thruster touchdown on the snowy Christmas landing pad with the live landing clock
 * Automatically transitions to the final "Mutlu Yıllar!" greeting card when complete.
 */
export function LandingSequence({ arrivalTime, onComplete, reducedMotion = false }: Props) {
  const [stage, setStage] = useState<LandingStage>('reentry');

  useEffect(() => {
    if (reducedMotion) {
      onComplete();
      return;
    }
    const tChute = window.setTimeout(() => setStage('chute'), 2500);
    const tTouch = window.setTimeout(() => setStage('touchdown'), 5700);
    const tDone = window.setTimeout(onComplete, LANDING_DURATION_MS);
    return () => {
      window.clearTimeout(tChute);
      window.clearTimeout(tTouch);
      window.clearTimeout(tDone);
    };
  }, [onComplete, reducedMotion]);

  const info = STAGE_INFO[stage];
  const landingClock = formatClock(arrivalTime);

  return (
    <div className={`landing-scene relative flex h-full w-full flex-col justify-between overflow-hidden is-${stage}`}>
      {/* ---------------- Backdrop: Starry Northern Lights Night Sky ---------------- */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        <img src={artUrl('space-aurora.jpg')} alt="" className="landing-bg-img" decoding="async" />
        <div className="landing-sky-scrim absolute inset-0" />
        <div className="intro-starfield absolute inset-x-0 top-0 h-[55%] opacity-75" />
        {!reducedMotion && (
          <div className="finale-snow absolute inset-0 overflow-hidden">
            {LANDING_FLAKES.map((f) => (
              <span
                key={f.id}
                className={`snow-mote ${f.gold ? 'snow-mote-gold' : ''}`}
                style={{
                  left: f.left,
                  width: f.size,
                  height: f.size,
                  animationDuration: f.duration,
                  animationDelay: f.delay,
                  ['--drift' as string]: f.drift,
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* ---------------- Top Telemetry Header ---------------- */}
      <header className="voyage-topbar relative z-10 flex flex-wrap items-center justify-between gap-3 px-6 py-3">
        <div className="flex items-center gap-3">
          <span className={`landing-stage-dot is-${stage}`} aria-hidden="true" />
          <div>
            <p className="holo-label">❄ 5 · DÜNYA&apos;YA İNİŞ · {info.badge}</p>
            <h2 id="finale-h" className="text-base font-extrabold text-cyan-50 sm:text-lg" aria-live="polite">
              {info.headline}
            </h2>
          </div>
        </div>

        <button type="button" className="hw-key px-3.5 py-1.5 text-xs" onClick={onComplete}>
          Mutlu Yıllar mesajına geç ⏭
        </button>
      </header>

      {/* ---------------- Center Stage: Full Capsule Descent & Touchdown SVG ---------------- */}
      <div className="relative z-10 flex min-h-0 flex-1 items-end justify-center">
        <svg
          className="landing-stage-svg h-full w-full"
          viewBox="0 0 1200 500"
          preserveAspectRatio="xMidYMax meet"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="atmo-arc" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0" />
              <stop offset="30%" stopColor="#38bdf8" stopOpacity="0.45" />
              <stop offset="55%" stopColor="#34d399" stopOpacity="0.52" />
              <stop offset="80%" stopColor="#fde047" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="snow-hill-back" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e3a5f" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#020816" stopOpacity="0.98" />
            </linearGradient>
            <linearGradient id="snow-hill-front" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.28" />
              <stop offset="22%" stopColor="#152842" stopOpacity="0.94" />
              <stop offset="85%" stopColor="#030a18" stopOpacity="0.98" />
              <stop offset="100%" stopColor="#020612" stopOpacity="1" />
            </linearGradient>
            <radialGradient id="pad-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0.72" />
              <stop offset="48%" stopColor="#38bdf8" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="plasma-glow" cx="50%" cy="60%" r="55%">
              <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.95" />
              <stop offset="38%" stopColor="#fb923c" stopOpacity="0.82" />
              <stop offset="72%" stopColor="#ef4444" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="capsule-hull" x1="0" y1="0" x2="1" y2="0.2">
              <stop offset="0%" stopColor="#f8fafc" />
              <stop offset="52%" stopColor="#cbd5e1" />
              <stop offset="100%" stopColor="#64748b" />
            </linearGradient>
            <linearGradient id="heat-shield" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="50%" stopColor="#0f172a" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
            <radialGradient id="porthole-glow" cx="40%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="55%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#0369a1" />
            </radialGradient>
            <radialGradient id="retro-plume" cx="50%" cy="10%" r="85%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="45%" stopColor="#67e8f9" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Upper atmospheric entry curve */}
          <path
            d="M 40 120 Q 600 18 1160 120"
            fill="none"
            stroke="url(#atmo-arc)"
            strokeWidth="3"
            strokeDasharray="10 8"
          />
          <text x="155" y="96" fill="#7dd3fc" fontSize="11" fontWeight="700" letterSpacing="2.4" opacity="0.72">
            ATMOSFER SINIRI · 120 KM
          </text>

          {/* Trajectory dashed guide arc from upper-left atmosphere to the landing pad */}
          <path
            d="M 190 66 Q 530 140 600 426"
            fill="none"
            stroke="#38bdf8"
            strokeOpacity="0.28"
            strokeWidth="2"
            strokeDasharray="6 8"
          />

          {/* Distant snowy hills */}
          <path
            d="M 0 432 Q 180 374 370 416 Q 600 452 840 412 Q 1030 374 1200 426 L 1200 500 L 0 500 Z"
            fill="url(#snow-hill-back)"
          />
          {/* Foreground snowy valley & landing clearing */}
          <path
            d="M 0 454 Q 260 424 600 434 Q 940 424 1200 454 L 1200 500 L 0 500 Z"
            fill="url(#snow-hill-front)"
          />
          {/* Crisp snow ridge highlight */}
          <path
            d="M 0 454 Q 260 424 600 434 Q 940 424 1200 454"
            fill="none"
            stroke="#bae6fd"
            strokeOpacity="0.45"
            strokeWidth="2"
          />

          {/* Festive pine trees with tiny glowing Christmas lights */}
          {PINE_TREES.map((t, i) => (
            <g key={i} transform={`translate(${t.x}, ${t.y}) scale(${t.s})`}>
              <rect x="-3" y="4" width="6" height="10" fill="#451a03" />
              <polygon points="0,-38 -18,6 18,6" fill="#064e3b" stroke="#10b981" strokeOpacity="0.35" strokeWidth="1" />
              <polygon points="0,-46 -14,-10 14,-10" fill="#065f46" />
              <polygon points="0,-52 -10,-24 10,-24" fill="#047857" />
              {/* Snow caps & warm tree ornaments */}
              <circle cx="0" cy="-53" r="2.2" fill="#fef08a" />
              <circle cx="-5" cy="-22" r="1.8" fill="#f87171" />
              <circle cx="6" cy="-12" r="1.8" fill="#fde047" />
              <circle cx="-8" cy="-2" r="1.8" fill="#38bdf8" />
            </g>
          ))}

          {/* Illuminated Snowy Landing Pad at (600, 446) */}
          <g transform="translate(600, 446)">
            <ellipse cx="0" cy="4" rx="142" ry="26" fill="url(#pad-glow)" className="landing-pad-glow" />
            <ellipse cx="0" cy="4" rx="92" ry="15" fill="#082f49" stroke="#38bdf8" strokeWidth="2" strokeOpacity="0.8" />
            <ellipse cx="0" cy="4" rx="58" ry="9" fill="none" stroke="#34d399" strokeWidth="1.6" strokeDasharray="8 6" />
            {/* Guide beacons */}
            <circle cx="-94" cy="4" r="4" fill="#fde047" />
            <circle cx="94" cy="4" r="4" fill="#fde047" />
            <circle cx="-54" cy="14" r="3" fill="#34d399" />
            <circle cx="54" cy="14" r="3" fill="#34d399" />
            {/* Touchdown expanding shockwave ring */}
            <ellipse
              cx="0"
              cy="4"
              rx="86"
              ry="14"
              fill="none"
              stroke="#fde047"
              strokeWidth="2.5"
              className="touchdown-ring"
            />
          </g>

          {/* Billowing snow clouds on touchdown */}
          <g transform="translate(600, 442)" className="touchdown-snow-burst">
            <circle cx="-38" cy="0" r="18" fill="#e0f2fe" opacity="0.72" className="snow-puff puff-l1" />
            <circle cx="-64" cy="4" r="13" fill="#bae6fd" opacity="0.58" className="snow-puff puff-l2" />
            <circle cx="38" cy="0" r="18" fill="#e0f2fe" opacity="0.72" className="snow-puff puff-r1" />
            <circle cx="64" cy="4" r="13" fill="#bae6fd" opacity="0.58" className="snow-puff puff-r2" />
          </g>

          {/* ---------------- Animated Aurora-26 Return Capsule ---------------- */}
          <g transform="translate(600, 232)">
            <g className="landing-capsule-descent">
              <g className="landing-capsule-sway">
                {/* 1) Triple festive red-and-white parachutes (unfurl during chute phase, collapse gently on touchdown) */}
                <g className="landing-chutes" transform="translate(0, -34)">
                  {/* Suspension cords */}
                  <g stroke="#e2e8f0" strokeWidth="1.2" opacity="0.82">
                    <line x1="-10" y1="0" x2="-74" y2="-92" />
                    <line x1="-6" y1="0" x2="-36" y2="-96" />
                    <line x1="0" y1="0" x2="-24" y2="-112" />
                    <line x1="0" y1="0" x2="24" y2="-112" />
                    <line x1="6" y1="0" x2="36" y2="-96" />
                    <line x1="10" y1="0" x2="74" y2="-92" />
                  </g>
                  {/* Left festive canopy */}
                  <g transform="translate(-56, -96) rotate(-14)">
                    <path d="M -30 4 C -28 -28, 28 -28, 30 4 Q 15 -2, 0 4 Q -15 -2, -30 4 Z" fill="#fef2f2" stroke="#dc2626" strokeWidth="2" />
                    <path d="M -12 2 C -10 -24, 10 -24, 12 2" fill="#ef4444" />
                  </g>
                  {/* Right festive canopy */}
                  <g transform="translate(56, -96) rotate(14)">
                    <path d="M -30 4 C -28 -28, 28 -28, 30 4 Q 15 -2, 0 4 Q -15 -2, -30 4 Z" fill="#fef2f2" stroke="#dc2626" strokeWidth="2" />
                    <path d="M -12 2 C -10 -24, 10 -24, 12 2" fill="#ef4444" />
                  </g>
                  {/* Center hero canopy */}
                  <g transform="translate(0, -116)">
                    <path d="M -42 6 C -38 -36, 38 -36, 42 6 Q 21 -3, 0 6 Q -21 -3, -42 6 Z" fill="#ffffff" stroke="#dc2626" strokeWidth="2.4" />
                    <path d="M -22 3 C -18 -30, -4 -32, -4 5 Z" fill="#ef4444" />
                    <path d="M 22 3 C 18 -30, 4 -32, 4 5 Z" fill="#ef4444" />
                    <circle cx="0" cy="-26" r="3" fill="#fde047" />
                  </g>
                </g>

                {/* 2) Atmospheric re-entry plasma arc & fiery trail (active in first 34% of descent) */}
                <g className="landing-plasma">
                  <ellipse cx="0" cy="24" rx="58" ry="28" fill="url(#plasma-glow)" />
                  <path
                    d="M -46 10 Q 0 44 46 10"
                    fill="none"
                    stroke="#fef08a"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                  />
                  {/* Plasma sparks streaming behind the capsule */}
                  <line x1="-28" y1="-22" x2="-48" y2="-64" stroke="#fb923c" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
                  <line x1="26" y1="-20" x2="44" y2="-58" stroke="#fde047" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
                  <line x1="-6" y1="-34" x2="-16" y2="-76" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" opacity="0.75" />
                </g>

                {/* 3) Soft retro-braking thruster plumes just before touchdown */}
                <g className="landing-retro">
                  <ellipse cx="-16" cy="36" rx="11" ry="22" fill="url(#retro-plume)" />
                  <ellipse cx="16" cy="36" rx="11" ry="22" fill="url(#retro-plume)" />
                </g>

                {/* 4) Landing struts extending before touchdown */}
                <g className="landing-legs" stroke="#94a3b8" strokeWidth="3.2" strokeLinecap="round">
                  <line x1="-22" y1="16" x2="-34" y2="34" />
                  <line x1="22" y1="16" x2="34" y2="34" />
                  <line x1="-39" y1="34" x2="-28" y2="34" stroke="#fde047" strokeWidth="3" />
                  <line x1="28" y1="34" x2="39" y2="34" stroke="#fde047" strokeWidth="3" />
                </g>

                {/* 5) Aurora-26 Return Capsule Body */}
                <g>
                  {/* Top docking collar */}
                  <rect x="-12" y="-38" width="24" height="9" rx="3" fill="#475569" stroke="#cbd5e1" strokeWidth="1.2" />
                  <circle cx="0" cy="-39" r="3" fill="#34d399" />
                  {/* Main conical hull */}
                  <path
                    d="M -14 -29 L 14 -29 L 33 14 Q 0 26 -33 14 Z"
                    fill="url(#capsule-hull)"
                    stroke="#e2e8f0"
                    strokeWidth="1.5"
                  />
                  {/* Festive crimson-gold stripe */}
                  <path d="M -25 -4 Q 0 2 25 -4 L 27 2 Q 0 8 -27 2 Z" fill="#dc2626" />
                  <path d="M -27 2 Q 0 8 27 2 L 28 4.5 Q 0 10.5 -28 4.5 Z" fill="#fbbf24" />
                  {/* Heat shield bottom cap */}
                  <path d="M -33 14 Q 0 28 33 14 L 30 20 Q 0 32 -30 20 Z" fill="url(#heat-shield)" stroke="#64748b" strokeWidth="1" />
                  {/* Warm glowing crew window */}
                  <circle cx="0" cy="-12" r="9" fill="#0f172a" stroke="#67e8f9" strokeWidth="2" />
                  <circle cx="0" cy="-12" r="6.5" fill="url(#porthole-glow)" />
                  {/* Capsule label */}
                  <text x="0" y="13" textAnchor="middle" fill="#0f172a" fontSize="8" fontWeight="900" letterSpacing="1">
                    A-26
                  </text>
                </g>

                {/* 6) Celebration sparkles rising right after touchdown */}
                <g className="touchdown-sparkles">
                  <text x="-46" y="-26" fill="#fde047" fontSize="14">✦</text>
                  <text x="38" y="-30" fill="#67e8f9" fontSize="13">❄</text>
                  <text x="0" y="-52" fill="#34d399" fontSize="15">✦</text>
                </g>
              </g>
            </g>
          </g>
        </svg>
      </div>

      {/* ---------------- Bottom Landing Clock & Live Telemetry Bar ---------------- */}
      <footer className="voyage-bottombar relative z-10 px-5 pb-4 pt-3">
        <div className="landing-clock-card mx-auto max-w-4xl rounded-2xl px-5 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            {/* Prominent Earth Landing Time */}
            <div className="flex items-center gap-3.5">
              <div className={`landing-clock-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl is-${stage}`}>
                {stage === 'touchdown' ? '🎄' : stage === 'chute' ? '🪂' : '☄️'}
              </div>
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-amber-200/90">
                  Dünya&apos;ya İniş Saati
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <time
                    className="font-mono text-xl font-black tracking-wide text-cyan-50 sm:text-2xl"
                    dateTime={arrivalTime}
                  >
                    {landingClock}
                  </time>
                  {stage === 'touchdown' && (
                    <span className="rounded-full border border-emerald-300/70 bg-emerald-950/90 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-200">
                      ✔ İNİŞ TAMAMLANDI
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Live Descent Telemetry */}
            <div className="flex flex-wrap items-center gap-5 font-mono text-xs">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-400">İrtifa</p>
                <p className="text-sm font-bold text-cyan-100">{info.altitude}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-400">Hız</p>
                <p className="text-sm font-bold text-cyan-100">{info.speed}</p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-slate-400">Durum</p>
                <p className={`text-sm font-bold ${info.statusTone}`}>{info.status}</p>
              </div>
            </div>
          </div>

          {/* Smooth descent timeline progress bar */}
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-800/90" aria-hidden="true">
            <div className="landing-progress-fill h-full rounded-full" />
          </div>
        </div>
      </footer>
    </div>
  );
}
