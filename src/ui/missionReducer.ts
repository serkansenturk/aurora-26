// UI state on top of the pure engine. Components only dispatch these actions,
// so the reducer is what a click actually does (tested in mission.test.ts).
// The engine decides every outcome; the UI only sequences commands and tells the story.
import { applyCommand, createInitialState, launch, recordRejection } from '../engine/engine';
import type { ActionId, Command, ModuleId, SimState, StationData } from '../engine/types';
import { MISSIONS, ONLINE_TEXT, STEP_TEXT, capableBot, isMissionDone, missionById, missionCommands, type MissionId } from './missions';
import { GAME_FOR, GAME_INFO, type GameId } from './taskgames/games';

export type Notice = { kind: 'ok' | 'error' | 'info'; text: string } | null;

/** A valid command being animated (D6: the robot is busy in the UI only). The engine result is already known. */
export interface Running {
  command: Command;
  next: SimState;
  fromElapsed: number;
  durationMin: number;
}

/** A task mini game is open for a command the engine has already accepted. */
export interface OpenGame {
  command: Command;
  gameId: GameId;
}

export interface Banner {
  seq: number;
  title: string;
  subtitle: string;
  tone: 'info' | 'ok' | 'bad';
}

export interface UiState {
  sim: SimState;
  /** Mission (or the launch sequence) being carried out. */
  active: MissionId | 'launch' | null;
  /** Commands still to run for the active mission. */
  queue: Command[];
  running: Running | null;
  game: OpenGame | null;
  /** Task mini games on/off (off = steps run straight away, e.g. for a quick demo). */
  gamesOn: boolean;
  /** Separate score bonus from mini games. Never part of the simulation (rule 5). */
  bonus: number;
  banner: Banner | null;
  notice: Notice;
}

export type UiAction =
  | { type: 'start_mission'; missionId: MissionId; variant?: ActionId }
  | { type: 'start_launch' }
  | { type: 'finish_run' }
  | { type: 'game_done'; won: boolean; score: number }
  | { type: 'game_skip' }
  | { type: 'toggle_games' }
  | { type: 'reset' };

export const initUiState = (data: StationData): UiState => ({
  sim: createInitialState(data),
  active: null,
  queue: [],
  running: null,
  game: null,
  gamesOn: true,
  bonus: 0,
  banner: null,
  notice: null,
});

const busy = (s: UiState) => !!(s.running || s.game || s.queue.length > 0);

const banner = (s: UiState, title: string, subtitle: string, tone: Banner['tone']): Banner => ({
  seq: (s.banner?.seq ?? 0) + 1,
  title,
  subtitle,
  tone,
});

/** Animate an accepted command. The engine result is fixed here. */
function startRun(state: UiState, cmd: Command, data: StationData, prefix = ''): UiState {
  const r = applyCommand(state.sim, cmd, data);
  if (!r.ok) return stop(state, cmd, r.code, r.reason);
  const durationMin = r.state.elapsedMin - state.sim.elapsedMin;
  return {
    ...state,
    game: null,
    running: { command: cmd, next: r.state, fromElapsed: state.sim.elapsedMin, durationMin },
    notice: { kind: 'info', text: `${prefix}${STEP_TEXT[cmd.action_id]} (${durationMin} dk)…` },
  };
}

/** A step was refused: nothing is spent, the mission stops and the reason is shown. */
function stop(state: UiState, cmd: Command, code: Parameters<typeof recordRejection>[2]['code'], reason: string): UiState {
  return {
    ...state,
    sim: recordRejection(state.sim, cmd, { code, reason }),
    active: null,
    queue: [],
    running: null,
    game: null,
    notice: { kind: 'error', text: `Reddedildi: ${reason} Kaynak harcanmadı.` },
  };
}

/** Run the next queued step (through its mini game if it has one), or wrap up. */
function next(state: UiState, data: StationData): UiState {
  const [cmd, ...rest] = state.queue;
  if (!cmd) {
    if (state.active === 'launch') return doLaunch(state, data);
    return { ...state, active: null };
  }
  const r = applyCommand(state.sim, cmd, data);
  if (!r.ok) return stop(state, cmd, r.code, r.reason);
  const gameId = state.gamesOn ? GAME_FOR[cmd.action_id] : undefined;
  if (gameId) {
    return {
      ...state,
      queue: rest,
      game: { command: cmd, gameId },
      notice: { kind: 'info', text: `${STEP_TEXT[cmd.action_id]}. Yardım edin: ${GAME_INFO[gameId].title}.` },
    };
  }
  return startRun({ ...state, queue: rest }, cmd, data);
}

function doLaunch(state: UiState, data: StationData): UiState {
  const r = launch(state.sim, data);
  if (!r.ok) {
    const failed = r.readiness.checks.filter((c) => !c.ok).map((c) => c.detail);
    return {
      ...state,
      active: null,
      banner: banner(state, 'AYRILIŞ İPTAL', failed.join(' '), 'bad'),
      notice: { kind: 'error', text: `Ayrılış reddedildi. ${failed.join(' ')}` },
    };
  }
  return {
    ...state,
    sim: r.state,
    active: null,
    notice: { kind: 'ok', text: 'Kapsül ayrıldı. Mürettebat eve dönüyor!' },
  };
}

const onlineModules = (before: SimState, after: SimState): ModuleId[] =>
  (Object.keys(after.modules) as ModuleId[]).filter(
    (m) => after.modules[m].status === 'nominal' && before.modules[m].status !== 'nominal',
  );

export function missionReducer(state: UiState, action: UiAction, data: StationData): UiState {
  switch (action.type) {
    case 'start_mission': {
      if (busy(state) || state.sim.departed) return state;
      const m = missionById(action.missionId);
      if (isMissionDone(state.sim, m)) {
        return { ...state, notice: { kind: 'info', text: `Görev ${m.no} zaten tamamlandı.` } };
      }
      const queue = missionCommands(state.sim, data, m, action.variant);
      const first = queue[0];
      if (!first) return state;
      const pre = applyCommand(state.sim, first, data);
      if (!pre.ok) return stop(state, first, pre.code, pre.reason);
      const choice = m.choice?.find((c) => c.id === action.variant);
      return next(
        {
          ...state,
          active: m.id,
          queue,
          banner: banner(state, `GÖREV ${m.no}`, `${m.icon} ${m.title}${choice ? ` · ${choice.label}` : ''}`, 'info'),
        },
        data,
      );
    }
    case 'start_launch': {
      if (busy(state) || state.sim.departed) return state;
      if (!MISSIONS.every((m) => isMissionDone(state.sim, m))) {
        return { ...state, notice: { kind: 'error', text: 'Önce üç görevi de tamamlayın.' } };
      }
      const verify: Command = { action_id: 'verify', bot_id: capableBot(data, 'verify') };
      const queue = state.sim.completed.includes('verify') ? [] : [verify];
      return next(
        { ...state, active: 'launch', queue, banner: banner(state, 'AYRILIŞ', '🚀 Dönüş kontrol listesi doğrulanıyor', 'info') },
        data,
      );
    }
    case 'finish_run': {
      if (!state.running) return state;
      const online = onlineModules(state.sim, state.running.next);
      const text = online.map((m) => ONLINE_TEXT[m]).filter(Boolean).join(' · ');
      const done = data.repair_actions.find((a) => a.id === state.running!.command.action_id)?.name;
      const committed: UiState = {
        ...state,
        sim: state.running.next,
        running: null,
        banner: text ? banner(state, text, 'Sistem nominal', 'ok') : state.banner,
        notice: { kind: 'ok', text: `“${done}” tamamlandı.` },
      };
      return next(committed, data);
    }
    case 'game_done': {
      if (!state.game) return state;
      const title = GAME_INFO[state.game.gameId].title;
      const gain = action.won ? Math.max(0, action.score) : 0;
      const prefix = action.won ? `${title} başarılı: +${gain} bonus. ` : `${title}: süre doldu. `;
      return startRun({ ...state, bonus: state.bonus + gain }, state.game.command, data, prefix);
    }
    case 'game_skip': {
      if (!state.game) return state;
      return startRun(state, state.game.command, data, 'Oyun atlandı. ');
    }
    case 'toggle_games':
      if (busy(state)) return state;
      return {
        ...state,
        gamesOn: !state.gamesOn,
        notice: { kind: 'info', text: `Görev oyunları ${state.gamesOn ? 'kapalı' : 'açık'}.` },
      };
    case 'reset':
      return {
        ...initUiState(data),
        gamesOn: state.gamesOn,
        notice: { kind: 'info', text: 'Simülasyon başlangıç durumuna döndü.' },
      };
  }
}
