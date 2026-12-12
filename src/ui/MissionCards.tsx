import type { Dispatch } from 'react';
import type { BotId, StationData } from '../engine/types';
import { BOT_ART } from './cockpit/RepairDrone';
import type { UiAction, UiState } from './missionReducer';
import { MISSIONS, STEP_TEXT, viewMission, type MissionDef, type MissionForecast, type MissionId } from './missions';
import { GAME_FOR, GAME_INFO } from './taskgames/games';

const MISSION_BOT: Record<MissionId, BotId> = {
  power: 'spark',
  life: 'patch',
  attitude: 'scout',
};

const STATUS = {
  done: { icon: '✔', text: 'Tamamlandı', cls: 'mission-done' },
  ready: { icon: '▶', text: 'Hazır', cls: 'mission-ready' },
  locked: { icon: '🔒', text: 'Kilitli', cls: 'mission-locked' },
  active: { icon: '⚙', text: 'Sürüyor', cls: 'mission-active' },
} as const;

/** Centre dashboard: the three missions. One click runs a whole mission; robots are assigned automatically. */
export function MissionCards({ ui, data, dispatch, runMs }: { ui: UiState; data: StationData; dispatch: Dispatch<UiAction>; runMs: number }) {
  const busy = !!(ui.running || ui.game || ui.queue.length);
  return (
    <section aria-label="Görevler" className="absolute grid grid-cols-3 gap-3" style={{ left: 372, top: 478, width: 696, height: 320 }}>
      {MISSIONS.map((m) => (
        <MissionCard key={m.id} m={m} ui={ui} data={data} dispatch={dispatch} busy={busy} runMs={runMs} />
      ))}
    </section>
  );
}

function Forecast({ f, insideButton = false }: { f: MissionForecast; insideButton?: boolean }) {
  return (
    <span className={`block font-mono text-[11px] ${insideButton ? 'font-semibold text-slate-900' : 'text-slate-300'}`}>
      ⏱ {f.minutes} dk · ⚡ {f.energy} · O₂ {f.oxygen}
    </span>
  );
}

function MissionCard({
  m,
  ui,
  data,
  dispatch,
  busy,
  runMs,
}: {
  m: MissionDef;
  ui: UiState;
  data: StationData;
  dispatch: Dispatch<UiAction>;
  busy: boolean;
  runMs: number;
}) {
  const view = viewMission(ui.sim, data, m);
  const active = ui.active === m.id;
  const st = STATUS[active ? 'active' : view.status];
  const games = m.steps.map((s) => GAME_FOR[s]).filter((g, i, a) => g && a.indexOf(g) === i);
  const disabled = busy || ui.sim.departed;
  const step = ui.running?.command.action_id ?? ui.game?.command.action_id;
  const bot = BOT_ART[MISSION_BOT[m.id]];

  return (
    <article aria-labelledby={`m-${m.id}`} className={`mission-card ${st.cls}`}>
      <header>
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-bold tracking-[0.25em] text-slate-300">GÖREV {m.no}</p>
          <span className="mission-badge">
            <span aria-hidden="true">{st.icon} </span>
            {st.text}
          </span>
        </div>
        <div className="mt-1.5 flex items-center gap-2">
          <span className={`mission-bot-avatar ${bot.tone}`} aria-hidden="true">
            <img src={bot.src} alt="" className="mission-bot-img" decoding="async" />
          </span>
          <h3 id={`m-${m.id}`} className="min-w-0 truncate text-[15px] font-bold leading-tight text-slate-50">
            <span aria-hidden="true" className="mission-icon">{m.icon}</span> {m.title}
          </h3>
        </div>
      </header>

      <p className="mt-1 text-xs leading-snug text-slate-300">{m.tagline}</p>
      {ui.gamesOn && games.length > 0 && (
        <p className="mt-1 text-[11px] text-amber-200">🎮 {games.map((g) => GAME_INFO[g!].title).join(', ')}</p>
      )}

      <div className="mt-auto pt-2">
        {active && step ? (
          <div>
            <p className="text-xs font-semibold text-amber-100">
              <span aria-hidden="true" className="spin inline-block">⚙</span> {STEP_TEXT[step]}…
            </p>
            {ui.running && (
              <div className="mt-1.5 h-1.5 overflow-hidden rounded bg-slate-800" aria-hidden="true">
                <div key={ui.running.fromElapsed} className="run-bar h-full bg-amber-300" style={{ animationDuration: `${runMs}ms` }} />
              </div>
            )}
          </div>
        ) : view.status === 'done' ? (
          <p className="text-xs font-semibold leading-snug text-emerald-200">✔ {m.modules.map((id) => data.modules.find((x) => x.id === id)?.name).join(' ve ')} nominal</p>
        ) : m.choice ? (
          <div className="grid gap-1.5">
            {m.choice.map((c, i) => {
              const f = view.forecasts[i]!;
              return (
                <button
                  key={c.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => dispatch({ type: 'start_mission', missionId: m.id, variant: c.id })}
                  className="mission-btn text-left"
                >
                  <span className="flex justify-between gap-2">
                    <span>{c.label}</span>
                    <span aria-hidden="true">▶</span>
                  </span>
                  <span className={`block text-[10px] font-medium ${view.status === 'locked' ? 'text-slate-200' : 'text-slate-800'}`}>{c.hint}</span>
                  {view.status !== 'locked' && <Forecast f={f} insideButton />}
                </button>
              );
            })}
            {view.status === 'locked' && <p className="text-[11px] text-slate-400">🔒 {view.reason}</p>}
          </div>
        ) : (
          <div>
            {view.status === 'locked' ? (
              <p className="mb-1 text-[11px] text-slate-400">🔒 {view.reason}</p>
            ) : (
              view.forecasts[0] && <Forecast f={view.forecasts[0]} />
            )}
            <button
              type="button"
              disabled={disabled}
              onClick={() => dispatch({ type: 'start_mission', missionId: m.id })}
              className="mission-btn mt-1.5 w-full"
            >
              {m.buttonLabel ?? 'Görevi başlat'} ▶
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
