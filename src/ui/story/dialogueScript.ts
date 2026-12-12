import type { BotId } from '../../engine/types';

export type AstroIndex = 0 | 1 | 2 | 3;

export type SceneFx =
  | 'alarm-cold'
  | 'power-medal'
  | 'power-dim'
  | 'oxygen-pressure'
  | 'gauge-preview'
  | 'sensor-glitch'
  | 'compass-star'
  | 'popup-gag'
  | 'north-star'
  | 'undock'
  | 'earth-lights'
  | 'santa-wish'
  | 'santa-flyby'
  | 'reentry-prep';

export interface ScriptLine {
  /** 0 = Melissa Lewis, 1 = Amelia Brand, 2 = Joseph Cooper, 3 = Matt Kowalski */
  speaker: AstroIndex;
  stage?: string;
  text: string;
  fx?: SceneFx;
  robot?: BotId;
}

export interface MissionDialogue {
  id: 'power' | 'life' | 'attitude';
  chapter: string;
  title: string;
  ctaLabel: string;
  lines: ScriptLine[];
}

export const ASTRO_LABELS: readonly [string, string, string, string] = [
  'Melissa Lewis',
  'Amelia Brand',
  'Joseph Cooper',
  'Matt Kowalski',
];

/** 1. Güç dağıtımı — kablo birleştirme öncesi kokpit diyaloğu. */
export const POWER_DIALOGUE: MissionDialogue = {
  id: 'power',
  chapter: '1 · GÜÇ DAĞITIMI',
  title: 'Karanlıkta Kaldık',
  ctaLabel: 'Kabloları bağla ▶',
  lines: [
    {
      speaker: 2, // Cooper
      stage: 'Alarm çalar, ışıklar titreyerek söner.',
      text: 'Harika. Tam eve dönerken. Elektrik gitti, ısıtıcı da gitti tabii.',
      fx: 'alarm-cold',
    },
    {
      speaker: 3, // Kowalski
      text: "Kızıma Noel'de orada olacağıma söz vermiştim...",
      fx: 'alarm-cold',
    },
    {
      speaker: 1, // Brand
      text: 'Herkes sakin. Önce gücü geri getiriyoruz.',
      fx: 'alarm-cold',
    },
    {
      speaker: 0, // Lewis
      text: 'Isıtıcı gittiyse en azından tam bir Noel havası oldu.',
      fx: 'alarm-cold',
    },
    {
      speaker: 1, // Brand
      text: "SPARK'ı dağıtım kutusuna gönderiyoruz.",
      robot: 'spark',
    },
    {
      speaker: 0, // Lewis
      text: 'Hangi kablo nereye gidiyor, renklerden bulacağız.',
      robot: 'spark',
    },
  ],
};

/** 2. Yaşam destek — Güç oyunu kazanıldı/kaybedildi durumuna göre dinamik açılış. */
export function buildLifeDialogue(powerGameWon: boolean): MissionDialogue {
  return {
    id: 'life',
    chapter: '2 · YAŞAM DESTEK',
    title: 'Oksijen ve Basınç',
    ctaLabel: 'Basınç vanasına geç ▶',
    lines: [
      powerGameWon
        ? {
            speaker: 2, // Cooper
            stage: 'Kabin ışıkları yeniden yanar.',
            text: "Işıklar geri geldi! SPARK'a bir madalya!",
            fx: 'power-medal',
            robot: 'spark',
          }
        : {
            speaker: 2, // Cooper
            stage: 'Kabin ışıkları zorlukla devreye girer.',
            text: 'Geç de olsa ışıklar geldi. Ama bu bize pahalıya patladı.',
            fx: 'power-dim',
          },
      {
        speaker: 1, // Brand
        text: 'Oksijen rezervi düşüyor. Sırada yaşam destek var.',
        fx: 'oxygen-pressure',
      },
      {
        speaker: 3, // Kowalski
        text: 'Kabin basıncı da düşüyor.',
        fx: 'oxygen-pressure',
      },
      {
        speaker: 1, // Brand
        text: 'PATCH, basınç vanasına. Lewis, göstergeyi sen takip et.',
        fx: 'gauge-preview',
        robot: 'patch',
      },
      {
        speaker: 0, // Lewis
        text: 'İbre yeşile gelince basıyorum.',
        fx: 'gauge-preview',
        robot: 'patch',
      },
    ],
  };
}

/** 3. Yönelim sistemi — yıldız haritası öncesi kokpit diyaloğu. */
export const ATTITUDE_DIALOGUE: MissionDialogue = {
  id: 'attitude',
  chapter: '3 · YÖNELİM SİSTEMİ',
  title: 'Yıldızlara Bakarak',
  ctaLabel: 'Yıldız haritasını aç ▶',
  lines: [
    {
      speaker: 1, // Brand
      text: 'Yıldız sensörü bozuldu. Rotayı eski usul bulacağız, yıldızlara bakarak.',
      fx: 'sensor-glitch',
    },
    {
      speaker: 0, // Lewis
      text: 'Eskiden denizciler de eve böyle dönermiş.',
      fx: 'compass-star',
    },
    {
      speaker: 2, // Cooper
      text: 'Denizcilerin ekranında en azından reklam çıkmıyordu.',
      fx: 'popup-gag',
    },
    {
      speaker: 3, // Kowalski
      text: 'O zaman bize yolu gösterecek yıldızı bulalım.',
      fx: 'north-star',
      robot: 'scout',
    },
  ],
};

export interface LaunchBeat extends ScriptLine {
  id: string;
  /** Voyage progress bar percentage (0..100). */
  progress: number;
  /** Duration in ms when auto-playing. */
  durationMs: number;
}

/** 4. Kalkış — Dünya'ya dönüş yolculuğunda sinematik animasyonlarla senkronize diyaloglar. */
export const LAUNCH_BEATS: LaunchBeat[] = [
  {
    id: 'launch-1',
    speaker: 1, // Brand
    stage: 'Kalkış kilidi açılır. Kapsül istasyondan ayrılır, Aurora-26 pencerede küçülür.',
    text: 'Aurora-26, bizi bu kadar taşıdığın için teşekkürler.',
    fx: 'undock',
    progress: 12,
    durationMs: 5400,
  },
  {
    id: 'launch-2',
    speaker: 2, // Cooper
    text: 'Kimse ağlamasın. Ben ağlamıyorum. Gözüme toz kaçtı. Uzayda. Tozsuz bir ortamda.',
    fx: 'undock',
    progress: 24,
    durationMs: 6000,
  },
  {
    id: 'launch-3',
    speaker: 3, // Kowalski
    stage: 'Kapsül sessizce süzülür. Pencerede Dünya giderek büyür, gece tarafında şehir ışıkları parlar.',
    text: 'Şu ışıklara bakın... Aşağıda herkes ağacını süslemiştir.',
    fx: 'earth-lights',
    progress: 38,
    durationMs: 5800,
  },
  {
    id: 'launch-4',
    speaker: 0, // Lewis
    text: "Bu yükseklikten Noel Baba'yı ve geyiklerini de görür müyüz?",
    fx: 'santa-wish',
    progress: 50,
    durationMs: 5200,
  },
  {
    id: 'launch-5',
    speaker: 2, // Cooper — Noel Baba kızağı tam bu diyalog sırasında pencereden büyükçe geçer!
    stage: 'Pencerenin önünden Noel Baba kızağı ve geyikleriyle geçer, arkasında parıltılı bir iz bırakır!',
    text: 'Görürsek önce ben el sallarım. Geçen yılki hediyemi hâlâ getirmedi.',
    fx: 'santa-flyby',
    progress: 64,
    durationMs: 5800,
  },
  {
    id: 'launch-6',
    speaker: 3, // Kowalski — Noel Baba geçer geçmez hemen devam eder!
    text: 'Gördünüz mü?!',
    fx: 'santa-wish',
    progress: 75,
    durationMs: 4800,
  },
  {
    id: 'launch-7',
    speaker: 1, // Brand
    text: 'Bunu rapora yazmayalım. Kimse bize inanmaz.',
    fx: 'earth-lights',
    progress: 84,
    durationMs: 5200,
  },
  {
    id: 'launch-8',
    speaker: 0, // Lewis
    text: 'Bence bize el salladı.',
    fx: 'earth-lights',
    progress: 92,
    durationMs: 4800,
  },
  {
    id: 'launch-9',
    speaker: 1, // Brand
    stage: 'Kontrol paneli öter: "Atmosfere giriş için hazırlanın."',
    text: 'Kemerleri bağlayın. Eve gidiyoruz.',
    fx: 'reentry-prep',
    progress: 100,
    durationMs: 5600,
  },
];
