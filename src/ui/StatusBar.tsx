import { simClock } from '../engine/engine';
import type { SimState, StationData } from '../engine/types';
import { formatClock } from './labels';
import { ResourceBar } from './ResourceBar';

interface Props {
  sim: SimState;
  data: StationData;
}

/** F3: sim clock, remaining minutes, energy, oxygen (with reserve line), bot batteries, parts. */
export function StatusBar({ sim, data }: Props) {
  const remaining = data.mission.departure_deadline_min - sim.elapsedMin;
  const res = data.resources;
  return (
    <section aria-label="Kaynaklar" className="panel grid gap-4 lg:grid-cols-[auto_1fr_1fr_1.4fr_1.2fr]">
      <div>
        <p className="text-xs uppercase tracking-wider text-slate-400">Simülasyon saati</p>
        <p className="font-mono text-xl text-sky-100">
          <time dateTime={simClock(sim, data)}>{formatClock(simClock(sim, data))}</time>
        </p>
        <p className="text-sm text-slate-300">
          Kalan: <span className="font-mono text-slate-100">{remaining} dk</span>{' '}
          <span className="text-slate-400">({sim.elapsedMin} / {data.mission.departure_deadline_min})</span>
        </p>
      </div>
      <ResourceBar
        label="Enerji"
        value={sim.energy}
        max={res.energy_units}
        reserve={res.minimum_energy_at_departure}
        reserveLabel={`ayrılış için asgari ${res.minimum_energy_at_departure}`}
      />
      <ResourceBar
        label="Oksijen (O₂)"
        value={sim.oxygen}
        max={res.oxygen_units}
        reserve={res.minimum_oxygen_at_departure}
        reserveLabel={`ayrılış için asgari ${res.minimum_oxygen_at_departure}`}
      />
      <div className="grid grid-cols-3 gap-3">
        {data.bots.map((b) => (
          <ResourceBar key={b.id} label={b.name} value={sim.bots[b.id].battery} max={b.battery_units} />
        ))}
      </div>
      <div>
        <p className="text-sm font-medium text-slate-200">Parça stoku</p>
        <ul className="mt-1 grid grid-cols-1 gap-x-3 text-xs sm:grid-cols-2">
          {data.inventory.map((p) => {
            const qty = sim.inventory[p.id];
            return (
              <li key={p.id} className={qty > 0 ? 'text-slate-200' : 'text-slate-500'}>
                <span aria-hidden="true">{qty > 0 ? '●' : '○'} </span>
                {p.name}: <span className="font-mono">{qty}</span>
                {qty === 0 && <span className="sr-only"> (tükendi)</span>}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
