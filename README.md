# Atelier Folio — 3D Akademik & Yazılım Ajandası

React, TypeScript, Three.js ve Node.js yerleşik SQLite (`node:sqlite`) altyapısıyla geliştirilmiş, gerçekçi 3D sayfa geçişlerine sahip, takvim merkezli yerel ajanda uygulaması.

## Özellikler

- **Gerçekçi 3D Defter ve Sayfa Kıvrılma Fiziği:** Three.js ile oluşturulmuş masa sahnesi, kâğıt lifi bump dokusu, konik sayfa kıvrılması, çoklu sayfa tarama (riffle) animasyonu ve Web Audio API sayfa sesi.
- **Takvim Temelli Klasik Basılı Ajanda:** Aylık Takvim, Haftalık Çift Sayfa Ajanda, Saatlik Günlük Sayfa, Akademik Yayın & CFP Takibi, Markdown/Kod Not Defteri.
- **Gün Değiştiren Sayfa Geçişleri:** Günlük, haftalık ve aylık görünümlerde sayfa çevirme doğrudan gün, hafta ve ay değiştirir.
- **SQLite Kalıcılığı:** Tüm kayıtlar yerel `data/atelier-folio.db` dosyasında saklanır. İlk açılışta temiz bir kurulum ekranı ile başlar.

## Kurulum & Çalıştırma

Gereksinim: **Node.js 24+** (`node:sqlite` desteği için).

```bash
npm install
npm run dev
```

Üretim derlemesi ve sunucu:

```bash
npm run build
npm run start
```
