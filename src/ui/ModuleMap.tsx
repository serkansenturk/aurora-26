import type { SimState, StationData } from '../engine/types';
import { MODULE_STATUS, formatReading } from './labels';

interface Props {
  sim: SimState;
  data: StationData;
}

/** F1: 6 modules with status (colour + icon + text), health and reading / target. */
export function ModuleMap({ sim, data }: Props) {
  return (
    <section aria-labelledby="modules-h" className="panel">
      <h2 id="modules-h" className="panel-title">Modüller</h2>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        {data.modules.map((m) => {
          const s = sim.modules[m.id];
          const meta = MODULE_STATUS[s.status];
          // D2: an intermediate step (scan, attitude_fix) is done but the module is not nominal yet.
          const inProgress =
            s.status !== 'nominal' &&
            data.repair_actions.some((a) => a.module_id === m.id && sim.completed.includes(a.id));
          return (
            <li key={m.id} className={`rounded-lg border p-2 ${meta.tone}`}>
              <div className="flex items-start justify-between gap-2">
                <span className="font-semibold text-slate-50">{m.name}</span>
                <span className="whitespace-nowrap text-sm font-semibold">
                  <span aria-hidden="true">{meta.icon} </span>
                  {meta.text}
                </span>
              </div>
              <dl className="mt-1 grid grid-cols-2 text-xs text-slate-200">
                <dt className="text-slate-400">Sağlık</dt>
                <dd className="font-mono">%{s.health}</dd>
                <dt className="text-slate-400">Sensör / hedef</dt>
                <dd className="font-mono">
                  {formatReading(s.reading, m.unit)} / {formatReading(m.nominal_reading, m.unit)}
                </dd>
              </dl>
              {inProgress && (
                <p className="mt-1 text-xs font-medium text-sky-200">
                  <span aria-hidden="true">⟳ </span>Onarım sürüyor
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
