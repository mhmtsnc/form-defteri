# Form Defteri

Kişisel antrenman ve beslenme takip uygulaması (PWA). Sunucu yok, hesap yok; veri telefonda (localStorage), internetsiz çalışır.

- `index.html`, `css/`, `js/`: uygulama (sade HTML/CSS/JS, kütüphane ve build adımı yok)
- `js/data.js`: egzersiz kütüphanesi (36 hareket), 4 günlük Üst/Alt program, makro hedefleri, başlangıç besin listesi
- `js/figures.js`: özgün, kodla çizilen hareketli egzersiz çizimleri (dış görsel yok)
- `js/store.js`: veri ve hesaplamalar (kilo artışı önerisi, makro döngüsü, tartı ortalaması, akıllı harcama tahmini, kiler, haftalık ihtiyaç)
- `js/plus.js`: Mutfak (haftalık plan, kiler, alışveriş listesi, takvim hatırlatması), barkod okuma (Open Food Facts), haftalık özet
- `js/foods-base.js`: 176 temel besin, USDA FoodData Central (CC0), karbonhidrat lif hariç
- `sw.js`, `manifest.webmanifest`, `icons/`: ana ekrana ekleme ve çevrimdışı çalışma
- `test/e2e.js`: uçtan uca test (Playwright). `python3 -m http.server 8765` ile bu klasörü sunup `node test/e2e.js` çalıştırın.

Program: A Üst 1 / B Alt 1 / C Üst 2 / D Alt 2, sırayla döner. Makrolar: antrenman günü 2345 kcal (P160 K280 Y65), dinlenme 1975 kcal (P160 K165 Y75).
Yayın: GitHub Pages (ayrı, herkese açık repo; bu repo gizli olduğu için).
