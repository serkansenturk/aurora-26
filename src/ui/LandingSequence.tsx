import { useEffect, useState } from 'react';
import { artUrl } from './art';
import { formatClock } from './labels';

type LandingStage = 'reentry' | 'chute' | 'touchdown' | 'reunion';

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
    headline: "Aurora-26 kapsülü Dünya'daki uzay üssüne yaklaşıyor",
    altitude: '120 km',
    speed: '28.000 km/sa',
    status: 'Isı kalkanı aktif',
    statusTone: 'text-amber-300',
  },
  chute: {
    badge: 'PARAŞÜT AÇILDI',
    headline: 'Ana paraşütler açıldı · Uzay üssü pistine süzülüyor',
    altitude: '18 km',
    speed: '320 km/sa',
    status: 'Paraşütler açık',
    statusTone: 'text-cyan-300',
  },
  touchdown: {
    badge: 'UZAY ÜSSÜNE İNİŞ',
    headline: 'Kapsül uzay üssüne güvenle indi · Kapak açılıyor!',
    altitude: '0 km',
    speed: '0 km/sa',
    status: 'İniş tamamlandı ✔',
    statusTone: 'text-emerald-300',
  },
  reunion: {
    badge: 'KAVUŞMA · MUTLU YILLAR',
    headline: 'Astronotlar kapsülden çıkıp sevdiklerine kavuşuyor!',
    altitude: '0 km',
    speed: '0 km/sa',
    status: 'Hoş geldiniz! 🎄',
    statusTone: 'text-amber-200',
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

// 4 astronauts matching their signature suit accent colors (Astronot 1–4) walking from the capsule to the crowd.
const WALKING_ASTROS = [
  { id: 1, cls: 'astro-walk-1', accent: '#38bdf8', visor: '#7dd3fc', delay: '0s' },
  { id: 2, cls: 'astro-walk-2', accent: '#fbbf24', visor: '#fde68a', delay: '0.18s' },
  { id: 3, cls: 'astro-walk-3', accent: '#fb923c', visor: '#fed7aa', delay: '0.36s' },
  { id: 4, cls: 'astro-walk-4', accent: '#34d399', visor: '#a7f3d0', delay: '0.54s' },
];

// Excited welcoming crowd at the Earth Spaceport (winter coats, scarves, Santa hats, waving flags & gifts).
const CROWD_MEMBERS = [
  { x: 902, y: 438, coat: '#dc2626', scarf: '#fde047', hair: '#451a03', hat: true, scale: 0.96, delay: '0s', flag: '#38bdf8' },
  { x: 936, y: 444, coat: '#0284c7', scarf: '#f8fafc', hair: '#1e293b', hat: false, scale: 0.78, delay: '0.18s', flag: '#fde047' }, // excited child!
  { x: 970, y: 436, coat: '#059669', scarf: '#f87171', hair: '#78350f', hat: true, scale: 1.0, delay: '0.32s', flag: '' },
  { x: 1006, y: 440, coat: '#7c3aed', scarf: '#38bdf8', hair: '#f59e0b', hat: false, scale: 0.92, delay: '0.12s', flag: '#34d399' },
  { x: 1040, y: 445, coat: '#ea580c', scarf: '#fef08a', hair: '#292524', hat: true, scale: 0.8, delay: '0.26s', flag: '' }, // excited child!
  { x: 1074, y: 438, coat: '#0d9488', scarf: '#fca5a5', hair: '#334155', hat: true, scale: 0.98, delay: '0.4s', flag: '#f87171' },
];

// Festive string-light bulbs along the spaceport welcome arch & control tower.
const ARCH_BULBS = [
  { x: 892, y: 314, c: '#f87171' },
  { x: 924, y: 300, c: '#fde047' },
  { x: 958, y: 292, c: '#34d399' },
  { x: 994, y: 288, c: '#38bdf8' },
  { x: 1030, y: 288, c: '#f87171' },
  { x: 1066, y: 292, c: '#fde047' },
  { x: 1100, y: 300, c: '#34d399' },
  { x: 1132, y: 314, c: '#38bdf8' },
];

const TOWER_BULBS = [
  { x: 74, y: 332, c: '#fde047' },
  { x: 98, y: 338, c: '#f87171' },
  { x: 122, y: 340, c: '#34d399' },
  { x: 146, y: 338, c: '#38bdf8' },
  { x: 170, y: 332, c: '#fde047' },
];

const LANDING_DURATION_MS = 12800;

interface Props {
  arrivalTime: string;
  onComplete: () => void;
  reducedMotion?: boolean;
}

/**
 * Cinematic Earth Spaceport landing & Christmas reunion sequence played after return-voyage dialogues:
 * 1. Atmospheric re-entry with heat-shield plasma glow
 * 2. Festive red-and-white triple parachute glide toward the Earth Spaceport landing pad
 * 3. Touchdown on the spaceport pad surrounded by control tower, radar, hangar, Christmas tree & gifts
 * 4. Capsule hatch opens — all 4 astronauts walk out to the cheering crowd under the holiday welcome arch,
 *    then automatically opens the "Mutlu Yıllar!" greeting card.
 */
export function LandingSequence({ arrivalTime, onComplete, reducedMotion = false }: Props) {
  const [stage, setStage] = useState<LandingStage>('reentry');

  useEffect(() => {
    if (reducedMotion) {
      onComplete();
      return;
    }
    const tChute = window.setTimeout(() => setStage('chute'), 2400);
    const tTouch = window.setTimeout(() => setStage('touchdown'), 5200);
    const tReunion = window.setTimeout(() => setStage('reunion'), 7100);
    const tDone = window.setTimeout(onComplete, LANDING_DURATION_MS);
    return () => {
      window.clearTimeout(tChute);
      window.clearTimeout(tTouch);
      window.clearTimeout(tReunion);
      window.clearTimeout(tDone);
    };
  }, [onComplete, reducedMotion]);

  const info = STAGE_INFO[stage];
  const landingClock = formatClock(arrivalTime);
  const landed = stage === 'touchdown' || stage === 'reunion';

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
      <header className="voyage-topbar relative z-10 flex items-center justify-between gap-3 px-6 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className={`landing-stage-dot shrink-0 is-${stage}`} aria-hidden="true" />
          <div className="min-w-0">
            <p className="holo-label">❄ 5 · DÜNYA UZAY ÜSSÜ · {info.badge}</p>
            <h2 id="finale-h" className="truncate text-base font-extrabold text-cyan-50 sm:text-lg" aria-live="polite">
              {info.headline}
            </h2>
          </div>
        </div>

        <button type="button" className="hw-key shrink-0 px-3.5 py-1.5 text-xs" onClick={onComplete}>
          Mutlu Yıllar mesajına geç ⏭
        </button>
      </header>

      {/* ---------------- Center Stage: Earth Spaceport, Capsule Descent, Astronauts & Excited Crowd ---------------- */}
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
              <stop offset="28%" stopColor="#38bdf8" stopOpacity="0.45" />
              <stop offset="55%" stopColor="#34d399" stopOpacity="0.52" />
              <stop offset="82%" stopColor="#fde047" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="snow-hill-back" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e3a5f" stopOpacity="0.78" />
              <stop offset="100%" stopColor="#020816" stopOpacity="0.98" />
            </linearGradient>
            <linearGradient id="spaceport-tarmac" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#334155" stopOpacity="0.95" />
              <stop offset="30%" stopColor="#17253a" stopOpacity="0.97" />
              <stop offset="100%" stopColor="#030916" stopOpacity="1" />
            </linearGradient>
            <linearGradient id="tower-wall" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#475569" />
              <stop offset="55%" stopColor="#334155" />
              <stop offset="100%" stopColor="#1e293b" />
            </linearGradient>
            <linearGradient id="hangar-dome" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#64748b" />
              <stop offset="50%" stopColor="#334155" />
              <stop offset="100%" stopColor="#1e293b" />
            </linearGradient>
            <linearGradient id="flood-beam" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#fef9c3" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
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

          {/* Upper atmospheric entry curve & trajectory guide */}
          <path d="M 40 94 Q 600 10 1160 94" fill="none" stroke="url(#atmo-arc)" strokeWidth="2.5" strokeDasharray="10 8" />
          <text x="150" y="74" fill="#7dd3fc" fontSize="11" fontWeight="700" letterSpacing="2.2" opacity="0.74">
            ATMOSFER SINIRI · 120 KM
          </text>
          <path
            d="M 180 54 Q 470 130 540 426"
            fill="none"
            stroke="#38bdf8"
            strokeOpacity="0.26"
            strokeWidth="2"
            strokeDasharray="6 8"
          />

          {/* Distant snowy mountain horizon */}
          <path
            d="M 0 416 Q 170 364 360 402 Q 600 434 860 398 Q 1050 362 1200 410 L 1200 500 L 0 500 Z"
            fill="url(#snow-hill-back)"
          />

          {/* Spaceport illuminated ground tarmac & snow drifts */}
          <path
            d="M 0 434 Q 300 422 600 426 Q 900 422 1200 434 L 1200 500 L 0 500 Z"
            fill="url(#spaceport-tarmac)"
          />
          <path
            d="M 0 434 Q 300 422 600 426 Q 900 422 1200 434"
            fill="none"
            stroke="#bae6fd"
            strokeOpacity="0.42"
            strokeWidth="2"
          />
          {/* Illuminated walkway strip from landing pad (540) to welcoming crowd (900) */}
          <path d="M 628 450 L 906 450" stroke="#38bdf8" strokeOpacity="0.45" strokeWidth="3" strokeDasharray="12 10" />
          {[660, 712, 764, 816, 868].map((lx) => (
            <circle key={lx} cx={lx} cy="456" r="2.8" fill="#fde047" opacity="0.85" />
          ))}

          {/* ================= LEFT: EARTH SPACEPORT CONTROL BASE ================= */}
          <g className="spaceport-base">
            {/* Soft floodlight beam sweeping from control tower toward landing pad */}
            <polygon points="168,284 530,432 452,448 160,302" fill="url(#flood-beam)" />

            {/* Spaceport Hangar Dome (x = 186..336) */}
            <g>
              <path d="M 186 432 C 186 346, 336 346, 336 432 Z" fill="url(#hangar-dome)" stroke="#94a3b8" strokeWidth="1.5" />
              {/* Metallic arch ribs */}
              <path d="M 222 432 C 222 364, 300 364, 300 432" fill="none" stroke="#475569" strokeWidth="1.6" />
              {/* Snow cap on dome */}
              <path d="M 206 382 Q 261 352 316 382 Q 294 374 261 376 Q 228 374 206 382 Z" fill="#e0f2fe" opacity="0.82" />
              {/* Hangar illuminated bay door */}
              <rect x="234" y="394" width="54" height="38" rx="4" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
              <rect x="238" y="398" width="46" height="32" rx="2" fill="#0c4a6e" opacity="0.7" />
              <rect x="220" y="378" width="82" height="12" rx="3" fill="#082f49" stroke="#67e8f9" strokeWidth="1" />
              <text x="261" y="387" textAnchor="middle" fill="#e0f2fe" fontSize="7" fontWeight="800" letterSpacing="1.2">
                AURORA ÜSSÜ
              </text>
              {/* Little spaceport welcome rover */}
              <g transform="translate(328, 424)">
                <rect x="0" y="0" width="24" height="11" rx="3" fill="#e2e8f0" stroke="#475569" strokeWidth="1" />
                <rect x="14" y="2" width="7" height="5" rx="1" fill="#38bdf8" />
                <circle cx="5" cy="12" r="3" fill="#0f172a" stroke="#94a3b8" strokeWidth="1" />
                <circle cx="19" cy="12" r="3" fill="#0f172a" stroke="#94a3b8" strokeWidth="1" />
                <circle cx="8" cy="-2" r="2.2" fill="#fbbf24" />
              </g>
            </g>

            {/* Spaceport Control Tower (x = 72..172) */}
            <g>
              {/* Tower shaft */}
              <polygon points="94,434 102,320 142,320 150,434" fill="url(#tower-wall)" stroke="#64748b" strokeWidth="1.4" />
              {/* Observation deck */}
              <polygon points="72,324 84,284 160,284 172,324" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
              {/* Glowing panoramic control room glass */}
              <polygon points="82,316 90,292 154,292 162,316" fill="#0ea5e9" fillOpacity="0.68" stroke="#bae6fd" strokeWidth="1.2" />
              <line x1="108" y1="292" x2="105" y2="316" stroke="#1e293b" strokeWidth="2" />
              <line x1="136" y1="292" x2="139" y2="316" stroke="#1e293b" strokeWidth="2" />
              {/* Snow on tower roof */}
              <path d="M 80 284 Q 122 276 164 284 Z" fill="#f0f9ff" opacity="0.9" />
              {/* Communications mast & radar dish */}
              <line x1="104" y1="282" x2="104" y2="240" stroke="#cbd5e1" strokeWidth="2.2" />
              <circle cx="104" cy="238" r="3.5" fill="#f87171" className="tower-beacon" />
              {/* Rotating radar dish */}
              <g transform="translate(142, 272)">
                <line x1="0" y1="12" x2="0" y2="0" stroke="#94a3b8" strokeWidth="2.5" />
                <path d="M -14 -4 Q 0 -18 14 -4 Z" fill="#cbd5e1" stroke="#38bdf8" strokeWidth="1.4" className="spaceport-radar" />
              </g>
              {/* Christmas wreath on tower front */}
              <circle cx="122" cy="364" r="9" fill="none" stroke="#10b981" strokeWidth="4" />
              <circle cx="122" cy="356" r="2.2" fill="#ef4444" />
              <circle cx="116" cy="368" r="1.6" fill="#fde047" />
              <circle cx="128" cy="368" r="1.6" fill="#fde047" />
              {/* Festive fairy lights garland under control deck */}
              <path d="M 74 332 Q 122 344 170 332" fill="none" stroke="#334155" strokeWidth="1.5" />
              {TOWER_BULBS.map((b, i) => (
                <circle key={i} cx={b.x} cy={b.y} r="3" fill={b.c} className="spaceport-bulb" style={{ animationDelay: `${i * 0.35}s` }} />
              ))}
            </g>

            {/* Left Spaceport Decorated Christmas Tree + Gift Pile (x = 368) */}
            <g transform="translate(368, 428)">
              <rect x="-4" y="0" width="8" height="14" fill="#451a03" />
              <polygon points="0,-54 -26,4 26,4" fill="#064e3b" stroke="#10b981" strokeOpacity="0.4" strokeWidth="1" />
              <polygon points="0,-68 -20,-16 20,-16" fill="#065f46" />
              <polygon points="0,-80 -14,-36 14,-36" fill="#047857" />
              <text x="0" y="-82" textAnchor="middle" fill="#fde047" fontSize="14">★</text>
              <circle cx="-10" cy="-14" r="2.6" fill="#f87171" />
              <circle cx="9" cy="-26" r="2.6" fill="#fde047" />
              <circle cx="-6" cy="-42" r="2.4" fill="#38bdf8" />
              <circle cx="12" cy="-6" r="2.6" fill="#a7f3d0" />
              <circle cx="-14" cy="-2" r="2.4" fill="#fde047" />
              {/* Gifts under left tree */}
              <rect x="-22" y="4" width="14" height="12" rx="2" fill="#dc2626" stroke="#fde047" strokeWidth="1" />
              <line x1="-15" y1="4" x2="-15" y2="16" stroke="#fde047" strokeWidth="2" />
              <rect x="8" y="6" width="13" height="10" rx="2" fill="#0284c7" stroke="#f8fafc" strokeWidth="1" />
              <line x1="14.5" y1="6" x2="14.5" y2="16" stroke="#f87171" strokeWidth="2" />
            </g>
          </g>

          {/* ================= CENTER: SPACEPORT LANDING PAD (x = 540, y = 446) ================= */}
          <g transform="translate(540, 446)">
            <ellipse cx="0" cy="4" rx="134" ry="24" fill="url(#pad-glow)" className="landing-pad-glow" />
            <ellipse cx="0" cy="4" rx="90" ry="15" fill="#082f49" stroke="#38bdf8" strokeWidth="2" strokeOpacity="0.88" />
            <ellipse cx="0" cy="4" rx="58" ry="9" fill="none" stroke="#34d399" strokeWidth="1.6" strokeDasharray="8 6" />
            <text x="0" y="7" textAnchor="middle" fill="#7dd3fc" fontSize="9" fontWeight="800" letterSpacing="2" opacity="0.8">
              PİST-01
            </text>
            {/* Landing pad corner pylons */}
            <circle cx="-92" cy="4" r="4" fill="#fde047" />
            <circle cx="92" cy="4" r="4" fill="#fde047" />
            <circle cx="-54" cy="14" r="3" fill="#34d399" />
            <circle cx="54" cy="14" r="3" fill="#34d399" />
            {/* Touchdown expanding golden ring */}
            <ellipse cx="0" cy="4" rx="84" ry="14" fill="none" stroke="#fde047" strokeWidth="2.5" className="touchdown-ring" />
          </g>

          {/* Symmetrical touchdown snow puffs around the landing pad */}
          <g transform="translate(540, 444)">
            <circle cx="-42" cy="0" r="16" fill="#e0f2fe" opacity="0.72" className="snow-puff" />
            <circle cx="-68" cy="4" r="11" fill="#bae6fd" opacity="0.58" className="snow-puff" />
            <circle cx="42" cy="0" r="16" fill="#e0f2fe" opacity="0.72" className="snow-puff" />
            <circle cx="68" cy="4" r="11" fill="#bae6fd" opacity="0.58" className="snow-puff" />
          </g>

          {/* ================= RIGHT: CHRISTMAS WELCOME ARCH, GIFTS, TREE & EXCITED CROWD ================= */}
          <g className="spaceport-welcome-zone">
            {/* Festive Welcome Arch framing the waiting families */}
            <g>
              <rect x="884" y="314" width="8" height="126" rx="3" fill="#475569" stroke="#94a3b8" strokeWidth="1" />
              <rect x="1132" y="314" width="8" height="126" rx="3" fill="#475569" stroke="#94a3b8" strokeWidth="1" />
              {/* Evergreen garland arch */}
              <path
                d="M 884 316 Q 1012 274 1140 316"
                fill="none"
                stroke="#047857"
                strokeWidth="12"
                strokeLinecap="round"
              />
              <path
                d="M 888 314 Q 1012 274 1136 314"
                fill="none"
                stroke="#10b981"
                strokeWidth="4"
                strokeDasharray="6 6"
              />
              {/* Illuminated Welcome Banner */}
              <rect x="932" y="302" width="160" height="24" rx="8" fill="#082f49" stroke="#fde047" strokeWidth="1.5" />
              <text x="1012" y="318" textAnchor="middle" fill="#fef3c7" fontSize="10" fontWeight="900" letterSpacing="1.3">
                ❄ HOŞ GELDİNİZ · A-26 ❄
              </text>
              {/* Twinkling arch fairy lights */}
              {ARCH_BULBS.map((b, i) => (
                <circle
                  key={i}
                  cx={b.x}
                  cy={b.y}
                  r="3.4"
                  fill={b.c}
                  className="spaceport-bulb"
                  style={{ animationDelay: `${i * 0.28}s` }}
                />
              ))}
            </g>

            {/* Right Giant Christmas Tree & Gift Mound (x = 1154) */}
            <g transform="translate(1152, 428)">
              <rect x="-4" y="0" width="8" height="14" fill="#451a03" />
              <polygon points="0,-60 -28,6 28,6" fill="#064e3b" stroke="#10b981" strokeOpacity="0.4" strokeWidth="1" />
              <polygon points="0,-76 -22,-16 22,-16" fill="#065f46" />
              <polygon points="0,-90 -15,-38 15,-38" fill="#047857" />
              <text x="0" y="-92" textAnchor="middle" fill="#fde047" fontSize="15">★</text>
              <circle cx="-9" cy="-16" r="2.8" fill="#f87171" />
              <circle cx="10" cy="-28" r="2.8" fill="#fde047" />
              <circle cx="-7" cy="-46" r="2.5" fill="#38bdf8" />
              <circle cx="12" cy="-4" r="2.8" fill="#fde047" />
              <circle cx="-14" cy="-2" r="2.5" fill="#34d399" />
            </g>

            {/* Stacked Christmas Gift Boxes beside the right tree (x = 1102..1146) */}
            <g transform="translate(1102, 430)">
              {/* Big crimson gift */}
              <rect x="0" y="0" width="22" height="18" rx="3" fill="#dc2626" stroke="#fde047" strokeWidth="1.2" />
              <rect x="9" y="0" width="4" height="18" fill="#fde047" />
              <rect x="0" y="7" width="22" height="3.5" fill="#fde047" />
              {/* Emerald gift */}
              <rect x="24" y="4" width="18" height="14" rx="2.5" fill="#059669" stroke="#fde68a" strokeWidth="1.1" />
              <rect x="31.5" y="4" width="3" height="14" fill="#fbbf24" />
              <rect x="24" y="9.5" width="18" height="3" fill="#fbbf24" />
              {/* Stacked blue gift on top */}
              <rect x="8" y="-12" width="14" height="12" rx="2" fill="#0284c7" stroke="#f8fafc" strokeWidth="1" />
              <rect x="13.5" y="-12" width="3" height="12" fill="#f87171" />
            </g>

            {/* Cute Holiday Snowman & gift box near the left spaceport tree */}
            <g transform="translate(416, 434)">
              <circle cx="0" cy="4" r="10" fill="#f0f9ff" stroke="#bae6fd" strokeWidth="1" />
              <circle cx="0" cy="-8" r="7" fill="#f8fafc" stroke="#bae6fd" strokeWidth="1" />
              <rect x="-6" y="-3" width="12" height="3" rx="1.5" fill="#dc2626" />
              <circle cx="-2.2" cy="-9.5" r="1" fill="#0f172a" />
              <circle cx="2.2" cy="-9.5" r="1" fill="#0f172a" />
              <polygon points="0,-8 6,-7 0,-6" fill="#f97316" />
              {/* Santa hat on snowman */}
              <path d="M -6 -13 Q 0 -22 7 -13 Z" fill="#dc2626" />
              <circle cx="7" cy="-14" r="2" fill="#ffffff" />
            </g>

            {/* Excited Waiting People (bouncing, waving arms & festive flags!) */}
            {CROWD_MEMBERS.map((p, i) => (
              <g key={i} transform={`translate(${p.x}, ${p.y}) scale(${p.scale})`}>
                <g className="crowd-person-hop" style={{ animationDelay: p.delay }}>
                  {/* Shadow on tarmac */}
                  <ellipse cx="0" cy="14" rx="9" ry="2.5" fill="#020617" opacity="0.5" />
                  {/* Winter boots / legs */}
                  <line x1="-4" y1="3" x2="-5" y2="13" stroke="#1e293b" strokeWidth="3.5" strokeLinecap="round" />
                  <line x1="4" y1="3" x2="5" y2="13" stroke="#1e293b" strokeWidth="3.5" strokeLinecap="round" />
                  {/* Left waving arm */}
                  <g className="crowd-arm-left" style={{ animationDelay: p.delay }}>
                    <line x1="-7" y1="-11" x2="-16" y2="-23" stroke={p.coat} strokeWidth="3.8" strokeLinecap="round" />
                    <circle cx="-16" cy="-24" r="2.6" fill="#fde68a" />
                    {p.flag && (
                      <g>
                        <line x1="-16" y1="-24" x2="-18" y2="-40" stroke="#e2e8f0" strokeWidth="1.4" />
                        <polygon points="-18,-40 -6,-35 -18,-31" fill={p.flag} />
                      </g>
                    )}
                  </g>
                  {/* Right waving arm */}
                  <g className="crowd-arm-right" style={{ animationDelay: p.delay }}>
                    <line x1="7" y1="-11" x2="15" y2="-22" stroke={p.coat} strokeWidth="3.8" strokeLinecap="round" />
                    <circle cx="15" cy="-23" r="2.6" fill="#fde68a" />
                  </g>
                  {/* Cozy winter coat body */}
                  <path d="M -9 -14 Q 0 -18 9 -14 L 10 4 Q 0 7 -10 4 Z" fill={p.coat} stroke="#f8fafc" strokeOpacity="0.25" strokeWidth="1" />
                  {/* Warm scarf */}
                  <rect x="-7" y="-16" width="14" height="4" rx="2" fill={p.scarf} />
                  {/* Head with big excited smile */}
                  <circle cx="0" cy="-23" r="7.5" fill="#fed7aa" />
                  <path d="M -7 -25 Q 0 -33 7 -25 Z" fill={p.hair} />
                  <circle cx="-2.4" cy="-23.5" r="1.1" fill="#0f172a" />
                  <circle cx="2.4" cy="-23.5" r="1.1" fill="#0f172a" />
                  <path d="M -2.8 -20 Q 0 -17.5 2.8 -20" fill="none" stroke="#7c2d12" strokeWidth="1.3" strokeLinecap="round" />
                  {/* Festive Santa hat */}
                  {p.hat && (
                    <g>
                      <path d="M -7 -28 Q 0 -40 8 -28 Z" fill="#dc2626" />
                      <rect x="-8" y="-29" width="16" height="3" rx="1.5" fill="#ffffff" />
                      <circle cx="8" cy="-30" r="2.2" fill="#ffffff" />
                    </g>
                  )}
                </g>
              </g>
            ))}

            {/* Floating excitement & reunion celebration bubbles over the crowd */}
            <g className="crowd-cheer-bubbles">
              <g transform="translate(954, 362)">
                <rect x="-42" y="-15" width="84" height="22" rx="11" fill="#082f49" stroke="#fde047" strokeWidth="1.2" />
                <text x="0" y="-1" textAnchor="middle" fill="#fef3c7" fontSize="10" fontWeight="800">
                  Hoş geldiniz!
                </text>
              </g>
              <g transform="translate(1062, 354)">
                <rect x="-42" y="-15" width="84" height="22" rx="11" fill="#064e3b" stroke="#34d399" strokeWidth="1.2" />
                <text x="0" y="-1" textAnchor="middle" fill="#ecfdf5" fontSize="10" fontWeight="800">
                  Mutlu Yıllar!
                </text>
              </g>
            </g>
            {/* Reunion joyful hearts & golden stars bursting when astronauts arrive */}
            <g className="reunion-celebration-burst">
              <text x="886" y="376" fill="#f87171" fontSize="16">❤</text>
              <text x="920" y="346" fill="#fde047" fontSize="16">✦</text>
              <text x="974" y="336" fill="#34d399" fontSize="15">★</text>
              <text x="1028" y="338" fill="#f87171" fontSize="15">❤</text>
              <text x="1084" y="348" fill="#38bdf8" fontSize="15">❄</text>
              <text x="852" y="356" fill="#fde047" fontSize="15">🎉</text>
            </g>
          </g>

          {/* ================= ANIMATED AURORA-26 RETURN CAPSULE ================= */}
          <g transform="translate(540, 232)">
            <g className="landing-capsule-descent">
              <g className="landing-capsule-sway">
                {/* 1) Triple festive red-and-white parachutes */}
                <g className="landing-chutes" transform="translate(0, -34)">
                  <g stroke="#e2e8f0" strokeWidth="1.2" opacity="0.82">
                    <line x1="-10" y1="0" x2="-74" y2="-92" />
                    <line x1="-6" y1="0" x2="-36" y2="-96" />
                    <line x1="0" y1="0" x2="-24" y2="-112" />
                    <line x1="0" y1="0" x2="24" y2="-112" />
                    <line x1="6" y1="0" x2="36" y2="-96" />
                    <line x1="10" y1="0" x2="74" y2="-92" />
                  </g>
                  <g transform="translate(-56, -96) rotate(-14)">
                    <path d="M -30 4 C -28 -28, 28 -28, 30 4 Q 15 -2, 0 4 Q -15 -2, -30 4 Z" fill="#fef2f2" stroke="#dc2626" strokeWidth="2" />
                    <path d="M -12 2 C -10 -24, 10 -24, 12 2" fill="#ef4444" />
                  </g>
                  <g transform="translate(56, -96) rotate(14)">
                    <path d="M -30 4 C -28 -28, 28 -28, 30 4 Q 15 -2, 0 4 Q -15 -2, -30 4 Z" fill="#fef2f2" stroke="#dc2626" strokeWidth="2" />
                    <path d="M -12 2 C -10 -24, 10 -24, 12 2" fill="#ef4444" />
                  </g>
                  <g transform="translate(0, -116)">
                    <path d="M -42 6 C -38 -36, 38 -36, 42 6 Q 21 -3, 0 6 Q -21 -3, -42 6 Z" fill="#ffffff" stroke="#dc2626" strokeWidth="2.4" />
                    <path d="M -22 3 C -18 -30, -4 -32, -4 5 Z" fill="#ef4444" />
                    <path d="M 22 3 C 18 -30, 4 -32, 4 5 Z" fill="#ef4444" />
                    <circle cx="0" cy="-26" r="3" fill="#fde047" />
                  </g>
                </g>

                {/* 2) Atmospheric re-entry plasma arc & sparks */}
                <g className="landing-plasma">
                  <ellipse cx="0" cy="24" rx="58" ry="28" fill="url(#plasma-glow)" />
                  <path d="M -46 10 Q 0 44 46 10" fill="none" stroke="#fef08a" strokeWidth="4.5" strokeLinecap="round" />
                  <line x1="-28" y1="-22" x2="-48" y2="-64" stroke="#fb923c" strokeWidth="2.2" strokeLinecap="round" opacity="0.85" />
                  <line x1="26" y1="-20" x2="44" y2="-58" stroke="#fde047" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
                  <line x1="-6" y1="-34" x2="-16" y2="-76" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round" opacity="0.75" />
                </g>

                {/* 3) Soft retro-braking thruster plumes */}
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
                  <rect x="-12" y="-38" width="24" height="9" rx="3" fill="#475569" stroke="#cbd5e1" strokeWidth="1.2" />
                  <circle cx="0" cy="-39" r="3" fill="#34d399" />
                  <path
                    d="M -14 -29 L 14 -29 L 33 14 Q 0 26 -33 14 Z"
                    fill="url(#capsule-hull)"
                    stroke="#e2e8f0"
                    strokeWidth="1.5"
                  />
                  <path d="M -25 -4 Q 0 2 25 -4 L 27 2 Q 0 8 -27 2 Z" fill="#dc2626" />
                  <path d="M -27 2 Q 0 8 27 2 L 28 4.5 Q 0 10.5 -28 4.5 Z" fill="#fbbf24" />
                  <path d="M -33 14 Q 0 28 33 14 L 30 20 Q 0 32 -30 20 Z" fill="url(#heat-shield)" stroke="#64748b" strokeWidth="1" />
                  {/* Warm open hatch doorway glowing on right side after touchdown */}
                  <rect x="8" y="-12" width="13" height="20" rx="3" fill="#fef08a" stroke="#f59e0b" strokeWidth="1.5" className="capsule-hatch-glow" />
                  {/* Crew window */}
                  <circle cx="-4" cy="-12" r="8" fill="#0f172a" stroke="#67e8f9" strokeWidth="2" />
                  <circle cx="-4" cy="-12" r="5.5" fill="url(#porthole-glow)" />
                  <text x="-4" y="13" textAnchor="middle" fill="#0f172a" fontSize="7.5" fontWeight="900" letterSpacing="1">
                    A-26
                  </text>
                </g>

                {/* 6) Celebration sparkles above capsule */}
                <g className="touchdown-sparkles">
                  <text x="-46" y="-26" fill="#fde047" fontSize="14">✦</text>
                  <text x="38" y="-30" fill="#67e8f9" fontSize="13">❄</text>
                  <text x="0" y="-52" fill="#34d399" fontSize="15">✦</text>
                </g>
              </g>
            </g>
          </g>

          {/* ================= 4 ASTRONAUTS EXITING CAPSULE & WALKING TO EXCITED CROWD ================= */}
          <g className="reunion-astronauts" transform="translate(566, 444)">
            {WALKING_ASTROS.map((a) => (
              <g key={a.id} className={`reunion-astro ${a.cls}`}>
                <g className="astro-walk-bob" style={{ animationDelay: a.delay }}>
                  {/* Soft ground shadow */}
                  <ellipse cx="0" cy="12" rx="9" ry="2.5" fill="#020617" opacity="0.55" />
                  {/* Backpack */}
                  <rect x="-11" y="-15" width="6" height="14" rx="2" fill="#cbd5e1" stroke="#64748b" strokeWidth="1" />
                  {/* Spacesuit legs */}
                  <line x1="-3.5" y1="2" x2="-5" y2="11" stroke="#e2e8f0" strokeWidth="3.8" strokeLinecap="round" className="astro-leg-l" />
                  <line x1="3.5" y1="2" x2="5" y2="11" stroke="#e2e8f0" strokeWidth="3.8" strokeLinecap="round" className="astro-leg-r" />
                  {/* Waving arm toward the waiting crowd */}
                  <g className="astro-wave-arm" style={{ animationDelay: a.delay }}>
                    <line x1="6" y1="-10" x2="15" y2="-21" stroke="#f8fafc" strokeWidth="3.6" strokeLinecap="round" />
                    <circle cx="16" cy="-22" r="2.4" fill={a.accent} />
                  </g>
                  {/* White EVA suit torso with signature accent stripe */}
                  <rect x="-7" y="-15" width="14" height="18" rx="5" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.2" />
                  <rect x="-6.5" y="-7" width="13" height="3.2" fill={a.accent} />
                  {/* Helmet & reflective visor */}
                  <circle cx="0" cy="-23" r="8.5" fill="#f8fafc" stroke={a.accent} strokeWidth="1.8" />
                  <ellipse cx="2.5" cy="-23" rx="5.2" ry="4.4" fill="#0f172a" />
                  <ellipse cx="3.2" cy="-23.5" rx="3.4" ry="2.5" fill={a.visor} opacity="0.75" />
                </g>
              </g>
            ))}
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
                {stage === 'reunion' ? '🎄' : stage === 'touchdown' ? '🚀' : stage === 'chute' ? '🪂' : '☄️'}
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
                  {landed && (
                    <span className="rounded-full border border-emerald-300/70 bg-emerald-950/90 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-200">
                      {stage === 'reunion' ? '🎄 KAVUŞMA · MUTLU YILLAR!' : '✔ İNİŞ TAMAMLANDI'}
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

          {/* Smooth 12.8s descent + reunion timeline progress bar */}
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-800/90" aria-hidden="true">
            <div className="landing-progress-fill h-full rounded-full" />
          </div>
        </div>
      </footer>
    </div>
  );
}
