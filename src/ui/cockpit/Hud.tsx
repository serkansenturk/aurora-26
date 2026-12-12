import { canLaunch, simClock } from '../../engine/engine';
import type { StationData } from '../../engine/types';
import { formatClock } from '../labels';
import type { Notice, UiState } from '../missionReducer';
import { guidanceText } from '../RepairFlow';

const NOTICE: Record<NonNullable<Notice>['kind'], { icon: string; tone: string }> = {
  ok: { icon: '✔', tone: 'border-emerald-300 text-emerald-100' },
  error: { icon: '✖', tone: 'border-red-400 text-red-100' },
  info: { icon: 'ℹ', tone: 'border-cyan-300 text-cyan-50' },
};

/** Heads-up display on the windscreen: clock, guidance, live messages, departure checklist. */
export function Hud({ ui, data }: { ui: UiState; data: StationData }) {
  const { sim, notice } = ui;
  const remaining = data.mission.departure_deadline_min - sim.elapsedMin;
  const readiness = canLaunch(sim, data);

  return (
    <div className="grid h-full grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_minmax(0,1fr)] gap-4 p-4">
      <div className="hud-box self-start">
        <p className="hud-label">Simülasyon saati</p>
        <p className="hud-glow font-mono text-xl">
          <time dateTime={simClock(sim, data)}>{formatClock(simClock(sim, data))}</time>
        </p>
        <p className="mt-1 text-sm text-slate-200">
          Kalan: <span className="font-mono text-cyan-100">{remaining} dk</span>{' '}
          <span className="text-slate-400">({sim.elapsedMin} / {data.mission.departure_deadline_min})</span>
        </p>
        <p className="mt-1 text-xs text-slate-300">Hedef: Noel sabahı 06.00 UTC'de Dünya</p>
      </div>

      <div className="flex flex-col items-center justify-end gap-2 pb-2 text-center">
        {sim.departed && sim.arrivalTime ? (
          <div className="hud-box border-emerald-300" role="status">
            <p className="text-xl font-bold text-emerald-100">
              <span aria-hidden="true" className="rocket-fly inline-block">🚀 </span>Kapsül ayrıldı
            </p>
            <p className="text-emerald-50">
              Dünya'ya varış: <time className="font-mono" dateTime={sim.arrivalTime}>{formatClock(sim.arrivalTime)}</time>
            </p>
            <p className="text-sm text-emerald-100">4 astronot Noel sabahı evde. Görev tamamlandı.</p>
          </div>
        ) : (
          <p className="hud-box hud-glow text-sm font-semibold">
            <span aria-hidden="true">◈ </span>
            {guidanceText(ui, data)}
          </p>
        )}
        <div aria-live="polite" aria-atomic="true" className="min-h-10 w-full max-w-xl">
          {notice && (
            <p key={notice.text} className={`notice hud-box border-l-4 text-left text-sm ${NOTICE[notice.kind].tone}`}>
              <span aria-hidden="true">{NOTICE[notice.kind].icon} </span>
              {notice.text}
            </p>
          )}
        </div>
      </div>

      <section aria-labelledby="launch-h" className="hud-box self-start">
        <h2 id="launch-h" className="hud-label mb-1">Ayrılış kontrol listesi</h2>
        <ul className="space-y-0.5">
          {readiness.checks.map((c) => (
            <li key={`${c.id}-${c.ok}`} className={`flex gap-2 text-xs ${c.ok ? 'check-ok' : ''}`}>
              <span className={`led mt-0.5 ${c.ok ? 'led-green' : 'led-red'}`} aria-hidden="true" />
              <span className="min-w-0">
                <span className={c.ok ? 'text-slate-100' : 'font-semibold text-red-100'}>
                  <span aria-hidden="true">{c.ok ? '✓ ' : '✗ '}</span>
                  {c.label}
                  <span className="sr-only">{c.ok ? ': sağlandı' : ': sağlanmadı'}</span>
                </span>
                <span className={c.ok ? 'sr-only' : 'block text-[11px] text-red-200'}>{c.detail}</span>
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
