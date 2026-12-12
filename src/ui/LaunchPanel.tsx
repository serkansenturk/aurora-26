import type { Dispatch } from 'react';
import { simClock } from '../engine/engine';
import type { StationData } from '../engine/types';
import { formatClock } from './labels';
import type { UiAction, UiState } from './missionReducer';
import { MISSIONS, isMissionDone } from './missions';
import { allMissionsDone, launchForecast } from './story';

const MISSIONS_LEFT = (sim: UiState['sim']) => MISSIONS.filter((m) => !isMissionDone(sim, m)).length;

/** Right dashboard: what departure would look like (after the final check), the 8 conditions, and the lever. */
export function LaunchPanel({ ui, data, dispatch }: { ui: UiState; data: StationData; dispatch: Dispatch<UiAction> }) {
  const { sim } = ui;
  const busy = !!(ui.running || ui.game || ui.queue.length);
  const f = launchForecast(sim, data);
  const missionsDone = allMissionsDone(sim);
  const ready = missionsDone && f.readiness.ok && !busy && !sim.departed;
  const res = data.resources;
  const o2Low = f.final.oxygen < res.minimum_oxygen_at_departure;
  const arrival = formatClock(
    new Date(Date.parse(simClock(f.final, data)) + data.mission.return_duration_min * 60_000).toISOString(),
  );

  const okCount = f.readiness.checks.filter((c) => c.ok).length;
  const total = f.readiness.checks.length;
  const state: 'departed' | 'ready' | 'locked' = sim.departed ? 'departed' : ready ? 'ready' : 'locked';
  const lamp = { departed: '🚀 AYRILDI', ready: '✓ HAZIR', locked: '🔒 KİLİTLİ' }[state];
  const hint = sim.departed
    ? 'kapsül ayrıldı'
    : !missionsDone
      ? 'önce üç görevi tamamlayın'
      : busy
        ? 'görev sürüyor…'
        : f.readiness.ok
          ? 'son kontrol + ayrılış'
          : `koşul eksik: ${f.readiness.checks.find((c) => !c.ok)?.label ?? ''}`;

  return (
    <section aria-labelledby="launch-h" className="console-panel absolute flex flex-col gap-2" style={{ left: 1084, top: 506, width: 336, height: 292 }}>
      <div className="flex items-center justify-between gap-2">
        <h2 id="launch-h" className="console-label">Ayrılış</h2>
        {/* F6: the 8 live conditions stay one click away instead of a second wall of LEDs */}
        <details className="launch-checks relative">
          <summary className={`launch-checks-pill ${okCount === total ? 'is-ok' : ''}`}>
            <span aria-hidden="true">{okCount === total ? '✓' : '✗'}</span> Koşullar {okCount}/{total}
          </summary>
          <ul className="launch-checks-pop" aria-label="Ayrılış koşulları">
            {f.readiness.checks.map((c) => (
              <li key={`${c.id}-${c.ok}`} className={`flex items-center gap-1.5 text-[11px] ${c.ok ? 'text-slate-200' : 'font-semibold text-red-200'}`} title={c.detail}>
                <span className={`led ${c.ok ? 'led-green' : 'led-red'}`} aria-hidden="true" />
                <span aria-hidden="true">{c.ok ? '✓' : '✗'}</span>
                <span>{c.label}</span>
                <span className="sr-only">{c.ok ? ': sağlandı' : `: sağlanmadı. ${c.detail}`}</span>
              </li>
            ))}
          </ul>
        </details>
      </div>

      <div className="lcd py-1 text-[12px]">
        {!missionsDone ? (
          <p>
            O₂ {sim.oxygen} · ⚡ {sim.energy} · {MISSIONS_LEFT(sim)} görev kaldı
          </p>
        ) : (
          <p>
            O₂ <span className={o2Low ? 'font-bold text-red-300' : ''}>{f.final.oxygen}</span>/{res.minimum_oxygen_at_departure}
            {o2Low && ' ✖'} · ⚡ {f.final.energy}/{res.minimum_energy_at_departure} · varış {arrival.split(' ').slice(-2).join(' ')}
          </p>
        )}
      </div>

      <button
        type="button"
        className={`big-lever is-${state}`}
        disabled={!ready}
        onClick={() => dispatch({ type: 'start_launch' })}
      >
        {/* Spacecraft undock throttle: a T-grip that slides up a gated quadrant (KİLİT → HAZIR → AYRIL) */}
        <svg viewBox="0 0 300 150" className="big-lever-svg" aria-hidden="true">
          <defs>
            <linearGradient id="bl-bezel" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#2a3344" />
              <stop offset="1" stopColor="#0b1019" />
            </linearGradient>
            <linearGradient id="bl-grip" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#e2e8f0" />
              <stop offset="0.45" stopColor="#94a3b8" />
              <stop offset="1" stopColor="#334155" />
            </linearGradient>
            <linearGradient id="bl-insert" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--knob)" />
              <stop offset="1" stopColor="var(--knob-dark)" />
            </linearGradient>
            <pattern id="bl-hazard" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="5" height="10" fill="#facc15" />
              <rect x="5" width="5" height="10" fill="#111827" />
            </pattern>
          </defs>

          {/* console bezel with screws */}
          <rect x="4" y="4" width="292" height="142" rx="12" fill="url(#bl-bezel)" stroke="#475569" />
          {[14, 286].map((x) => [14, 136].map((y) => (
            <g key={`${x}-${y}`}>
              <circle cx={x} cy={y} r="3.4" fill="#475569" />
              <line x1={x - 2} y1={y} x2={x + 2} y2={y} stroke="#1e293b" strokeWidth="1" />
            </g>
          )))}
          <text x="24" y="24" className="big-lever-tag">UNDOCK</text>

          {/* stage lamps (left) */}
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x="62" y={112 - i * 20} width="22" height="12" rx="2" className={`big-lever-led led-${i}`} />
          ))}

          {/* gated quadrant slot with hazard frame */}
          <rect x="128" y="18" width="44" height="118" rx="8" fill="url(#bl-hazard)" opacity="0.9" />
          <rect x="133" y="23" width="34" height="108" rx="6" fill="#05070c" />
          <rect x="146" y="28" width="8" height="98" rx="4" fill="#000" className="big-lever-track" strokeWidth="1.5" />

          {/* detents + engraved labels (right) */}
          {[
            [107, 'KİLİT'],
            [69, 'HAZIR'],
            [31, 'AYRIL'],
          ].map(([y, t]) => (
            <g key={t as string}>
              <line x1="204" y1={y as number} x2="216" y2={y as number} stroke="#94a3b8" strokeWidth="2" />
              <text x="222" y={(y as number) + 4} className="big-lever-tag">{t}</text>
            </g>
          ))}

          {/* sliding T-grip */}
          <g className="big-lever-handle">
            <rect x="146" y="104" width="8" height="26" fill="#64748b" />
            <rect x="104" y="96" width="92" height="22" rx="8" fill="url(#bl-grip)" stroke="#0f172a" strokeWidth="1.5" />
            <rect x="126" y="100" width="48" height="14" rx="4" fill="url(#bl-insert)" />
            <rect x="128" y="101" width="44" height="4" rx="2" fill="#fff" opacity="0.35" />
            {[112, 118, 182, 188].map((x) => (
              <line key={x} x1={x} y1="100" x2={x} y2="114" stroke="#1e293b" strokeWidth="1.6" strokeLinecap="round" />
            ))}
            <rect x="100" y="92" width="100" height="30" rx="11" fill="none" className="big-lever-halo" strokeWidth="2.5" />
          </g>
        </svg>
        <span className="big-lever-text">
          <span className="big-lever-lamp">{lamp}</span>
          <span className="block text-sm font-bold">Ayrılış kolunu kaldır</span>
          <span className="block truncate text-[11px] font-normal opacity-85">{hint}</span>
        </span>
      </button>
    </section>
  );
}
