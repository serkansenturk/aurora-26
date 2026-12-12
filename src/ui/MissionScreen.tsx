import { useEffect, useReducer, type Dispatch } from 'react';
import type { StationData } from '../engine/types';
import { CockpitWindow } from './cockpit/CockpitWindow';
import { Hud } from './cockpit/Hud';
import { LeftConsole } from './cockpit/LeftConsole';
import { MainScreen } from './cockpit/MainScreen';
import { RightConsole } from './cockpit/RightConsole';
import './cockpit/cockpit.css';
import { initUiState, missionReducer, type UiAction, type UiState } from './missionReducer';
import { runDurationMs, usePrefersReducedMotion } from './motion';
import './ui.css';

interface ViewProps {
  ui: UiState;
  data: StationData;
  dispatch: Dispatch<UiAction>;
  /** Length of the running-command animation. */
  runMs?: number;
}

/** The cockpit for a given UI state (pure; also server-rendered in tests). */
export function MissionView({ ui, data, dispatch, runMs = 0 }: ViewProps) {
  const mode = ui.sim.departed ? 'is-launched' : ui.running ? 'is-running' : '';
  return (
    <div className={`cockpit min-h-screen text-slate-100 ${mode}`}>
      <h1 className="sr-only">Aurora-26 Görev Kontrol</h1>
      <CockpitWindow>
        <p className="absolute left-1/2 top-2 -translate-x-1/2 text-xs font-semibold tracking-[0.3em] text-cyan-200/90" aria-hidden="true">
          ❄ AURORA-26 GÖREV KONTROL ❄
        </p>
        <Hud ui={ui} data={data} />
      </CockpitWindow>
      <main className="console relative">
        <div className="thrusters" aria-hidden="true">
          <span />
          <span />
        </div>
        <div className="relative mx-auto grid max-w-[1500px] gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_minmax(0,1.15fr)]">
          <LeftConsole ui={ui} data={data} dispatch={dispatch} />
          <MainScreen ui={ui} data={data} dispatch={dispatch} />
          <RightConsole ui={ui} data={data} dispatch={dispatch} runMs={runMs} />
        </div>
      </main>
    </div>
  );
}

export function MissionScreen({ data }: { data: StationData }) {
  const [ui, dispatch] = useReducer((s: UiState, a: UiAction) => missionReducer(s, a, data), data, initUiState);
  const reduced = usePrefersReducedMotion();
  const runMs = ui.running ? runDurationMs(ui.running.durationMin, reduced) : 0;

  // D6: the robot is busy only while the command animates; then the engine result is committed.
  useEffect(() => {
    if (!ui.running) return;
    const t = window.setTimeout(() => dispatch({ type: 'finish_run' }), runMs);
    return () => window.clearTimeout(t);
  }, [ui.running, runMs]);

  return <MissionView ui={ui} data={data} dispatch={dispatch} runMs={runMs} />;
}
