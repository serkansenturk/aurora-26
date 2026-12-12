# src/engine

Saf simülasyon motoru. Kurallar: `docs/SIMULATION_RULES.md`, kararlar: `docs/DECISIONS.md`.

- React, DOM, `Date.now()`, `Math.random()` import/kullanımı yasak.
- Her fonksiyon yeni durum döndürür; girdi durumunu mutasyona uğratma.
- Değişiklikten önce ilgili testi yaz; `npm run test` yeşil olmadan bitmiş sayma.
- Beklenen değerler tablosu değişirse testler değil, önce dokümandaki gerekçe sorgulanır.
