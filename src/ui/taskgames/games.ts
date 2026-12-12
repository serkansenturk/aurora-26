// Which repair tasks open a mini game, and the pure logic of each game.
// Rule 5 (CLAUDE.md): a game never changes simulation state. The engine result of the
// command is fixed before the game opens; winning only adds a separate bonus score.
import type { ActionId } from '../../engine/types';

export type GameId = 'cables' | 'valves' | 'stars';

export const GAME_FOR: Partial<Record<ActionId, GameId>> = {
  scan: 'cables',
  life_fast: 'valves',
  life_eco: 'valves',
  calibrate: 'stars',
};

export const GAME_INFO: Record<GameId, { title: string; how: string; meter: [string, number, number, string] }> = {
  cables: {
    title: 'Kablo birleştirme',
    how: 'Bir kablo ucu seçin, sonra aynı renk ve simgeli terminale bağlayın. 4 kablonun hepsini bağlayın.',
    meter: ['Hat voltajı', 19, 28, 'V'],
  },
  valves: {
    title: 'Basınç vanası',
    how: 'İbre yeşil bölgeye girince “Vanayı aç” düğmesine (veya Boşluk tuşuna) basın. Üç CO₂ filtresini değiştirin.',
    meter: ['CO₂ indeksi', 8, 3, ''],
  },
  stars: {
    title: 'Takımyıldızı birleştirme',
    how: 'Yıldızları numara sırasıyla seçin, sonunda ilk yıldıza dönün. Çam takımyıldızı tamamlanınca yönelim kilitlenir.',
    meter: ['Yönelim hatası', 12, 1, '°'],
  },
};

export const TIME_LIMIT_S = 30;

/** Score for a win: faster and cleaner is better. Losing or skipping scores 0. */
export const winScore = (secondsLeft: number, mistakes: number): number =>
  Math.max(10, 100 + Math.round(secondsLeft) * 5 - mistakes * 10);

// ---------------------------------------------------------------------------
// Cables: match each wire to the terminal with the same colour + symbol.
// ---------------------------------------------------------------------------

export interface Wire {
  id: 'r' | 'y' | 'b' | 'g';
  label: string;
  symbol: string;
  color: string;
}

export const WIRES: Wire[] = [
  { id: 'r', label: 'Kırmızı', symbol: '▲', color: '#f87171' },
  { id: 'y', label: 'Sarı', symbol: '●', color: '#facc15' },
  { id: 'b', label: 'Mavi', symbol: '■', color: '#60a5fa' },
  { id: 'g', label: 'Yeşil', symbol: '◆', color: '#4ade80' },
];
/** Terminal order on the right side (fixed, so the game is deterministic). */
export const SOCKETS: Wire['id'][] = ['b', 'r', 'g', 'y'];

export const cablesSolved = (connected: ReadonlySet<Wire['id']>): boolean => WIRES.every((w) => connected.has(w.id));

// ---------------------------------------------------------------------------
// Valves: a pressure needle sweeps back and forth; open the valve while it is in the green zone.
// One success per CO₂ filter, three filters in all.
// ---------------------------------------------------------------------------

export interface Zone {
  from: number;
  to: number;
}

/** Green zone (0–100 on the dial) for each of the three filters. */
export const VALVE_ZONES: Zone[] = [
  { from: 40, to: 62 },
  { from: 66, to: 86 },
  { from: 16, to: 36 },
];

/** One full sweep 0 → 100 → 0, in ms. Slower with reduced motion. */
export const valvePeriodMs = (reducedMotion: boolean): number => (reducedMotion ? 4200 : 2400);

/** Needle position (0–100) at time `ms`: a triangle wave starting at 0. */
export function needleAt(ms: number, periodMs: number): number {
  const p = (((ms % periodMs) + periodMs) % periodMs) / periodMs;
  return p < 0.5 ? p * 200 : (1 - p) * 200;
}

export const inZone = (value: number, zone: Zone): boolean => value >= zone.from && value <= zone.to;

// ---------------------------------------------------------------------------
// Stars: click the stars of the "Çam" (pine tree) constellation in order, then close the loop.
// ---------------------------------------------------------------------------

export interface Star {
  id: number;
  x: number;
  y: number;
}

/** Stage coordinates 0–100. Numbered in the order they must be visited. */
export const STARS: Star[] = [
  { id: 1, x: 50, y: 8 },
  { id: 2, x: 30, y: 44 },
  { id: 3, x: 42, y: 38 },
  { id: 4, x: 22, y: 74 },
  { id: 5, x: 44, y: 74 },
  { id: 6, x: 56, y: 74 },
  { id: 7, x: 78, y: 74 },
  { id: 8, x: 58, y: 38 },
  { id: 9, x: 70, y: 44 },
];
/** Visit order; the last step returns to star 1 to close the tree. */
export const STAR_ORDER: number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 1];
/** Next expected star for a progress count, or null when complete. */
export const nextStar = (progress: number): number | null => STAR_ORDER[progress] ?? null;
