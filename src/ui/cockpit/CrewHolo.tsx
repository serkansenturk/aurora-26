import type { StationData } from '../../engine/types';
import { crewName, crewNo } from '../crew';

/** Right glass: who we are bringing home. */
export function CrewHolo({ data }: { data: StationData }) {
  return (
    <section aria-label="Mürettebat" className="holo holo-right absolute px-4 py-3" style={{ left: 1074, top: 196, width: 300 }}>
      <p className="holo-label mb-2">Mürettebat · eve dönüyor</p>
      <ul className="space-y-2">
        {data.crew.map((c) => (
          <li key={c.id} className="flex items-center gap-3">
            <span className="crew-badge" aria-hidden="true">
              {crewNo(data, c.id)}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-cyan-50">{crewName(data, c.id)}</span>
              <span className="block text-[11px] text-cyan-200/90">
                <span className="text-emerald-200">✓ güvende</span>
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
