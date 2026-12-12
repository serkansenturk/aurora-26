# Kararlar

Veri setinde tanımsız veya çelişkili noktalar için verilen kararlar. Değiştirmek gerekirse bu dosyayı güncelle ve sunumda gerekçesini anlatabilecek ol.

| # | Konu | Karar |
|---|---|---|
| D1 | Oksijen sıfırın altına | Kırpma yok; komut `LOW_OXYGEN` ile reddedilir. |
| D2 | Ara modül durumları | scan ve attitude_fix modül durumunu değiştirmez. UI'da "onarım sürüyor" etiketi gösterilir; sağlık ve sensör değeri değişmez. |
| D3 | hab sağlığı 95 / nominal | Başlangıç verisine dokunulmaz. 100'e çekme yalnızca görevle nominale geçişte. |
| D4 | Ayrılış | Ayrı "Ayrılış" butonu; 0 dk, kaynak tüketmez; 8 koşul listesi. |
| D5 | comms_fix faydası | Ortak kurallarda mekanik etkisi yok. Anlatı ödülü: mini oyun + aile mesajları açılır. Skor varsa ayrı bonus. |
| D6 | Robot busy/idle | Komut animasyonu süresince UI'da busy; motor durumunda her zaman idle'a döner. |
| D7 | Zaman baskısı | Temel kurallar değişmez. Baskı önizleme, NOVA uyarıları ve skorla yaratılır. |
| D8 | Mürettebat durumu | Her zaman safe; koşul listesinde gösterilir. |
| D9 | "6 saat" anlatımı | Sunumda: 6 saat onarım penceresi + 2 saat dönüş = 06.00 UTC varış. |
| D10 | log_04 / telemetri 1 dk farkı | Önemsiz; veri aynen kullanılır. |
| D11 | Geri alma | Plan kuyruğu başlangıç durumundan yeniden hesaplanır; kuyrukta geri alma ücretsiz. Çalıştırılmış komutlar yalnızca reset ile geri alınır. |
| D12 | Mini oyun ve Three.js | Kurallar "oyun formatı tercih edilirse Three.js" diyor. Mentöre sorulana kadar mini oyun DOM/Canvas ile ve bağımsız bileşen olarak yazılır; cevap "evet" ise sahne Three.js'e taşınır. |
