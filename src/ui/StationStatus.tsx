import type { Dispatch } from 'react';
import type { StationData } from '../engine/types';
import { MODULE_STATUS, formatReading } from './labels';
import type { UiAction, UiState } from './missionReducer';

/** Left dashboard: the six modules at a glance (F1), plus the games switch and reset. */
export function StationStatus({ ui, data, dispatch }: { ui: UiState; data: StationData; dispatch: Dispatch<UiAction> }) {
  const { sim } = ui;
  const busy = !!(ui.running || ui.game || ui.queue.length);
  return (
    <section aria-labelledby="station-h" className="console-panel absolute flex flex-col" style={{ left: 20, top: 506, width: 336, height: 292 }}>
      <h2 id="station-h" className="console-label">İstasyon</h2>
      <ul className="space-y-1">
        {data.modules.map((m) => {
          const s = sim.modules[m.id];
          const meta = MODULE_STATUS[s.status];
          return (
            <li key={`${m.id}-${s.status}`} className={`module-row flex items-center gap-2 rounded-md border px-2 py-1 text-xs ${meta.tone} ${s.status === 'nominal' ? 'module-repaired' : ''}`}>
              <span className="w-16 shrink-0 font-semibold">
                <span aria-hidden="true" className={s.status === 'critical' ? 'pulse-icon inline-block' : ''}>
                  {meta.icon}{' '}
                </span>
                {meta.text}
              </span>
              <span className="min-w-0 flex-1 truncate text-slate-50">{m.name}</span>
              <span className="shrink-0 font-mono text-slate-200">
                {formatReading(s.reading, m.unit)}
                <span className="text-slate-400"> / {formatReading(m.nominal_reading, m.unit)}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <div className="mt-auto flex items-center justify-between gap-2 pt-2">
        <button
          type="button"
          aria-pressed={ui.gamesOn}
          disabled={busy}
          onClick={() => dispatch({ type: 'toggle_games' })}
          className={`hw-key ${ui.gamesOn ? 'hw-key-on' : ''}`}
        >
          <span className={`led ${ui.gamesOn ? 'led-green' : 'led-off'}`} aria-hidden="true" />
          🎮 Görev oyunları: {ui.gamesOn ? 'Açık' : 'Kapalı'}
        </button>
        <button type="button" className="btn-reset" onClick={() => dispatch({ type: 'reset' })} title="Onay istemez ve geri alınamaz">
          ↺ Reset
        </button>
      </div>
      <p className="mt-1 text-right text-[10px] text-slate-400">Reset onay istemez ve geri alınamaz.</p>
    </section>
  );
}
