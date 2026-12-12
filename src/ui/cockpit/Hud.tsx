import { useEffect, useState } from 'react';
import { simClock } from '../../engine/engine';
import type { StationData } from '../../engine/types';
import { artUrl } from '../art';
import { formatClock } from '../labels';
import type { Notice, UiState } from '../missionReducer';
import { novaLine, type Mood } from '../story';

const NOTICE: Record<NonNullable<Notice>['kind'], { icon: string; tone: string }> = {
  ok: { icon: '✔', tone: 'text-emerald-100' },
  error: { icon: '✖', tone: 'text-red-100' },
  info: { icon: 'ℹ', tone: 'text-cyan-100' },
};

const MOOD: Record<Mood, string> = {
  calm: 'border-cyan-300/70',
  alert: 'border-amber-300/80',
  good: 'border-emerald-300/80',
  bad: 'border-red-400/90',
};

interface Props {
  ui: UiState;
  data: StationData;
}

/** Top of the centre glass: sim clock, remaining minutes, mini game bonus. */
export function HudClock({ ui, data }: Props) {
  const { sim } = ui;
  const total = data.mission.departure_deadline_min;
  const remaining = total - sim.elapsedMin;
  const pct = Math.max(0, Math.min(100, (remaining / total) * 100));
  return (
    <div className="holo absolute px-4 py-2 text-center" style={{ left: 555, top: 162, width: 330 }}>
      <p className="holo-label flex items-center justify-center gap-2">
        <span className="clock-pulse-dot" aria-hidden="true" />
        Simülasyon saati
      </p>
      <p className="holo-glow font-mono text-xl leading-tight">
        <time dateTime={simClock(sim, data)}>{formatClock(simClock(sim, data))}</time>
      </p>
      <p className="text-sm text-cyan-50">
        Kalan: <span className="font-mono">{remaining} dk</span>
        {ui.bonus > 0 && (
          <span className="ml-2 font-semibold text-amber-200">
            <span aria-hidden="true">🎮 </span>bonus {ui.bonus}
          </span>
        )}
      </p>
      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-slate-900/80" aria-hidden="true">
        <div className="clock-bar-fill h-full rounded-full" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/** Types text out letter by letter (instantly with reduced motion). */
function useTypewriter(text: string, reduced: boolean): string {
  const [n, setN] = useState(reduced ? text.length : 0);
  useEffect(() => {
    if (reduced) {
      setN(text.length);
      return;
    }
    setN(0);
    const id = window.setInterval(() => {
      setN((k) => {
        if (k >= text.length) {
          window.clearInterval(id);
          return k;
        }
        return k + 2;
      });
    }, 22);
    return () => window.clearInterval(id);
  }, [text, reduced]);
  return text.slice(0, n);
}

/** NOVA, the station AI, telling the story on the glass. Screen readers get the full line at once. */
export function NovaPanel({ ui, data, reducedMotion }: Props & { reducedMotion: boolean }) {
  const line = novaLine(ui, data);
  // Server render (tests) and reduced motion show the whole line.
  const typed = useTypewriter(line.text, reducedMotion || typeof window === 'undefined');
  // While a step runs NOVA already narrates it; the step notice would only repeat the line.
  const notice = ui.notice?.kind === 'info' && (ui.running || ui.game) ? null : ui.notice;
  const speaking = !reducedMotion && typed.length < line.text.length;
  return (
    <section aria-label="NOVA" className={`holo nova absolute flex gap-3 px-4 py-3 ${MOOD[line.mood]}`} style={{ left: 400, top: 318, width: 640 }}>
      <div className={`nova-eye nova-${line.mood} ${speaking ? 'nova-speaking' : ''}`} aria-hidden="true">
        <span className="nova-ring" />
        <img src={artUrl('nova-core.png')} alt="" className="nova-core-img" decoding="async" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="holo-label">NOVA</p>
        <p className="min-h-[3rem] text-[15px] leading-snug text-cyan-50" aria-hidden="true">
          {typed}
          <span className="nova-cursor">▍</span>
        </p>
        <p className="sr-only" aria-live="polite">
          {line.text}
        </p>
        <div aria-live="polite" aria-atomic="true">
          {notice && (
            <p key={notice.text} className={`notice mt-1 text-xs font-semibold ${NOTICE[notice.kind].tone}`}>
              <span aria-hidden="true">{NOTICE[notice.kind].icon} </span>
              {notice.text}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

/** Full-width band across the glass for mission starts and systems coming online. */
export function Banner({ ui }: { ui: UiState }) {
  const b = ui.banner;
  if (!b) return null;
  return (
    <div key={b.seq} aria-hidden="true">
      {/* the glass text fades out under the band, so the two never overlap */}
      <div className="glass-dim absolute inset-x-0 top-0" style={{ height: 470 }} />
      <div className={`banner banner-${b.tone} absolute inset-x-0`} style={{ top: 246 }}>
        <p className="banner-title">{b.title}</p>
        <p className="banner-sub">{b.subtitle}</p>
      </div>
    </div>
  );
}
