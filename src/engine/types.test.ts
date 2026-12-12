import { describe, expect, it } from 'vitest';
import raw from '../../public/space_station.json';
import {
  ACTION_IDS,
  BOT_IDS,
  CREW_IDS,
  MODULE_IDS,
  MODULE_STATUSES,
  PART_IDS,
  SKILLS,
  type StationData,
} from './types';

// Compile-time check: the JSON must be assignable to StationData.
const data: StationData = raw as StationData;

const sorted = (xs: readonly string[]) => [...xs].sort();

describe('dataset matches the type contract', () => {
  it('has exactly the declared ids', () => {
    expect(sorted(data.repair_actions.map((a) => a.id))).toEqual(sorted(ACTION_IDS));
    expect(sorted(data.bots.map((b) => b.id))).toEqual(sorted(BOT_IDS));
    expect(sorted(data.modules.map((m) => m.id))).toEqual(sorted(MODULE_IDS));
    expect(sorted(data.inventory.map((p) => p.id))).toEqual(sorted(PART_IDS));
    expect(sorted(data.crew.map((c) => c.id))).toEqual(sorted(CREW_IDS));
  });

  it('only references known ids, skills and statuses', () => {
    for (const a of data.repair_actions) {
      expect(MODULE_IDS).toContain(a.module_id);
      expect(SKILLS).toContain(a.required_skill);
      for (const dep of a.depends_on) expect(ACTION_IDS).toContain(dep);
      for (const x of a.exclusive_with ?? []) expect(ACTION_IDS).toContain(x);
      for (const p of Object.keys(a.parts_required)) expect(PART_IDS).toContain(p);
      for (const [m, s] of Object.entries(a.module_updates)) {
        expect(MODULE_IDS).toContain(m);
        expect(MODULE_STATUSES).toContain(s);
      }
    }
    for (const b of data.bots) for (const s of b.skills) expect(SKILLS).toContain(s);
    for (const m of data.modules) expect(MODULE_STATUSES).toContain(m.status);
  });

  it('starts at 2026-12-24T22:00:00Z with 220 energy and 460 oxygen', () => {
    expect(data.meta.as_of).toBe('2026-12-24T22:00:00Z');
    expect(data.mission.elapsed_min).toBe(0);
    expect(data.resources.energy_units).toBe(220);
    expect(data.resources.oxygen_units).toBe(460);
    expect(data.telemetry).toHaveLength(36);
    expect(data.event_logs).toHaveLength(6);
  });
});
