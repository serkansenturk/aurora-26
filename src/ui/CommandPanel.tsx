import type { Dispatch } from 'react';
import { applyCommand } from '../engine/engine';
import type { SimState, StationData } from '../engine/types';
import { SKILL_TR } from './labels';
import type { Notice, UiAction, UiState } from './missionReducer';

interface Props {
  ui: UiState;
  data: StationData;
  dispatch: Dispatch<UiAction>;
}

const NOTICE_TONE: Record<NonNullable<Notice>['kind'], { icon: string; tone: string }> = {
  ok: { icon: '✔', tone: 'border-emerald-400 bg-emerald-950/70 text-emerald-100' },
  error: { icon: '✖', tone: 'border-red-400 bg-red-950/70 text-red-100' },
  info: { icon: 'ℹ', tone: 'border-sky-400 bg-sky-950/70 text-sky-100' },
};

/** F4: pick a task → pick a robot → run. The engine decides; rejections show the Turkish reason. */
export function CommandPanel({ ui, data, dispatch }: Props) {
  const { sim, selectedAction, selectedBot, notice } = ui;
  const action = data.repair_actions.find((a) => a.id === selectedAction);
  const done = sim.departed;

  return (
    <section aria-labelledby="cmd-h" className="panel flex flex-col gap-4">
      <h2 id="cmd-h" className="panel-title">Komut</h2>

      <fieldset disabled={done}>
        <legend className="step-label">1. Görev seç</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {data.repair_actions.map((a) => {
            const completed = sim.completed.includes(a.id);
            const selected = a.id === selectedAction;
            return (
              <button
                key={a.id}
                type="button"
                aria-pressed={selected}
                onClick={() => dispatch({ type: 'select_action', actionId: a.id })}
                className={`choice ${selected ? 'choice-on' : ''} ${completed ? 'opacity-70' : ''}`}
              >
                <span className="font-medium">
                  {completed && <span aria-hidden="true">✔ </span>}
                  {a.name}
                </span>
                <span className="block text-xs text-slate-400">
                  {a.id} · {a.duration_min} dk · {SKILL_TR[a.required_skill]}
                  {completed && <span className="text-emerald-300"> · tamamlandı</span>}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset disabled={done}>
        <legend className="step-label">2. Robot seç</legend>
        <div className="grid grid-cols-3 gap-2">
          {data.bots.map((b) => {
            const selected = b.id === selectedBot;
            const fits = action ? b.skills.includes(action.required_skill) : null;
            return (
              <button
                key={b.id}
                type="button"
                aria-pressed={selected}
                onClick={() => dispatch({ type: 'select_bot', botId: b.id })}
                className={`choice ${selected ? 'choice-on' : ''}`}
              >
                <span className="font-semibold">{b.name}</span>
                <span className="block text-xs text-slate-400">{b.skills.map((s) => SKILL_TR[s]).join(', ')}</span>
                <span className="block font-mono text-xs text-slate-300">🔋 {sim.bots[b.id].battery}</span>
                {fits !== null && (
                  <span className={`block text-xs ${fits ? 'text-emerald-300' : 'text-slate-500'}`}>
                    {fits ? '✔ uygun yetenek' : '– yetenek yok'}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </fieldset>

      {action && selectedBot && !done && <Forecast sim={sim} data={data} ui={ui} />}

      <button
        type="button"
        disabled={done || !selectedAction || !selectedBot}
        onClick={() => dispatch({ type: 'run' })}
        className="btn-primary"
      >
        3. Çalıştır
      </button>

      <div aria-live="polite" aria-atomic="true" className="min-h-12">
        {notice && (
          <p className={`rounded-lg border p-2 text-sm ${NOTICE_TONE[notice.kind].tone}`}>
            <span aria-hidden="true">{NOTICE_TONE[notice.kind].icon} </span>
            {notice.text}
          </p>
        )}
      </div>
    </section>
  );
}

/** What the selected command would do: resources after it, or why the engine would reject it. */
function Forecast({ sim, data, ui }: { sim: SimState; data: StationData; ui: UiState }) {
  if (!ui.selectedAction || !ui.selectedBot) return null;
  const r = applyCommand(sim, { action_id: ui.selectedAction, bot_id: ui.selectedBot }, data);
  if (!r.ok) {
    return (
      <p className="rounded-lg border border-amber-400 bg-amber-950/60 p-2 text-sm text-amber-100">
        <span aria-hidden="true">▲ </span>Bu komut reddedilecek: {r.reason}
      </p>
    );
  }
  const s = r.state;
  const bot = data.bots.find((b) => b.id === ui.selectedBot)?.name ?? '';
  return (
    <p className="rounded-lg border border-sky-700 bg-slate-900/70 p-2 text-sm text-slate-200">
      <span className="font-medium text-sky-200">Sonrası: </span>
      süre {sim.elapsedMin} → {s.elapsedMin} dk · enerji {sim.energy} → {s.energy} · O₂ {sim.oxygen} → {s.oxygen} · {bot}{' '}
      🔋 {sim.bots[ui.selectedBot].battery} → {s.bots[ui.selectedBot].battery}
    </p>
  );
}
