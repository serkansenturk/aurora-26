import { useReducer } from 'react';
import type { StationData } from '../engine/types';
import { AlertList } from './AlertList';
import { CommandPanel } from './CommandPanel';
import { LaunchPanel } from './LaunchPanel';
import { ModuleMap } from './ModuleMap';
import { StatusBar } from './StatusBar';
import { initUiState, missionReducer, type UiState } from './missionReducer';
import './ui.css';

/** Pure layout for a given UI state (also used by tests via server rendering). */
export function MissionView({ ui, data, dispatch }: { ui: UiState; data: StationData; dispatch: (a: Parameters<typeof missionReducer>[1]) => void }) {
  return (
    <div className="starfield min-h-screen text-slate-100">
      <main className="mx-auto flex max-w-[1500px] flex-col gap-4 p-4">
        <header className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-2xl font-bold tracking-tight text-sky-50">
            <span aria-hidden="true">❄ </span>Aurora-26 Görev Kontrol
          </h1>
          <p className="text-sm text-slate-300">
            Görev: 4 astronotu Noel sabahı 06.00 UTC'ye kadar Dünya'ya ulaştır.
          </p>
        </header>
        <StatusBar sim={ui.sim} data={data} />
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-4">
            <ModuleMap sim={ui.sim} data={data} />
            <AlertList sim={ui.sim} data={data} />
          </div>
          <CommandPanel ui={ui} data={data} dispatch={dispatch} />
          <LaunchPanel sim={ui.sim} data={data} dispatch={dispatch} />
        </div>
      </main>
    </div>
  );
}

export function MissionScreen({ data }: { data: StationData }) {
  const [ui, dispatch] = useReducer(
    (s: UiState, a: Parameters<typeof missionReducer>[1]) => missionReducer(s, a, data),
    data,
    initUiState,
  );
  return <MissionView ui={ui} data={data} dispatch={dispatch} />;
}
