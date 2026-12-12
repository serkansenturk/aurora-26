// Content contract (docs/CONTENT_GUIDE.md). Owned by WP1, filled in by WP4.
// Content never changes simulation state: every function here is read-only.
import type { ActionId, BotId, CrewId, ModuleId, SimState } from '../engine/types';

export type NovaPriority = 'info' | 'warning' | 'critical';

export interface NovaRule {
  id: string;
  priority: NovaPriority;
  /** Pure: reads state, never changes it. */
  when: (s: SimState) => boolean;
  /** Turkish, at most 120 characters. */
  message: string;
  /** Which data the advice is based on (e.g. "log_01, voltaj 28 → 19"). */
  rationale: string;
  suggest?: { bot_id: BotId; action_id: ActionId };
}

export interface StoryContent {
  /** Opening briefing shown on the mission screen (no welcome wall). */
  opening: string;
  moduleDescriptions: Record<ModuleId, string>;
  actionDescriptions: Record<ActionId, string>;
}

/** Family message scene; the messages themselves come from the dataset (crew[].family_message). */
export interface FamilyMessageCard {
  crewId: CrewId;
  /** Optional extra line shown with the dataset message. */
  extra?: string;
}

export interface FamilyScene {
  title: string;
  intro: string;
  cards: FamilyMessageCard[];
  /** Variant text when the signal mini game was lost ("parazitli"). */
  noisyNote: string;
}
