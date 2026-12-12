import type { StationData } from '../../engine/types';
import type { UiState } from '../missionReducer';
import { Gauge } from './Gauge';

/** Left glass: the two resources that matter, energy and oxygen, with their departure reserves. */
export function HoloResources({ ui, data }: { ui: UiState; data: StationData }) {
  const { sim } = ui;
  const res = data.resources;
  const rate = sim.modules.life.status === 'nominal' ? res.oxygen_rate_restored_per_min : res.oxygen_rate_faulted_per_min;
  return (
    <section aria-label="Kaynaklar" className="holo holo-left absolute px-4 py-3" style={{ left: 66, top: 196, width: 300 }}>
      <p className="holo-label">Kaynaklar</p>
      <div className="grid grid-cols-2 gap-1">
        <Gauge label="Enerji" value={sim.energy} max={res.energy_units} reserve={res.minimum_energy_at_departure} />
        <Gauge label="Oksijen (O₂)" value={sim.oxygen} max={res.oxygen_units} reserve={res.minimum_oxygen_at_departure} />
      </div>
      <p className={`mt-1 text-center text-xs ${rate > 1 ? 'font-semibold text-amber-200' : 'text-cyan-100'}`}>
        <span aria-hidden="true">{rate > 1 ? '⚠ ' : '✓ '}</span>
        O₂ tüketimi: dakikada {rate}
        {rate > 1 ? ' (filtre arızalı)' : ''}
      </p>
    </section>
  );
}
