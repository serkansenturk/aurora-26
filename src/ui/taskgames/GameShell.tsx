import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import type { MiniGameProps } from '../../minigame/contract';
import { GAME_INFO, TIME_LIMIT_S, winScore, type GameId } from './games';

export interface ShellApi {
  /** 0–1, drives the cosmetic meter (e.g. voltage 19 → 28 V). */
  progress: (f: number) => void;
  /** The puzzle is solved. */
  solve: (mistakes: number) => void;
  reducedMotion: boolean;
}

interface Props extends MiniGameProps {
  gameId: GameId;
  children: (api: ShellApi) => ReactNode;
}

/** Popup frame shared by the task games: title, how-to, 30 s timer, cosmetic meter, skip (Esc). */
export function GameShell({ gameId, onFinish, onSkip, reducedMotion, children }: Props) {
  const info = GAME_INFO[gameId];
  const [left, setLeft] = useState(TIME_LIMIT_S);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{ won: boolean; score: number } | null>(null);
  const finished = useRef(false);
  const leftRef = useRef(TIME_LIMIT_S);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const finish = useCallback(
    (r: { won: boolean; score: number }) => {
      if (finished.current) return;
      finished.current = true;
      setResult(r);
      window.setTimeout(() => onFinish(r), reducedMotion ? 600 : 1100);
    },
    [onFinish, reducedMotion],
  );

  useEffect(() => {
    headingRef.current?.focus();
    const start = performance.now();
    const id = window.setInterval(() => {
      if (finished.current) return;
      const l = Math.max(0, TIME_LIMIT_S - (performance.now() - start) / 1000);
      leftRef.current = l;
      setLeft(l);
      if (l <= 0) finish({ won: false, score: 0 });
    }, 200);
    return () => window.clearInterval(id);
  }, [finish]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !finished.current) {
        finished.current = true;
        onSkip();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onSkip]);

  const skip = () => {
    if (finished.current) return;
    finished.current = true;
    onSkip();
  };

  const api: ShellApi = {
    progress: (f) => setProgress(Math.max(0, Math.min(1, f))),
    solve: (mistakes) => {
      setProgress(1);
      finish({ won: true, score: winScore(leftRef.current, mistakes) });
    },
    reducedMotion,
  };

  const [label, from, to, unit] = info.meter;
  const meterValue = Math.round((from + (to - from) * progress) * 10) / 10;
  const low = left <= 8;

  return (
    <div className="game-backdrop fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="game-title" aria-describedby="game-how" className="game-panel w-full max-w-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="holo-label">Görev oyunu</p>
            <h2 id="game-title" ref={headingRef} tabIndex={-1} className="text-2xl font-bold text-cyan-50 outline-none">
              {info.title}
            </h2>
            <p id="game-how" className="mt-1 text-sm text-slate-200">
              {info.how}
            </p>
          </div>
          <button type="button" className="hw-key shrink-0 px-3 py-2 text-sm" onClick={skip}>
            Atla (Esc)
          </button>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className={`font-mono ${low ? 'text-red-200' : 'text-slate-200'}`}>
              {low && <span aria-hidden="true">⚠ </span>}Süre: {Math.ceil(left)} sn
            </p>
            <div className="mt-1 h-2 rounded bg-slate-800" aria-hidden="true">
              <div className={`h-full rounded ${low ? 'bg-red-400' : 'bg-amber-300'}`} style={{ width: `${(left / TIME_LIMIT_S) * 100}%` }} />
            </div>
          </div>
          <div>
            <p className="font-mono text-cyan-100">
              {label}: {meterValue}
              {unit} <span className="text-slate-400">→ hedef {to}{unit}</span>
            </p>
            <div className="mt-1 h-2 rounded bg-slate-800" aria-hidden="true">
              <div className="bar-fill h-full rounded bg-cyan-300" style={{ width: `${progress * 100}%` }} />
            </div>
          </div>
        </div>

        <div className="relative mt-4">
          {children(api)}
          {result && (
            <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-slate-950/75" role="status">
              <p className={`notice text-2xl font-bold ${result.won ? 'text-emerald-200' : 'text-amber-200'}`}>
                {result.won ? `✔ Başarılı! +${result.score} bonus` : '⌛ Süre doldu: görev yine de yapılacak'}
              </p>
            </div>
          )}
        </div>
        <p className="mt-3 text-xs text-slate-400">
          Oyunun sonucu enerji, oksijen, süre veya modülleri değiştirmez; yalnızca bonus puan verir.
        </p>
      </div>
    </div>
  );
}
