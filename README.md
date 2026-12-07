# Atelier Folio — 3D Akademik & Yazılım Ajandası

React, TypeScript, Three.js ve Node.js yerleşik SQLite (`node:sqlite`) kullanılarak geliştirilmiş, gerçekçi 3D sayfa geçişlerine sahip, takvim merkezli yerel masaüstü/tarayıcı ajandası.

---

## Öne Çıkan Özellikler

- **Gerçekçi 3D Defter & Sayfa Kıvrılma Fiziği:** Three.js masa sahnesi, kâğıt lifi dokusu, konik sayfa kıvrılması, çoklu sayfa tarama (riffle) animasyonu ve Web Audio sayfa sesi.
- **Gün Değiştiren Sayfa Geçişleri:**
  - **Günlük Sayfa:** Sağ/sol köşeye tıklamak veya `→` / `←` tuşlarına basmak **Yarın / Dün** sayfasına çevirir.
  - **Haftalık Ajanda:** **Sonraki / Önceki Hafta**’ya çevirir.
  - **Aylık Takvim:** **Sonraki / Önceki Ay**’a çevirir.
- **Klasik Basılı Ajanda Deneyimi:** Aylık 7 sütunlu takvim ızgarası, iki sayfalık haftalık ajanda, saatlik basılı günlük çizelge, odak (Pomodoro) sayacı, görevler ve günlük ritüeller.
- **Akademik & Teknik Araçlar:** Makale yayın hattı (`\cite{...}` kopyalama), konferans CFP/hibe geri sayımları, lab/danışmanlık notları, etiketli Markdown & kod bloğu editörü, okuma kuyruğu.
- **Yerel SQLite Veritabanı:** Tüm verileriniz bilgisayarınızda `data/atelier-folio.db` dosyasında saklanır. İlk açılışta örnek/test verisi olmadan temiz bir **İlk Kurulum** sayfasıyla başlar.

---

## 1. Gereksinimler (İlk Kurulum İçin)

Bilgisayarınızda aşağıdaki iki aracın kurulu olması gerekir:

1. **Node.js 24 veya üzeri** *(yerleşik `node:sqlite` desteği için en az v24 gereklidir)*
   - İndirmek için: https://nodejs.org/ (LTS veya Current **v24+** sürümünü seçin)
2. **Git**
   - İndirmek için: https://git-scm.com/downloads

Kurulu olup olmadığını kontrol etmek için terminal (Mac/Linux) veya Komut İstemi / PowerShell (Windows) açıp şu komutları çalıştırın:

```bash
node -v
git --version
```

`node -v` çıktısının `v24.x.x` (veya daha yüksek) olduğundan emin olun.

---

## 2. Projeyi GitHub’dan İndirme (Clone)

Terminali açın, projeyi kaydetmek istediğiniz klasöre geçin (örneğin Masaüstü) ve repoyu bilgisayarınıza indirin:

```bash
cd ~/Desktop
git clone https://github.com/ankistizm/atelier-folio.git
cd atelier-folio
```

---

## 3. Paketleri Kurma ve Ajandayı Çalıştırma

Proje klasörünün içindeyken (`atelier-folio`) gerekli kütüphaneleri kurun:

```bash
npm install
```

Kurulum bittikten sonra ajandayı başlatmak için **iki yöntemden birini** kullanabilirsiniz:

### Yöntem A — Geliştirme Modu (Önerilen, hızlı başlatma)

```bash
npm run dev
```

Terminalde buna benzer bir çıktı göreceksiniz:

```text
➜  Local:   http://localhost:5173/
```

Tarayıcınızı (Chrome, Safari, Edge, Firefox) açıp adres çubuğuna **`http://localhost:5173/`** yazın.

### Yöntem B — Derlenmiş Üretim Sunucusu

Projeyi tek seferde derleyip çalıştırmak için:

```bash
npm run build
npm run start
```

Ardından tarayıcınızdan **`http://localhost:5173/`** adresini açın.

> Uygulamayı kapatmak istediğinizde terminal penceresinde `Ctrl + C` tuşlarına basmanız yeterlidir.

---

## 4. Güncellemeleri Alma (`git pull`)

Daha sonra GitHub’daki yeni güncellemeleri bilgisayarınıza çekmek isterseniz, proje klasörünün içinde şu komutları çalıştırın:

```bash
cd ~/Desktop/atelier-folio
git pull origin main
npm install
```

> **Verileriniz güvende:** Kişisel ajanda veritabanınız (`data/atelier-folio.db`) `.gitignore` ile korunur; `git pull` yaptığınızda notlarınız, görevleriniz ve takviminiz silinmez veya üzerine yazılmaz.

---

## 5. İlk Kullanım ve Kısayollar

1. **İlk Kurulum Sayfası:** İlk açılışta adınız, çalışma alanınız, şehriniz, tema seçiminiz (`Atölye Akşamı`, `Sabah Stüdyosu`, `Gece Kodu`) ve çalışma saatleriniz sorulur. **Ajandayı Başlat ve SQLite’a Kaydet** düğmesine bastığınızda veritabanınız oluşturulur.
2. **Sayfa Çevirme:**
   - Sayfanın sağ/sol alt köşesindeki **Yarın / Dün / Çevir** düğmelerine tıklayabilirsiniz.
   - Sağ kenardaki çıkıntılı 3D sekmelere (`AYLIK`, `HAFTALIK`, `GÜNLÜK`, `AKADEMİK`, `NOTLAR`, `AYARLAR`) tıklayabilirsiniz.
   - Metin kutusu dışındayken klavyeden **`←`** ve **`→`** ok tuşlarını kullanabilirsiniz.
3. **Yedekleme & Sıfırlama:** **Ayarlar & DB** sekmesinden `atelier-folio.db` SQLite dosyasını veya JSON yedeğini tek tıkla indirebilir, isterseniz veritabanını sıfırlayıp ilk kurulum ekranına dönebilirsiniz.

---

## Sık Karşılaşılan Sorunlar

- **`Cannot find module 'node:sqlite'` hatası:** Node.js sürümünüz 24’ten düşüktür. `node -v` ile kontrol edip Node.js v24+ kurun.
- **`EADDRINUSE: address already in use :::5173` hatası:** 5173 portu başka bir program tarafından kullanılıyordur. Farklı bir portla başlatabilirsiniz:
  - Geliştirme modunda: `npx vite --port 5174`
  - Üretim sunucusunda (Mac/Linux): `PORT=5174 npm run start`
  - Üretim sunucusunda (Windows PowerShell): `$env:PORT=5174; npm run start`
