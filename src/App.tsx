import { useEffect, useState } from 'react';
import type { StationData } from './engine/types';

type Load = { kind: 'loading' } | { kind: 'error'; message: string } | { kind: 'ready'; data: StationData };

// Sim clock = meta.as_of + elapsed_min. Never the real clock.
// WP2 replaces this with simClock() from src/engine.
function formatSimClock(asOf: string, elapsedMin: number): string {
  const t = new Date(Date.parse(asOf) + elapsedMin * 60_000);
  return new Intl.DateTimeFormat('tr-TR', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(t) + ' UTC';
}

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

  return (
    <main className="min-h-screen p-8">
      <h1 className="text-3xl font-bold tracking-tight">Aurora-26 Görev Kontrol</h1>
      <p className="mt-4 text-lg text-sky-200" aria-live="polite">
        {load.kind === 'loading' && 'Veri seti yükleniyor…'}
        {load.kind === 'error' && <span role="alert">⚠ {load.message}</span>}
        {load.kind === 'ready' && (
          <>
            Simülasyon saati:{' '}
            <time dateTime={load.data.meta.as_of} className="font-mono">
              {formatSimClock(load.data.meta.as_of, load.data.mission.elapsed_min)}
            </time>
          </>
        )}
      </p>
    </main>
  );
}
