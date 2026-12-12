import { useEffect, useState } from 'react';
import type { StationData } from '../engine/types';
import { artUrl } from './art';
import { BOT_ART } from './cockpit/RepairDrone';
import { formatClock } from './labels';
import { MISSIONS, type MissionId } from './missions';
import { AstronautPortrait } from './story/AstronautPortrait';
import { ASTRO_LABELS, type AstroIndex } from './story/dialogueScript';

const MISSION_BOT_ID: Record<MissionId, 'spark' | 'patch' | 'scout'> = {
  power: 'spark',
  life: 'patch',
  attitude: 'scout',
};

interface Props {
  data: StationData;
  onEnter: () => void;
  reducedMotion?: boolean;
}

/**
 * Opening cinematic sequence: approaches Aurora-26 from deep starry space while presenting
 * the 4 astronauts and the 3 missions assigned to bring everyone home for Christmas,
 * then zooms straight through the viewport into the live cockpit.
 */
export function IntroScene({ data, onEnter, reducedMotion = false }: Props) {
  const [entering, setEntering] = useState(false);

  const triggerEnter = () => {
    if (entering) return;
    if (reducedMotion) {
      onEnter();
      return;
    }
    setEntering(true);
    window.setTimeout(onEnter, 950);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        if (e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement) return;
        e.preventDefault();
        triggerEnter();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div
      className={`intro-root fixed inset-0 z-50 flex flex-col justify-between overflow-hidden ${entering ? 'is-entering' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="intro-title"
    >
      {/* ---------------- Deep Space → Aurora-26 Station Fly-In Layer ---------------- */}
      <div className="intro-space pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        <img src={artUrl('space-aurora.jpg')} alt="" className="intro-aurora-bg" decoding="async" />
        <img src={artUrl('story-power.jpg')} alt="" className="intro-station-img" decoding="async" />
        <div className="intro-vignette absolute inset-0" />
        <div className="intro-starfield absolute inset-0" />
        {!reducedMotion && (
          <>
            <div className="intro-tunnel-rings absolute inset-0">
              <span className="tunnel-ring r1" />
              <span className="tunnel-ring r2" />
            </div>
            <span className="intro-shoot is-1" />
            <span className="intro-shoot is-2" />
          </>
        )}
        <div className="intro-entry-flash absolute inset-0" />
      </div>

      {/* ---------------- Top Orbital Approach Bar ---------------- */}
      <header className="intro-topbar relative z-10 flex flex-wrap items-center justify-between gap-3 px-6 py-4">
        <div className="flex items-center gap-3">
          <span className="voyage-live-dot" aria-hidden="true" />
          <div>
            <p className="holo-label">❄ AURORA-26 · YÖRÜNGE YAKLAŞIMI</p>
            <p className="font-mono text-xs text-cyan-100/90">
              {formatClock(data.meta.as_of)} · Hedef: Noel Sabahı Eve Dönüş ({data.mission.departure_deadline_min} dk)
            </p>
          </div>
        </div>
        <button type="button" className="hw-key px-3.5 py-1.5 text-xs" onClick={triggerEnter}>
          Kokpite geç ⏭
        </button>
      </header>

      {/* ---------------- Center Briefing: Crew & Assigned Missions ---------------- */}
      <div className="intro-content relative z-10 mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col items-center justify-center overflow-y-auto px-5 py-3 text-center">
        <p className="intro-kicker">UZAY İSTASYONUNA GİRİŞ YAPILIYOR</p>
        <h2 id="intro-title" className="intro-heading mt-1 text-3xl font-black tracking-tight text-cyan-50 sm:text-5xl">
          Aurora-26 · Eve Dönüş Görevi
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-cyan-100/90 sm:text-base">
          İstasyondaki 4 astronotu Noel sabahı Dünya&apos;ya ulaştırmak için üç kritik sistemi onarın ve ayrılış kilidini açın.
        </p>

        {/* The 4 astronauts awaiting mission orders */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-4">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="intro-astro-chip flex items-center gap-2 rounded-full border border-cyan-300/35 bg-slate-950/85 py-1 pl-1 pr-3.5"
            >
              <AstronautPortrait index={idx} speaking={false} size="sm" />
              <span className="text-xs font-extrabold text-cyan-50">{ASTRO_LABELS[idx as AstroIndex]}</span>
            </div>
          ))}
        </div>

        {/* Assigned 3 Missions Cards */}
        <div className="mt-5 grid w-full gap-3 sm:grid-cols-3">
          {MISSIONS.map((m) => {
            const bot = BOT_ART[MISSION_BOT_ID[m.id]];
            return (
              <article
                key={m.id}
                className="intro-mission-card text-left"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold tracking-[0.22em] text-amber-200">
                    GÖREV {m.no}
                  </span>
                  <img src={bot.src} alt="" className="h-9 w-9 object-contain" aria-hidden="true" decoding="async" />
                </div>
                <h3 className="mt-1 text-base font-extrabold text-cyan-50">
                  <span aria-hidden="true">{m.icon} </span>
                  {m.title}
                </h3>
                <p className="mt-1 text-xs leading-snug text-slate-200/90">{m.tagline}</p>
              </article>
            );
          })}
        </div>

        {/* Enter Cockpit CTA */}
        <div className="relative z-20 mt-5 shrink-0 flex flex-col items-center gap-1.5">
          <button
            type="button"
            onClick={triggerEnter}
            className="intro-enter-btn mission-btn px-8 py-3 text-base font-black tracking-wide"
          >
            🚀 Uzay Aracına Gir · Kokpite Geç ▶
          </button>
          <p className="text-[11px] text-cyan-200/75">Enter veya Boşluk tuşuyla da giriş yapabilirsiniz</p>
        </div>
      </div>

      {/* Credits (künye) */}
      <footer className="intro-bottombar relative z-10 flex flex-col items-center gap-1.5 px-6 py-3">
        <p className="text-[11px] text-slate-300/80">
          <span className="font-semibold tracking-[0.2em] text-amber-200/90">KÜNYE</span>
          <span className="mx-2 text-slate-500">·</span>
          <a href="https://github.com/serkansenturk" target="_blank" rel="noopener noreferrer" className="font-semibold text-cyan-50 underline decoration-cyan-300/40 underline-offset-2 hover:text-cyan-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300">Serkan Şentürk</a>
          <span className="mx-1.5 text-slate-500">&amp;</span>
          <a href="https://github.com/AcelyaOzbolat" target="_blank" rel="noopener noreferrer" className="font-semibold text-cyan-50 underline decoration-cyan-300/40 underline-offset-2 hover:text-cyan-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300">Açelya Özbolat</a>
          <span className="ml-1.5 italic text-slate-400">with Claude</span>
          <span className="mx-2 text-slate-500">·</span>
          Jingle Web Jam 2026
        </p>
      </footer>
    </div>
  );
}
