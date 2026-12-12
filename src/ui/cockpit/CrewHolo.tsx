import type { StationData } from '../../engine/types';
import { crewName, crewNo } from '../crew';
import { AstronautPortrait } from '../story/AstronautPortrait';

/** Right glass: who we are bringing home. */
export function CrewHolo({ data }: { data: StationData }) {
  return (
    <section aria-label="Mürettebat" className="holo holo-right absolute px-4 py-3" style={{ left: 1074, top: 196, width: 300 }}>
      <p className="holo-label mb-2">Mürettebat</p>
      <ul className="space-y-1.5">
        {data.crew.map((c) => (
          <li key={c.id} className="flex items-center gap-3">
            <AstronautPortrait index={crewNo(data, c.id) - 1} speaking={false} size="xs" />
            <span className="min-w-0 truncate text-sm font-semibold text-cyan-50">{crewName(data, c.id)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
