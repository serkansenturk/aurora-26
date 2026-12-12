import type { BotId } from '../../engine/types';
import { artUrl } from '../art';
import type { UiState } from '../missionReducer';
import { STEP_TEXT } from '../missions';

export const BOT_ART: Record<BotId, { src: string; name: string; tone: string }> = {
  scout: { src: artUrl('bot-scout.png'), name: 'SCOUT', tone: 'drone-scout' },
  spark: { src: artUrl('bot-spark.png'), name: 'SPARK', tone: 'drone-spark' },
  patch: { src: artUrl('bot-patch.png'), name: 'PATCH', tone: 'drone-patch' },
};

/**
 * Active maintenance robot performing EVA outside the cockpit window during a command
 * or hovering ready while its mini game is open. Purely decorative (aria-hidden).
 */
export function RepairDrone({ ui }: { ui: UiState }) {
  const active = ui.running?.command ?? ui.game?.command;
  if (!active || ui.sim.departed) return null;

  const bot = BOT_ART[active.bot_id];
  const working = Boolean(ui.running);

  return (
    <div
      key={`${active.bot_id}-${active.action_id}-${working ? 'run' : 'game'}`}
      className={`eva-drone pointer-events-none absolute ${bot.tone} ${working ? 'is-working' : 'is-waiting'}`}
      style={{ left: 378, top: 174, width: 168, height: 136 }}
      aria-hidden="true"
    >
      <div className="drone-flight">
        <span className="drone-thruster" />
        <img src={bot.src} alt="" className="drone-sprite" decoding="async" />

        {working && active.bot_id === 'scout' && <span className="drone-vfx-scan" />}

        {working && active.bot_id === 'spark' && (
          <span className="drone-vfx-weld">
            <span className="weld-spark s1" />
            <span className="weld-spark s2" />
            <span className="weld-spark s3" />
            <span className="weld-spark s4" />
          </span>
        )}

        {working && active.bot_id === 'patch' && (
          <span className="drone-vfx-frost">
            <span className="frost-puff p1" />
            <span className="frost-puff p2" />
            <span className="frost-puff p3" />
          </span>
        )}
      </div>

      <p className="drone-tag">
        <span className="drone-tag-dot" />
        {bot.name} · {STEP_TEXT[active.action_id]}
      </p>
    </div>
  );
}
