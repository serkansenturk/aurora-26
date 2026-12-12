# Aurora-26 — Mission: Home for Christmas

Jingle Web Jam 2026 için hazırlanan görev kontrol web uygulaması. 24 Aralık 2026 22.00 UTC'de Aurora-26 istasyonundaki 4 astronotu, güç, yaşam destek ve yönelim arızalarını onararak 360 simülasyon dakikası içinde Dünya'ya göndermek.

**Ekip:** 2 kişi, 8 saat. Serkan: motor, arayüz, yayın. Ekip arkadaşı: senaryo, NOVA metinleri, mini oyun, easter egg, tema, final.

## Önce oku

- `docs/REQUIREMENTS.md` — ne yapıyoruz, kabul kriterleri
- `docs/SIMULATION_RULES.md` — motorun birebir uyması gereken kurallar ve beklenen test değerleri
- `docs/DECISIONS.md` — veri setindeki belirsizlikler için verilmiş kararlar
- `docs/WORK_PACKAGES.md` — paralel iş paketleri (WP1–WP8), klasör sahipliği
- `docs/CONTENT_GUIDE.md` — senaryo, NOVA, mini oyun, easter egg rehberi
- `public/space_station.json` — ortak veri seti (DEĞİŞTİRME)

## Teknoloji

- Vite + React 18 + TypeScript (strict)
- Tailwind CSS, Framer Motion (veya saf CSS animasyonu)
- Vitest (motor testleri)
- Durum: saf motor + `useReducer` (gerekirse Zustand)
- Yayın: Netlify (statik, `dist`)
- Backend yok, login yok, API anahtarı yok. NOVA kural tabanlı.

## Komutlar

```bash
npm install
npm run dev        # geliştirme sunucusu
npm run test       # vitest
npm run build      # yayın öncesi mutlaka hatasız geçmeli
npm run preview    # build çıktısını yerelde dene
```

## Klasör yapısı ve sahiplik

```
src/
  engine/     WP2  Saf simülasyon motoru. React import ETMEZ.
  ui/         WP3  Ana ekran bileşenleri
  ui/plan/    WP7  Plan kuyruğu, önizleme, karar kartı
  content/    WP4  Senaryo metinleri, NOVA kuralları (JSON/TS veri)
  minigame/   WP5  Bağımsız mini oyun + easter egg
  theme/      WP6  Renkler, arka plan, animasyon yardımcıları
  finale/     WP6  Ayrılış sonrası final sahnesi
public/space_station.json
```

Bir iş paketi yalnızca kendi klasörüne yazar. Başka klasöre dokunmak gerekiyorsa önce `src/engine/types.ts` veya ilgili sözleşmeyi güncelle ve bunu PR açıklamasında belirt.

## Değişmez kurallar

1. **Uygulama doğrudan görev ekranından açılır.** Login, kayıt, karşılama duvarı yok.
2. **Gerçek saat kullanılmaz.** Simülasyon saati = `meta.as_of` + `elapsed_min`. `Date.now()` motorda yasak.
3. **Başlangıç verisi değiştirilmez.** `structuredClone` ile çalışma kopyası tutulur. Reset = başlangıç durumuna dönüş.
4. **Motor saf fonksiyondur.** `applyCommand(state, cmd) → { ok, state, reason }`. Geçersiz komut durumu hiç değiştirmez ve Türkçe neden döner.
5. **Ortak kurallar değişmez.** Mini oyun, easter egg ve NOVA enerji, oksijen, batarya, süre veya modül durumunu DEĞİŞTİRMEZ. Yalnızca anlatı, kozmetik ödül veya ayrı tutulan skor bonusu verebilir.
6. **Kritik uyarılar dekorasyondan okunaklıdır.** Durum her zaman renk + ikon + metin ile gösterilir (yalnızca renk değil). Kar/animasyonlar `prefers-reduced-motion` ile kapanır.
7. **API anahtarı frontend'e veya repoya girmez.**
8. **Arayüz dili Türkçe.** Kod, değişken ve commit mesajları İngilizce olabilir.

## Kod kuralları

- TypeScript strict; `any` kullanma. Veri seti tipleri `src/engine/types.ts` içinde.
- Motor değişikliğinde `npm run test` geçmeden commit atma. `docs/SIMULATION_RULES.md` içindeki beklenen değerler test olarak yazılı olmalı.
- Bileşenler küçük ve tek amaçlı. Erişilebilirlik: butonlar gerçek `<button>`, uyarı alanı `aria-live="polite"`, klavye ile tüm komutlar verilebilir.
- Yeni bağımlılık eklemeden önce gerçekten gerekli mi düşün; 8 saatlik bir proje.

## Zaman çizelgesi (kapılar)

| Saat | Kapı |
|---|---|
| 0:30 | Boş sayfa Netlify'da canlı, sözleşme dosyaları hazır |
| 2:30 | Motor testleri geçiyor |
| 5:00 | Önerilen planla baştan sona kazanılıyor, canlıda |
| 7:00 | Özellik dondurma — yalnızca hata düzeltme |
| 7:30–8:00 | Yalnızca yayın ve gizli sekme testi |

Kapı kaçarsa kapsamı daralt, kapıyı kaydırma. Kesilecekler sırası: telemetri grafikleri → skor → plan önizleme grafiği.
