// UI state on top of the pure engine. Components only dispatch these actions,
// so the reducer is what a click actually does (tested in mission.test.ts).
import { applyCommand, createInitialState, launch, recordRejection } from '../engine/engine';
import type { ActionId, BotId, Command, StationData, SimState } from '../engine/types';

export type Notice = { kind: 'ok' | 'error' | 'info'; text: string } | null;

/** A valid command being animated (D6: the robot is busy in the UI only). The engine result is already known. */
export interface Running {
  command: Command;
  next: SimState;
  fromElapsed: number;
  durationMin: number;
}

export interface UiState {
  sim: SimState;
  selectedAction: ActionId | null;
  selectedBot: BotId | null;
  running: Running | null;
  notice: Notice;
}

export type UiAction =
  | { type: 'select_action'; actionId: ActionId }
  | { type: 'select_bot'; botId: BotId }
  | { type: 'run' }
  | { type: 'finish_run' }
  | { type: 'launch' }
  | { type: 'reset' };

export const initUiState = (data: StationData): UiState => ({
  sim: createInitialState(data),
  selectedAction: null,
  selectedBot: null,
  running: null,
  notice: null,
});

const actionName = (data: StationData, id: ActionId) => data.repair_actions.find((a) => a.id === id)?.name ?? id;
const botName = (data: StationData, id: BotId) => data.bots.find((b) => b.id === id)?.name ?? id;

export function missionReducer(state: UiState, action: UiAction, data: StationData): UiState {
  // While a command is animating, only its completion or a reset is accepted.
  if (state.running && action.type !== 'finish_run' && action.type !== 'reset') return state;

  switch (action.type) {
    case 'select_action':
      return { ...state, selectedAction: action.actionId, notice: null };
    case 'select_bot':
      return { ...state, selectedBot: action.botId, notice: null };
    case 'run': {
      if (!state.selectedAction || !state.selectedBot) {
        return { ...state, notice: { kind: 'error', text: 'Önce bir görev ve bir robot seçin.' } };
      }
      const cmd = { action_id: state.selectedAction, bot_id: state.selectedBot };
      const r = applyCommand(state.sim, cmd, data);
      if (!r.ok) {
        return {
          ...state,
          sim: recordRejection(state.sim, cmd, r),
          notice: { kind: 'error', text: `Reddedildi: ${r.reason} Kaynak harcanmadı.` },
        };
      }
      const durationMin = r.state.elapsedMin - state.sim.elapsedMin;
      return {
        ...state,
        running: { command: cmd, next: r.state, fromElapsed: state.sim.elapsedMin, durationMin },
        selectedAction: null,
        selectedBot: null,
        notice: {
          kind: 'info',
          text: `${botName(data, cmd.bot_id)} “${actionName(data, cmd.action_id)}” görevinde (${durationMin} dk)…`,
        },
      };
    }
    case 'finish_run': {
      if (!state.running) return state;
      const { command, next } = state.running;
      return {
        ...state,
        sim: next,
        running: null,
        notice: { kind: 'ok', text: `${botName(data, command.bot_id)}: “${actionName(data, command.action_id)}” tamamlandı.` },
      };
    }
    case 'launch': {
      const r = launch(state.sim, data);
      if (!r.ok) {
        const failed = r.readiness.checks.filter((c) => !c.ok).map((c) => c.detail);
        return { ...state, notice: { kind: 'error', text: `Ayrılış reddedildi. ${failed.join(' ')}` } };
      }
      return { ...state, sim: r.state, notice: { kind: 'ok', text: 'Kapsül ayrıldı. Mürettebat eve dönüyor!' } };
    }
    case 'reset':
      return { ...initUiState(data), notice: { kind: 'info', text: 'Simülasyon başlangıç durumuna döndü.' } };
  }
}
