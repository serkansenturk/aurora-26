import { useState, type Dispatch } from 'react';
import type { StationData } from '../../engine/types';
import { AlertList } from '../AlertList';
import type { UiAction, UiState } from '../missionReducer';
import { RepairFlow } from '../RepairFlow';
import { StationMap } from '../StationMap';

const TABS = [
  { id: 'flow', label: 'Akış' },
  { id: 'station', label: 'İstasyon' },
  { id: 'alerts', label: 'Uyarılar' },
] as const;
type TabId = (typeof TABS)[number]['id'];

/** Centre CRT screen with hardware tab keys. While a command runs it shows the station (robot at work). */
export function MainScreen({ ui, data, dispatch }: { ui: UiState; data: StationData; dispatch: Dispatch<UiAction> }) {
  const [tab, setTab] = useState<TabId>('flow');
  const shown: TabId = ui.running ? 'station' : tab;
  const critical = data.event_logs.filter((l) => l.severity === 'critical' && ui.sim.modules[l.module_id].status !== 'nominal').length;

  return (
    <section aria-label="Ana ekran" className="flex min-w-0 flex-col gap-2">
      <div className="crt">
        <div className="crt-inner">
          {TABS.map((t) => (
            <div key={t.id} id={`screen-${t.id}`} role="tabpanel" aria-labelledby={`tab-${t.id}`} hidden={shown !== t.id}>
              {t.id === 'flow' && <RepairFlow ui={ui} data={data} dispatch={dispatch} />}
              {t.id === 'station' && <StationMap ui={ui} data={data} />}
              {t.id === 'alerts' && <AlertList sim={ui.sim} data={data} />}
            </div>
          ))}
        </div>
      </div>
      <div role="tablist" aria-label="Ekran" className="flex justify-center gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            id={`tab-${t.id}`}
            type="button"
            role="tab"
            aria-selected={shown === t.id}
            aria-controls={`screen-${t.id}`}
            onClick={() => setTab(t.id)}
            className={`hw-key min-w-24 ${shown === t.id ? 'hw-key-on' : ''}`}
          >
            <span className={`led ${shown === t.id ? 'led-cyan' : 'led-off'}`} aria-hidden="true" />
            {t.label}
            {t.id === 'alerts' && critical > 0 && (
              <span className="ml-1 rounded bg-red-500 px-1 text-[10px] font-bold text-white">{critical} kritik</span>
            )}
          </button>
        ))}
      </div>
    </section>
  );
}
