import { useEffect, useState } from 'react';
import type { StationData } from './engine/types';
import { MissionScreen } from './ui/MissionScreen';

type Load = { kind: 'loading' } | { kind: 'error'; message: string } | { kind: 'ready'; data: StationData };

export default function App() {
  const [load, setLoad] = useState<Load>({ kind: 'loading' });

  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}space_station.json`)
      .then((r) => {
        if (!r.ok) throw new Error('Veri seti yüklenemedi');
        return r.json() as Promise<StationData>;
      })
      .then((data) => setLoad({ kind: 'ready', data }))
      .catch((e: unknown) =>
        setLoad({ kind: 'error', message: e instanceof Error ? e.message : 'Veri seti yüklenemedi' }),
      );
  }, []);

  if (load.kind === 'ready') return <MissionScreen data={load.data} />;

  return (
    <main className="min-h-screen bg-[#0b1226] p-8 text-slate-100">
      <h1 className="text-3xl font-bold tracking-tight">Aurora-26 Görev Kontrol</h1>
      <p className="mt-4 text-lg text-sky-200" aria-live="polite">
        {load.kind === 'loading' && 'Veri seti yükleniyor…'}
        {load.kind === 'error' && <span role="alert">⚠ {load.message}</span>}
      </p>
    </main>
  );
}
