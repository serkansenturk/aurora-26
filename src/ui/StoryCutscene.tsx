import { useEffect, useRef, useState } from 'react';
import type { SimState } from '../engine/types';
import { artUrl } from './art';

type BeatId = 'power' | 'life' | 'dock';

interface StoryBeat {
  id: BeatId;
  chapter: string;
  title: string;
  caption: string;
  image: string;
  accent: string;
}

const BEATS: Record<BeatId, StoryBeat> = {
  power: {
    id: 'power',
    chapter: 'BÖLÜM 1 · IŞIKLAR GERİ GELDİ',
    title: 'Aurora-26 Yeniden Aydınlandı',
    caption:
      'Ana güç hattı devreye girdi. Güneş panelleri parladı, kabinin Noel ışıkları yörüngede yeniden yandı.',
    image: artUrl('story-power.jpg'),
    accent: 'story-power',
  },
  life: {
    id: 'life',
    chapter: 'BÖLÜM 2 · TEMİZ NEFES',
    title: 'Kabin Havası Arındı',
    caption:
      'CO₂ sisi dağıldı ve oksijen tüketimi normale döndü. Noel çelenginin ışıkları altında ekip derin bir nefes alıyor.',
    image: artUrl('story-life.jpg'),
    accent: 'story-life',
  },
  dock: {
    id: 'dock',
    chapter: 'BÖLÜM 3 · DÜNYA UFUKTA',
    title: 'Ayrılış Kapıları Açıldı',
    caption:
      'Yönelim kilitlendi, kapsül hangarı Dünya’ya çevrildi. Noel sabahına yetişmek için son ayrılış kolu sizi bekliyor.',
    image: artUrl('story-dock.jpg'),
    accent: 'story-dock',
  },
};

const AUTO_CLOSE_MS = 5800;

/**
 * Brief, skippable widescreen story vignette played when a major station system
 * comes back online. Purely visual narration driven by engine state transitions.
 */
export function StoryCutscene({ sim, reducedMotion = false }: { sim: SimState; reducedMotion?: boolean }) {
  const prev = useRef({
    power: sim.modules.power.status === 'nominal',
    life: sim.modules.life.status === 'nominal',
    dock: sim.modules.dock.status === 'nominal',
  });
  const [active, setActive] = useState<StoryBeat | null>(null);

  useEffect(() => {
    const cur = {
      power: sim.modules.power.status === 'nominal',
      life: sim.modules.life.status === 'nominal',
      dock: sim.modules.dock.status === 'nominal',
    };
    const p = prev.current;
    prev.current = cur;

    if (reducedMotion || sim.departed) {
      setActive(null);
      return;
    }

    // Reset clears any open cutscene.
    if (!cur.power && !cur.life && !cur.dock) {
      setActive(null);
      return;
    }

    if (cur.dock && !p.dock) setActive(BEATS.dock);
    else if (cur.life && !p.life) setActive(BEATS.life);
    else if (cur.power && !p.power) setActive(BEATS.power);
  }, [sim.modules.power.status, sim.modules.life.status, sim.modules.dock.status, sim.departed, reducedMotion]);

  useEffect(() => {
    if (!active) return;
    const t = window.setTimeout(() => setActive(null), AUTO_CLOSE_MS);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActive(null);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [active]);

  if (!active || sim.departed) return null;

  return (
    <div
      key={active.id}
      className={`story-cutscene-backdrop fixed inset-0 z-30 flex items-center justify-center p-6 ${active.accent}`}
      role="status"
      aria-live="polite"
    >
      <div className="story-cutscene-card relative w-full max-w-3xl overflow-hidden rounded-2xl">
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-950">
          <img src={active.image} alt="" className="story-cutscene-img h-full w-full object-cover" decoding="async" />
          <div className="story-cutscene-sweep pointer-events-none absolute inset-0" aria-hidden="true" />
          <div className="story-cutscene-vignette pointer-events-none absolute inset-0" aria-hidden="true" />

          <div className="absolute inset-x-0 top-0 flex items-center justify-between px-5 py-3.5">
            <span className="story-chapter-pill">{active.chapter}</span>
            <button
              type="button"
              className="hw-key px-3 py-1 text-xs"
              onClick={() => setActive(null)}
            >
              Devam ▸
            </button>
          </div>

          <div className="absolute inset-x-0 bottom-0 px-6 pb-5 pt-10">
            <h2 className="text-2xl font-extrabold tracking-tight text-cyan-50 drop-shadow sm:text-3xl">
              {active.title}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-cyan-100/95 sm:text-base">
              {active.caption}
            </p>
            <div className="mt-3 h-1 overflow-hidden rounded-full bg-slate-800/80" aria-hidden="true">
              <div className="story-cutscene-bar h-full rounded-full" style={{ animationDuration: `${AUTO_CLOSE_MS}ms` }} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
