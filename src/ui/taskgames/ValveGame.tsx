import { useEffect, useRef, useState } from 'react';
import type { MiniGameProps } from '../../minigame/contract';
import { GameShell, type ShellApi } from './GameShell';
import { VALVE_ZONES, inZone, needleAt, valvePeriodMs } from './games';

/** life_fast / life_eco: open the pressure valve while the needle is in the green zone, once per CO₂ filter. */
export function ValveGame(props: MiniGameProps) {
  return <GameShell gameId="valves" {...props}>{(api) => <ValveBoard api={api} />}</GameShell>;
}

const CX = 160;
const CY = 160;
const R = 124;

/** Dial point for a value 0–100 (left → right over the top). */
function point(v: number, r = R): [number, number] {
  const a = Math.PI * (1 - v / 100);
  return [CX + r * Math.cos(a), CY - r * Math.sin(a)];
}

function arc(from: number, to: number, r = R): string {
  const [x1, y1] = point(from, r);
  const [x2, y2] = point(to, r);
  return `M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`;
}

type Flash = { kind: 'hit' | 'miss'; text: string } | null;

function ValveBoard({ api }: { api: ShellApi }) {
  const [round, setRound] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [flash, setFlash] = useState<Flash>(null);
  const needle = useRef<SVGGElement>(null);
  const value = useRef(0);
  const doneRef = useRef(false);
  const zone = VALVE_ZONES[Math.min(round, VALVE_ZONES.length - 1)]!;
  const period = valvePeriodMs(api.reducedMotion);

  // The needle moves outside React state, so the dial does not re-render every frame.
  useEffect(() => {
    let id = 0;
    const start = performance.now();
    const tick = (now: number) => {
      if (!doneRef.current) {
        value.current = needleAt(now - start, period);
        needle.current?.setAttribute('transform', `rotate(${(value.current / 100) * 180 - 90} ${CX} ${CY})`);
      }
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [period]);

  const press = () => {
    if (doneRef.current) return;
    const v = value.current;
    if (!inZone(v, zone)) {
      setMistakes((m) => m + 1);
      setFlash({ kind: 'miss', text: v < zone.from ? 'Erken! Basınç düşük.' : 'Geç! Basınç yüksek.' });
      return;
    }
    const next = round + 1;
    setRound(next);
    api.progress(next / VALVE_ZONES.length);
    setFlash({ kind: 'hit', text: `✔ Filtre ${next} değiştirildi` });
    if (next === VALVE_ZONES.length) {
      doneRef.current = true;
      api.solve(mistakes);
    }
  };

  // Space works even while focus is on the heading (buttons handle Space themselves).
  const pressRef = useRef(press);
  pressRef.current = press;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== ' ' || e.target instanceof HTMLButtonElement) return;
      e.preventDefault();
      pressRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="valve-board grid grid-cols-[320px_1fr] items-center gap-6 rounded-lg border border-slate-700 p-4">
      <svg viewBox="0 0 320 190" className={`w-80 ${flash?.kind === 'miss' ? 'shake' : ''}`} key={`${mistakes}`} aria-hidden="true">
        <defs>
          <radialGradient id="dial-face" cx="50%" cy="85%" r="80%">
            <stop offset="0" stopColor="#13233b" />
            <stop offset="1" stopColor="#060b16" />
          </radialGradient>
        </defs>
        <path d={`${arc(0, 100, R + 22)} L ${CX + R + 22} ${CY + 14} L ${CX - R - 22} ${CY + 14} Z`} fill="url(#dial-face)" stroke="#334155" strokeWidth="2" />
        <path d={arc(0, 100)} fill="none" stroke="#1e293b" strokeWidth="20" />
        <path d={arc(0, zone.from)} fill="none" stroke="#7f1d1d" strokeWidth="20" opacity="0.7" />
        <path d={arc(zone.to, 100)} fill="none" stroke="#7f1d1d" strokeWidth="20" opacity="0.7" />
        <path key={round} className="valve-zone" d={arc(zone.from, zone.to)} fill="none" stroke="#34d399" strokeWidth="20" />
        {Array.from({ length: 11 }, (_, i) => {
          const [x1, y1] = point(i * 10, R - 16);
          const [x2, y2] = point(i * 10, R - (i % 5 === 0 ? 30 : 24));
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#94a3b8" strokeWidth="2" />;
        })}
        <text x={CX} y={CY - 46} textAnchor="middle" className="fill-slate-300 text-[11px] font-bold tracking-[0.3em]">
          BASINÇ
        </text>
        <g ref={needle} transform={`rotate(-90 ${CX} ${CY})`}>
          <line x1={CX} y1={CY + 12} x2={CX} y2={CY - R + 6} stroke="#fde68a" strokeWidth="4" strokeLinecap="round" className="valve-needle" />
        </g>
        <circle cx={CX} cy={CY} r="12" fill="#0f172a" stroke="#fde68a" strokeWidth="3" />
      </svg>

      <div>
        <ol className="flex gap-3" aria-label="CO₂ filtreleri">
          {VALVE_ZONES.map((_, i) => {
            const clean = i < round;
            return (
              <li key={i} className={`filter-can ${clean ? 'is-clean' : ''} ${i === round ? 'is-next' : ''}`}>
                {clean && (
                  <span className="filter-bubbles pointer-events-none" aria-hidden="true">
                    <span className="o2-bubble b1" />
                    <span className="o2-bubble b2" />
                    <span className="o2-bubble b3" />
                  </span>
                )}
                <span className="sr-only">
                  Filtre {i + 1}: {clean ? 'yeni' : 'tıkalı'}
                </span>
                <span aria-hidden="true" className="filter-label">
                  {clean ? '✔' : i + 1}
                </span>
              </li>
            );
          })}
        </ol>
        <button type="button" onClick={press} disabled={round >= VALVE_ZONES.length} className="valve-btn mt-4 w-full">
          Vanayı aç <span className="text-xs font-normal opacity-80">(Boşluk)</span>
        </button>
        <p className={`mt-2 min-h-5 text-sm font-semibold ${flash?.kind === 'miss' ? 'text-red-200' : 'text-emerald-200'}`} aria-live="polite">
          {flash?.text ?? 'İbreyi izleyin: yeşil bölgede basın.'}
        </p>
        <p className="text-xs text-slate-400">Hata: {mistakes}</p>
      </div>
    </div>
  );
}
