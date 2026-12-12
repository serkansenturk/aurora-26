# İş Paketleri

Her paket ayrı bir dalda (`wp2-engine` gibi) ve yalnızca kendi klasöründe çalışır; PR ile `main`'e birleşir. Her paketin sonunda Claude Code'a verilecek hazır bir başlangıç istemi var. İstemleri olduğu gibi yapıştırabilirsiniz.

| Paket | Sahibi | Saat | Bağımlılık | Klasör |
|---|---|---|---|---|
| WP1 İskelet ve yayın | Serkan | 0:00–0:30 | — | kök, `src/engine/types.ts` |
| WP2 Simülasyon motoru | Serkan | 0:30–2:30 | WP1 | `src/engine/` |
| WP3 MVP arayüzü | Serkan | 2:30–5:00 | WP1, WP2 | `src/ui/` |
| WP4 Senaryo ve NOVA içeriği | Ekip arkadaşı | 0:30–2:30 | WP1 | `src/content/` |
| WP5 Mini oyun ve easter egg | Ekip arkadaşı | 2:30–5:00 | WP1 | `src/minigame/` |
| WP6 Tema ve final | Ekip arkadaşı | 0:30–6:30 aralıklı | WP1 | `src/theme/`, `src/finale/` |
| WP7 Strateji derinliği | Serkan | 5:00–6:30 | WP2, WP3, WP4 | `src/ui/plan/` |
| WP8 Entegrasyon, sunum, yayın | İkisi | 7:00–8:00 | Hepsi | — |

---

## WP1 — İskelet ve yayın (0:00–0:30)

**Çıktı:** Vite + React + TS + Tailwind + Vitest kurulu; `public/space_station.json`; `src/engine/types.ts` veri seti tipleri; `src/minigame/contract.ts`; `src/content/types.ts`; boş görev ekranı Netlify'da canlı.

**Kapı:** Canlı URL açılıyor, `npm run build` ve `npm run test` geçiyor.

> **İstem:** CLAUDE.md ve docs/ klasörünü oku. WP1'i yap: Vite ile React + TypeScript (strict) projesi kur, Tailwind ve Vitest ekle. `public/space_station.json` dosyasını koru. `src/engine/types.ts` içinde veri setindeki tüm bölümler için tipleri yaz (ActionId, BotId, ModuleId, PartId birleşim tipleri dahil). `src/minigame/contract.ts` ve `src/content/types.ts` sözleşmelerini docs/CONTENT_GUIDE.md'ye göre oluştur. Ana ekranda yalnızca "Aurora-26 Görev Kontrol" başlığı ve veri setinden okunan sim saati olsun. Netlify için `netlify.toml` (build: `npm run build`, publish: `dist`) ve `public/_redirects` ekle. Sonunda build ve testi çalıştır.

## WP2 — Simülasyon motoru (0:30–2:30)

**Çıktı:** `createInitialState`, `validateCommand`, `applyCommand`, `previewPlan`, `canLaunch`, `launch`, `simClock`. Tamamı saf fonksiyon; React yok.

**Kapı:** `SIMULATION_RULES.md`'deki A–F planları ve ret testleri yeşil.

> **İstem:** docs/SIMULATION_RULES.md ve docs/DECISIONS.md'yi oku. `src/engine/` altında motoru yaz. Önce testleri yaz: dokümandaki A–F planlarının beklenen değerleri, örnek ilk komut ve tüm ret testleri. Sonra testleri geçirecek kodu yaz. Doğrulama sırası tablodaki gibi 13 adım olmalı; her ret Türkçe neden ve kod döndürmeli; geçersiz komut durumu değiştirmemeli. `previewPlan(state, commands[])` her adım için sonucu (ok/ret + kaynaklar) döndürsün. Bitince `npm run test` çıktısını göster.

## WP3 — MVP arayüzü (2:30–5:00)

**Çıktı:** REQUIREMENTS F1–F9. Motor durumunu `useReducer` ile tutar.

**Kapı:** Demo senaryosu 1 (başarılı plan) baştan sona tıklanarak kazanılıyor ve canlıda.

> **İstem:** docs/REQUIREMENTS.md'deki F1–F9'u `src/ui/` altında yap. Düzen: üstte sim saati, kalan dakika ve kaynak çubukları; solda modül haritası ve uyarılar; ortada komut paneli (görev seç → robot seç → çalıştır, ret nedeni `aria-live` alanında); sağda ayrılış kontrol listesi ve Ayrılış / Reset butonları. Durumlar renk + ikon + metinle. Oksijen çubuğunda 60'lık asgari rezerv çizgisi olsun. Motor fonksiyonlarını `src/engine/`'den kullan, motoru değiştirme. Tema renkleri için `src/theme/` hazırsa onu, değilse Tailwind varsayılanlarını kullan.

## WP4 — Senaryo ve NOVA içeriği (0:30–2:30)

**Çıktı:** `src/content/story.ts` (açılış, modül açıklamaları, görev açıklamaları), `src/content/nova.ts` (durum tetiklemeli kurallar), aile mesajı sahnesi metinleri.

**Kapı:** En az 8 NOVA kuralı; her birinin tetikleyicisi motor durumundan hesaplanabiliyor.

> **İstem:** docs/CONTENT_GUIDE.md'yi oku. `src/content/` altında senaryo metinlerini ve NOVA kurallarını sözleşmeye uygun yaz. NOVA kuralları `(state) => boolean` tetikleyici, mesaj, gerekçe ve isteğe bağlı önerilen komut içersin. Kuralların hiçbiri durumu değiştirmesin. Her kural için bir Vitest testi yaz: başlangıç durumunda ve A planının ortasında hangi kuralların tetiklendiğini doğrula.

## WP5 — Mini oyun ve easter egg (2:30–5:00)

**Çıktı:** `src/minigame/SignalAlign.tsx` (veya seçilen oyun), `src/minigame/easterEggs.ts`.

**Kapı:** Mini oyun tek başına `/?minigame` ile açılıp oynanıyor, ≤30 sn, "Atla" çalışıyor, sonucu `onFinish` ile dönüyor.

> **İstem:** docs/CONTENT_GUIDE.md'deki mini oyun bölümünü oku. `src/minigame/` altında `MiniGameProps` sözleşmesine uyan bir "sinyal hizalama" mini oyunu yap: klavye ve fare ile oynanabilsin, 30 saniye sınırı, Atla butonu, reduced-motion desteği. Oyun hiçbir simülasyon kaynağını değiştirmez, yalnızca `onFinish({ won, score })` çağırır. Ayrıca rehberdeki easter egg'lerden ikisini uygula.

## WP6 — Tema ve final (aralıklı)

**Çıktı:** `src/theme/` (palet, yıldızlı arka plan, kar efekti, reduced-motion yardımcısı), `src/finale/Finale.tsx`.

**Kapı:** Kontrast AA; final sahnesi 4 aile mesajını ve varış saatini gösteriyor, "Tekrar oyna" reset'e bağlı.

> **İstem:** `src/theme/` altında kış + uzay paleti tanımla (koyu lacivert zemin, buz mavisi, kar beyazı; Noel kırmızısı ve yeşili yalnızca vurgu ve asla tek başına durum göstergesi olarak değil). Kontrastı WCAG AA'ya göre kontrol et. CSS ile yıldızlı arka plan ve kapatılabilir kar efekti yap (`prefers-reduced-motion`'da kapalı). `src/finale/Finale.tsx`: Dünya'ya dönüş rotası animasyonu, varış saati, 4 astronotun aile mesajı, kutlama ve "Tekrar oyna" butonu (prop olarak `onRestart`).

## WP7 — Strateji derinliği (5:00–6:30)

**Çıktı:** REQUIREMENTS F10–F12.

**Kapı:** Jüri ipucu almadan life_fast / life_eco seçip sonucunu görebiliyor; başarısız plan önizlemede kırmızı.

> **İstem:** `src/ui/plan/` altında plan kuyruğu yap: komutlar sıraya eklenir, yeniden sıralanır, silinir; `previewPlan` ile her adımdan sonraki enerji, O₂, süre ve bataryalar gösterilir, geçersiz adım nedeniyle kırmızı. "Planı çalıştır" geçerli kuyruğu uygular. Yaşam destek için life_fast / life_eco karşılaştırma kartı ekle (süre, enerji, O₂, PATCH bataryası farkı; mevcut sıraya göre hesaplanmış). `src/content/nova.ts` kurallarını bir NOVA panelinde göster; "Uygula" önerilen komutu kuyruğa ekler, "Yoksay" gizler.

## WP8 — Entegrasyon, sunum, yayın (7:00–8:00)

- 7:00 özellik dondurma. Açık PR'ları birleştir, yalnızca hata düzelt.
- 3 demo senaryosunu (REQUIREMENTS sonu) iki kez prova et.
- Sunum: Problem → Çözüm → Canlı demo → Sonraki adım (5 dk).
- 7:30'dan sonra yalnızca: `npm run build`, Netlify yayını, gizli sekmede açılış + veri yükleme + reset testi.

> **İstem:** `/check-demo` komutunu çalıştır ve çıkan sorunları önem sırasıyla listele. Yeni özellik ekleme.
