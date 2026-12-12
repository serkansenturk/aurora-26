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

/** Rich animated analogue dial with glowing swept arc, rotating inner ring, and live needle. */
export function Gauge({ label, value, max, reserve }: Props) {
  const low = value < reserve;
  const a = angleOf(value, max);
  const ra = angleOf(reserve, max);
  const ticks = Array.from({ length: 11 }, (_, i) => -SPAN / 2 + (SPAN * i) / 10);
  const activeArc = arc(-SPAN / 2, Math.max(a, -SPAN / 2 + 0.5), R);

  return (
    <div className={`gauge-wrap flex flex-col items-center ${low ? 'is-low' : ''}`}>
      <svg viewBox="0 4 120 80" className="w-full max-w-[122px]" aria-hidden="true">
        {/* Subtle pulsing warning aura when below reserve */}
        {low && <circle cx={CX} cy={CY} r={R + 11} className="gauge-low-halo fill-none stroke-red-400" strokeWidth="2.5" />}

        {/* Dial body & rotating inner telemetry ring */}
        <circle cx={CX} cy={CY} r={R + 9} className="fill-slate-950/90 stroke-cyan-300/35" strokeWidth="1.8" />
        <circle cx={CX} cy={CY} r={R - 14} className="gauge-inner-ring fill-none stroke-cyan-300/25" strokeWidth="1.2" strokeDasharray="4 6" />

        {/* Track + red reserve zone */}
        <path d={arc(-SPAN / 2, SPAN / 2, R)} className="fill-none stroke-slate-700/80" strokeWidth="6.5" strokeLinecap="round" />
        <path d={arc(-SPAN / 2, ra, R)} className="fill-none stroke-red-500/75" strokeWidth="6.5" />

        {/* Glowing active value arc + animated flowing pulse */}
        <path
          d={activeArc}
          className={`gauge-arc-glow fill-none ${low ? 'stroke-red-400' : 'stroke-cyan-300'}`}
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        <path
          d={activeArc}
          className="gauge-arc-flow fill-none stroke-white/80"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Dial ticks */}
        {ticks.map((t, i) => {
          const [x1, y1] = pt(t, R - 7);
          const [x2, y2] = pt(t, R - (i % 5 === 0 ? 14 : 11));
          return <line key={t} x1={x1} y1={y1} x2={x2} y2={y2} className="stroke-slate-400" strokeWidth={i % 5 === 0 ? '1.6' : '1.1'} />;
        })}

        {/* Pulsing amber reserve threshold marker */}
        {(() => {
          const [x1, y1] = pt(ra, R + 5);
          const [x2, y2] = pt(ra, R - 13);
          return <line x1={x1} y1={y1} x2={x2} y2={y2} className="gauge-reserve-tick stroke-amber-300" strokeWidth="2.4" strokeLinecap="round" />;
        })()}

        {/* Smooth swinging needle + subtle live micro-breathing */}
        <g className="gauge-needle" style={{ transform: `rotate(${a}deg)`, transformOrigin: `${CX}px ${CY}px` }}>
          <g className="gauge-needle-live" style={{ transformOrigin: `${CX}px ${CY}px` }}>
            <line
              x1={CX}
              y1={CY + 7}
              x2={CX}
              y2={CY - R + 9}
              className={low ? 'stroke-red-300' : 'stroke-amber-200'}
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          </g>
        </g>

        {/* Center illuminated hub */}
        <circle cx={CX} cy={CY} r="5.5" className="fill-slate-900 stroke-cyan-300/70" strokeWidth="1.5" />
        <circle cx={CX} cy={CY} r="2.6" className={low ? 'fill-red-300' : 'fill-amber-200'} />
      </svg>
      <p className="text-sm font-semibold text-slate-100">{label}</p>
      <p className={`font-mono text-xs ${low ? 'text-red-200' : 'text-cyan-100'}`}>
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
