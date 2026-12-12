import { useEffect, useState } from 'react';
import { BOT_ART } from '../cockpit/RepairDrone';
import { AstronautPortrait, visualForCrewIndex } from './AstronautPortrait';
import { ASTRO_LABELS, type AstroIndex, type MissionDialogue, type SceneFx } from './dialogueScript';

/** Live animated visual prop pill synced to each dialogue line's stage direction. */
export function DialogueFxBadge({ fx }: { fx?: SceneFx }) {
  if (!fx) return null;

  switch (fx) {
    case 'alarm-cold':
      return (
        <div className="dlg-fx-pill is-danger" aria-hidden="true">
          <span className="dlg-fx-dot" />
          <span>⚠ ELEKTRİK & ISITICI KESİLDİ · ❄</span>
        </div>
      );
    case 'power-medal':
      return (
        <div className="dlg-fx-pill is-gold" aria-hidden="true">
          <span className="dlg-fx-spin">🏅</span>
          <span>⚡ IŞIKLAR ÇEVRİMİÇİ!</span>
        </div>
      );
    case 'power-dim':
      return (
        <div className="dlg-fx-pill is-amber" aria-hidden="true">
          <span>⚡ GÜÇ ZORLA AÇILDI</span>
        </div>
      );
    case 'oxygen-pressure':
      return (
        <div className="dlg-fx-pill is-amber" aria-hidden="true">
          <span>O₂ & BASINÇ</span>
          <span className="dlg-o2-track">
            <span className="dlg-o2-bar" />
          </span>
        </div>
      );
    case 'gauge-preview':
      return (
        <div className="dlg-fx-pill is-emerald" aria-hidden="true">
          <span className="dlg-mini-gauge">
            <span className="dlg-mini-zone" />
            <span className="dlg-mini-needle" />
          </span>
          <span>YEŞİL BÖLGEYİ YAKALA</span>
        </div>
      );
    case 'sensor-glitch':
      return (
        <div className="dlg-fx-pill is-danger" aria-hidden="true">
          <span className="dlg-fx-dot" />
          <span>⚠ YILDIZ SENSÖRÜ ARIZALI</span>
        </div>
      );
    case 'compass-star':
      return (
        <div className="dlg-fx-pill is-cyan" aria-hidden="true">
          <span className="dlg-fx-spin">🧭</span>
          <span>YILDIZLARLA YÖN BULMA</span>
        </div>
      );
    case 'popup-gag':
      return (
        <div className="dlg-fx-pill is-gag" aria-hidden="true">
          <span>🎁 NOEL İNDİRİMİ %99</span>
          <span className="rounded bg-slate-800 px-1 text-[9px] text-slate-300">✕</span>
        </div>
      );
    case 'north-star':
      return (
        <div className="dlg-fx-pill is-gold" aria-hidden="true">
          <span className="dlg-fx-star">✦</span>
          <span>EVE GÖTÜREN YILDIZ</span>
        </div>
      );
    case 'undock':
      return (
        <div className="dlg-fx-pill is-cyan" aria-hidden="true">
          <span>🚀 AURORA-26'DAN AYRILIŞ</span>
        </div>
      );
    case 'earth-lights':
      return (
        <div className="dlg-fx-pill is-emerald" aria-hidden="true">
          <span>🌍 DÜNYA ŞEHİR IŞIKLARI</span>
        </div>
      );
    case 'santa-wish':
      return (
        <div className="dlg-fx-pill is-gold" aria-hidden="true">
          <span>❄ YÖRÜNGE GÖZLEMİ</span>
        </div>
      );
    case 'santa-flyby':
      return (
        <div className="dlg-fx-pill is-gold" aria-hidden="true">
          <span className="dlg-fx-star">✨</span>
          <span>NOEL BABA KIZAĞI GEÇİYOR!</span>
        </div>
      );
    case 'reentry-prep':
      return (
        <div className="dlg-fx-pill is-reentry" aria-hidden="true">
          <span className="dlg-fx-dot" />
          <span>🔥 ATMOSFERE GİRİŞ HAZIRLIĞI</span>
        </div>
      );
  }
}

const CAST: AstroIndex[] = [0, 1, 2, 3];

interface Props {
  dialogue: MissionDialogue;
  onComplete: () => void;
  reducedMotion?: boolean;
}

/**
 * Interactive cockpit dialogue modal shown right before each mission's mini game.
 * Displays all 4 animated illustrated astronauts (Lewis, Brand, Cooper, Kowalski): the active speaker steps
 * forward with a speech bubble pointing directly from them while the others gently dim.
 */
export function DialogueStage({ dialogue, onComplete, reducedMotion = false }: Props) {
  const [idx, setIdx] = useState(0);
  const line = dialogue.lines[idx] ?? dialogue.lines[0]!;
  const isLast = idx >= dialogue.lines.length - 1;
  const visual = visualForCrewIndex(line.speaker);
  const robot = line.robot ? BOT_ART[line.robot] : null;

  const advance = () => {
    if (isLast) onComplete();
    else setIdx((n) => n + 1);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onComplete();
      else if ((e.key === 'Enter' || e.key === ' ') && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        if (idx >= dialogue.lines.length - 1) onComplete();
        else setIdx((n) => n + 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [idx, dialogue.lines.length, onComplete]);

  return (
    <div
      className={`dlg-stage-backdrop fixed inset-0 z-50 flex items-center justify-center p-4 ${line.fx ? `dlg-scene-${line.fx}` : ''}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="dlg-scene-h"
    >
      <div className="dlg-stage-panel relative w-full max-w-3xl overflow-hidden rounded-2xl p-5 sm:p-6">
        {/* Header */}
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-300/20 pb-3">
          <div>
            <p className="holo-label">{dialogue.chapter}</p>
            <h2 id="dlg-scene-h" className="text-xl font-extrabold text-cyan-50">
              {dialogue.title}
            </h2>
          </div>
          <div className="flex items-center gap-2.5">
            <DialogueFxBadge fx={line.fx} />
            <button type="button" className="hw-key px-3 py-1.5 text-xs" onClick={onComplete}>
              Geç ⏭
            </button>
          </div>
        </header>

        {/* Stage direction banner (if present) */}
        {line.stage && (
          <p className="mt-3 rounded-lg border border-amber-300/35 bg-amber-950/35 px-3 py-1.5 text-center text-xs font-medium italic text-amber-200">
            ✦ {line.stage}
          </p>
        )}

        {/* Active speech bubble above the 4-astronaut cockpit row */}
        <div
          key={`${dialogue.id}-${idx}`}
          className={`dlg-speech-card relative mt-4 cursor-pointer rounded-2xl p-4 ${reducedMotion ? '' : 'dlg-speech-pop'}`}
          style={{ ['--bubble-accent' as string]: visual.accent }}
          onClick={advance}
        >
          <p className="flex items-center gap-2 text-xs font-extrabold tracking-wide" style={{ color: visual.accent }}>
            <span className="radio-wave" aria-hidden="true" />
            <span>{ASTRO_LABELS[line.speaker]}</span>
          </p>
          <p className="mt-1.5 text-base leading-relaxed text-slate-50 sm:text-lg" aria-live="polite">
            “{line.text}”
          </p>
        </div>

        {/* 4 animated astronauts row: active speaker steps forward & glows, others dim */}
        <div className="mt-5 flex flex-wrap items-end justify-center gap-4 sm:gap-6">
          {CAST.map((astroIdx) => {
            const active = line.speaker === astroIdx;
            const v = visualForCrewIndex(astroIdx);
            return (
              <div
                key={astroIdx}
                className={`dlg-cast-slot flex flex-col items-center ${active ? 'is-speaking' : 'is-dimmed'}`}
                style={{ ['--astro-accent' as string]: v.accent }}
              >
                <AstronautPortrait index={astroIdx} speaking={active} />
                <span className="mt-1.5 text-xs font-extrabold" style={{ color: active ? v.accent : '#94a3b8' }}>
                  {ASTRO_LABELS[astroIdx]}
                </span>
              </div>
            );
          })}

          {/* Robot cameo floats in when SPARK / PATCH / SCOUT is mentioned */}
          {robot && (
            <div key={`${line.robot}-${idx}`} className="dlg-bot-cameo flex flex-col items-center" aria-hidden="true">
              <img src={robot.src} alt="" className="h-20 w-20 object-contain" decoding="async" />
              <span className="mt-1 rounded-full border border-cyan-300/50 bg-slate-950/85 px-2 py-0.5 text-[10px] font-extrabold tracking-widest text-cyan-100">
                {robot.name}
              </span>
            </div>
          )}
        </div>

        {/* Progress dots & Next / Start Game CTA */}
        <footer className="mt-5 flex items-center justify-between gap-4 border-t border-cyan-300/15 pt-3.5">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {dialogue.lines.map((_, i) => (
              <span
                key={i}
                className={`dlg-step-dot ${i === idx ? 'is-now' : i < idx ? 'is-done' : ''}`}
              />
            ))}
            <span className="ml-2 font-mono text-xs text-slate-400">
              {idx + 1} / {dialogue.lines.length}
            </span>
          </div>
          <button type="button" className="mission-btn px-5 py-2 text-sm" onClick={advance}>
            {isLast ? dialogue.ctaLabel : 'Sonraki ▸'}
          </button>
        </footer>
      </div>
    </div>
  );
}
