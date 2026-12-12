interface Props {
  label: string;
  value: number;
  max: number;
  /** Departure reserve: a red tick on the dial; below it the gauge warns with icon + text. */
  reserve: number;
}

const CX = 60;
const CY = 62;
const R = 46;
const SPAN = 240; // degrees, from -120 to +120 (0 = up)

const angleOf = (v: number, max: number) => -SPAN / 2 + (SPAN * Math.max(0, Math.min(v, max))) / max;
const pt = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return [CX + r * Math.sin(a), CY - r * Math.cos(a)] as const;
};
function arc(from: number, to: number, r: number): string {
  const [x1, y1] = pt(from, r);
  const [x2, y2] = pt(to, r);
  return `M ${x1} ${y1} A ${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2} ${y2}`;
}

/** Analogue dial with a needle that swings to the new value. */
export function Gauge({ label, value, max, reserve }: Props) {
  const low = value < reserve;
  const a = angleOf(value, max);
  const ra = angleOf(reserve, max);
  const ticks = Array.from({ length: 11 }, (_, i) => -SPAN / 2 + (SPAN * i) / 10);
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 120 84" className="w-full max-w-[150px]" aria-hidden="true">
        <circle cx={CX} cy={CY} r={R + 10} className="fill-slate-950 stroke-slate-700" strokeWidth="2" />
        <path d={arc(-SPAN / 2, SPAN / 2, R)} className="fill-none stroke-slate-700" strokeWidth="6" strokeLinecap="round" />
        <path d={arc(-SPAN / 2, ra, R)} className="fill-none stroke-red-500/70" strokeWidth="6" />
        <path
          d={arc(-SPAN / 2, Math.max(a, -SPAN / 2 + 0.5), R)}
          className={`gauge-arc fill-none ${low ? 'stroke-red-400' : 'stroke-cyan-300'}`}
          strokeWidth="6"
          strokeLinecap="round"
        />
        {ticks.map((t) => {
          const [x1, y1] = pt(t, R - 7);
          const [x2, y2] = pt(t, R - 12);
          return <line key={t} x1={x1} y1={y1} x2={x2} y2={y2} className="stroke-slate-500" strokeWidth="1.2" />;
        })}
        {(() => {
          const [x1, y1] = pt(ra, R + 5);
          const [x2, y2] = pt(ra, R - 12);
          return <line x1={x1} y1={y1} x2={x2} y2={y2} className="stroke-amber-300" strokeWidth="2.2" />;
        })()}
        <g className="gauge-needle" style={{ transform: `rotate(${a}deg)`, transformOrigin: `${CX}px ${CY}px` }}>
          <line x1={CX} y1={CY + 6} x2={CX} y2={CY - R + 10} className={low ? 'stroke-red-300' : 'stroke-amber-200'} strokeWidth="2.5" strokeLinecap="round" />
        </g>
        <circle cx={CX} cy={CY} r="4.5" className="fill-amber-200" />
        <text x={CX} y={CY + 19} textAnchor="middle" className="fill-slate-100 font-mono text-[11px] font-bold">
          {value}
        </text>
      </svg>
      <p className="-mt-1 text-sm font-semibold text-slate-100">{label}</p>
      <p className={`font-mono text-xs ${low ? 'text-red-200' : 'text-slate-300'}`}>
        {low && <span aria-hidden="true">⚠ </span>}
        {value} / {max}
        {low && <span className="ml-1 font-sans font-semibold">rezerv altında</span>}
      </p>
      <p className="text-[11px] text-slate-400">
        <span className="text-amber-300" aria-hidden="true">┃</span> ayrılış için asgari {reserve}
      </p>
    </div>
  );
}
