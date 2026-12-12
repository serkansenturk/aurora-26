import type { Dispatch } from 'react';
import { canLaunch } from '../../engine/engine';
import type { StationData } from '../../engine/types';
import type { UiAction, UiState } from '../missionReducer';
import { ResourceBar } from '../ResourceBar';
import { Gauge } from './Gauge';

/** Left console: energy / O₂ dials, robot batteries, part LEDs, launch lever and reset switch. */
export function LeftConsole({ ui, data, dispatch }: { ui: UiState; data: StationData; dispatch: Dispatch<UiAction> }) {
  const { sim } = ui;
  const res = data.resources;
  const ready = canLaunch(sim, data).ok;
  return (
    <section aria-label="Kaynaklar ve ayrılış" className="console-panel flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-2">
        <Gauge label="Enerji" value={sim.energy} max={res.energy_units} reserve={res.minimum_energy_at_departure} />
        <Gauge label="Oksijen (O₂)" value={sim.oxygen} max={res.oxygen_units} reserve={res.minimum_oxygen_at_departure} />
      </div>

      <div className="grid grid-cols-3 gap-2">
        {data.bots.map((b) => (
          <ResourceBar key={b.id} label={b.name} value={sim.bots[b.id].battery} max={b.battery_units} />
        ))}
      </div>

      <div>
        <p className="console-label">Parça stoku</p>
        <ul className="grid grid-cols-2 gap-x-2 text-xs">
          {data.inventory.map((p) => {
            const qty = sim.inventory[p.id];
            return (
              <li key={p.id} className={`flex items-center gap-1.5 ${qty > 0 ? 'text-slate-200' : 'text-slate-500'}`}>
                <span className={`led ${qty > 0 ? 'led-amber' : 'led-off'}`} aria-hidden="true" />
                {p.name}: <span className="font-mono">{qty}</span>
                {qty === 0 && <span className="sr-only"> (tükendi)</span>}
              </li>
            );
          })}
        </ul>
      </div>

      <div className="mt-auto grid grid-cols-[1fr_auto] items-end gap-3">
        <div>
          <button
            type="button"
            className="btn-launch"
            disabled={!ready || !!ui.running}
            onClick={() => dispatch({ type: 'launch' })}
          >
            <span className={`lever-slot ${sim.departed ? 'lever-up' : ''}`} aria-hidden="true">
              <span className="lever-handle" />
            </span>
            <span>
              <span aria-hidden="true">🚀 </span>Ayrılış
              <span className="block text-[11px] font-normal">
                {sim.departed ? 'ayrıldı' : ready ? 'kolu kaldır' : 'koşullar eksik'}
              </span>
            </span>
          </button>
        </div>
        <div className="text-center">
          <button type="button" className="btn-reset" onClick={() => dispatch({ type: 'reset' })}>
            ↺ Reset
          </button>
          <p className="mt-1 max-w-[9rem] text-[10px] leading-tight text-slate-400">
            Reset onay istemez ve geri alınamaz: tüm komutlar silinir.
          </p>
        </div>
      </div>
    </section>
  );
}
