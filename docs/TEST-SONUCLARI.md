# Web V2.4 – Test sonuçları (23 Aralık 2026)

- Orval: mevcut OpenAPI snapshot'ından yeniden üretim başarılı (45 operasyon).
- TypeScript: başarılı.
- Birim/kontrat testleri: 51/51 başarılı. JWT/refresh, servis yolları, filtreler,
  rol kapsamı, çevrimdışı demo sırası, telemetri ve veri sunumu.
- Yerel HTTP entegrasyon testi: gerçek Vite proxy + yerel test sunucusu ile
  POST giriş gövdesi, 307 yönlendirme, Bearer, sorgu parametreleri, SignalR
  negotiate yolu ve cache-control doğrulandı. Gerçek gateway kullanılmadı.
- Geliştirme ve preview proxy ayarları, TLS ve WebSocket desteği doğrulandı.
  Gerçek SignalR WebSocket oturumu test edilmedi.
- SSR: 24 ekran, giriş, katalog fotoğrafları, duyarlı liste markup'ı ve
  rol kısıtı başarılı. Galeri kontrol butonları yok; zamanlayıcı, fare hover,
  sekme görünürlüğü, azaltılmış hareket ve cleanup için birim test başarılı.
- Vite production build: başarılı. Üretim JS içinde gateway.megriva.com
  adresi bulunmadığı ayrıca doğrulandı.
- npm ci --dry-run --offline --ignore-scripts: başarılı. Temiz klasörde gerçek
  offline npm ci denemesi, ws paketinin npm önbelleğinde bulunmaması nedeniyle
  tamamlanamadı (ENOTCACHED). İnternet erişimli Mac üzerinde npm ci çalıştırın.
- Nginx: doğrudan gateway'e gitmeyen proxy örneği dahil; sunucuda uygulanmadı.
- Gerçek tarayıcı görsel/etkileşim, canlı gateway oturumu ve cihaz telemetrisi
  bu ortamda yeniden doğrulanmadı. Yetkili kullanıcı yerelde test etmelidir.
- Mobil proje ve mevcut OpenAPI sözleşmesi değiştirilmedi.
