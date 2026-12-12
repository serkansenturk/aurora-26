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

  return (
    <section aria-labelledby="launch-h" className="console-panel absolute flex flex-col gap-2" style={{ left: 1084, top: 506, width: 336, height: 292 }}>
      <h2 id="launch-h" className="console-label">Ayrılış</h2>

      <div className="lcd">
        <p className="opacity-80">{missionsDone ? 'Son kontrol sonrası tahmin:' : 'Şu an:'}</p>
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

      <ul className="grid grid-cols-2 gap-x-2 gap-y-0.5" aria-label="Ayrılış koşulları">
        {f.readiness.checks.map((c) => (
          <li key={`${c.id}-${c.ok}`} className={`flex items-center gap-1.5 text-[11px] ${c.ok ? 'text-slate-200' : 'font-semibold text-red-200'}`} title={c.detail}>
            <span className={`led ${c.ok ? 'led-green' : 'led-red'}`} aria-hidden="true" />
            <span aria-hidden="true">{c.ok ? '✓' : '✗'}</span>
            <span className="truncate">{c.label}</span>
            <span className="sr-only">{c.ok ? ': sağlandı' : `: sağlanmadı. ${c.detail}`}</span>
          </li>
        ))}
      </ul>

      <button type="button" className={`btn-launch mt-auto ${ready ? 'btn-launch-ready' : ''}`} disabled={!ready} onClick={() => dispatch({ type: 'start_launch' })}>
        <span className={`lever-slot ${sim.departed ? 'lever-up' : ''}`} aria-hidden="true">
          <span className="lever-handle" />
        </span>
        <span>
          <span aria-hidden="true">🚀 </span>Ayrılış kolunu kaldır
          <span className="block text-[11px] font-normal">
            {sim.departed ? 'kapsül ayrıldı' : !missionsDone ? 'önce üç görevi tamamlayın' : f.readiness.ok ? 'son kontrol + ayrılış' : 'koşullar sağlanmıyor'}
          </span>
        </span>
      </button>
    </section>
  );
}
