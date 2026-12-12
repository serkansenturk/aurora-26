// Pure simulation engine (docs/SIMULATION_RULES.md, docs/DECISIONS.md).
// No React, no DOM, no Date.now(), no randomness. Inputs are never mutated.
import { STATION } from './data';
import type {
  ActionId,
  BotId,
  Command,
  CommandResult,
  IsoUtc,
  LaunchCheck,
  LaunchReadiness,
  LaunchResult,
  ModuleId,
  PartId,
  PlanPreview,
  PlanStep,
  RejectCode,
  RepairAction,
  SimState,
  Skill,
  StationData,
  ValidationResult,
} from './types';

const MIN_MS = 60_000;

const SKILL_TR: Record<Skill, string> = {
  electrical: 'elektrik',
  mechanical: 'mekanik',
  diagnostic: 'tanılama',
  calibration: 'kalibrasyon',
};

/** Accusative suffix by how each name is pronounced ("SPARK'ı seçin"). */
const ACCUSATIVE: Record<BotId, string> = { spark: "'ı", patch: "'i", scout: "'u" };

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const findAction = (data: StationData, id: string): RepairAction | undefined =>
  data.repair_actions.find((a) => a.id === id);

const moduleName = (data: StationData, id: ModuleId): string => data.modules.find((m) => m.id === id)?.name ?? id;

const partName = (data: StationData, id: PartId): string => data.inventory.find((p) => p.id === id)?.name ?? id;

const addMinutes = (iso: IsoUtc, min: number): IsoUtc =>
  new Date(Date.parse(iso) + min * MIN_MS).toISOString().replace('.000Z', 'Z');

/** Minutes from as_of to arrival_deadline (480 in the dataset). */
const arrivalWindowMin = (data: StationData): number =>
  (Date.parse(data.mission.arrival_deadline) - Date.parse(data.meta.as_of)) / MIN_MS;

const oxygenRate = (state: SimState, data: StationData): number =>
  state.modules.life.status === 'nominal'
    ? data.resources.oxygen_rate_restored_per_min
    : data.resources.oxygen_rate_faulted_per_min;

const reject = (code: RejectCode, reason: string): ValidationResult => ({ ok: false, code, reason });

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/** Fresh working state from the dataset. Reset = call this again. */
export function createInitialState(data: StationData = STATION): SimState {
  const d = structuredClone(data);
  return {
    elapsedMin: d.mission.elapsed_min,
    energy: d.resources.energy_units,
    oxygen: d.resources.oxygen_units,
    bots: Object.fromEntries(
      d.bots.map((b) => [b.id, { battery: b.battery_units, status: b.status }]),
    ) as SimState['bots'],
    inventory: Object.fromEntries(d.inventory.map((p) => [p.id, p.quantity])) as SimState['inventory'],
    modules: Object.fromEntries(
      d.modules.map((m) => [m.id, { status: m.status, health: m.health_percent, reading: m.reading }]),
    ) as SimState['modules'],
    completed: [...d.initial_state.completed_action_ids],
    departed: d.mission.departed,
    log: [],
  };
}

/** Simulation clock: meta.as_of + elapsedMin. Never the real clock. */
export function simClock(state: SimState, data: StationData = STATION): IsoUtc {
  return addMinutes(data.meta.as_of, state.elapsedMin);
}

/** Runs the 13 checks in order and reports the first failure. */
export function validateCommand(state: SimState, cmd: Command, data: StationData = STATION): ValidationResult {
  // 1
  if (state.departed) return reject('MISSION_OVER', 'Kapsül ayrıldı; görev tamamlandı.');
  // 2
  const action = findAction(data, cmd.action_id);
  if (!action) return reject('UNKNOWN_ACTION', 'Bilinmeyen görev.');
  // 3
  const bot = data.bots.find((b) => b.id === cmd.bot_id);
  const botState = state.bots[cmd.bot_id];
  if (!bot || !botState) return reject('UNKNOWN_BOT', 'Bilinmeyen robot.');
  // 4
  if (state.completed.includes(action.id)) return reject('ALREADY_DONE', `${action.name} zaten tamamlandı.`);
  // 5
  if (!bot.skills.includes(action.required_skill)) {
    const capable = data.bots.find((b) => b.skills.includes(action.required_skill));
    const hint = capable ? ` ${capable.name}${ACCUSATIVE[capable.id]} seçin.` : '';
    return reject('WRONG_SKILL', `${bot.name} ${SKILL_TR[action.required_skill]} yeteneğine sahip değil.${hint}`);
  }
  // 6
  const missingDep = action.depends_on.find((dep) => !state.completed.includes(dep));
  if (missingDep) {
    const depName = findAction(data, missingDep)?.name ?? missingDep;
    return reject('DEPENDENCY_MISSING', `Önce '${depName}' tamamlanmalı.`);
  }
  // 7
  const notNominal = (action.required_nominal_modules ?? []).find((m) => state.modules[m].status !== 'nominal');
  if (notNominal) return reject('MODULE_NOT_NOMINAL', `${moduleName(data, notNominal)} henüz nominal değil.`);
  // 8
  const conflict = (action.exclusive_with ?? []).find((x) => state.completed.includes(x));
  if (conflict) {
    return reject('EXCLUSIVE_CONFLICT', `${conflict} uygulandı; ${action.id} aynı planda kullanılamaz.`);
  }
  // 9
  const missingPart = (Object.entries(action.parts_required) as Array<[PartId, number]>).find(
    ([part, qty]) => state.inventory[part] < qty,
  );
  if (missingPart) return reject('OUT_OF_STOCK', `${partName(data, missingPart[0])} stokta yok.`);
  // 10
  if (botState.battery < action.battery_cost) {
    return reject('LOW_BATTERY', `${bot.name} bataryası yetersiz (${botState.battery} / ${action.battery_cost}).`);
  }
  // 11
  if (state.energy < action.energy_cost) {
    return reject('LOW_ENERGY', `İstasyon enerjisi yetersiz (${state.energy} / ${action.energy_cost}).`);
  }
  // 12 (D1: no clamping)
  if (state.oxygen - action.duration_min * oxygenRate(state, data) < 0) {
    return reject('LOW_OXYGEN', 'Bu görev sırasında oksijen biter.');
  }
  // 13
  const limit = data.mission.departure_deadline_min;
  if (state.elapsedMin + action.duration_min > limit) {
    return reject('TIME_LIMIT', `Görev ${limit}. dakikadan sonra biter.`);
  }
  return { ok: true };
}

/**
 * Applies one command. A rejected command returns the very same state
 * (deep-equal, nothing logged); use recordRejection to log it if needed.
 */
export function applyCommand(state: SimState, cmd: Command, data: StationData = STATION): CommandResult {
  const v = validateCommand(state, cmd, data);
  if (!v.ok) return { ok: false, state, code: v.code, reason: v.reason };

  const action = findAction(data, cmd.action_id) as RepairAction;
  // Rate from the state *before* the command: the life repair itself runs at the faulted rate.
  const rate = oxygenRate(state, data);
  const next = structuredClone(state);

  next.elapsedMin += action.duration_min;
  next.energy -= action.energy_cost;
  next.bots[cmd.bot_id].battery -= action.battery_cost;
  next.oxygen -= action.duration_min * rate;
  for (const [part, qty] of Object.entries(action.parts_required) as Array<[PartId, number]>) {
    next.inventory[part] -= qty;
  }
  for (const [id, status] of Object.entries(action.module_updates) as Array<[ModuleId, RepairAction['module_updates'][ModuleId]]>) {
    if (!status) continue;
    const mod = next.modules[id];
    mod.status = status;
    if (status === 'nominal') {
      mod.health = 100;
      mod.reading = data.modules.find((m) => m.id === id)?.nominal_reading ?? mod.reading;
    }
  }
  next.completed.push(action.id as ActionId);
  next.log.push({ kind: 'applied', elapsedMin: next.elapsedMin, command: { ...cmd } });
  return { ok: true, state: next };
}

/** Optional: returns a copy of state with a rejected command appended to the log. Resources untouched. */
export function recordRejection(
  state: SimState,
  cmd: Command,
  rejection: { code: RejectCode; reason: string },
): SimState {
  const next = structuredClone(state);
  next.log.push({
    kind: 'rejected',
    elapsedMin: state.elapsedMin,
    command: { ...cmd },
    code: rejection.code,
    reason: rejection.reason,
  });
  return next;
}

/** Runs a queue from `state` without changing it. Rejected steps are skipped; later steps continue. */
export function previewPlan(state: SimState, commands: Command[], data: StationData = STATION): PlanPreview {
  const steps: PlanStep[] = [];
  let current = state;
  for (const command of commands) {
    const result = applyCommand(current, command, data);
    steps.push({ command, result });
    if (result.ok) current = result.state;
  }
  return { steps, finalState: current, launch: canLaunch(current, data) };
}

/** The 8 departure conditions, each with ✓/✗ and a Turkish explanation. */
export function canLaunch(state: SimState, data: StationData = STATION): LaunchReadiness {
  const req = data.launch_requirements;
  const res = data.resources;
  const arrivalWindow = arrivalWindowMin(data);
  const returnMin = data.mission.return_duration_min;

  const pendingModules = req.required_module_ids.filter((m) => state.modules[m].status !== 'nominal');
  const pendingActions = req.required_completed_action_ids.filter((a) => !state.completed.includes(a));
  const unsafeCrew = data.crew.filter((c) => c.status !== req.crew_status); // D8: always safe
  const arrival = addMinutes(data.meta.as_of, state.elapsedMin + returnMin);
  const hhmm = arrival.slice(11, 16);

  const checks: LaunchCheck[] = [
    {
      id: 'capsule_ready',
      ok: data.mission.capsule_status === 'ready',
      label: 'Kapsül hazır',
      detail: data.mission.capsule_status === 'ready' ? 'Kapsül ayrılışa hazır.' : 'Kapsül hazır değil.',
    },
    {
      id: 'not_departed',
      ok: !state.departed,
      label: 'Henüz ayrılmadı',
      detail: state.departed ? 'Kapsül zaten ayrıldı.' : 'Kapsül istasyona bağlı.',
    },
    {
      id: 'modules_nominal',
      ok: pendingModules.length === 0,
      label: 'Kritik modüller nominal',
      detail:
        pendingModules.length === 0
          ? 'Güç, yaşam destek, yönelim ve ayrılış kilidi nominal.'
          : `Nominal değil: ${pendingModules.map((m) => moduleName(data, m)).join(', ')}.`,
    },
    {
      id: 'actions_completed',
      ok: pendingActions.length === 0,
      label: 'Dönüş kontrol listesi doğrulandı',
      detail:
        pendingActions.length === 0
          ? 'Doğrulama tamamlandı.'
          : `Tamamlanmalı: ${pendingActions.map((a) => findAction(data, a)?.name ?? a).join(', ')}.`,
    },
    {
      id: 'crew_safe',
      ok: unsafeCrew.length === 0,
      label: 'Mürettebat güvende',
      detail:
        unsafeCrew.length === 0
          ? `${data.crew.length} astronot güvende.`
          : `Güvende değil: ${unsafeCrew.map((c) => c.name).join(', ')}.`,
    },
    {
      id: 'energy_reserve',
      ok: state.energy >= res.minimum_energy_at_departure,
      label: `Enerji ≥ ${res.minimum_energy_at_departure}`,
      detail: `Enerji ${state.energy} / asgari ${res.minimum_energy_at_departure}.`,
    },
    {
      id: 'oxygen_reserve',
      ok: state.oxygen >= res.minimum_oxygen_at_departure,
      label: `Oksijen ≥ ${res.minimum_oxygen_at_departure}`,
      detail: `Oksijen ${state.oxygen} / asgari ${res.minimum_oxygen_at_departure}.`,
    },
    {
      id: 'return_window',
      ok: state.elapsedMin + returnMin <= arrivalWindow,
      label: 'Noel sabahına varış',
      detail: `Şimdi ayrılırsa varış ${hhmm} UTC (son: ${data.mission.arrival_deadline.slice(11, 16)} UTC).`,
    },
  ];

  return { ok: checks.every((c) => c.ok), checks };
}

/** Departure: 0 minutes, no resource cost. On failure the state is unchanged. */
export function launch(state: SimState, data: StationData = STATION): LaunchResult {
  const readiness = canLaunch(state, data);
  if (!readiness.ok) return { ok: false, state, readiness };
  const next = structuredClone(state);
  next.departed = true;
  next.arrivalTime = addMinutes(simClock(state, data), data.mission.return_duration_min);
  next.log.push({ kind: 'launch', elapsedMin: next.elapsedMin, arrivalTime: next.arrivalTime });
  return { ok: true, state: next, readiness };
}
