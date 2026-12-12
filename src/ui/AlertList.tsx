import type { SimState, StationData } from '../engine/types';
import { SEVERITY, formatClock } from './labels';

interface Props {
  sim: SimState;
  data: StationData;
}

/** F2: event logs by severity (critical first, then time). Logs whose module is now nominal are marked resolved. */
export function AlertList({ sim, data }: Props) {
  const logs = [...data.event_logs].sort(
    (a, b) => SEVERITY[a.severity].rank - SEVERITY[b.severity].rank || a.timestamp.localeCompare(b.timestamp),
  );
  return (
    <section aria-labelledby="alerts-h" className="screen-section">
      <h2 id="alerts-h" className="screen-title">Uyarılar</h2>
      <ul className="space-y-2">
        {logs.map((l) => {
          const meta = SEVERITY[l.severity];
          const resolved = l.severity !== 'info' && sim.modules[l.module_id].status === 'nominal';
          return (
            <li key={l.id} className={`rounded-lg border p-2 text-sm ${resolved ? 'border-slate-600 bg-slate-900/70 text-slate-400' : meta.tone}`}>
              <div className="flex justify-between gap-2 text-xs">
                <span className="font-semibold">
                  <span aria-hidden="true">{resolved ? '✔' : meta.icon} </span>
                  {resolved ? 'Çözüldü' : meta.text}
                </span>
                <time className="font-mono text-slate-400" dateTime={l.timestamp}>
                  {formatClock(l.timestamp).split(' ').slice(-2).join(' ')}
                </time>
              </div>
              <p className={resolved ? 'line-through decoration-slate-500' : 'text-slate-50'}>{l.message}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
