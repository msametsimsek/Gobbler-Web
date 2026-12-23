# Web V2 – Test sonuçları (23 Aralık 2026)

- Orval üretimi: başarılı, mevcut snapshot'tan 45 OpenAPI operasyonu.
- TypeScript: başarılı.
- Birim/kontrat testleri: 47/47 başarılı. JWT/refresh, kesin servis yolları,
  filtreler, rol kapsamı, çevrimdışı demo sırası, iş kuralları ve veri sunumu.
- SSR render kontrolü: 24 ekran (12 demo, 12 canlı ekranın başlangıç durumu),
  giriş ve müşteri rolü erişim kısıtı başarılı. HTTP isteği göndermeden çalıştırıldı.
- Vite dependency optimizer: başarılı. React Native ve Expo zinciri kullanılmıyor.
- npm ci --dry-run --offline: başarılı. Kullanıcı Mac'inde gerçek temiz kurulum ayrıca yapılmalı.
- Vite production build: başarılı. Yaklaşık 155 KB gzip JavaScript, 4.65 KB gzip CSS.
  React, API, ikon ve uygulama ayrı JS parçalarıdır.
- Nginx yapılandırması: örnek dosya teslimde var; gerçek sunucuda uygulanmadı.
- Gerçek tarayıcı görsel/etkileşim ve PWA kurulumu bu ortamda doğrulanamadı.
- Gerçek gateway'e giriş, SignalR canlı bağlantısı ve veri yazma testi yapılmadı.
  Sunum öncesi yetkili test ortamında doğrulanmalıdır.
- Mobil kaynak proje değiştirilmedi; gerçek servis sözleşmesi değiştirilmedi.
