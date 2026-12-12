// Turkish labels and status presentation. Status is always colour + icon + text (never colour alone).
import type { ModuleStatus, Severity, Skill, StationModule } from '../engine/types';

export const SKILL_TR: Record<Skill, string> = {
  electrical: 'Elektrik',
  mechanical: 'Mekanik',
  diagnostic: 'Tanılama',
  calibration: 'Kalibrasyon',
};

export interface StatusMeta {
  text: string;
  icon: string;
  /** Tailwind classes for badge text, border and background. */
  tone: string;
}

export const MODULE_STATUS: Record<ModuleStatus, StatusMeta> = {
  critical: { text: 'Kritik', icon: '✖', tone: 'text-red-200 border-red-400 bg-red-950/70' },
  degraded: { text: 'Zayıf', icon: '▲', tone: 'text-amber-200 border-amber-400 bg-amber-950/70' },
  blocked: { text: 'Kilitli', icon: '■', tone: 'text-orange-200 border-orange-400 bg-orange-950/70' },
  nominal: { text: 'Nominal', icon: '✔', tone: 'text-emerald-200 border-emerald-400 bg-emerald-950/70' },
};

export const SEVERITY: Record<Severity, StatusMeta & { rank: number }> = {
  critical: { text: 'Kritik', icon: '✖', tone: 'text-red-200 border-red-400 bg-red-950/70', rank: 0 },
  warning: { text: 'Uyarı', icon: '▲', tone: 'text-amber-200 border-amber-400 bg-amber-950/70', rank: 1 },
  info: { text: 'Bilgi', icon: 'ℹ', tone: 'text-sky-200 border-sky-400 bg-sky-950/70', rank: 2 },
};

/** Sensor value with its unit, e.g. "19 V", "%45", "12°", "Hazır değil". */
export function formatReading(value: number, unit: StationModule['unit']): string {
  switch (unit) {
    case 'V':
      return `${value} V`;
    case 'percent':
      return `%${value}`;
    case 'deg':
      return `${value}°`;
    case 'C':
      return `${value} °C`;
    case 'boolean_01':
      return value === 1 ? 'Hazır' : 'Hazır değil';
    case 'index':
      return `${value}`;
  }
}

const CLOCK = new Intl.DateTimeFormat('tr-TR', {
  timeZone: 'UTC',
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
});

/** "25 Aralık 03:10 UTC" from an ISO sim timestamp. */
export const formatClock = (iso: string): string => `${CLOCK.format(Date.parse(iso))} UTC`;
