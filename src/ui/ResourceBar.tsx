interface Props {
  label: string;
  value: number;
  max: number;
  /** Minimum reserve; drawn as a line, and the bar turns to a warning below it. */
  reserve?: number;
  reserveLabel?: string;
}

/** Horizontal bar with value text, optional reserve line. Warning = colour + icon + text. */
export function ResourceBar({ label, value, max, reserve, reserveLabel }: Props) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const low = reserve !== undefined && value < reserve;
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="font-medium text-slate-200">{label}</span>
        <span className={`font-mono ${low ? 'text-red-200' : 'text-slate-100'}`}>
          {low && <span aria-hidden="true">⚠ </span>}
          {value} / {max}
          {low && <span className="ml-1 text-xs">rezerv altında</span>}
        </span>
      </div>
      <div className="relative mt-1 h-3 rounded bg-slate-800 ring-1 ring-slate-600" aria-hidden="true">
        <div className={`bar-fill h-full rounded ${low ? 'bg-red-500' : 'bg-sky-400'}`} style={{ width: `${pct}%` }} />
        {reserve !== undefined && (
          <div
            className="absolute -top-1 -bottom-1 w-0.5 bg-amber-300"
            style={{ left: `${(reserve / max) * 100}%` }}
            title={reserveLabel}
          />
        )}
      </div>
      {reserve !== undefined && (
        <p className="mt-0.5 text-xs text-slate-400">
          <span className="text-amber-300" aria-hidden="true">┃</span> {reserveLabel ?? `asgari ${reserve}`}
        </p>
      )}
    </div>
  );
}
