import { describe, expect, it } from 'vitest';
import raw from '../../../public/space_station.json';
import type { StationData } from '../../engine/types';
import { initUiState, missionReducer, type UiAction, type UiState } from '../missionReducer';
import { GAME_FOR, STAR_ORDER, VALVE_ZONES, cablesSolved, inZone, needleAt, nextStar, winScore } from './games';

const data = raw as StationData;
const reduce = (s: UiState, a: UiAction) => missionReducer(s, a, data);
const finish = (s: UiState): UiState => {
  for (let i = 0; i < 20 && (s.game || s.running); i++) {
    s = s.game ? reduce(s, { type: 'game_skip' }) : reduce(s, { type: 'finish_run' });
  }
  return s;
};

describe('task games never change the simulation (rule 5)', () => {
  it('power mission: same engine result whether the cable game is won, lost, skipped or games are off', () => {
    const start = initUiState(data);
    const opened = reduce(start, { type: 'start_mission', missionId: 'power' });
    expect(opened.game?.gameId).toBe('cables');
    expect(opened.sim).toEqual(start.sim); // nothing spent while playing

    const won = finish(reduce(opened, { type: 'game_done', won: true, score: 180 }));
    const lost = finish(reduce(opened, { type: 'game_done', won: false, score: 0 }));
    const skipped = finish(reduce(opened, { type: 'game_skip' }));
    const off = finish(reduce(reduce(start, { type: 'toggle_games' }), { type: 'start_mission', missionId: 'power' }));

    for (const s of [lost, skipped, off]) expect(s.sim).toEqual(won.sim);
    expect(won.sim.completed).toEqual(['scan', 'power_fix']);
    expect(won.bonus).toBe(180);
    expect(lost.bonus).toBe(0);
    expect(skipped.bonus).toBe(0);
  });

  it('a refused mission never opens a game', () => {
    const s = reduce(initUiState(data), { type: 'start_mission', missionId: 'attitude' });
    expect(s.game).toBeNull();
    expect(s.notice?.kind).toBe('error');
  });

  it('other input is ignored while a game is open; reset closes it', () => {
    const opened = reduce(initUiState(data), { type: 'start_mission', missionId: 'power' });
    expect(reduce(opened, { type: 'start_launch' })).toBe(opened);
    expect(reduce(opened, { type: 'toggle_games' })).toBe(opened);
    const r = reduce(opened, { type: 'reset' });
    expect(r.game).toBeNull();
    expect(r.gamesOn).toBe(true);
  });

  it('games are mapped to scan, life support and calibrate only', () => {
    expect(GAME_FOR).toEqual({ scan: 'cables', life_fast: 'valves', life_eco: 'valves', calibrate: 'stars' });
  });
});

describe('game logic', () => {
  it('cables: solved only when all 4 are connected', () => {
    expect(cablesSolved(new Set(['r', 'y', 'b']))).toBe(false);
    expect(cablesSolved(new Set(['r', 'y', 'b', 'g']))).toBe(true);
  });

  it('valves: the needle sweeps 0 → 100 → 0 and each zone is reachable', () => {
    expect(needleAt(0, 2400)).toBe(0);
    expect(needleAt(600, 2400)).toBe(50);
    expect(needleAt(1200, 2400)).toBe(100);
    expect(needleAt(1800, 2400)).toBe(50);
    expect(needleAt(2400, 2400)).toBe(0);
    expect(VALVE_ZONES).toHaveLength(3);
    for (const z of VALVE_ZONES) {
      expect(inZone((z.from + z.to) / 2, z)).toBe(true);
      expect(inZone(z.from - 1, z)).toBe(false);
      expect(z.to - z.from).toBeGreaterThanOrEqual(18); // wide enough to be easy
    }
  });

  it('stars: visit 1..9 then back to 1', () => {
    expect(STAR_ORDER).toHaveLength(10);
    expect(nextStar(0)).toBe(1);
    expect(nextStar(9)).toBe(1);
    expect(nextStar(10)).toBeNull();
  });

  it('score: faster and cleaner is higher, never below 10', () => {
    expect(winScore(20, 0)).toBe(200);
    expect(winScore(20, 3)).toBe(170);
    expect(winScore(0, 50)).toBe(10);
  });
});
