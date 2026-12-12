# Simülasyon Kuralları — Motor Spesifikasyonu

Kaynak: `VERI_SETI.md` ve `space_station.json` (`simulation_rules`). Bu dosya motorun birebir uygulaması gereken davranışı ve test edilecek beklenen değerleri tanımlar. Belirsiz noktaların kararları `DECISIONS.md` içindedir.

## Durum

```ts
interface SimState {
  elapsedMin: number;              // 0'dan başlar
  energy: number;                  // 220
  oxygen: number;                  // 460
  bots: Record<BotId, { battery: number; status: 'idle' | 'busy' }>;
  inventory: Record<PartId, number>;
  modules: Record<ModuleId, { status: ModuleStatus; health: number; reading: number }>;
  completed: ActionId[];
  departed: boolean;
  arrivalTime?: string;            // ISO, ayrılıştan sonra
  log: SimLogEntry[];              // uygulanan ve reddedilen komutlar
}
type Command = { bot_id: BotId; action_id: ActionId };
type Result = { ok: true; state: SimState } | { ok: false; state: SimState; code: RejectCode; reason: string };
```

Simülasyon saati = `meta.as_of` + `elapsedMin` dakika. Başlangıç durumu `createInitialState(data)` ile veri setinin kopyasından üretilir.

## Komut doğrulama sırası

İlk başarısız kontrolde dur, durumu değiştirme, kodu ve Türkçe nedeni döndür.

| # | Kod | Kontrol | Örnek neden |
|---|---|---|---|
| 1 | `MISSION_OVER` | Kapsül ayrılmışsa komut yok | "Kapsül ayrıldı; görev tamamlandı." |
| 2 | `UNKNOWN_ACTION` | `action_id` mevcut mu | "Bilinmeyen görev." |
| 3 | `UNKNOWN_BOT` | `bot_id` mevcut mu | "Bilinmeyen robot." |
| 4 | `ALREADY_DONE` | Görev daha önce tamamlandı mı | "Sigortayı değiştir zaten tamamlandı." |
| 5 | `WRONG_SKILL` | Robot `required_skill` yeteneğine sahip mi | "PATCH elektrik yeteneğine sahip değil. SPARK'ı seçin." |
| 6 | `DEPENDENCY_MISSING` | `depends_on` hepsi tamamlandı mı | "Önce 'Güç hattını tara' tamamlanmalı." |
| 7 | `MODULE_NOT_NOMINAL` | `required_nominal_modules` hepsi nominal mi | "Yaşam destek henüz nominal değil." |
| 8 | `EXCLUSIVE_CONFLICT` | `exclusive_with` içinden biri tamamlandı mı | "life_fast uygulandı; life_eco aynı planda kullanılamaz." |
| 9 | `OUT_OF_STOCK` | `parts_required` stokta mı | "CO₂ filtresi stokta yok." |
| 10 | `LOW_BATTERY` | Robot bataryası ≥ `battery_cost` | "SPARK bataryası yetersiz (5 / 25)." |
| 11 | `LOW_ENERGY` | Enerji ≥ `energy_cost` | "İstasyon enerjisi yetersiz." |
| 12 | `LOW_OXYGEN` | Oksijen − tüketim ≥ 0 | "Bu görev sırasında oksijen biter." |
| 13 | `TIME_LIMIT` | `elapsedMin + duration_min` ≤ 360 | "Görev 360. dakikadan sonra biter." |

## Uygulama (geçerli komut)

1. `rate` = yaşam destek nominal ise `oxygen_rate_restored_per_min` (1), değilse `oxygen_rate_faulted_per_min` (2). **Komut başlamadan önceki** durum kullanılır; yaşam destek onarımının kendi süresinde eski hız (2) geçerlidir.
2. `elapsedMin += duration_min`
3. `energy -= energy_cost`, `bot.battery -= battery_cost`, `oxygen -= duration_min × rate`, parçalar stoktan düşer.
4. `module_updates` uygulanır. Nominal olan modülde `health = 100`, `reading = nominal_reading`.
5. `action_id` → `completed`.

Boşta geçen gerçek zaman, sayfada beklemek veya geçmiş kayıtlar kaynak tüketmez. Rastgele arıza yok. Şarj yok. Paralel yürütme yok.

## Ayrılış (`canLaunch` / `launch`)

8 koşul; her biri ayrı ✓/✗ ve açıklama ile döner:

1. Kapsül `ready`
2. Henüz ayrılmamış
3. `power`, `life`, `attitude`, `dock` nominal
4. `verify` tamamlanmış
5. Tüm mürettebat `safe`
6. Enerji ≥ 30
7. Oksijen ≥ 60
8. `elapsedMin + 120 ≤ 480`

Başarılıysa `departed = true`, `arrivalTime = simSaati + 120 dk`. Ayrılış 0 dakika sürer ve kaynak tüketmez.

## Beklenen değerler (Vitest'te birebir test edilecek)

Robot: scan/calibrate/verify → SCOUT, power_fix/attitude_fix/comms_fix → SPARK, life_*/dock_fix → PATCH.

**Örnek ilk komut:** `scan` sonrası enerji 212, O₂ 430, SCOUT 42, süre 15.

| Sıra | Süre | Enerji | O₂ | SPARK / PATCH / SCOUT | Ayrılış |
|---|---:|---:|---:|---|---|
| A: scan, power_fix, life_fast, attitude_fix, calibrate, dock_fix, verify | 190 | 70 | 190 | 15 / 27 / 17 | ✓ varış 2026-12-25T03:10:00Z |
| B: A + comms_fix (life_fast'tan sonra) | 210 | 58 | 170 | 5 / 27 / 17 | ✓ |
| C: scan, power_fix, life_eco, attitude_fix, calibrate, dock_fix, verify | 215 | 87 | 140 | 15 / 20 / 17 | ✓ |
| D: C + comms_fix (life_eco'dan sonra) | 235 | 75 | 120 | 5 / 20 / 17 | ✓ |
| E: scan, power_fix, attitude_fix, calibrate, dock_fix, life_eco, verify | 215 | 87 | 45 | 15 / 20 / 17 | ✗ oksijen 45 < 60 |
| F: scan, power_fix, attitude_fix, calibrate, dock_fix, life_fast, verify | 190 | 70 | 95 | 15 / 27 / 17 | ✓ |

Ret testleri:

- `{ bot_id: 'patch', action_id: 'power_fix' }` başlangıçta → `WRONG_SKILL` (sıra 5, 6'dan önce gelir)
- `{ bot_id: 'spark', action_id: 'power_fix' }` başlangıçta → `DEPENDENCY_MISSING`
- life_fast sonrası life_eco → `EXCLUSIVE_CONFLICT`
- scan iki kez → `ALREADY_DONE`
- Reddedilen komut sonrası durum öncekiyle derin eşit.

## Veri setinden çıkan strateji gerçekleri (UI ve NOVA için)

- Zaman (360) ve enerji (en kötü 58 kalır) hiçbir planda bağlayıcı değil. Bataryalar da bitmez.
- Tek başarısızlık yolu oksijen: yaşam destek ertelenirse O₂ < 60.
- SPARK en dar robot: comms_fix ile 55/60.
- Her yetenek tek robotta; yanlış atama açıklayıcı bir ret ile öğretici olmalı.
- life_fast: −25 dk, en iyi sırada +50 O₂, −17 enerji (life_eco'ya göre).
