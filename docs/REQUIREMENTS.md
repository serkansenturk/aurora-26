# Gereksinimler — Aurora-26 Görev Kontrol

## Ürün özeti

Kullanıcı Dünya'daki görev kontrol ekibidir. Modülleri ve sensörleri inceler, onarım planı kurar, robotlara görev atar, her komutun kaynaklara etkisini önceden görür ve tüm koşullar sağlandığında kapsülü ayırır. Final, mürettebatın aile mesajlarıyla kapanır.

Konsept: **Plan kur → önizle → çalıştır.** Tek bir deneyimi çok iyi yapmak hedeflenir.

## Değerlendirme kriterleriyle bağ

| Kriter | Ağırlık | Bu üründe karşılığı |
|---|---:|---|
| Problem çözümü ve strateji | %25 | Onarım sırası, life_fast / life_eco, comms_fix kararları; başarısız plan açıklaması |
| UX / UI | %25 | Önizleme, net ret nedenleri, erişilebilirlik, okunaklı uyarılar |
| Özgünlük | %15 | NOVA'nın gerekçeli önerileri, comms_fix'e bağlı mini oyun |
| Teknik | %15 | Testli saf motor, tutarlı durum geçişleri, reset |
| Tema | %10 | Yıldızlı gökyüzü, kış renkleri, Dünya rotası, kutlama |
| Sunum | %10 | 4 adımlı 5 dakikalık akış, canlı demo |

## Fonksiyonel gereksinimler

### P0 — MVP (5:00'e kadar)

| ID | Gereksinim | Kabul kriteri |
|---|---|---|
| F1 | Modül haritası | 6 modül; durum (critical/degraded/blocked/nominal), sağlık %, sensör değeri / hedef değer görünür. Durum renk + ikon + metinle. |
| F2 | Kritik uyarılar | `event_logs` önem sırasına göre listelenir; critical en üstte. |
| F3 | Kaynak paneli | Enerji, oksijen (asgari rezerv çizgisiyle), 3 robot bataryası, 5 parça stoku, simülasyon saati (UTC) ve kalan dakika. |
| F4 | Komut verme | Görev seç → uygun robot seç → çalıştır. Geçersizse kaynak harcanmaz ve Türkçe neden gösterilir. |
| F5 | Kısıt kontrolleri | `SIMULATION_RULES.md`'deki 13 kontrolün hepsi. |
| F6 | Ayrılış kontrol listesi | 8 ön koşul canlı ✓/✗ ile; hepsi ✓ olunca "Ayrılış" butonu aktif. |
| F7 | Ayrılış | Başarılıysa varış saati = sim saati + 120 dk; görev biter. |
| F8 | Reset | Tek tıkla başlangıç durumu; onay istemeden ama geri alınamaz olduğunu belirterek. |
| F9 | Temel tema | Yıldızlı arka plan, kış paleti; uyarılar her zaman okunaklı. |

### P1 — Strateji derinliği (5:00–6:30)

| ID | Gereksinim | Kabul kriteri |
|---|---|---|
| F10 | Plan kuyruğu | Komutlar sıraya eklenir, sürüklenir/silinir; her adımdan sonraki kaynaklar önizlenir; geçersiz adım kırmızı ve nedenli. "Planı çalıştır" tüm kuyruğu uygular. |
| F11 | life_fast / life_eco kartı | İki seçeneğin süre, enerji, oksijen, batarya farkı yan yana. |
| F12 | NOVA önerileri | Duruma göre tetiklenen kural tabanlı öneri; her öneride gerekçe ve "Uygula / Yoksay". Karar kullanıcıda. |
| F13 | Final sahnesi | Dünya rotası, 4 astronotun aile mesajı, kutlama animasyonu, "Tekrar oyna". |
| F14 | Mini oyun | comms_fix sonrası açılır, ≤30 sn, atlanabilir; kaynakları değiştirmez. |
| F15 | Erişilebilirlik | Klavye ile tam kullanım, `aria-live` uyarılar, reduced-motion, WCAG AA kontrast. |

### P2 — Zaman kalırsa

- F16 Görev skoru (kalan O₂, enerji, süre, comms bonusu; formül ekranda açık).
- F17 Telemetri grafikleri (36 ölçüm).
- F18 Easter egg'ler.

### Kapsam dışı

Login, backend, gerçek LLM, Three.js istasyon görünümü, paralel görevler, rastgele arıza, URL ile paylaşma.

## Fonksiyonel olmayan gereksinimler

- İlk yükleme < 2 sn (statik, küçük paket).
- Masaüstü 1280px ve üstü öncelikli; 1024px'te bozulmamalı.
- İnternet kesilse de demo çalışmalı (dış API yok, fontlar yerel veya sistem fontu).
- `npm run build` hatasız; gizli sekmede login çıkmadan açılmalı.

## Demo senaryoları (sunum için hazır olmalı)

1. **Başarılı plan (≈60 sn):** scan → power_fix → life_fast → attitude_fix → calibrate → dock_fix → verify → Ayrılış. 190 dk, enerji 70, O₂ 190, varış 03:10 UTC.
2. **Başarısız plan:** life_eco'yu en sona bırak → O₂ 45 < 60, ayrılış reddedilir, neden gösterilir.
3. **Geçersiz komut:** PATCH'e power_fix ata → "PATCH elektrik yeteneğine sahip değil".
