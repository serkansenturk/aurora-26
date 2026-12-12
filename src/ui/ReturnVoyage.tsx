import { useCallback, useEffect, useState, type Dispatch } from 'react';
import type { StationData } from '../engine/types';
import { artUrl } from './art';
import { EarthCanvas } from './cockpit/EarthCanvas';
import { formatClock } from './labels';
import { LandingSequence } from './LandingSequence';
import type { UiAction, UiState } from './missionReducer';
import { AstronautPortrait, visualForCrewIndex } from './story/AstronautPortrait';
import { DialogueFxBadge } from './story/DialogueStage';
import { ASTRO_LABELS, LAUNCH_BEATS, type AstroIndex } from './story/dialogueScript';

// Deterministic snow / golden stardust motes for the voyage & arrival (SSR-safe).
const VOYAGE_FLAKES = Array.from({ length: 16 }, (_, i) => {
  const s1 = ((i * 67 + 13) % 97) / 97;
  const s2 = ((i * 37 + 17) % 83) / 83;
  const s3 = ((i * 53 + 23) % 71) / 71;
  return {
    id: i,
    left: `${(s1 * 98 + 1).toFixed(2)}%`,
    size: i % 5 === 0 ? 4.5 : i % 2 === 0 ? 2.8 : 2,
    duration: `${(8 + s2 * 9).toFixed(1)}s`,
    delay: `${(-s3 * 12).toFixed(1)}s`,
    drift: `${((s3 - 0.5) * 56).toFixed(0)}px`,
    gold: i % 4 === 0,
  };
});

// Four tumbling meteors across varied depths and trajectories.
const METEORS = [
  { id: 'm1', cls: 'voyage-meteor-1', size: 68 },
  { id: 'm2', cls: 'voyage-meteor-2', size: 44 },
  { id: 'm3', cls: 'voyage-meteor-3', size: 96 },
  { id: 'm4', cls: 'voyage-meteor-4', size: 54 },
];

// Six shooting stars streaking diagonally across deep space.
const SHOOTING_STARS = ['vs-1', 'vs-2', 'vs-3', 'vs-4', 'vs-5', 'vs-6'];
const CAST: AstroIndex[] = [0, 1, 2, 3];
const COUNTDOWN_LEAD_MS = 3200;

interface Props {
  ui: UiState;
  data: StationData;
  dispatch: Dispatch<UiAction>;
  reducedMotion?: boolean;
}

/**
 * Full-screen cinematic return journey to Earth after launch:
 * Aurora-26 glides past meteors, shooting stars, and orbital ships toward a live rotating
 * Christmas Earth while Scene 4 dialogues play out with animated astronauts, speech bubbles,
 * and an on-cue Santa sleigh flyby across the window.
 */
export function ReturnVoyage({ ui, dispatch, reducedMotion = false }: Props) {
  const [phase, setPhase] = useState<'voyage' | 'landing' | 'arrived'>(() => (reducedMotion ? 'arrived' : 'voyage'));
  const [beatIdx, setBeatIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [replaySeq, setReplaySeq] = useState(0);

  const isReplay = replaySeq > 0;
  const leadMs = isReplay ? 0 : COUNTDOWN_LEAD_MS;
  const beat = LAUNCH_BEATS[Math.min(beatIdx, LAUNCH_BEATS.length - 1)]!;

  // Auto-advance through Scene 4 beats synced to the live space voyage, then launch the Earth landing sequence.
  useEffect(() => {
    if (reducedMotion) {
      setPhase('arrived');
      return;
    }
    if (phase !== 'voyage' || !autoPlay) return;
    const wait = beatIdx === 0 ? leadMs + beat.durationMs : beat.durationMs;
    const t = window.setTimeout(() => {
      if (beatIdx >= LAUNCH_BEATS.length - 1) setPhase('landing');
      else setBeatIdx((n) => n + 1);
    }, wait);
    return () => window.clearTimeout(t);
  }, [phase, beatIdx, beat.durationMs, autoPlay, leadMs, reducedMotion]);

  const arrivalTime = ui.sim.arrivalTime!;
  const arrived = phase === 'arrived';
  const landing = phase === 'landing';
  const activeVisual = visualForCrewIndex(beat.speaker);
  const showSantaCue = phase === 'voyage' && beat.fx === 'santa-flyby';

  const handleLandingComplete = useCallback(() => {
    setPhase('arrived');
  }, []);

  const nextBeat = () => {
    if (beatIdx >= LAUNCH_BEATS.length - 1) setPhase('landing');
    else setBeatIdx((n) => n + 1);
  };

  const replayVoyage = () => {
    setReplaySeq((n) => n + 1);
    setBeatIdx(0);
    setAutoPlay(true);
    setPhase('voyage');
  };

  const replayLanding = () => {
    setReplaySeq((n) => n + 1);
    setPhase('landing');
  };

  return (
    <div
      key={`voyage-wrap-${replaySeq}`}
      className={`finale voyage-root fixed inset-0 z-50 overflow-hidden ${arrived ? 'is-arrived' : landing ? 'is-landing' : 'is-voyage'} ${isReplay ? 'is-replay' : ''} ${phase === 'voyage' && beat.fx ? `voyage-cue-${beat.fx}` : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="finale-h"
    >
      {/* ---------------- Phase 2: Dedicated Capsule Earth Landing Sequence ---------------- */}
      {landing ? (
        <LandingSequence
          key={`landing-${replaySeq}`}
          arrivalTime={arrivalTime}
          onComplete={handleLandingComplete}
          reducedMotion={reducedMotion}
        />
      ) : (
        <>
          {/* ---------------- Background Layer (only mounts active phase to prevent GPU layer overload) ---------------- */}
          <div className="voyage-stage pointer-events-none absolute inset-0" aria-hidden="true">
        {!arrived ? (
          <>
            <img src={artUrl('space-aurora.jpg')} alt="" className="voyage-aurora-bg" decoding="async" />
            <div className="voyage-stars voyage-stars-far absolute inset-0" />
            <div className="voyage-stars voyage-stars-near absolute inset-0" />

            {/* Shooting stars */}
            {!reducedMotion &&
              SHOOTING_STARS.map((cls) => <span key={cls} className={`voyage-shoot ${cls}`} />)}

            {/* Destination: live rotating 3D Christmas Earth growing closer on the right horizon */}
            <div className="voyage-earth-wrap">
              <div className="voyage-earth-globe">
                <EarthCanvas reducedMotion={reducedMotion} fullGlobe spinMs={68_000} />
                <div className="voyage-earth-aurora" />
                <div className="voyage-earth-rim" />
              </div>
            </div>

            {/* Passing friendly orbital spaceships in parallax lanes */}
            {!reducedMotion && (
              <>
                <div className="voyage-ship-other voyage-freighter">
                  <img src={artUrl('escort-freighter.png')} alt="" className="h-auto w-full" decoding="async" />
                  <span className="freighter-beacon b-red" />
                  <span className="freighter-beacon b-green" />
                </div>
                <div className="voyage-ship-other voyage-shuttle">
                  <img src={artUrl('escort-shuttle.png')} alt="" className="h-auto w-full" decoding="async" />
                  <span className="shuttle-trail" />
                </div>
              </>
            )}

            {/* ON-CUE SHOWSTOPPER: Santa's sleigh sweeps across the center window on Beat 5 */}
            {showSantaCue && !reducedMotion && (
              <div key={`santa-cue-${beatIdx}`} className="voyage-santa-cue">
                <span className="santa-stardust-ribbon" />
                <img src={artUrl('santa-sleigh.png')} alt="" className="santa-cue-img" decoding="async" />
              </div>
            )}

            {/* Tumbling meteors with glowing amber-cyan trails */}
            {!reducedMotion &&
              METEORS.map((m) => (
                <div key={m.id} className={`voyage-meteor ${m.cls}`} style={{ width: m.size, height: m.size }}>
                  <span className="meteor-tail" />
                  <img src={artUrl('meteor-rock.png')} alt="" className="meteor-rock-img" decoding="async" />
                </div>
              ))}

            {/* Hero spacecraft: Aurora-26 flying toward Earth with animated ion thruster plumes */}
            <div className="voyage-hero-track">
              <div className="voyage-hero-bank">
                <span className="hero-plume hero-plume-main" />
                <span className="hero-plume hero-plume-upper" />
                <span className="hero-sparks">
                  <span className="thruster-spark ts1" />
                  <span className="thruster-spark ts2" />
                  <span className="thruster-spark ts3" />
                </span>
                <img src={artUrl('hero-ship.png')} alt="" className="hero-ship-img" decoding="async" />
              </div>
            </div>

            {/* On-cue heat-shield atmospheric entry glow on final beat */}
            <div className="voyage-reentry-glow absolute inset-0" />
          </>
        ) : (
          <div className="voyage-arrival-backdrop is-visible absolute inset-0">
            <img src={artUrl('finale-home.jpg')} alt="" className="finale-bg-img" decoding="async" />
            <div className="finale-scrim absolute inset-0" />
            {!reducedMotion && (
              <svg className="landing-parachute" viewBox="0 0 120 140">
                <path d="M12 52 C14 14, 106 14, 108 52 Q84 44 60 52 Q36 44 12 52 Z" fill="#fef2f2" stroke="#ef4444" strokeWidth="2.5" />
                <path d="M36 48 C40 20, 80 20, 84 48" fill="none" stroke="#ef4444" strokeWidth="3" />
                <line x1="16" y1="52" x2="54" y2="106" stroke="#cbd5e1" strokeWidth="1.2" />
                <line x1="60" y1="50" x2="60" y2="106" stroke="#cbd5e1" strokeWidth="1.2" />
                <line x1="104" y1="52" x2="66" y2="106" stroke="#cbd5e1" strokeWidth="1.2" />
                <path d="M50 106 L70 106 L74 124 L46 124 Z" fill="#e2e8f0" stroke="#fbbf24" strokeWidth="1.8" />
              </svg>
            )}
          </div>
        )}

        {/* Falling cosmic snow & golden Christmas stardust */}
        {!reducedMotion && (
          <div className="finale-snow absolute inset-0 overflow-hidden">
            {VOYAGE_FLAKES.map((f) => (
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

      {/* ---------------- Live Cinematic HUD: Scene 4 Dialogue + Animated Astronauts ---------------- */}
      {!arrived && (
        <div className="voyage-hud relative z-10 flex h-full flex-col justify-between">
          {/* Top cinema letterbox bar */}
          <header className="voyage-topbar flex flex-wrap items-center justify-between gap-4 px-6 py-3">
            <div className="flex items-center gap-3">
              <span className="voyage-live-dot" aria-hidden="true" />
              <div>
                <p className="holo-label">❄ 4 · KALKIŞ VE EVE DÖNÜŞ</p>
                <h2 id="finale-h" className="text-lg font-extrabold text-cyan-50 sm:text-xl">
                  Noel sabahı evdeler · Dünya'ya varış:{' '}
                  <time className="font-mono text-amber-200" dateTime={arrivalTime}>
                    {formatClock(arrivalTime)}
                  </time>
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="hidden w-48 sm:block" aria-hidden="true">
                <div className="flex justify-between text-[10px] font-semibold uppercase tracking-wider text-cyan-200/80">
                  <span>Aurora-26</span>
                  <span>Dünya ({beat.progress}%)</span>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-800/90">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-300 transition-all duration-700"
                    style={{ width: `${beat.progress}%` }}
                  />
                </div>
              </div>
              <button
                type="button"
                className="hw-key px-2.5 py-1.5 text-xs"
                onClick={() => setAutoPlay((a) => !a)}
              >
                {autoPlay ? '⏸ Duraklat' : '▶ Oynat'}
              </button>
              <button
                type="button"
                className="hw-key px-3 py-1.5 text-xs"
                onClick={() => setPhase('landing')}
              >
                İnişe geç ⏭
              </button>
            </div>
          </header>

          {/* Bottom cinema deck: 4 animated astronauts with active speaker speech bubble */}
          <footer className="voyage-bottombar px-5 pb-5 pt-3">
            <div className="mx-auto max-w-5xl">
              {/* Stage direction & FX pill */}
              <div className="mb-2.5 flex flex-wrap items-center justify-center gap-2.5">
                {beat.stage && (
                  <p className="rounded-full border border-amber-300/35 bg-slate-950/75 px-3.5 py-1 text-xs font-medium italic text-amber-200">
                    ✦ {beat.stage}
                  </p>
                )}
                <DialogueFxBadge fx={beat.fx} />
              </div>

              {/* 4 animated astronauts — active speaker steps forward with speech bubble above them */}
              <ul className="grid grid-cols-2 items-end gap-3 sm:grid-cols-4">
                {CAST.map((astroIdx) => {
                  const active = beat.speaker === astroIdx;
                  const v = visualForCrewIndex(astroIdx);
                  return (
                    <li
                      key={astroIdx}
                      className={`voyage-cast-col flex flex-col items-center ${active ? 'is-speaking' : 'is-dimmed'}`}
                      style={{ ['--bubble-accent' as string]: v.accent }}
                    >
                      {active && (
                        <div
                          key={beat.id}
                          className="voyage-speech-bubble dlg-speech-pop relative mb-3 w-full cursor-pointer"
                          onClick={nextBeat}
                        >
                          <p className="flex items-center justify-between gap-2 text-xs font-extrabold" style={{ color: v.accent }}>
                            <span className="flex items-center gap-1.5">
                              <span className="radio-wave" aria-hidden="true" />
                              {ASTRO_LABELS[astroIdx]}
                            </span>
                            <span className="font-mono text-[10px] text-slate-400">
                              {beatIdx + 1}/{LAUNCH_BEATS.length}
                            </span>
                          </p>
                          <p className="mt-1 text-sm font-medium leading-snug text-slate-50" aria-live="polite">
                            “{beat.text}”
                          </p>
                        </div>
                      )}

                      <AstronautPortrait index={astroIdx} speaking={active} />
                      <span
                        className="mt-1.5 text-xs font-extrabold"
                        style={{ color: active ? activeVisual.accent : '#94a3b8' }}
                      >
                        {ASTRO_LABELS[astroIdx]}
                      </span>
                    </li>
                  );
                })}
              </ul>

              <div className="mt-3 flex justify-end">
                <button type="button" className="hw-key px-3.5 py-1.5 text-xs" onClick={nextBeat}>
                  {beatIdx >= LAUNCH_BEATS.length - 1 ? "Dünya'ya iniş ▸" : 'Sonraki replik ▸'}
                </button>
              </div>
            </div>
          </footer>
        </div>
      )}

      {/* ---------------- Final Arrival Celebration Panel ---------------- */}
      {arrived && (
        <div className="relative z-10 flex h-full items-center justify-center overflow-y-auto p-6">
          <div className="finale-panel my-auto w-full max-w-4xl text-center">
            <p className="finale-star-badge" aria-hidden="true">✦ ❄ ✦</p>
            <p className="holo-label">Görev tamamlandı · Mutlu Noeller, Aurora-26!</p>
            <h2 id="finale-h" className="mt-1 text-4xl font-extrabold text-cyan-50">
              Noel sabahı evdeler
            </h2>
            <p className="mt-2 text-lg text-cyan-100">
              Dünya'ya varış:{' '}
              <time className="font-mono text-amber-200" dateTime={arrivalTime}>
                {formatClock(arrivalTime)}
              </time>
            </p>
            {/* Festive New Year greeting card with Christmas tree, Santa sleigh, and wrapped gifts */}
            <div className="finale-greeting-card relative mt-6 rounded-2xl px-6 py-6 sm:px-8">
              {/* Top-right gliding Santa & reindeer decoration */}
              <img
                src={artUrl('santa-sleigh.png')}
                alt=""
                aria-hidden="true"
                className="finale-card-santa pointer-events-none"
                decoding="async"
              />

              <div className="relative z-10 grid items-center gap-6 sm:grid-cols-[150px_1fr_130px]">
                {/* Left: Glowing Christmas tree + wrapped gifts underneath */}
                <div className="relative mx-auto flex flex-col items-center" aria-hidden="true">
                  <img
                    src={artUrl('holo-tree.png')}
                    alt=""
                    className="finale-card-tree h-36 w-36 object-contain"
                    decoding="async"
                  />
                  <svg viewBox="0 0 120 44" className="-mt-4 h-11 w-28 drop-shadow">
                    {/* Crimson & gold gift box */}
                    <rect x="14" y="14" width="38" height="28" rx="4" fill="#dc2626" stroke="#fef08a" strokeWidth="1.6" />
                    <rect x="30" y="14" width="6" height="28" fill="#fde047" />
                    <rect x="14" y="24" width="38" height="5.5" fill="#fde047" />
                    <path d="M33 14 C25 6, 20 12, 28 14 M33 14 C41 6, 46 12, 38 14" fill="none" stroke="#fde047" strokeWidth="2.4" strokeLinecap="round" />
                    {/* Emerald & gold gift box */}
                    <rect x="58" y="19" width="32" height="23" rx="4" fill="#059669" stroke="#fde68a" strokeWidth="1.5" />
                    <rect x="71" y="19" width="5.5" height="23" fill="#fbbf24" />
                    <rect x="58" y="28" width="32" height="5" fill="#fbbf24" />
                    <path d="M74 19 C68 12, 64 17, 70 19 M74 19 C80 12, 84 17, 78 19" fill="none" stroke="#fbbf24" strokeWidth="2.2" strokeLinecap="round" />
                    {/* Small icy-blue gift box */}
                    <rect x="92" y="25" width="20" height="17" rx="3" fill="#0284c7" stroke="#f8fafc" strokeWidth="1.3" />
                    <rect x="100" y="25" width="4" height="17" fill="#f87171" />
                    <rect x="92" y="31" width="20" height="3.8" fill="#f87171" />
                  </svg>
                </div>

                {/* Center: Heartfelt New Year homecoming message */}
                <div className="space-y-2.5 text-center">
                  <p className="text-base font-medium leading-relaxed text-cyan-50 sm:text-lg">
                    Ne kadar uzağa gidersen git, en güzel yolculuk eve dönüş yolculuğudur.
                  </p>
                  <p className="text-base leading-relaxed text-cyan-100/95 sm:text-lg">
                    Yeni yılın sevdiklerinle dolu olsun.
                  </p>
                  <p className="finale-wish-title pt-1 text-2xl font-black tracking-wide text-amber-200 sm:text-3xl">
                    Mutlu Yıllar!
                  </p>
                </div>

                {/* Right: Festive Santa-hat SPARK & sparkling gifts/ornaments */}
                <div className="relative mx-auto flex flex-col items-center gap-1" aria-hidden="true">
                  <img
                    src={artUrl('bot-spark.png')}
                    alt=""
                    className="finale-card-spark h-28 w-28 object-contain"
                    decoding="async"
                  />
                  <div className="flex items-center gap-2 text-xl">
                    <span className="finale-ornament-bob">🎁</span>
                    <span className="finale-ornament-bob" style={{ animationDelay: '0.4s' }}>🎅</span>
                    <span className="finale-ornament-bob" style={{ animationDelay: '0.8s' }}>🎄</span>
                  </div>
                </div>
              </div>
            </div>
            <p className="mt-5 text-sm text-slate-300">
              Kalan oksijen {ui.sim.oxygen} · enerji {ui.sim.energy} · {ui.sim.elapsedMin} dakikada onarıldı
              {ui.bonus > 0 && ` · oyun bonusu ${ui.bonus}`}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {!reducedMotion && (
                <>
                  <button
                    type="button"
                    className="hw-key px-4 py-3 text-sm"
                    onClick={replayVoyage}
                  >
                    🎬 Yolculuğu tekrar izle
                  </button>
                  <button
                    type="button"
                    className="hw-key px-4 py-3 text-sm"
                    onClick={replayLanding}
                  >
                    🪂 İnişi tekrar izle
                  </button>
                </>
              )}
              <button
                type="button"
                className="mission-btn px-6 py-3 text-base"
                onClick={() => dispatch({ type: 'reset' })}
              >
                ↺ Tekrar oyna
              </button>
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}
