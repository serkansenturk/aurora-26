// The three missions the player sees. Each one is a fixed list of engine commands;
// the robot is chosen automatically (each skill belongs to exactly one robot).
import { previewPlan, validateCommand } from '../engine/engine';
import type { ActionId, BotId, Command, ModuleId, SimState, StationData } from '../engine/types';

export type MissionId = 'power' | 'life' | 'attitude';

export interface MissionDef {
  id: MissionId;
  no: number;
  title: string;
  icon: string;
  tagline: string;
  /** Modules this mission brings to nominal. */
  modules: ModuleId[];
  /** Steps in order. For a choice mission, the steps are the alternatives. */
  steps: ActionId[];
  /** Custom primary button label (defaults to "Görevi başlat"). */
  buttonLabel?: string;
  choice?: { id: ActionId; label: string; hint: string }[];
}

export const MISSIONS: MissionDef[] = [
  {
    id: 'power',
    no: 1,
    title: 'Güç hattı',
    icon: '⚡',
    tagline: 'Sigorta bölmesini tara, yanan sigortayı değiştir.',
    modules: ['power'],
    steps: ['scan', 'power_fix'],
  },
  {
    id: 'life',
    no: 2,
    title: 'Yaşam destek',
    icon: '💨',
    tagline: 'CO₂ filtresini değiştir, oksijen tüketimini normale döndür.',
    modules: ['life'],
    steps: ['life_fast'],
    buttonLabel: 'Onar',
  },
  {
    id: 'attitude',
    no: 3,
    title: 'Yönelim ve kilit',
    icon: '🧭',
    tagline: 'Kontrol kartını değiştir, yıldızlara göre kalibre et, ayrılış kilidini hazırla.',
    modules: ['attitude', 'dock'],
    steps: ['attitude_fix', 'calibrate', 'dock_fix'],
  },
];

export const missionById = (id: MissionId): MissionDef => MISSIONS.find((m) => m.id === id)!;

/** The robot that has the skill for an action. */
export function capableBot(data: StationData, actionId: ActionId): BotId {
  const action = data.repair_actions.find((a) => a.id === actionId);
  const bot = data.bots.find((b) => action && b.skills.includes(action.required_skill));
  return (bot ?? data.bots[0]!).id;
}

export const isMissionDone = (sim: SimState, m: MissionDef): boolean =>
  m.modules.every((id) => sim.modules[id].status === 'nominal');

/** Commands still to run for a mission (an explicit variant overrides the default steps). */
export function missionCommands(sim: SimState, data: StationData, m: MissionDef, variant?: ActionId): Command[] {
  const ids = variant ? [variant] : m.choice ? [m.steps[0]!] : m.steps;
  return ids.filter((id) => !sim.completed.includes(id)).map((id) => ({ action_id: id, bot_id: capableBot(data, id) }));
}

export interface MissionForecast {
  variant?: ActionId;
  minutes: number;
  energy: number;
  oxygen: number;
  ok: boolean;
  reason?: string;
}

export interface MissionView {
  status: 'done' | 'ready' | 'locked';
  reason?: string;
  forecasts: MissionForecast[];
}

/** What a mission card shows: done / ready / locked (with why) and the resources after it. */
export function viewMission(sim: SimState, data: StationData, m: MissionDef): MissionView {
  if (isMissionDone(sim, m)) return { status: 'done', forecasts: [] };
  const variants: Array<ActionId | undefined> = m.choice ? m.choice.map((c) => c.id) : [undefined];
  const forecasts = variants.map((variant) => {
    const cmds = missionCommands(sim, data, m, variant);
    const p = previewPlan(sim, cmds, data);
    const bad = p.steps.find((s) => !s.result.ok)?.result;
    return {
      variant,
      minutes: p.finalState.elapsedMin - sim.elapsedMin,
      energy: p.finalState.energy,
      oxygen: p.finalState.oxygen,
      ok: !bad,
      reason: bad && !bad.ok ? bad.reason : undefined,
    };
  });
  const first = missionCommands(sim, data, m, variants[0])[0];
  const v = first ? validateCommand(sim, first, data) : null;
  if (v && !v.ok && (v.code === 'DEPENDENCY_MISSING' || v.code === 'MODULE_NOT_NOMINAL')) {
    return { status: 'locked', reason: v.reason, forecasts };
  }
  return { status: 'ready', forecasts };
}

/** Narration for the robot doing a step. */
export const STEP_TEXT: Record<ActionId, string> = {
  scan: 'SCOUT güç hattını tarıyor',
  power_fix: 'SPARK yanan sigortayı değiştiriyor',
  life_fast: 'PATCH CO₂ filtresini hızla değiştiriyor',
  life_eco: 'PATCH filtreyi değiştirip düşük güçte test ediyor',
  attitude_fix: 'SPARK yönelim kontrol kartını değiştiriyor',
  calibrate: 'SCOUT yönelimi yıldızlara göre kalibre ediyor',
  dock_fix: 'PATCH ayrılış kilidini hazırlıyor',
  comms_fix: 'SPARK iletişim kablosunu değiştiriyor',
  verify: 'SCOUT dönüş kontrol listesini doğruluyor',
};

/** Banner shown when a module comes back online. */
export const ONLINE_TEXT: Partial<Record<ModuleId, string>> = {
  power: '⚡ GÜÇ ÇEVRİMİÇİ',
  life: '💨 YAŞAM DESTEK ÇEVRİMİÇİ',
  attitude: '🧭 YÖNELİM KİLİTLENDİ',
  dock: '🔓 AYRILIŞ KİLİDİ HAZIR',
};
