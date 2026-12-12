import { useEffect, useReducer, useState, type Dispatch } from 'react';
import type { StationData } from '../engine/types';
import { Atmosphere } from './cockpit/Atmosphere';
import { CockpitGarland, HoloTree } from './cockpit/ChristmasMagic';
import { CanopyFrame, Reticle, SpaceBackdrop, StationTruss } from './cockpit/CockpitScene';
import { TeduPatch } from '../minigame/TeduPatch';
import { CrewHolo } from './cockpit/CrewHolo';
import { HoloResources } from './cockpit/HoloResources';
import { Banner, HudClock, NovaPanel } from './cockpit/Hud';
import { RepairDrone } from './cockpit/RepairDrone';
import { STAGE_H, STAGE_W, useStageScale } from './cockpit/useStageScale';
import './cockpit/cockpit.css';
import { Countdown, Finale } from './Finale';
import { IntroScene } from './IntroScene';
import { LaunchPanel } from './LaunchPanel';
import { MissionCards } from './MissionCards';
import { initUiState, missionReducer, type UiAction, type UiState } from './missionReducer';
import { runDurationMs, usePrefersReducedMotion } from './motion';
import { StationStatus } from './StationStatus';
import { StoryCutscene } from './StoryCutscene';
import { TaskGameModal } from './taskgames/TaskGameModal';
import './ui.css';

interface ViewProps {
  ui: UiState;
  data: StationData;
  dispatch: Dispatch<UiAction>;
  /** Length of the running-command animation. */
  runMs?: number;
  /** Stage scale (fit to window). */
  scale?: number;
  reducedMotion?: boolean;
  /** True when a full-screen overlay (IntroScene) completely covers the cockpit. */
  covered?: boolean;
}

/**
 * The cockpit for a given UI state (pure; also server-rendered in tests).
 * One 16:9 stage: space and Earth outside, holograms and NOVA on the glass, three missions on the dashboard.
 */
export function MissionView({ ui, data, dispatch, runMs = 0, scale = 1, reducedMotion = false, covered = false }: ViewProps) {
  const { sim } = ui;
  const [departedCovered, setDepartedCovered] = useState(false);

  // Once ReturnVoyage has faded in after the 3-2-1 countdown, pause & hide the underlying cockpit stage
  // so its background animations do not contend with ReturnVoyage or the final greeting screen in the GPU compositor.
  useEffect(() => {
    if (!sim.departed || !sim.arrivalTime) {
      setDepartedCovered(false);
      return;
    }
    if (reducedMotion) {
      setDepartedCovered(true);
      return;
    }
    const t = window.setTimeout(() => setDepartedCovered(true), 3600);
    return () => window.clearTimeout(t);
  }, [sim.departed, sim.arrivalTime, reducedMotion]);

  const stageCovered = covered || departedCovered;
  const mode = [
    sim.departed ? 'is-launched' : ui.running ? 'is-running' : '',
    sim.modules.power.status === 'nominal' ? 'power-on' : 'power-off',
    sim.modules.attitude.status === 'nominal' ? 'stable' : 'tumbling',
    stageCovered ? 'is-covered' : '',
  ].join(' ');
  return (
    <div className={`cockpit flex min-h-screen items-center justify-center text-slate-100 ${mode}`}>
      <div className="stage-shell relative shrink-0 overflow-hidden" style={{ width: STAGE_W * scale, height: STAGE_H * scale }}>
        <main className="stage absolute left-0 top-0 origin-top-left" style={{ width: STAGE_W, height: STAGE_H, transform: `scale(${scale})` }}>
          <h1 className="sr-only">Aurora-26 Görev Kontrol</h1>
          {/* when covered by IntroScene or ReturnVoyage, stop redrawing the cockpit Earth */}
          <SpaceBackdrop reducedMotion={reducedMotion || sim.departed || stageCovered} />
          {/* fixed to the station, so it does not tumble with the view */}
          <StationTruss />
          <RepairDrone ui={ui} />
          <CanopyFrame />
          <CockpitGarland />
          <TeduPatch />
          <Atmosphere sim={sim} />
          <p className="aurora-sign absolute text-[11px] font-semibold tracking-[0.35em] text-cyan-200/90" style={{ left: 612, top: 8, width: 216, textAlign: 'center' }} aria-hidden="true">
            ❄ AURORA-26 ❄
          </p>

          {/* on the glass */}
          <Reticle />
          <HoloTree />
          <HoloResources ui={ui} data={data} />
          <HudClock ui={ui} data={data} />
          <CrewHolo data={data} />
          <NovaPanel ui={ui} data={data} reducedMotion={reducedMotion} />
          <Banner ui={ui} />

          {/* dashboard */}
          <StationStatus ui={ui} data={data} dispatch={dispatch} />
          <MissionCards ui={ui} data={data} dispatch={dispatch} runMs={runMs} />
          <LaunchPanel ui={ui} data={data} dispatch={dispatch} />
        </main>
      </div>
      <TaskGameModal ui={ui} dispatch={dispatch} reducedMotion={reducedMotion} />
      <StoryCutscene sim={sim} reducedMotion={reducedMotion} />
      <Countdown ui={ui} />
      <Finale ui={ui} data={data} dispatch={dispatch} reducedMotion={reducedMotion} />
    </div>
  );
}

export function MissionScreen({ data }: { data: StationData }) {
  const [ui, dispatch] = useReducer((s: UiState, a: UiAction) => missionReducer(s, a, data), data, initUiState);
  const [showIntro, setShowIntro] = useState(true);
  const reduced = usePrefersReducedMotion();
  const scale = useStageScale();
  const runMs = ui.running ? runDurationMs(ui.running.durationMin, reduced) : 0;

  // D6: the robot is busy only while the command animates; then the engine result is committed.
  useEffect(() => {
    if (!ui.running) return;
    const t = window.setTimeout(() => dispatch({ type: 'finish_run' }), runMs);
    return () => window.clearTimeout(t);
  }, [ui.running, runMs]);

  return (
    <>
      <MissionView ui={ui} data={data} dispatch={dispatch} runMs={runMs} scale={scale} reducedMotion={reduced} covered={showIntro} />
      {showIntro && <IntroScene data={data} onEnter={() => setShowIntro(false)} reducedMotion={reduced} />}
    </>
  );
}
