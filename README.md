# KENAN SOFTWARE 2026 — Canlı Haber Proxy

## Gerekenler
Node.js 18+ ve internet bağlantısı.

## Çalıştırma
1. ZIP dosyasını çıkar.
2. Terminalde proje klasörüne gir.
3. `npm install`
4. `npm start`
5. Tarayıcıda `http://localhost:3000` adresini aç.

HTML'yi dosyaya çift tıklayarak `file://` üzerinden açma. `/api/news` isteği Node sunucusuna gider; sayfa da bu sunucudan açılmalıdır.

## API uçları
- `GET /api/news` — RSS kaynaklarını birleştirip JSON döndürür.
- `GET /health` — sunucu sağlık kontrolü.

## Android
Yalnızca HTML dosyasını Chrome'da açmak proxy'yi çalıştırmaz. Android'de Termux gibi Node.js ortamında sunucuyu çalıştır veya projeyi Node.js destekleyen bir barındırma servisine dağıt.

Proxy yalnızca server.js içindeki sabit RSS adreslerini okur; istekten URL kabul etmez. RSS kaynakları değişebilir, geçici olarak erişilemeyebilir veya yayıncı tarafından engellenebilir. Gerçek haber alınamadığında sahte haber üretilmez.
