import { describe, expect, it } from 'vitest';
import {
  applyCommand,
  canLaunch,
  createInitialState,
  launch,
  previewPlan,
  recordRejection,
  simClock,
  validateCommand,
} from './engine';
import type { ActionId, BotId, Command, SimState } from './types';

// Robot assignment from SIMULATION_RULES.md.
const BOT_FOR: Record<ActionId, BotId> = {
  scan: 'scout',
  calibrate: 'scout',
  verify: 'scout',
  power_fix: 'spark',
  attitude_fix: 'spark',
  comms_fix: 'spark',
  life_fast: 'patch',
  life_eco: 'patch',
  dock_fix: 'patch',
};

const cmd = (action_id: ActionId, bot_id: BotId = BOT_FOR[action_id]): Command => ({ bot_id, action_id });

function run(actions: ActionId[], from: SimState = createInitialState()): SimState {
  let s = from;
  for (const a of actions) {
    const r = applyCommand(s, cmd(a));
    if (!r.ok) throw new Error(`${a} rejected: ${r.code} ${r.reason}`);
    s = r.state;
  }
  return s;
}

function expectRejected(s: SimState, c: Command, code: string) {
  const before = structuredClone(s);
  const r = applyCommand(s, c);
  expect(r.ok).toBe(false);
  if (r.ok) return;
  expect(r.code).toBe(code);
  expect(r.reason.length).toBeGreaterThan(0);
  expect(r.state).toEqual(before);
  expect(s).toEqual(before);
  return r;
}

const A: ActionId[] = ['scan', 'power_fix', 'life_fast', 'attitude_fix', 'calibrate', 'dock_fix', 'verify'];
const B: ActionId[] = ['scan', 'power_fix', 'life_fast', 'comms_fix', 'attitude_fix', 'calibrate', 'dock_fix', 'verify'];
const C: ActionId[] = ['scan', 'power_fix', 'life_eco', 'attitude_fix', 'calibrate', 'dock_fix', 'verify'];
const D: ActionId[] = ['scan', 'power_fix', 'life_eco', 'comms_fix', 'attitude_fix', 'calibrate', 'dock_fix', 'verify'];
const E: ActionId[] = ['scan', 'power_fix', 'attitude_fix', 'calibrate', 'dock_fix', 'life_eco', 'verify'];
const F: ActionId[] = ['scan', 'power_fix', 'attitude_fix', 'calibrate', 'dock_fix', 'life_fast', 'verify'];

describe('createInitialState', () => {
  it('builds the starting state from the dataset', () => {
    const s = createInitialState();
    expect(s.elapsedMin).toBe(0);
    expect(s.energy).toBe(220);
    expect(s.oxygen).toBe(460);
    expect(s.bots).toEqual({
      spark: { battery: 60, status: 'idle' },
      patch: { battery: 60, status: 'idle' },
      scout: { battery: 50, status: 'idle' },
    });
    expect(s.inventory).toEqual({ part_fuse: 1, part_filter: 1, part_seal: 1, part_board: 1, part_cable: 1 });
    expect(s.modules.power).toEqual({ status: 'critical', health: 32, reading: 19 });
    expect(s.modules.hab).toEqual({ status: 'nominal', health: 95, reading: 22 }); // D3
    expect(s.completed).toEqual([]);
    expect(s.departed).toBe(false);
    expect(s.arrivalTime).toBeUndefined();
    expect(s.log).toEqual([]);
  });

  it('returns independent copies (reset = fresh state)', () => {
    const a = createInitialState();
    a.energy = 0;
    a.modules.power.health = 0;
    expect(createInitialState().energy).toBe(220);
    expect(createInitialState().modules.power.health).toBe(32);
  });
});

describe('simClock', () => {
  it('is meta.as_of + elapsedMin', () => {
    const s = createInitialState();
    expect(simClock(s)).toBe('2026-12-24T22:00:00Z');
    expect(simClock({ ...s, elapsedMin: 190 })).toBe('2026-12-25T01:10:00Z');
  });
});

describe('example first command', () => {
  it('scan → energy 212, O₂ 430, SCOUT 42, 15 min', () => {
    const r = applyCommand(createInitialState(), cmd('scan'));
    expect(r.ok).toBe(true);
    expect(r.state.energy).toBe(212);
    expect(r.state.oxygen).toBe(430);
    expect(r.state.bots.scout.battery).toBe(42);
    expect(r.state.elapsedMin).toBe(15);
    expect(r.state.completed).toEqual(['scan']);
    expect(r.state.log).toEqual([{ kind: 'applied', elapsedMin: 15, command: cmd('scan') }]);
  });

  it('does not mutate the input state', () => {
    const s = createInitialState();
    const before = structuredClone(s);
    applyCommand(s, cmd('scan'));
    expect(s).toEqual(before);
  });
});

describe('expected plan values (SIMULATION_RULES.md)', () => {
  const cases: Array<{
    name: string;
    plan: ActionId[];
    time: number;
    energy: number;
    oxygen: number;
    bots: [number, number, number];
    launchOk: boolean;
  }> = [
    { name: 'A', plan: A, time: 190, energy: 70, oxygen: 190, bots: [15, 27, 17], launchOk: true },
    { name: 'B', plan: B, time: 210, energy: 58, oxygen: 170, bots: [5, 27, 17], launchOk: true },
    { name: 'C', plan: C, time: 215, energy: 87, oxygen: 140, bots: [15, 20, 17], launchOk: true },
    { name: 'D', plan: D, time: 235, energy: 75, oxygen: 120, bots: [5, 20, 17], launchOk: true },
    { name: 'E', plan: E, time: 215, energy: 87, oxygen: 45, bots: [15, 20, 17], launchOk: false },
    { name: 'F', plan: F, time: 190, energy: 70, oxygen: 95, bots: [15, 27, 17], launchOk: true },
  ];

  for (const c of cases) {
    it(`plan ${c.name}`, () => {
      const s = run(c.plan);
      expect(s.elapsedMin).toBe(c.time);
      expect(s.energy).toBe(c.energy);
      expect(s.oxygen).toBe(c.oxygen);
      expect([s.bots.spark.battery, s.bots.patch.battery, s.bots.scout.battery]).toEqual(c.bots);
      expect(s.completed).toEqual(c.plan);
      expect(canLaunch(s).ok).toBe(c.launchOk);
    });
  }

  it('plan A launches with arrival 2026-12-25T03:10:00Z', () => {
    const r = launch(run(A));
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.state.departed).toBe(true);
    expect(r.state.arrivalTime).toBe('2026-12-25T03:10:00Z');
    // Launch takes 0 minutes and consumes nothing.
    expect(r.state.elapsedMin).toBe(190);
    expect(r.state.energy).toBe(70);
    expect(r.state.oxygen).toBe(190);
    expect(r.state.log.at(-1)).toEqual({ kind: 'launch', elapsedMin: 190, arrivalTime: '2026-12-25T03:10:00Z' });
  });

  it('plan E fails launch only on oxygen 45 < 60', () => {
    const s = run(E);
    const res = canLaunch(s);
    const failed = res.checks.filter((c) => !c.ok).map((c) => c.id);
    expect(failed).toEqual(['oxygen_reserve']);
    expect(res.checks.find((c) => c.id === 'oxygen_reserve')?.detail).toContain('45');

    const before = structuredClone(s);
    const r = launch(s);
    expect(r.ok).toBe(false);
    expect(r.state).toEqual(before);
  });

  it('module updates: nominal sets health 100 and nominal reading (D2: attitude_fix changes nothing)', () => {
    const afterAttFix = run(['scan', 'power_fix', 'attitude_fix']);
    expect(afterAttFix.modules.power).toEqual({ status: 'nominal', health: 100, reading: 28 });
    expect(afterAttFix.modules.attitude).toEqual({ status: 'critical', health: 25, reading: 12 });
    const afterCal = run(['calibrate'], afterAttFix);
    expect(afterCal.modules.attitude).toEqual({ status: 'nominal', health: 100, reading: 1 });
    // Parts consumed
    expect(afterAttFix.inventory.part_fuse).toBe(0);
    expect(afterAttFix.inventory.part_board).toBe(0);
  });

  it('life repair runs at the old (faulted) oxygen rate; later commands use the restored rate', () => {
    const s = run(['scan', 'power_fix']);
    const afterLife = run(['life_fast'], s);
    expect(s.oxygen - afterLife.oxygen).toBe(60); // 30 min × 2
    const afterComms = run(['comms_fix'], afterLife);
    expect(afterLife.oxygen - afterComms.oxygen).toBe(20); // 20 min × 1
  });
});

describe('rejections (SIMULATION_RULES.md)', () => {
  it('patch → power_fix at start: WRONG_SKILL (before DEPENDENCY_MISSING)', () => {
    const r = expectRejected(createInitialState(), cmd('power_fix', 'patch'), 'WRONG_SKILL');
    expect(r?.reason).toBe('PATCH elektrik yeteneğine sahip değil. SPARK\'ı seçin.');
  });

  it('spark → power_fix at start: DEPENDENCY_MISSING', () => {
    const r = expectRejected(createInitialState(), cmd('power_fix'), 'DEPENDENCY_MISSING');
    expect(r?.reason).toBe("Önce 'Güç hattını tara' tamamlanmalı.");
  });

  it('life_eco after life_fast: EXCLUSIVE_CONFLICT', () => {
    const r = expectRejected(run(['scan', 'power_fix', 'life_fast']), cmd('life_eco'), 'EXCLUSIVE_CONFLICT');
    expect(r?.reason).toBe('life_fast uygulandı; life_eco aynı planda kullanılamaz.');
  });

  it('scan twice: ALREADY_DONE', () => {
    const r = expectRejected(run(['scan']), cmd('scan'), 'ALREADY_DONE');
    expect(r?.reason).toBe('Güç hattını tara zaten tamamlandı.');
  });

  it('after launch: MISSION_OVER', () => {
    const r = launch(run(A));
    expect(r.ok).toBe(true);
    expectRejected(r.state, cmd('comms_fix'), 'MISSION_OVER');
    const again = launch(r.state);
    expect(again.ok).toBe(false);
  });

  it('unknown action / bot', () => {
    const s = createInitialState();
    expectRejected(s, { bot_id: 'spark', action_id: 'nap' } as unknown as Command, 'UNKNOWN_ACTION');
    expectRejected(s, { bot_id: 'r2d2', action_id: 'scan' } as unknown as Command, 'UNKNOWN_BOT');
    // Order: unknown action is reported before unknown bot.
    expectRejected(s, { bot_id: 'r2d2', action_id: 'nap' } as unknown as Command, 'UNKNOWN_ACTION');
  });

  it('verify before life support is nominal: MODULE_NOT_NOMINAL', () => {
    const s = run(['scan', 'power_fix', 'attitude_fix', 'calibrate', 'dock_fix']);
    const r = expectRejected(s, cmd('verify'), 'MODULE_NOT_NOMINAL');
    expect(r?.reason).toBe('Yaşam destek henüz nominal değil.');
  });

  it('OUT_OF_STOCK', () => {
    const s = run(['scan']);
    s.inventory.part_fuse = 0;
    const r = expectRejected(s, cmd('power_fix'), 'OUT_OF_STOCK');
    expect(r?.reason).toBe('Güç sigortası stokta yok.');
  });

  it('LOW_BATTERY', () => {
    const s = run(['scan']);
    s.bots.spark.battery = 5;
    const r = expectRejected(s, cmd('power_fix'), 'LOW_BATTERY');
    expect(r?.reason).toBe('SPARK bataryası yetersiz (5 / 20).');
  });

  it('LOW_ENERGY', () => {
    const s = createInitialState();
    s.energy = 7;
    expectRejected(s, cmd('scan'), 'LOW_ENERGY');
  });

  it('LOW_OXYGEN (D1: no clamping)', () => {
    const s = createInitialState();
    s.oxygen = 29; // scan needs 15 × 2 = 30
    const r = expectRejected(s, cmd('scan'), 'LOW_OXYGEN');
    expect(r?.reason).toBe('Bu görev sırasında oksijen biter.');
    s.oxygen = 30; // exactly enough
    expect(applyCommand(s, cmd('scan')).ok).toBe(true);
  });

  it('TIME_LIMIT', () => {
    const s = createInitialState();
    s.elapsedMin = 346; // 346 + 15 = 361
    const r = expectRejected(s, cmd('scan'), 'TIME_LIMIT');
    expect(r?.reason).toBe('Görev 360. dakikadan sonra biter.');
    s.elapsedMin = 345; // ends exactly at 360
    expect(applyCommand(s, cmd('scan')).ok).toBe(true);
  });

  it('checks run in the documented order (first failure wins)', () => {
    // Battery, energy, oxygen and time all insufficient → LOW_BATTERY (#10).
    const s = createInitialState();
    Object.assign(s, { energy: 0, oxygen: 0, elapsedMin: 359 });
    s.bots.scout.battery = 0;
    expectRejected(s, cmd('scan'), 'LOW_BATTERY');
    s.bots.scout.battery = 50;
    expectRejected(s, cmd('scan'), 'LOW_ENERGY');
    s.energy = 220;
    expectRejected(s, cmd('scan'), 'LOW_OXYGEN');
    s.oxygen = 460;
    expectRejected(s, cmd('scan'), 'TIME_LIMIT');
  });

  it('validateCommand agrees with applyCommand', () => {
    const s = createInitialState();
    expect(validateCommand(s, cmd('scan'))).toEqual({ ok: true });
    expect(validateCommand(s, cmd('power_fix', 'patch'))).toMatchObject({ ok: false, code: 'WRONG_SKILL' });
  });

  it('recordRejection appends to the log without touching resources', () => {
    const s = createInitialState();
    const v = validateCommand(s, cmd('power_fix'));
    if (v.ok) throw new Error('expected rejection');
    const logged = recordRejection(s, cmd('power_fix'), v);
    expect(logged.log).toEqual([
      { kind: 'rejected', elapsedMin: 0, command: cmd('power_fix'), code: 'DEPENDENCY_MISSING', reason: v.reason },
    ]);
    expect({ ...logged, log: [] }).toEqual(s);
    expect(s.log).toEqual([]);
  });
});

describe('canLaunch', () => {
  it('returns all 8 checks in order with Turkish labels', () => {
    const res = canLaunch(createInitialState());
    expect(res.ok).toBe(false);
    expect(res.checks.map((c) => c.id)).toEqual([
      'capsule_ready',
      'not_departed',
      'modules_nominal',
      'actions_completed',
      'crew_safe',
      'energy_reserve',
      'oxygen_reserve',
      'return_window',
    ]);
    const byId = Object.fromEntries(res.checks.map((c) => [c.id, c.ok]));
    expect(byId).toEqual({
      capsule_ready: true,
      not_departed: true,
      modules_nominal: false,
      actions_completed: false,
      crew_safe: true,
      energy_reserve: true,
      oxygen_reserve: true,
      return_window: true,
    });
    for (const c of res.checks) {
      expect(c.label.length).toBeGreaterThan(0);
      expect(c.detail.length).toBeGreaterThan(0);
    }
  });

  it('return window: elapsedMin + 120 ≤ 480', () => {
    const s = run(A);
    expect(canLaunch({ ...s, elapsedMin: 360 }).ok).toBe(true);
    const late = canLaunch({ ...s, elapsedMin: 361 });
    expect(late.checks.filter((c) => !c.ok).map((c) => c.id)).toEqual(['return_window']);
  });

  it('energy reserve: ≥ 30', () => {
    const s = run(A);
    expect(canLaunch({ ...s, energy: 30 }).ok).toBe(true);
    expect(canLaunch({ ...s, energy: 29 }).ok).toBe(false);
  });
});

describe('previewPlan', () => {
  it('returns each step with resources, without changing the input', () => {
    const s = createInitialState();
    const before = structuredClone(s);
    const p = previewPlan(s, A.map((a) => cmd(a)));
    expect(s).toEqual(before);
    expect(p.steps).toHaveLength(7);
    expect(p.steps.every((st) => st.result.ok)).toBe(true);
    expect(p.steps.map((st) => st.result.state.elapsedMin)).toEqual([15, 50, 80, 125, 150, 175, 190]);
    expect(p.steps[0]!.result.state.energy).toBe(212);
    expect(p.finalState.oxygen).toBe(190);
    expect(p.launch.ok).toBe(true);
  });

  it('marks invalid steps and continues from the last valid state', () => {
    const plan = [cmd('power_fix'), cmd('scan'), cmd('scan'), cmd('power_fix', 'patch'), cmd('power_fix')];
    const p = previewPlan(createInitialState(), plan);
    expect(p.steps.map((st) => (st.result.ok ? 'ok' : st.result.code))).toEqual([
      'DEPENDENCY_MISSING',
      'ok',
      'ALREADY_DONE',
      'WRONG_SKILL',
      'ok',
    ]);
    // A rejected step reports the unchanged state it was checked against.
    expect(p.steps[2]!.result.state.elapsedMin).toBe(15);
    expect(p.finalState.completed).toEqual(['scan', 'power_fix']);
    expect(p.finalState.elapsedMin).toBe(50);
  });

  it('plan E preview: all steps valid but launch fails', () => {
    const p = previewPlan(createInitialState(), E.map((a) => cmd(a)));
    expect(p.steps.every((st) => st.result.ok)).toBe(true);
    expect(p.finalState.oxygen).toBe(45);
    expect(p.launch.ok).toBe(false);
  });
});
