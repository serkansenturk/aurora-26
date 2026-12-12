import { useState, type Dispatch } from 'react';
import type { UiAction, UiState } from '../missionReducer';
import { ATTITUDE_DIALOGUE, POWER_DIALOGUE, buildLifeDialogue } from '../story/dialogueScript';
import { DialogueStage } from '../story/DialogueStage';
import { CableGame } from './CableGame';
import { StarGame } from './StarGame';
import { ValveGame } from './ValveGame';
import type { GameId } from './games';

function dialogueFor(gameId: GameId, powerWon: boolean) {
  switch (gameId) {
    case 'cables':
      return POWER_DIALOGUE;
    case 'valves':
      return buildLifeDialogue(powerWon);
    case 'stars':
      return ATTITUDE_DIALOGUE;
  }
}

/**
 * Opens the cockpit dialogue for the mission, then the task mini game.
 * Whatever happens, the engine result is applied afterwards (rule 5).
 */
export function TaskGameModal({ ui, dispatch, reducedMotion }: { ui: UiState; dispatch: Dispatch<UiAction>; reducedMotion: boolean }) {
  const [powerWon, setPowerWon] = useState(true);
  const [seenKey, setSeenKey] = useState<string | null>(null);

  if (!ui.game) return null;

  const key = `${ui.game.gameId}-${ui.sim.elapsedMin}`;

  if (seenKey !== key) {
    return (
      <DialogueStage
        key={`dlg-${key}`}
        dialogue={dialogueFor(ui.game.gameId, powerWon)}
        onComplete={() => setSeenKey(key)}
        reducedMotion={reducedMotion}
      />
    );
  }

  const gameId = ui.game.gameId;
  const props = {
    onFinish: (r: { won: boolean; score: number }) => {
      if (gameId === 'cables') setPowerWon(r.won);
      dispatch({ type: 'game_done', won: r.won, score: r.score });
    },
    onSkip: () => {
      if (gameId === 'cables') setPowerWon(false);
      dispatch({ type: 'game_skip' });
    },
    reducedMotion,
  };

  switch (gameId) {
    case 'cables':
      return <CableGame key={key} {...props} />;
    case 'valves':
      return <ValveGame key={key} {...props} />;
    case 'stars':
      return <StarGame key={key} {...props} />;
  }
}
