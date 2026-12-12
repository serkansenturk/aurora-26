// WP3 gate: demo scenarios played through the exact actions the buttons dispatch,
// with the real screen server-rendered at each checkpoint.
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import raw from '../../public/space_station.json';
import type { ActionId, BotId, StationData } from '../engine/types';
import { MissionView } from './MissionScreen';
import { initUiState, missionReducer, type UiAction, type UiState } from './missionReducer';

const data = raw as StationData;
const reduce = (s: UiState, a: UiAction) => missionReducer(s, a, data);

/** Click task → click robot → click "Çalıştır", then the animation ends (finish_run). */
function click(s: UiState, actionId: ActionId, botId: BotId): UiState {
  s = reduce(s, { type: 'select_action', actionId });
  s = reduce(s, { type: 'select_bot', botId });
  s = reduce(s, { type: 'run' });
  return reduce(s, { type: 'finish_run' });
}

const render = (ui: UiState) => renderToStaticMarkup(createElement(MissionView, { ui, data, dispatch: () => {} }));
const launchDisabled = (html: string) => /<button[^>]*class="btn-launch"[^>]*disabled/.test(html);

const DEMO1: Array<[ActionId, BotId]> = [
  ['scan', 'scout'],
  ['power_fix', 'spark'],
  ['life_fast', 'patch'],
  ['attitude_fix', 'spark'],
  ['calibrate', 'scout'],
  ['dock_fix', 'patch'],
  ['verify', 'scout'],
];

describe('initial screen', () => {
  it('opens straight on the mission screen with all panels', () => {
    const html = render(initUiState(data));
    expect(html).toContain('Aurora-26 Görev Kontrol');
    expect(html).toContain('24 Aralık 22:00 UTC');
    expect(html).toContain('360 dk');
    for (const m of data.modules) expect(html).toContain(m.name);
    expect(html).toContain('Kritik'); // status text, not colour only
    expect(html).toContain('ayrılış için asgari 60'); // oxygen reserve line
    expect(html).toContain('aria-live="polite"');
    expect(launchDisabled(html)).toBe(true);
  });

  it('lists critical alerts first', () => {
    const html = render(initUiState(data));
    const firstWarning = html.indexOf('CO₂ göstergesi');
    expect(html.indexOf('Güç hattı voltajı düşüyor')).toBeLessThan(firstWarning);
    expect(html.indexOf('Yönelim kontrol kartı')).toBeLessThan(firstWarning);
  });
});

describe('demo 1: successful plan, clicked end to end', () => {
  it('wins: 190 min, energy 70, O₂ 190, arrival 03:10 UTC', () => {
    let s = initUiState(data);
    for (const [a, b] of DEMO1) {
      s = click(s, a, b);
      expect(s.notice?.kind).toBe('ok');
    }
    expect(s.sim.elapsedMin).toBe(190);
    expect(s.sim.energy).toBe(70);
    expect(s.sim.oxygen).toBe(190);

    const ready = render(s);
    expect(launchDisabled(ready)).toBe(false);
    expect(ready).not.toContain(': sağlanmadı');

    s = reduce(s, { type: 'launch' });
    expect(s.sim.departed).toBe(true);
    expect(s.sim.arrivalTime).toBe('2026-12-25T03:10:00Z');
    const won = render(s);
    expect(won).toContain('Kapsül ayrıldı');
    expect(won).toContain('25 Aralık 03:10 UTC');
    expect(launchDisabled(won)).toBe(true);
  });
});

describe('demo 2: life_eco last → launch blocked on oxygen', () => {
  it('shows the oxygen check failing and keeps Ayrılış disabled', () => {
    let s = initUiState(data);
    const plan: Array<[ActionId, BotId]> = [
      ['scan', 'scout'],
      ['power_fix', 'spark'],
      ['attitude_fix', 'spark'],
      ['calibrate', 'scout'],
      ['dock_fix', 'patch'],
      ['life_eco', 'patch'],
      ['verify', 'scout'],
    ];
    for (const [a, b] of plan) s = click(s, a, b);
    expect(s.sim.oxygen).toBe(45);
    const html = render(s);
    expect(launchDisabled(html)).toBe(true);
    expect(html).toContain('Oksijen 45 / asgari 60.');
    expect(html).toContain('rezerv altında');
    // Even a forced launch dispatch is refused with the reason.
    s = reduce(s, { type: 'launch' });
    expect(s.sim.departed).toBe(false);
    expect(s.notice?.text).toContain('Oksijen 45 / asgari 60.');
  });
});

describe('demo 3: invalid command', () => {
  it('PATCH → power_fix is refused with a Turkish reason and costs nothing', () => {
    const start = initUiState(data);
    let s = reduce(start, { type: 'select_action', actionId: 'power_fix' });
    s = reduce(s, { type: 'select_bot', botId: 'patch' });
    expect(render(s)).toContain('Bu komut reddedilecek: PATCH elektrik yeteneğine sahip değil.');
    s = reduce(s, { type: 'run' });
    expect(s.notice).toEqual({
      kind: 'error',
      text: "Reddedildi: PATCH elektrik yeteneğine sahip değil. SPARK'ı seçin. Kaynak harcanmadı.",
    });
    expect({ ...s.sim, log: [] }).toEqual(start.sim);
    expect(s.sim.log.at(-1)).toMatchObject({ kind: 'rejected', code: 'WRONG_SKILL' });
    expect(render(s)).toContain('SPARK&#x27;ı seçin');
  });
});

describe('reset', () => {
  it('returns to the initial state in one click', () => {
    let s = initUiState(data);
    for (const [a, b] of DEMO1) s = click(s, a, b);
    s = reduce(s, { type: 'launch' });
    s = reduce(s, { type: 'reset' });
    expect(s.sim).toEqual(initUiState(data).sim);
    expect(s.selectedAction).toBeNull();
    expect(render(s)).toContain('24 Aralık 22:00 UTC');
  });

  it('D2: shows "Onarım sürüyor" after scan, before power is nominal', () => {
    const s = click(initUiState(data), 'scan', 'scout');
    expect(render(s)).toContain('Onarım sürüyor');
  });
});

describe('visual guidance', () => {
  const nodeState = (html: string, id: string) =>
    new RegExp(`data-state="([a-z-]+)"[^>]*aria-label="${data.repair_actions.find((a) => a.id === id)!.name}:`).exec(html)?.[1];

  it('repair flow shows what is done, what can run now and what waits', () => {
    let html = render(initUiState(data));
    expect(nodeState(html, 'scan')).toBe('available');
    expect(nodeState(html, 'power_fix')).toBe('locked');
    expect(html).toContain('Sıradaki: Güç hattını tara');

    let s = click(click(initUiState(data), 'scan', 'scout'), 'power_fix', 'spark');
    s = click(s, 'life_fast', 'patch');
    html = render(s);
    expect(nodeState(html, 'scan')).toBe('done');
    expect(nodeState(html, 'life_fast')).toBe('done');
    expect(nodeState(html, 'life_eco')).toBe('skipped');
    expect(nodeState(html, 'attitude_fix')).toBe('available');
    expect(nodeState(html, 'comms_fix')).toBe('available');
    expect(nodeState(html, 'verify')).toBe('locked');
    expect(html).toContain('isteğe bağlı');
  });

  it('a running command animates first and commits on finish (D6: robot busy in UI only)', () => {
    let s = reduce(initUiState(data), { type: 'select_action', actionId: 'scan' });
    s = reduce(s, { type: 'select_bot', botId: 'scout' });
    s = reduce(s, { type: 'run' });
    expect(s.running?.durationMin).toBe(15);
    expect(s.sim.elapsedMin).toBe(0); // not committed yet
    const html = render(s);
    expect(html).toContain('⚙ meşgul');
    expect(html).toContain('Onarılıyor…');
    expect(nodeState(html, 'scan')).toBe('running');
    // Other input is ignored while running.
    expect(reduce(s, { type: 'select_action', actionId: 'verify' })).toBe(s);
    s = reduce(s, { type: 'finish_run' });
    expect(s.running).toBeNull();
    expect(s.sim.elapsedMin).toBe(15);
    expect(s.sim.bots.scout).toEqual({ battery: 42, status: 'idle' });
  });

  it('flow node click selects the task', () => {
    const s = reduce(initUiState(data), { type: 'select_action', actionId: 'scan' });
    expect(s.selectedAction).toBe('scan');
  });

  it('launch node lights up when all conditions are met', () => {
    let s = initUiState(data);
    for (const [a, b] of DEMO1) s = click(s, a, b);
    expect(render(s)).toContain('data-state="launch-ready"');
    expect(render(reduce(s, { type: 'launch' }))).toContain('data-state="launched"');
  });
});
