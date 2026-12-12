# İçerik Rehberi — Senaryo, NOVA, Mini Oyun, Easter Egg

Ekip arkadaşı için. Altın kural: **içerik ve oyun ortak simülasyon kurallarını değiştirmez.** Enerji, oksijen, batarya, süre, stok ve modül durumu yalnızca motor tarafından değişir.

## Ton

Ciddi bir kurtarma operasyonu, sıcak bir Noel dokunuşuyla. Uyarılar kısa ve net ("Yaşam destek arızalı: dakikada 2 O₂"); sıcaklık aile mesajlarında ve finalde. Mürettebat: Deniz Ayaz (Komutan), Ece Yıldız (Sistem Mühendisi), Mert Kaya (Uçuş Mühendisi), Selin Aras (Araştırma Uzmanı). Aile mesajları veri setinde hazır.

## Sözleşmeler

```ts
// src/content/types.ts
export interface NovaRule {
  id: string;
  priority: 'info' | 'warning' | 'critical';
  when: (s: SimState) => boolean;     // saf, durum değiştirmez
  message: string;                    // ≤ 120 karakter
  rationale: string;                  // hangi veriye dayandığı
  suggest?: { bot_id: BotId; action_id: ActionId };
}

// src/minigame/contract.ts
export interface MiniGameProps {
  onFinish: (r: { won: boolean; score: number }) => void;
  onSkip: () => void;
  reducedMotion: boolean;
}
```

## NOVA kural fikirleri (en az 8)

| Tetikleyici | Mesaj fikri | Gerekçe |
|---|---|---|
| Başlangıç, scan yapılmamış | "Güç hattı diğer modülleri etkiliyor. SCOUT ile tarama yapın." | log_01, voltaj 28 → 19 |
| power_fix tamam, life nominal değil | "Yaşam destek her dakika 2 O₂ tüketiyor. Önce onu onarın." | oxygen_rate_faulted_per_min |
| life seçimi bekliyor | "life_fast 25 dk ve 50 O₂ kazandırır; life_eco 17 enerji korur. Enerji bu görevde darboğaz değil." | simülasyon |
| Kalan O₂ − (bekleyen görev süresi × hız) < 60 | "Bu sırayla ayrılış rezervi tehlikede." | asgari 60 |
| SPARK bataryası < 15 | "SPARK'ın bataryası azaldı; yönelim kartı için 25 gerekiyor." | battery_cost |
| comms_fix önerisi | "İletişim onarımı ayrılış için zorunlu değil, ama ailelerle bağlantı kurar." | nova_03 |
| attitude_fix tamam, calibrate yok | "Kart takıldı ama yönelim hâlâ 12°. SCOUT kalibre etmeli." | module_updates boş |
| Tüm koşullar ✓ | "Tüm sistemler yeşil. Ayrılış onayınızı bekliyorum." | launch_requirements |

## Mini oyun: Sinyal hizalama (öneri)

- **Ne zaman:** comms_fix tamamlandıktan sonra açılır. comms_fix'in temel modelde mekanik faydası yok; bu oyun ona anlam katar.
- **Oynanış:** Dünya'dan gelen dalga ile istasyon dalgasını ←/→ ve ↑/↓ ile hizala; 3 tur, toplam ≤ 30 sn.
- **Ödül:** Kazanınca ailelerden canlı "sesli mesaj" kartları açılır (aile mesajları + kısa ek metin). Kaybedince de mesajlar açılır, sadece "parazitli" görünür. Kaynaklara etkisi yok.
- **Zorunlu:** "Atla" butonu, klavye ile oynanabilirlik, reduced-motion'da animasyonsuz mod.
- Three.js kuralı için `DECISIONS.md` D12'ye bakın.

## Easter egg fikirleri

- Konami kodu → Dünya rotasında kısa bir kızak silüeti geçer.
- NOVA paneline "ho ho ho" yazınca NOVA bir Noel şiiri dizesiyle cevap verir.
- Saat simülasyonda 00:00 UTC'yi geçtiğinde (25 Aralık) üst barda küçük bir "Mutlu Noeller" rozeti.
- Yaşam alanı modülüne 5 kez tıklayınca mürettebatın taktığı Noel şapkaları görünür.

Hiçbiri kritik uyarıları örtmemeli veya demoyu yavaşlatmamalı.

## Final sahnesi

Ayrılıştan sonra: kapsül Dünya'ya giden rotada ilerler → varış saati (ör. 03:10 UTC) → 4 kart halinde aile mesajları → kutlama (kar + ışıklar) → "Tekrar oyna". Kullanılan karar özeti (seçilen life görevi, comms yapıldı mı, kalan O₂/enerji) finalde gösterilirse strateji puanına katkı sağlar.
