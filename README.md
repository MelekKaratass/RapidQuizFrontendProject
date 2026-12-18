# Rapid Quiz Frontend

Rapid Quiz için Vue 3 ve TypeScript arayüzü. Backend, aynı üst dizindeki `RapidQuizBackendProject` klasöründe bağımsız bir depodur.

## Teknoloji yığını

- Vue 3
- TypeScript
- Vite
- Axios ile backend API istekleri
- Vue Router
- Pinia

## Ekran görüntüleri

**Masaüstü görünümü**

![Rapid Quiz masaüstü ana ekranı](docs/screenshots/rapidquiz-desktop.png)

**Tablet görünümü**

![Rapid Quiz tablet ana ekranı](docs/screenshots/rapidquiz-tablet.png)

Backend deposu: [RapidQuizBackendProject](https://github.com/MelekKaratass/RapidQuizBackendProject).

## Gereksinimler

- Node.js 22.12 veya üzeri
- npm

## Yerel kurulum

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

Geliştirme sunucusu Vite'ın gösterdiği yerel adreste açılır. Backend API adresi `.env` içindeki `VITE_API_BASE_URL` değerinden ayarlanır. `.env` Git'e eklenmemelidir.

## Uygulama akışı

Ana sayfa aktif kategorileri API'den alır. Kategori seçildiğinde 20 soruluk quiz başlar; her soru için sunucu saatine göre 5 saniyelik sayaç gösterilir. Süre dolduğunda yanıt otomatik gönderilir ve süre kontrolü backend'de yapılır. Tur sonunda sonuç gösterilir, oyuncu adı girilirse sunucu tarafından hesaplanan skor kaydedilir ve ilk 10 skor listelenir.

Backend varsayılan olarak `http://127.0.0.1:8000` adresinde çalışmalıdır. Başlangıç kategorileri ve soruları backend deposundaki `python manage.py seed_rapidquiz` komutuyla yüklenir.

## Komutlar

- `npm run dev` geliştirme sunucusunu başlatır.
- `npm run build` TypeScript denetimini yapıp üretim derlemesi alır.
- `npm run preview` üretim derlemesini yerelde görüntüler.
