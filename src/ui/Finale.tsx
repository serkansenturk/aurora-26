import type { Dispatch } from 'react';
import type { StationData } from '../engine/types';
import type { UiAction, UiState } from './missionReducer';
import { ReturnVoyage } from './ReturnVoyage';
import { isDoomed, launchForecast } from './story';

/** 3-2-1 countdown over the cockpit right after departure. */
export function Countdown({ ui }: { ui: UiState }) {
  if (!ui.sim.departed) return null;
  return (
    <div className="countdown pointer-events-none fixed inset-0 z-40 flex items-center justify-center" aria-hidden="true">
      <span className="cd-ring cd-ring-3" />
      <span className="cd-ring cd-ring-2" />
      <span className="cd-ring cd-ring-1" />
      <span className="cd-flare" />
      <span className="cd cd-3">3</span>
      <span className="cd cd-2">2</span>
      <span className="cd cd-1">1</span>
      <span className="cd cd-go">ATEŞLEME</span>
    </div>
  );
}

export function Finale({
  ui,
  data,
  dispatch,
  reducedMotion = false,
}: {
  ui: UiState;
  data: StationData;
  dispatch: Dispatch<UiAction>;
  reducedMotion?: boolean;
}) {
  if (ui.sim.departed && ui.sim.arrivalTime) {
    return <ReturnVoyage ui={ui} data={data} dispatch={dispatch} reducedMotion={reducedMotion} />;
  }

  if (isDoomed(ui, data)) {
    const f = launchForecast(ui.sim, data);
    const failed = f.readiness.checks.filter((c) => !c.ok);
    return (
      <div className="finale finale-lose fixed inset-0 z-50 flex items-center justify-center p-6" role="alertdialog" aria-modal="true" aria-labelledby="lose-h">
        <div className="finale-panel max-w-xl text-center">
          <p className="holo-label text-red-200">Ayrılış güvenli değil</p>
          <h2 id="lose-h" className="mt-1 text-3xl font-extrabold text-red-50">
            <span aria-hidden="true">⚠ </span>Bu rotada eve dönemeyiz
          </h2>
          <ul className="mt-4 space-y-1 text-red-100">
            {failed.map((c) => (
              <li key={c.id}>✖ {c.detail}</li>
            ))}
          </ul>
          <p className="mt-4 text-slate-200">
            NOVA: “Yaşam destek onarılana kadar oksijen iki kat hızlı tükeniyor. Filtreyi daha erken değiştirirsek dört kişi de
            eve döner.”
          </p>
          <button type="button" className="mission-btn mt-5 px-6 py-3 text-base" onClick={() => dispatch({ type: 'reset' })}>
            ↺ Yeniden dene
          </button>
        </div>
      </div>
    );
  }
  return null;
}
