import type { Dispatch } from 'react';
import { canLaunch } from '../engine/engine';
import type { SimState, StationData } from '../engine/types';
import { formatClock } from './labels';
import type { UiAction } from './missionReducer';

interface Props {
  sim: SimState;
  data: StationData;
  dispatch: Dispatch<UiAction>;
}

/** F6–F8: live 8-item checklist, Ayrılış (enabled only when all ✓), Reset. */
export function LaunchPanel({ sim, data, dispatch }: Props) {
  const readiness = canLaunch(sim, data);
  return (
    <section aria-labelledby="launch-h" className="panel flex flex-col gap-3">
      <h2 id="launch-h" className="panel-title">Ayrılış kontrol listesi</h2>

      {sim.departed && sim.arrivalTime ? (
        <div className="rounded-lg border border-emerald-400 bg-emerald-950/70 p-3 text-emerald-100" role="status">
          <p className="text-lg font-semibold">
            <span aria-hidden="true">🚀 </span>Kapsül ayrıldı
          </p>
          <p>
            Dünya'ya varış: <time className="font-mono" dateTime={sim.arrivalTime}>{formatClock(sim.arrivalTime)}</time>
          </p>
          <p className="text-sm">4 astronot Noel sabahı evde. Görev tamamlandı.</p>
        </div>
      ) : (
        <ul className="space-y-1.5">
          {readiness.checks.map((c) => (
            <li key={c.id} className="flex gap-2 text-sm">
              <span
                className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                  c.ok ? 'bg-emerald-500 text-slate-950' : 'bg-red-500 text-white'
                }`}
                aria-hidden="true"
              >
                {c.ok ? '✓' : '✗'}
              </span>
              <span>
                <span className="font-medium text-slate-100">
                  {c.label}
                  <span className="sr-only">{c.ok ? ': sağlandı' : ': sağlanmadı'}</span>
                </span>
                <span className="block text-xs text-slate-400">{c.detail}</span>
              </span>
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        className="btn-launch"
        disabled={!readiness.ok}
        onClick={() => dispatch({ type: 'launch' })}
      >
        <span aria-hidden="true">🚀 </span>Ayrılış
      </button>
      {!readiness.ok && !sim.departed && (
        <p className="text-xs text-slate-400">
          {readiness.checks.filter((c) => !c.ok).length} koşul eksik; hepsi ✓ olunca etkinleşir.
        </p>
      )}

      <button type="button" className="btn-secondary" onClick={() => dispatch({ type: 'reset' })}>
        ↺ Reset
      </button>
      <p className="text-xs text-slate-400">Reset onay istemez ve geri alınamaz: tüm komutlar silinir.</p>
    </section>
  );
}
