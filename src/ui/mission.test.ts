// WP3 gate: demo scenarios played through the same actions the buttons dispatch,
// with the real screen server-rendered at each checkpoint.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import raw from '../../public/space_station.json';
import type { StationData } from '../engine/types';
import { MissionView } from './MissionScreen';
import { initUiState, missionReducer, type UiAction, type UiState } from './missionReducer';
import { capableBot } from './missions';

const data = raw as StationData;
const reduce = (s: UiState, a: UiAction) => missionReducer(s, a, data);

/** Dispatch, then let every queued step play out (mini games skipped, animations finished). */
function play(s: UiState, a: UiAction): UiState {
  s = reduce(s, a);
  for (let guard = 0; guard < 20 && (s.game || s.running); guard++) {
    s = s.game ? reduce(s, { type: 'game_skip' }) : reduce(s, { type: 'finish_run' });
  }
  return s;
}

const render = (ui: UiState) => renderToStaticMarkup(createElement(MissionView, { ui, data, dispatch: () => {} }));
const launchDisabled = (html: string) => /<button[^>]*class="btn-launch[^"]*"[^>]*disabled/.test(html);

const winRun = () => {
  let s = initUiState(data);
  s = play(s, { type: 'start_mission', missionId: 'power' });
  s = play(s, { type: 'start_mission', missionId: 'life', variant: 'life_fast' });
  s = play(s, { type: 'start_mission', missionId: 'attitude' });
  return s;
};

describe('opening screen', () => {
  it('opens straight on the cockpit: NOVA briefing, three missions, no robot picking', () => {
    const html = render(initUiState(data));
    expect(html).toContain('Aurora-26 Görev Kontrol');
    expect(html).toContain('24 Aralık 22:00 UTC');
    expect(html).toContain('360 dk');
    expect(html).toContain('Burası NOVA');
    for (const t of ['GÖREV 1', 'Güç hattı', 'Yaşam destek', 'Yönelim ve kilit', 'Onar']) {
      expect(html).toContain(t);
    }
    expect(html).not.toContain('Hızlı onar');
    expect(html).not.toContain('Tasarruflu onar');
    expect(html).not.toContain('Robot seç');
    for (const m of data.modules) expect(html).toContain(m.name);
    expect(html).toContain('Kritik'); // status text, not colour only
    expect(html).toContain('ayrılış için asgari 60');
    expect(html).toContain('aria-live="polite"');
    expect(launchDisabled(html)).toBe(true);
  });

  it('the cabin shows the failures: emergency lights, CO₂ haze, tumbling view', () => {
    const html = render(initUiState(data));
    expect(html).toContain('power-off');
    expect(html).toContain('tumbling');
    expect(html).toMatch(/class="emergency absolute inset-0 "/);
    expect(html).toMatch(/class="haze absolute inset-0 "/);
  });
});

describe('demo 1: three missions, then departure', () => {
  it('wins: 190 min, energy 70, O₂ 190, arrival 03:10 UTC', () => {
    let s = winRun();
    expect(s.sim.completed).toEqual(['scan', 'power_fix', 'life_fast', 'attitude_fix', 'calibrate', 'dock_fix']);

    const ready = render(s);
    expect(launchDisabled(ready)).toBe(false);
    expect(ready).toContain('power-on');
    expect(ready).toContain('stable');
    expect(ready).toContain('emergency absolute inset-0 is-off');
    expect(ready).toContain('haze absolute inset-0 is-off');
    expect(ready).toContain('Ayrılış kolunu kaldırın');

    s = play(s, { type: 'start_launch' });
    expect(s.sim.departed).toBe(true);
    expect(s.sim.elapsedMin).toBe(190);
    expect(s.sim.energy).toBe(70);
    expect(s.sim.oxygen).toBe(190);
    expect(s.sim.arrivalTime).toBe('2026-12-25T03:10:00Z');

    const won = render(s);
    expect(won).toContain('Noel sabahı evdeler');
    expect(won).toContain('25 Aralık 03:10 UTC');
  });

  it('the crew is shown as Lewis, Brand, Cooper and Kowalski, without data-set names, roles or family messages', () => {
    const html = render(winRun());
    for (const n of ["Melissa Lewis", "Amelia Brand", "Joseph Cooper", "Matt Kowalski"]) expect(html).toContain(n);
    for (const c of data.crew) {
      expect(html).not.toContain(c.name);
      expect(html).not.toContain(c.role);
      expect(html).not.toContain(c.family_message);
    }
    for (const n of ['Trump', 'Meloni', 'Putin']) expect(html).not.toContain(n);
    for (const r of ['Kaptan', 'Mühendis', 'Biyolog', 'İletişim · Sen']) expect(html).not.toContain(r);
    expect(data.crew[1]!.name).toBe('Ece Yıldız'); // the data set itself is unchanged (rule 3)
  });

  it('robots are assigned automatically (each skill has one robot)', () => {
    const s = winRun();
    const applied = s.sim.log.flatMap((e) => (e.kind === 'applied' ? [e.command] : []));
    for (const c of applied) expect(c.bot_id).toBe(capableBot(data, c.action_id));
    expect(applied.map((c) => c.bot_id)).toEqual(['scout', 'spark', 'patch', 'spark', 'scout', 'patch']);
  });
});

describe('demo 2: life support last → the capsule cannot leave', () => {
  it('O₂ would end at 45 < 60: lever stays off and the failure scene explains why', () => {
    let s = initUiState(data);
    s = play(s, { type: 'start_mission', missionId: 'power' });
    s = play(s, { type: 'start_mission', missionId: 'attitude' });
    expect(render(s)).toContain('Yaşam desteği hemen onarın');
    s = play(s, { type: 'start_mission', missionId: 'life', variant: 'life_eco' });

    const html = render(s);
    expect(launchDisabled(html)).toBe(true);
    expect(html).toContain('Bu rotada eve dönemeyiz');
    expect(html).toContain('Oksijen 45 / asgari 60.');

    // Even a forced launch is refused by the engine with the reason.
    s = play(s, { type: 'start_launch' });
    expect(s.sim.departed).toBe(false);
    expect(s.sim.oxygen).toBe(45);
    expect(s.notice?.text).toContain('Oksijen 45 / asgari 60.');
  });
});

describe('demo 3: a locked mission is refused with the reason', () => {
  it('life support before power: nothing is spent', () => {
    const start = initUiState(data);
    expect(render(start)).toContain('Önce &#x27;Sigortayı değiştir&#x27; tamamlanmalı.');
    const s = reduce(start, { type: 'start_mission', missionId: 'life', variant: 'life_fast' });
    expect(s.notice).toEqual({
      kind: 'error',
      text: "Reddedildi: Önce 'Sigortayı değiştir' tamamlanmalı. Kaynak harcanmadı.",
    });
    expect({ ...s.sim, log: [] }).toEqual(start.sim);
    expect(s.sim.log.at(-1)).toMatchObject({ kind: 'rejected', code: 'DEPENDENCY_MISSING' });
    expect(s.active).toBeNull();
  });
});

describe('mission flow', () => {
  it('a mission runs its steps in a row; the mini game comes first, the engine result after', () => {
    let s = reduce(initUiState(data), { type: 'start_mission', missionId: 'power' });
    expect(s.banner?.title).toBe('GÖREV 1');
    expect(s.game?.gameId).toBe('cables');
    expect(s.sim.elapsedMin).toBe(0); // nothing spent while playing
    expect(render(s)).toContain('Robotun size ihtiyacı var');

    s = reduce(s, { type: 'game_done', won: true, score: 150 });
    expect(s.bonus).toBe(150);
    expect(s.running?.command.action_id).toBe('scan');
    expect(reduce(s, { type: 'start_mission', missionId: 'attitude' })).toBe(s); // busy: ignored

    s = reduce(s, { type: 'finish_run' }); // scan committed, power_fix starts by itself
    expect(s.sim.completed).toEqual(['scan']);
    expect(s.running?.command.action_id).toBe('power_fix');
    s = reduce(s, { type: 'finish_run' });
    expect(s.sim.modules.power.status).toBe('nominal');
    expect(s.banner?.title).toBe('⚡ GÜÇ ÇEVRİMİÇİ');
    expect(s.active).toBeNull();
  });

  it('reset returns to the start in one click and keeps the games switch', () => {
    let s = reduce(initUiState(data), { type: 'toggle_games' });
    s = play(s, { type: 'start_mission', missionId: 'power' });
    s = reduce(s, { type: 'reset' });
    expect(s.sim).toEqual(initUiState(data).sim);
    expect(s.gamesOn).toBe(false);
    expect(s.bonus).toBe(0);
  });
});
