import { useState } from 'react';
import type { MiniGameProps } from '../../minigame/contract';
import { GameShell, type ShellApi } from './GameShell';
import { SOCKETS, WIRES, cablesSolved, type Wire } from './games';

const ROW = 58;
const MID = 300; // wire area width in px (not stretched, so wires and dots keep their shape)

/** scan: connect each wire to the terminal with the same colour and symbol. */
export function CableGame(props: MiniGameProps) {
  return <GameShell gameId="cables" {...props}>{(api) => <CableBoard api={api} />}</GameShell>;
}

function CableBoard({ api }: { api: ShellApi }) {
  const [selected, setSelected] = useState<Wire['id'] | null>(null);
  const [connected, setConnected] = useState<Set<Wire['id']>>(new Set());
  const [mistakes, setMistakes] = useState(0);
  const [wrong, setWrong] = useState<Wire['id'] | null>(null);
  const [message, setMessage] = useState('Bir kablo ucu seçin.');

  const pickSocket = (id: Wire['id']) => {
    if (!selected) {
      setMessage('Önce soldan bir kablo ucu seçin.');
      return;
    }
    if (selected !== id) {
      setMistakes((m) => m + 1);
      setWrong(id);
      window.setTimeout(() => setWrong(null), 400);
      setMessage('✖ Yanlış terminal: renk ve simge aynı olmalı.');
      return;
    }
    const next = new Set(connected).add(id);
    setConnected(next);
    setSelected(null);
    api.progress(next.size / WIRES.length);
    const w = WIRES.find((x) => x.id === id);
    setMessage(`✔ ${w?.label} kablo bağlandı (${next.size}/${WIRES.length}).`);
    if (cablesSolved(next)) api.solve(mistakes);
  };

  return (
    <div>
      <div className="mx-auto grid w-fit grid-cols-[9rem_300px_9rem] items-start rounded-lg border border-slate-700 bg-slate-950/70 p-3">
        <div className="flex flex-col">
          {WIRES.map((w) => {
            const done = connected.has(w.id);
            return (
              <button
                key={w.id}
                type="button"
                disabled={done}
                aria-pressed={selected === w.id}
                onClick={() => {
                  setSelected(w.id);
                  setMessage(`${w.label} ${w.symbol} seçildi. Şimdi aynı terminali seçin.`);
                }}
                className={`hw-key my-1 justify-between ${selected === w.id ? 'hw-key-on' : ''}`}
                style={{ height: ROW - 8, marginBlock: 4 }}
              >
                <span>
                  {w.label} {done && '✔'}
                </span>
                <span className="text-lg" style={{ color: w.color }} aria-hidden="true">
                  {w.symbol}
                </span>
              </button>
            );
          })}
        </div>

        <svg className="block" width={MID} height={ROW * 4} viewBox={`0 0 ${MID} ${ROW * 4}`} aria-hidden="true">
          {WIRES.map((w, i) => {
            const j = SOCKETS.indexOf(w.id);
            const y1 = ROW * i + ROW / 2;
            const y2 = ROW * j + ROW / 2;
            const done = connected.has(w.id);
            return (
              <g key={w.id}>
                <circle cx="6" cy={y1} r="5" fill={w.color} />
                <circle cx={MID - 6} cy={ROW * i + ROW / 2} r="5" fill={WIRES.find((x) => x.id === SOCKETS[i])?.color ?? '#fff'} />
                {done && (
                  <>
                    <path
                      className="wire-draw"
                      d={`M 6 ${y1} C ${MID / 2} ${y1}, ${MID / 2} ${y2}, ${MID - 6} ${y2}`}
                      fill="none"
                      stroke={w.color}
                      strokeWidth="6"
                      strokeLinecap="round"
                      pathLength={1}
                    />
                    <path
                      className="wire-energy-pulse"
                      d={`M 6 ${y1} C ${MID / 2} ${y1}, ${MID / 2} ${y2}, ${MID - 6} ${y2}`}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                    />
                  </>
                )}
              </g>
            );
          })}
        </svg>

        <div className="flex flex-col">
          {SOCKETS.map((id) => {
            const w = WIRES.find((x) => x.id === id)!;
            const done = connected.has(id);
            return (
              <button
                key={id}
                type="button"
                disabled={done}
                onClick={() => pickSocket(id)}
                className={`hw-key my-1 justify-between ${wrong === id ? 'shake border-red-400' : ''} ${done ? 'hw-key-on' : ''}`}
                style={{ height: ROW - 8, marginBlock: 4 }}
              >
                <span className="text-lg" style={{ color: w.color }} aria-hidden="true">
                  {w.symbol}
                </span>
                <span>
                  {done && '✔ '}
                  {w.label} terminal
                </span>
              </button>
            );
          })}
        </div>
      </div>
      <p className="mt-2 min-h-5 text-sm text-slate-200" aria-live="polite">
        {message}
      </p>
    </div>
  );
}
