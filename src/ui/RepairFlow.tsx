import type { Dispatch } from 'react';
import { canLaunch, validateCommand } from '../engine/engine';
import type { ActionId, RepairAction, SimState, StationData } from '../engine/types';
import type { UiAction, UiState } from './missionReducer';

// Fixed layout for the (immutable) dataset: column = step in the chain, row = branch.
const LAYOUT: Record<ActionId, { col: number; row: number }> = {
  scan: { col: 0, row: 2 },
  power_fix: { col: 1, row: 2 },
  attitude_fix: { col: 2, row: 2 },
  life_fast: { col: 3, row: 0 },
  life_eco: { col: 3, row: 1 },
  comms_fix: { col: 3, row: 3 },
  calibrate: { col: 3, row: 2 },
  dock_fix: { col: 4, row: 2 },
  verify: { col: 5, row: 2 },
};
const LAUNCH = { col: 6, row: 2 };
const COLS = 7;
const ROWS = 4;
const W = 100 / COLS - 2.2; // node width, % of the diagram

const cx = (col: number) => (100 * (col + 0.5)) / COLS;
const cy = (row: number) => (100 * (row + 0.5)) / ROWS;

export type NodeState = 'done' | 'running' | 'available' | 'locked' | 'skipped' | 'blocked';

const NODE: Record<NodeState, { icon: string; text: string; cls: string }> = {
  done: { icon: '✔', text: 'tamamlandı', cls: 'border-emerald-400 bg-emerald-950/80 text-emerald-100' },
  running: { icon: '⟳', text: 'çalışıyor', cls: 'border-amber-300 bg-amber-950/80 text-amber-100 node-running' },
  available: { icon: '▶', text: 'şimdi yapılabilir', cls: 'border-sky-300 bg-sky-950/80 text-sky-50 node-available' },
  locked: { icon: '🔒', text: 'bekliyor', cls: 'border-dashed border-slate-600 bg-slate-900/80 text-slate-300' },
  skipped: { icon: '⊘', text: 'seçilmedi', cls: 'border-slate-700 bg-slate-900/60 text-slate-400 line-through' },
  blocked: { icon: '✖', text: 'kaynak yetersiz', cls: 'border-red-400 bg-red-950/80 text-red-100' },
};

/** Node state from the engine's own validation, using the robot that has the skill. */
export function nodeState(a: RepairAction, ui: UiState, data: StationData): { state: NodeState; why: string } {
  if (ui.running?.command.action_id === a.id) return { state: 'running', why: '' };
  const bot = data.bots.find((b) => b.skills.includes(a.required_skill));
  if (!bot) return { state: 'blocked', why: 'Uygun robot yok.' };
  const v = validateCommand(ui.sim, { action_id: a.id, bot_id: bot.id }, data);
  if (v.ok) return { state: ui.sim.departed ? 'locked' : 'available', why: `${bot.name} ile yapılabilir.` };
  switch (v.code) {
    case 'ALREADY_DONE':
      return { state: 'done', why: v.reason };
    case 'EXCLUSIVE_CONFLICT':
      return { state: 'skipped', why: v.reason };
    case 'DEPENDENCY_MISSING':
    case 'MODULE_NOT_NOMINAL':
    case 'MISSION_OVER':
      return { state: 'locked', why: v.reason };
    default:
      return { state: 'blocked', why: v.reason };
  }
}

/** One-line guidance for the HUD: what to do next. */
export function guidanceText(ui: UiState, data: StationData): string {
  if (ui.sim.departed) return 'Görev tamamlandı.';
  if (ui.running) return 'Robot çalışıyor…';
  if (canLaunch(ui.sim, data).ok) return '🚀 Tüm koşullar sağlandı: Ayrılış kolunu kaldırın.';
  const next = data.repair_actions.filter((a) => nodeState(a, ui, data).state === 'available').map((a) => a.name);
  return next.length > 0 ? `Sıradaki: ${next.join(' · ')}` : 'Yapılabilecek görev yok. Reset ile yeniden başlayın.';
}

/** Actions not needed for departure (no path to verify and no required module). */
function optionalActions(data: StationData): Set<ActionId> {
  const required = new Set<ActionId>();
  const visit = (id: ActionId) => {
    if (required.has(id)) return;
    required.add(id);
    data.repair_actions.find((a) => a.id === id)?.depends_on.forEach(visit);
  };
  data.launch_requirements.required_completed_action_ids.forEach(visit);
  for (const a of data.repair_actions) {
    if (Object.keys(a.module_updates).some((m) => (data.launch_requirements.required_module_ids as string[]).includes(m))) {
      visit(a.id);
    }
  }
  return new Set(data.repair_actions.map((a) => a.id).filter((id) => !required.has(id)));
}

/** All actions reachable through depends_on from `id`. */
function ancestors(data: StationData, id: ActionId): Set<ActionId> {
  const out = new Set<ActionId>();
  const walk = (x: ActionId) =>
    data.repair_actions.find((a) => a.id === x)?.depends_on.forEach((d) => {
      if (!out.has(d)) {
        out.add(d);
        walk(d);
      }
    });
  walk(id);
  return out;
}

interface Edge {
  from: { col: number; row: number };
  to: { col: number; row: number };
  kind: 'dep' | 'nominal';
  fromDone: boolean;
  toState: NodeState | 'launch-ready' | 'launch-locked' | 'launched';
}

function edgePath(e: Edge): string {
  const x1 = cx(e.from.col) + W / 2;
  const y1 = cy(e.from.row);
  const x2 = cx(e.to.col) - W / 2;
  const y2 = cy(e.to.row);
  const mx = (x1 + x2) / 2;
  return `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
}

/** Guidance: the repair chain as a diagram. What is done, what can run now, what is waiting. */
export function RepairFlow({ ui, data, dispatch }: { ui: UiState; data: StationData; dispatch: Dispatch<UiAction> }) {
  const states = new Map(data.repair_actions.map((a) => [a.id, nodeState(a, ui, data)]));
  const optional = optionalActions(data);
  const sim: SimState = ui.sim;
  const launchOk = canLaunch(sim, data).ok;
  const launchState = sim.departed ? 'launched' : launchOk ? 'launch-ready' : 'launch-locked';

  const edges: Edge[] = [];
  for (const a of data.repair_actions) {
    for (const d of a.depends_on) {
      edges.push({ from: LAYOUT[d], to: LAYOUT[a.id], kind: 'dep', fromDone: sim.completed.includes(d), toState: states.get(a.id)!.state });
    }
    // Dashed: a module that must be nominal before this action (life support → verify).
    for (const m of a.required_nominal_modules ?? []) {
      for (const src of data.repair_actions) {
        if (src.module_updates[m] === 'nominal' && !ancestors(data, a.id).has(src.id)) {
          edges.push({ from: LAYOUT[src.id], to: LAYOUT[a.id], kind: 'nominal', fromDone: sim.completed.includes(src.id), toState: states.get(a.id)!.state });
        }
      }
    }
  }
  for (const id of data.launch_requirements.required_completed_action_ids) {
    edges.push({ from: LAYOUT[id], to: LAUNCH, kind: 'dep', fromDone: sim.completed.includes(id), toState: launchState });
  }

  return (
    <section aria-labelledby="flow-h" className="screen-section">
      <h2 id="flow-h" className="screen-title">Onarım akışı</h2>
      <div className="overflow-x-auto">
        <div className="relative h-72 min-w-[620px]">
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {edges.map((e, i) => {
              const lit = e.fromDone;
              const flowing = lit && (e.toState === 'available' || e.toState === 'running' || e.toState === 'launch-ready');
              const dim = e.toState === 'skipped';
              return (
                <path
                  key={i}
                  d={edgePath(e)}
                  fill="none"
                  vectorEffect="non-scaling-stroke"
                  strokeWidth={flowing ? 3 : 2}
                  strokeDasharray={e.kind === 'nominal' || flowing ? '6 5' : undefined}
                  className={`${dim ? 'stroke-slate-700' : lit ? (flowing ? 'stroke-sky-300 edge-flow' : 'stroke-emerald-400') : 'stroke-slate-600'}`}
                />
              );
            })}
          </svg>

          {data.repair_actions.map((a) => {
            const { state, why } = states.get(a.id)!;
            const meta = NODE[state];
            const pos = LAYOUT[a.id];
            const bot = data.bots.find((b) => b.skills.includes(a.required_skill));
            const selected = ui.selectedAction === a.id;
            return (
              <button
                key={a.id}
                type="button"
                data-state={state}
                title={why}
                aria-label={`${a.name}: ${meta.text}. ${why}`}
                aria-pressed={selected}
                disabled={!!ui.running || sim.departed}
                onClick={() => dispatch({ type: 'select_action', actionId: a.id })}
                className={`flow-node absolute -translate-y-1/2 rounded-lg border-2 px-2 py-1 text-left text-xs ${meta.cls} ${selected ? 'ring-2 ring-amber-300' : ''}`}
                style={{ left: `${cx(pos.col) - W / 2}%`, top: `${cy(pos.row)}%`, width: `${W}%` }}
              >
                <span className="flex items-center justify-between gap-1 font-mono text-[11px] opacity-90">
                  <span>{a.id}</span>
                  <span aria-hidden="true" className={state === 'running' ? 'spin inline-block' : ''}>{meta.icon}</span>
                </span>
                <span className="line-clamp-2 block font-semibold leading-tight">{a.name}</span>
                <span className="block text-[11px] opacity-80">
                  {bot?.name} · {a.duration_min} dk{optional.has(a.id) ? ' · isteğe bağlı' : ''}
                </span>
              </button>
            );
          })}

          {/* "veya" tag between the two life-support alternatives */}
          <span
            className="absolute -translate-x-1/2 -translate-y-1/2 rounded bg-slate-950 px-1.5 text-[11px] font-semibold text-amber-200 ring-1 ring-amber-300/60"
            style={{ left: `${cx(3) + W / 2 + 0.9}%`, top: `${(cy(0) + cy(1)) / 2}%` }}
          >
            veya
          </span>

          <div
            data-state={launchState}
            className={`absolute -translate-y-1/2 rounded-lg border-2 px-2 py-2 text-center text-xs ${
              launchState === 'launched'
                ? 'border-emerald-400 bg-emerald-950/80 text-emerald-100'
                : launchState === 'launch-ready'
                  ? 'node-available border-emerald-300 bg-emerald-900/80 text-emerald-50'
                  : 'border-dashed border-slate-600 bg-slate-900/80 text-slate-300'
            }`}
            style={{ left: `${cx(LAUNCH.col) - W / 2}%`, top: `${cy(LAUNCH.row)}%`, width: `${W}%` }}
          >
            <span aria-hidden="true" className={`block text-xl ${launchState === 'launched' ? 'rocket-fly' : ''}`}>🚀</span>
            <span className="font-semibold">Ayrılış</span>
            <span className="block text-[11px]">
              {launchState === 'launched' ? 'ayrıldı' : launchState === 'launch-ready' ? 'hazır' : 'koşullar eksik'}
            </span>
          </div>
        </div>
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300" aria-label="Gösterim">
        {(['done', 'available', 'running', 'locked', 'skipped', 'blocked'] as NodeState[]).map((s) => (
          <li key={s}>
            <span aria-hidden="true">{NODE[s].icon}</span> {NODE[s].text}
          </li>
        ))}
        <li>
          <span aria-hidden="true">┄</span> modül nominal olmalı
        </li>
      </ul>
    </section>
  );
}
