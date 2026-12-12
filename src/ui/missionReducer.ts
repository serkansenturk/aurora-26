// UI state on top of the pure engine. Components only dispatch these actions,
// so the reducer is what a click actually does (tested in missionReducer.test.ts).
import { applyCommand, createInitialState, launch, recordRejection } from '../engine/engine';
import type { ActionId, BotId, StationData, SimState } from '../engine/types';

export type Notice = { kind: 'ok' | 'error' | 'info'; text: string } | null;

export interface UiState {
  sim: SimState;
  selectedAction: ActionId | null;
  selectedBot: BotId | null;
  notice: Notice;
}

export type UiAction =
  | { type: 'select_action'; actionId: ActionId }
  | { type: 'select_bot'; botId: BotId }
  | { type: 'run' }
  | { type: 'launch' }
  | { type: 'reset' };

export const initUiState = (data: StationData): UiState => ({
  sim: createInitialState(data),
  selectedAction: null,
  selectedBot: null,
  notice: null,
});

export function missionReducer(state: UiState, action: UiAction, data: StationData): UiState {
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
      const name = data.repair_actions.find((a) => a.id === cmd.action_id)?.name ?? cmd.action_id;
      const bot = data.bots.find((b) => b.id === cmd.bot_id)?.name ?? cmd.bot_id;
      return {
        sim: r.state,
        selectedAction: null,
        selectedBot: null,
        notice: { kind: 'ok', text: `${bot}: “${name}” tamamlandı.` },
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
