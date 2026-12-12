// Contract types for public/space_station.json and the simulation engine.
// Owned by WP1. WP2 implements the engine against SimState / Command / CommandResult.
// Changing anything here affects every work package: note it in the PR description.

// ---------------------------------------------------------------------------
// ID unions (runtime arrays so tests and UI can iterate them)
// ---------------------------------------------------------------------------

export const ACTION_IDS = [
  'scan',
  'power_fix',
  'life_fast',
  'life_eco',
  'attitude_fix',
  'calibrate',
  'dock_fix',
  'comms_fix',
  'verify',
] as const;
export type ActionId = (typeof ACTION_IDS)[number];

export const BOT_IDS = ['spark', 'patch', 'scout'] as const;
export type BotId = (typeof BOT_IDS)[number];

export const MODULE_IDS = ['power', 'life', 'attitude', 'dock', 'comms', 'hab'] as const;
export type ModuleId = (typeof MODULE_IDS)[number];

export const PART_IDS = ['part_fuse', 'part_filter', 'part_seal', 'part_board', 'part_cable'] as const;
export type PartId = (typeof PART_IDS)[number];

export const CREW_IDS = ['crew_01', 'crew_02', 'crew_03', 'crew_04'] as const;
export type CrewId = (typeof CREW_IDS)[number];

export const SKILLS = ['electrical', 'mechanical', 'diagnostic', 'calibration'] as const;
export type Skill = (typeof SKILLS)[number];

export const MODULE_STATUSES = ['critical', 'degraded', 'blocked', 'nominal'] as const;
export type ModuleStatus = (typeof MODULE_STATUSES)[number];

export type Severity = 'info' | 'warning' | 'critical';
export type BotStatus = 'idle' | 'busy';
export type CrewStatus = 'safe';
export type CapsuleStatus = 'ready';
export type ModuleUnit = 'V' | 'index' | 'deg' | 'boolean_01' | 'percent' | 'C';
export type ModuleMetric =
  | 'bus_voltage'
  | 'co2_index'
  | 'alignment_error'
  | 'release_ready'
  | 'signal_quality'
  | 'temperature';

/** ISO 8601 UTC timestamp, e.g. "2026-12-24T22:00:00Z". */
export type IsoUtc = string;

// ---------------------------------------------------------------------------
// Dataset sections (shape of public/space_station.json, read-only)
// ---------------------------------------------------------------------------

export interface Meta {
  dataset: string;
  version: string;
  as_of: IsoUtc;
  locale: string;
  fictional: boolean;
}

export interface Mission {
  id: string;
  station: string;
  ai_core: string;
  crew_count: number;
  arrival_deadline: IsoUtc;
  return_duration_min: number;
  departure_deadline_min: number;
  elapsed_min: number;
  capsule_status: CapsuleStatus;
  departed: boolean;
}

export interface CrewMember {
  id: CrewId;
  name: string;
  role: string;
  status: CrewStatus;
  family_message: string;
}

export interface Resources {
  energy_units: number;
  oxygen_units: number;
  oxygen_rate_faulted_per_min: number;
  oxygen_rate_restored_per_min: number;
  minimum_energy_at_departure: number;
  minimum_oxygen_at_departure: number;
}

export interface InventoryItem {
  id: PartId;
  name: string;
  quantity: number;
}

export interface StationModule {
  id: ModuleId;
  name: string;
  status: ModuleStatus;
  health_percent: number;
  metric: ModuleMetric;
  reading: number;
  nominal_reading: number;
  unit: ModuleUnit;
}

export interface Bot {
  id: BotId;
  name: string;
  battery_units: number;
  skills: Skill[];
  status: BotStatus;
}

export interface TelemetryPoint {
  id: string;
  timestamp: IsoUtc;
  module_id: ModuleId;
  metric: ModuleMetric;
  value: number;
  unit: ModuleUnit;
}

export interface EventLog {
  id: string;
  timestamp: IsoUtc;
  module_id: ModuleId;
  severity: Severity;
  message: string;
}

export interface RepairAction {
  id: ActionId;
  name: string;
  module_id: ModuleId;
  required_skill: Skill;
  duration_min: number;
  energy_cost: number;
  battery_cost: number;
  parts_required: Partial<Record<PartId, number>>;
  depends_on: ActionId[];
  module_updates: Partial<Record<ModuleId, ModuleStatus>>;
  exclusive_with?: ActionId[];
  required_nominal_modules?: ModuleId[];
}

export interface LaunchRequirements {
  required_module_ids: ModuleId[];
  required_completed_action_ids: ActionId[];
  crew_status: CrewStatus;
}

export interface NovaMessage {
  id: string;
  message: string;
}

export interface SimulationRulesSummary {
  execution: 'sequential';
  invalid_action_effect: 'none';
  repeat_action_allowed: boolean;
  recharge_allowed: boolean;
  oxygen_rate_switch: 'after_life_restored';
  time_unit: 'minute';
  resource_units: string;
}

export interface InitialStateSection {
  completed_action_ids: ActionId[];
  crew_status: CrewStatus;
}

export interface StationData {
  meta: Meta;
  mission: Mission;
  crew: CrewMember[];
  resources: Resources;
  inventory: InventoryItem[];
  modules: StationModule[];
  bots: Bot[];
  telemetry: TelemetryPoint[];
  event_logs: EventLog[];
  repair_actions: RepairAction[];
  launch_requirements: LaunchRequirements;
  nova_messages: NovaMessage[];
  simulation_rules: SimulationRulesSummary;
  initial_state: InitialStateSection;
}

// ---------------------------------------------------------------------------
// Engine contract (docs/SIMULATION_RULES.md). Implemented in WP2.
// ---------------------------------------------------------------------------

export interface Command {
  bot_id: BotId;
  action_id: ActionId;
}

/** Validation order 1–13 from SIMULATION_RULES.md. */
export const REJECT_CODES = [
  'MISSION_OVER',
  'UNKNOWN_ACTION',
  'UNKNOWN_BOT',
  'ALREADY_DONE',
  'WRONG_SKILL',
  'DEPENDENCY_MISSING',
  'MODULE_NOT_NOMINAL',
  'EXCLUSIVE_CONFLICT',
  'OUT_OF_STOCK',
  'LOW_BATTERY',
  'LOW_ENERGY',
  'LOW_OXYGEN',
  'TIME_LIMIT',
] as const;
export type RejectCode = (typeof REJECT_CODES)[number];

export interface BotState {
  battery: number;
  status: BotStatus;
}

export interface ModuleState {
  status: ModuleStatus;
  health: number;
  reading: number;
}

export type SimLogEntry =
  | { kind: 'applied'; elapsedMin: number; command: Command }
  | { kind: 'rejected'; elapsedMin: number; command: Command; code: RejectCode; reason: string }
  | { kind: 'launch'; elapsedMin: number; arrivalTime: IsoUtc };

export interface SimState {
  elapsedMin: number;
  energy: number;
  oxygen: number;
  bots: Record<BotId, BotState>;
  inventory: Record<PartId, number>;
  modules: Record<ModuleId, ModuleState>;
  completed: ActionId[];
  departed: boolean;
  /** ISO UTC, set after a successful launch. */
  arrivalTime?: IsoUtc;
  log: SimLogEntry[];
}

export type CommandResult =
  | { ok: true; state: SimState }
  | { ok: false; state: SimState; code: RejectCode; reason: string };

/** validateCommand result: the first failing check (1–13), or ok. Added in WP2. */
export type ValidationResult = { ok: true } | { ok: false; code: RejectCode; reason: string };

/** The 8 launch conditions, in SIMULATION_RULES.md order. */
export const LAUNCH_CHECK_IDS = [
  'capsule_ready',
  'not_departed',
  'modules_nominal',
  'actions_completed',
  'crew_safe',
  'energy_reserve',
  'oxygen_reserve',
  'return_window',
] as const;
export type LaunchCheckId = (typeof LAUNCH_CHECK_IDS)[number];

export interface LaunchCheck {
  id: LaunchCheckId;
  ok: boolean;
  /** Turkish, user-facing. */
  label: string;
  detail: string;
}

export interface LaunchReadiness {
  ok: boolean;
  checks: LaunchCheck[];
}

/** launch result. On failure the state is unchanged. Added in WP2. */
export type LaunchResult =
  | { ok: true; state: SimState; readiness: LaunchReadiness }
  | { ok: false; state: SimState; readiness: LaunchReadiness };

export interface PlanStep {
  command: Command;
  result: CommandResult;
}

export interface PlanPreview {
  steps: PlanStep[];
  finalState: SimState;
  launch: LaunchReadiness;
}
