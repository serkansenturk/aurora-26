import { useEffect, useState, type Dispatch } from 'react';
import { applyCommand } from '../../engine/engine';
import type { StationData } from '../../engine/types';
import { SKILL_TR, formatClock } from '../labels';
import type { Running, UiAction, UiState } from '../missionReducer';
import { nodeState, type NodeState } from '../RepairFlow';

const LED: Record<NodeState, { cls: string; text: string }> = {
  done: { cls: 'led-green', text: 'tamamlandı' },
  running: { cls: 'led-amber led-blink', text: 'çalışıyor' },
  available: { cls: 'led-cyan led-blink', text: 'şimdi yapılabilir' },
  locked: { cls: 'led-off', text: 'bekliyor' },
  skipped: { cls: 'led-off', text: 'seçilmedi' },
  blocked: { cls: 'led-red', text: 'kaynak yetersiz' },
};

interface Props {
  ui: UiState;
  data: StationData;
  dispatch: Dispatch<UiAction>;
  runMs: number;
}

/** Right console: task keypad → robot keys → LCD preview → big run button. */
export function RightConsole({ ui, data, dispatch, runMs }: Props) {
  const { sim, selectedAction, selectedBot, running } = ui;
  const action = data.repair_actions.find((a) => a.id === selectedAction);
  const locked = sim.departed || !!running;

  return (
    <section aria-labelledby="cmd-h" className="console-panel flex flex-col gap-3">
      <h2 id="cmd-h" className="sr-only">Komut</h2>

      <fieldset disabled={locked}>
        <legend className="console-label">1. Görev seç</legend>
        <div className="grid grid-cols-3 gap-1.5">
          {data.repair_actions.map((a) => {
            const st = nodeState(a, ui, data).state;
            const selected = a.id === selectedAction;
            return (
              <button
                key={a.id}
                type="button"
                aria-pressed={selected}
                title={`${a.name} · ${a.duration_min} dk · ${SKILL_TR[a.required_skill]}`}
                onClick={() => dispatch({ type: 'select_action', actionId: a.id })}
                className={`hw-key flex-col items-start ${selected ? 'hw-key-on' : ''}`}
              >
                <span className="flex w-full items-center justify-between gap-1">
                  <span className="font-mono text-[11px]">{a.id}</span>
                  <span className={`led ${LED[st].cls}`} aria-hidden="true" />
                </span>
                <span className="line-clamp-1 text-left text-[11px] font-normal text-slate-300">{a.name}</span>
                <span className="sr-only">
                  , {LED[st].text}
                  {sim.completed.includes(a.id) ? ', tamamlandı' : ''}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset disabled={locked}>
        <legend className="console-label">2. Robot seç</legend>
        <div className="grid grid-cols-3 gap-1.5">
          {data.bots.map((b) => {
            const selected = b.id === selectedBot;
            const busy = running?.command.bot_id === b.id;
            const fits = action ? b.skills.includes(action.required_skill) : null;
            return (
              <button
                key={b.id}
                type="button"
                aria-pressed={selected}
                onClick={() => dispatch({ type: 'select_bot', botId: b.id })}
                className={`hw-key flex-col ${selected ? 'hw-key-on' : ''}`}
              >
                <span className="font-bold">
                  <span aria-hidden="true">🤖 </span>
                  {b.name}
                </span>
                <span className="text-[10px] font-normal text-slate-400">{b.skills.map((s) => SKILL_TR[s]).join(', ')}</span>
                {busy ? (
                  <span className="text-[11px] font-semibold text-amber-200">⚙ meşgul</span>
                ) : (
                  fits !== null && (
                    <span className={`text-[11px] font-normal ${fits ? 'text-emerald-300' : 'text-slate-500'}`}>
                      {fits ? '✔ uygun yetenek' : '– yetenek yok'}
                    </span>
                  )
                )}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="lcd min-h-[4.5rem]">
        {running ? (
          <RunProgress key={`${running.fromElapsed}-${running.command.action_id}`} running={running} data={data} runMs={runMs} />
        ) : sim.departed ? (
          <p>GÖREV TAMAMLANDI · İYİ YOLCULUKLAR</p>
        ) : action && selectedBot ? (
          <Forecast ui={ui} data={data} />
        ) : (
          <p className="opacity-80">
            {action ? `${action.name} · ${action.duration_min} dk → robot seçin` : 'Görev tuşu seçin, sonra robot.'}
          </p>
        )}
      </div>

      <button
        type="button"
        disabled={locked || !selectedAction || !selectedBot}
        onClick={() => dispatch({ type: 'run' })}
        className="btn-primary"
      >
        {running ? '⏳ Çalışıyor…' : '3. Çalıştır'}
      </button>
    </section>
  );
}

/** The command playing out: progress bar and the sim clock ticking from start to end. */
function RunProgress({ running, data, runMs }: { running: Running; data: StationData; runMs: number }) {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (runMs <= 0) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const f = Math.min(1, (now - start) / runMs);
      setT(f);
      if (f < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [runMs]);

  const minutes = Math.round(running.durationMin * t);
  const at = (m: number) =>
    formatClock(new Date(Date.parse(data.meta.as_of) + (running.fromElapsed + m) * 60_000).toISOString());
  const action = data.repair_actions.find((a) => a.id === running.command.action_id);
  const bot = data.bots.find((b) => b.id === running.command.bot_id);

  return (
    <div>
      <p>
        <span aria-hidden="true" className="spin inline-block">⚙</span> {bot?.name}: {action?.name}
      </p>
      <div className="mt-1.5 h-2 overflow-hidden rounded-sm bg-black/50" aria-hidden="true">
        <div className="run-bar h-full bg-amber-300" style={{ animationDuration: `${runMs}ms` }} />
      </div>
      <p className="mt-1 flex justify-between text-xs">
        <span>{at(minutes)}</span>
        <span>
          +{minutes} / {running.durationMin} dk
        </span>
      </p>
    </div>
  );
}

/** What the selected command would do: resources after it, or why the engine would reject it. */
function Forecast({ ui, data }: { ui: UiState; data: StationData }) {
  const { sim } = ui;
  if (!ui.selectedAction || !ui.selectedBot) return null;
  const r = applyCommand(sim, { action_id: ui.selectedAction, bot_id: ui.selectedBot }, data);
  if (!r.ok) {
    return (
      <p className="text-red-200">
        <span aria-hidden="true">▲ </span>Bu komut reddedilecek: {r.reason}
      </p>
    );
  }
  const s = r.state;
  const bot = data.bots.find((b) => b.id === ui.selectedBot)?.name ?? '';
  return (
    <p>
      <span className="font-bold">Sonrası: </span>
      süre {sim.elapsedMin} → {s.elapsedMin} dk · enerji {sim.energy} → {s.energy} · O₂ {sim.oxygen} → {s.oxygen} · {bot} 🔋{' '}
      {sim.bots[ui.selectedBot].battery} → {s.bots[ui.selectedBot].battery}
    </p>
  );
}
