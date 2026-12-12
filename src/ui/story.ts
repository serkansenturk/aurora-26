// NOVA's narration, derived from state only (never changes it).
// Placeholder lines until WP4 (src/content/) provides the final story text.
import { canLaunch, previewPlan } from '../engine/engine';
import type { Command, LaunchReadiness, SimState, StationData } from '../engine/types';
import { MISSIONS, STEP_TEXT, capableBot, isMissionDone } from './missions';
import type { UiState } from './missionReducer';

export interface LaunchForecast {
  readiness: LaunchReadiness;
  final: SimState;
  /** A step of the launch sequence (verify) would be refused. */
  blocked?: string;
}

/** Resources and the 8 checks after the launch sequence (verify, if not done yet). */
export function launchForecast(sim: SimState, data: StationData): LaunchForecast {
  const cmds: Command[] = sim.completed.includes('verify') ? [] : [{ action_id: 'verify', bot_id: capableBot(data, 'verify') }];
  const p = previewPlan(sim, cmds, data);
  const bad = p.steps.find((s) => !s.result.ok)?.result;
  return {
    readiness: bad ? canLaunch(sim, data) : p.launch,
    final: p.finalState,
    blocked: bad && !bad.ok ? bad.reason : undefined,
  };
}

export const allMissionsDone = (sim: SimState) => MISSIONS.every((m) => isMissionDone(sim, m));

/** All three missions are done but the capsule could never leave safely: the run is lost. */
export function isDoomed(ui: UiState, data: StationData): boolean {
  if (ui.sim.departed || ui.running || ui.game || ui.queue.length > 0) return false;
  return allMissionsDone(ui.sim) && !launchForecast(ui.sim, data).readiness.ok;
}

export type Mood = 'calm' | 'alert' | 'good' | 'bad';

export function novaLine(ui: UiState, data: StationData): { text: string; mood: Mood } {
  const { sim } = ui;
  const done = (id: 'power' | 'life' | 'attitude') => isMissionDone(sim, MISSIONS.find((m) => m.id === id)!);
  const remaining = data.mission.departure_deadline_min - sim.elapsedMin;

  if (sim.departed) {
    return { text: 'Kapsül ayrıldı. Dünya\'ya 120 dakika. Mutlu Noeller, Aurora-26. Eve hoş geldiniz.', mood: 'good' };
  }
  if (isDoomed(ui, data)) {
    return {
      text: `Oksijen rezervi ayrılış için yetmiyor (${launchForecast(sim, data).final.oxygen} / ${data.resources.minimum_oxygen_at_departure}). Bu rotada eve dönemeyiz. Yeniden deneyin: yaşam desteği daha erken onarın.`,
      mood: 'bad',
    };
  }
  if (ui.running) return { text: `${STEP_TEXT[ui.running.command.action_id]}…`, mood: 'calm' };
  if (ui.game) return { text: `${STEP_TEXT[ui.game.command.action_id]}. Robotun size ihtiyacı var.`, mood: 'alert' };

  if (!done('power')) {
    return sim.completed.includes('scan')
      ? { text: 'Tarama tamam: sigorta bölmesi yanmış. SPARK sigortayı değiştirmeye hazır.', mood: 'alert' }
      : {
          text: `Burası NOVA. Aurora-26'da üç sistem çöktü: güç, yaşam destek, yönelim. Dört kişiyi Noel sabahı eve ulaştırmak için ${remaining} dakikamız var. Karanlıktayız; önce güç hattı.`,
          mood: 'alert',
        };
  }
  if (done('life') && done('attitude')) {
    const f = launchForecast(sim, data);
    return f.readiness.ok
      ? { text: 'Tüm sistemler çevrimiçi. Dönüş kontrol listesini doğrulayıp kapsülü ayırabiliriz. Ayrılış kolunu kaldırın.', mood: 'good' }
      : { text: 'Sistemler çevrimiçi ama ayrılış koşulları sağlanmıyor. Ayrılış panelini kontrol edin.', mood: 'bad' };
  }
  if (!done('life') && !done('attitude')) {
    return {
      text: 'Işıklar geri geldi! Şimdi karar sizin: yaşam destek mi, yönelim mi? Filtre onarılana kadar oksijen iki kat hızlı tükeniyor.',
      mood: 'calm',
    };
  }
  if (done('life')) {
    return { text: 'Hava temizlendi, oksijen tüketimi yarıya indi. Sırada yönelim: istasyonun burnunu Dünya\'ya çevirelim.', mood: 'calm' };
  }
  // attitude done, life not
  return {
    text: 'Yönelim kilitlendi, Dünya karşımızda. Ama CO₂ hâlâ yüksek ve oksijen hızla azalıyor. Yaşam desteği hemen onarın!',
    mood: 'alert',
  };
}
