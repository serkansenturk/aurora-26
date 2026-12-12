import type { SimState, StationData } from '../engine/types';
import { MODULE_STATUS, formatReading } from './labels';
import type { UiState } from './missionReducer';

const BAY_PX = 64; // robot bay strip under the modules
const TOKEN_PX = 84;

/** F1 as a station: 6 module cards (status = colour + icon + text), robots that travel to the module they repair. */
export function StationMap({ ui, data }: { ui: UiState; data: StationData }) {
  const sim: SimState = ui.sim;
  const rows = Math.ceil(data.modules.length / 2);
  const running = ui.running;
  const target = running ? data.repair_actions.find((a) => a.id === running.command.action_id)?.module_id : undefined;

  const modulePos = (i: number) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    return {
      left: `calc(${(col + 1) * 50}% - ${TOKEN_PX + 10}px)`,
      top: `calc((100% - ${BAY_PX}px) * ${(row + 1) / rows} - 36px)`,
    };
  };
  const homePos = (k: number) => ({
    left: `calc(${((k + 0.5) / data.bots.length) * 100}% - ${TOKEN_PX / 2}px)`,
    top: `calc(100% - ${BAY_PX / 2 + 14}px)`,
  });

  return (
    <section aria-labelledby="station-h" className="screen-section">
      <h2 id="station-h" className="screen-title">İstasyon</h2>
      <div className="relative" style={{ paddingBottom: BAY_PX }}>
        {/* truss */}
        <div aria-hidden="true" className="absolute left-1/2 top-2 w-1 -translate-x-1/2 rounded bg-slate-700" style={{ bottom: BAY_PX - 8 }} />
        <ul className="relative grid grid-cols-2 gap-3">
          {data.modules.map((m) => {
            const s = sim.modules[m.id];
            const meta = MODULE_STATUS[s.status];
            const repairing = target === m.id;
            const inProgress =
              !repairing &&
              s.status !== 'nominal' &&
              data.repair_actions.some((a) => a.module_id === m.id && sim.completed.includes(a.id));
            const repaired =
              s.status === 'nominal' &&
              data.repair_actions.some((a) => sim.completed.includes(a.id) && a.module_updates[m.id] === 'nominal');
            return (
              <li
                key={`${m.id}-${s.status}`}
                className={`relative rounded-lg border-2 p-2 pb-9 ${meta.tone} ${repaired ? 'module-repaired' : ''} ${repairing ? 'module-repairing' : ''}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold leading-tight text-slate-50">{m.name}</span>
                  <span className="whitespace-nowrap text-sm font-semibold">
                    <span aria-hidden="true" className={s.status === 'critical' ? 'pulse-icon inline-block' : ''}>
                      {meta.icon}{' '}
                    </span>
                    {meta.text}
                  </span>
                </div>
                <div className="mt-1 h-1.5 rounded bg-slate-800" aria-hidden="true">
                  <div className="bar-fill h-full rounded bg-current opacity-70" style={{ width: `${s.health}%` }} />
                </div>
                <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-2 text-xs text-slate-200">
                  <dt className="text-slate-400">Sağlık</dt>
                  <dd className="font-mono">%{s.health}</dd>
                  <dt className="text-slate-400">Sensör</dt>
                  <dd className="font-mono">
                    {formatReading(s.reading, m.unit)} / {formatReading(m.nominal_reading, m.unit)}
                  </dd>
                </dl>
                {repairing && (
                  <p className="absolute bottom-1.5 left-2 text-xs font-semibold text-amber-200">
                    <span aria-hidden="true" className="spin inline-block">⟳</span> Onarılıyor…
                  </p>
                )}
                {inProgress && (
                  <p className="absolute bottom-1.5 left-2 text-xs font-medium text-sky-200">
                    <span aria-hidden="true">⟳ </span>Onarım sürüyor
                  </p>
                )}
              </li>
            );
          })}
        </ul>

        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 flex items-end justify-center rounded-lg border border-dashed border-slate-600 bg-slate-900/60 pb-0.5 text-[10px] uppercase tracking-wider text-slate-500"
          style={{ height: BAY_PX - 8 }}
        >
          Robot bölmesi
        </div>

        {data.bots.map((b, k) => {
          const busy = running?.command.bot_id === b.id;
          const mi = busy && target ? data.modules.findIndex((m) => m.id === target) : -1;
          const pos = mi >= 0 ? modulePos(mi) : homePos(k);
          return (
            <div
              key={b.id}
              aria-hidden="true"
              className={`robot-token absolute flex items-center justify-center gap-1 rounded-full border px-2 py-1 text-xs font-semibold shadow-lg ${
                busy ? 'z-10 border-amber-300 bg-amber-400 text-slate-950' : 'border-sky-300 bg-slate-800 text-sky-100'
              }`}
              style={{ ...pos, width: TOKEN_PX }}
            >
              <span className={busy ? 'spin inline-block' : ''}>{busy ? '⚙' : '🤖'}</span>
              {b.name}
            </div>
          );
        })}
      </div>
    </section>
  );
}
