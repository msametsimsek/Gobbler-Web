# Göbbler Servis – Web V2

Megriva tarafından geliştirilen Göbbler filo ve satış sonrası yönetim panelinin bağımsız tarayıcı sürümü. Mobil proje değiştirilmemiştir. React, TypeScript, Vite, Lucide React, Axios, SignalR ve Orval kullanılır; Expo, React Native Web ve native SVG bağımlılıkları yoktur.

## Geliştirme
Node 22.13+, 24.3+ veya 26+ kullanın. Eski web projesinin üzerine dosya çıkarmak yerine yeni klasörde kurulum yapın.

```bash
cd Gobbler-Web-V2
npm ci
npm run dev
```

Adres: http://127.0.0.1:5173. Vite, /gobbler/ isteklerini gateway'e iletir. Giriş bilgileri kaynak koda gömülmemiştir; test hesabıyla giriş yapılır. Hesapsız inceleme için giriş ekranındaki sunum ortamını seçin.

```bash
npm run api:generate
npm run typecheck
npm test
npm run test:render
npm run build
npm run preview
```

## Mimari
- `src/web/`: bağımsız web giriş ekranı, panel düzeni ve tarayıcıya özgü yerleşim.
- `src/components/`, `src/screens/`: ortak bileşenler ve işlevsel ekranlar.
- `src/domain/`, `src/store/`: iş kuralları, rol kapsamı, demo ve canlı durum yönetimi.
- `src/services/api/` ve `src/services/generated/`: servis erişimi ve Orval üretimi.
- `openapi/gobbler-service.json`: mevcut GobblerService.API v1 sözleşme snapshot'ı, 45 operasyon.
- `src/web.css`: duyarlı web arayüzü ve renk sistemi; aktif menü metni beyazdır.

Tasarım: masaüstünde sabit sol navigasyon, hesap ve bağlantı durumu bulunan üst çubuk, özet kartları, grafikler, tablolarda filtre/arama/sayfalama ve detay/form ekranları. Dar ekranlarda açılır yan menü ve yatay kaydırılabilir tablolar. Mobil V9 ile bire bir ekran eşlemesi veya animasyonlu splash zorunluluğu yoktur.

## API ve sunum ortamı

| Özellik | Kaynak |
| --- | --- |
| Giriş, filo, cihaz, telemetri, olay, bakım, rapor ve katalog işlemleri | Mevcut gerçek servis sözleşmesi |
| Bayi sipariş/yedek parça/garanti, saha iş emirleri ve çevrimdışı demo eşitleme | Yerel demo, gateway'e yazılmaz |
| Demo roller ve kayıtlar | Tarayıcı localStorage; canlı veriden ayrıdır |

Orval yapılandırması `orval.config.cjs`; üretim dosyaları elle değiştirilmez. Yeni backend sözleşmesi geldiğinde doğrulanmış OpenAPI JSON snapshot'ını güncelleyin ve `npm run api:generate` çalıştırın. Bu teslimde yeni canlı Swagger snapshot'ı çekilmedi.

JWT + refresh token bellek içinde tutulur; URL, localStorage, sessionStorage veya service worker'a yazılmaz. Sayfa yenilenirse canlı giriş tekrar gerekir. Kalıcı güvenli oturum için backend ile HttpOnly/Secure/SameSite cookie tabanlı oturum ayrı tasarlanmalıdır.

Service worker yalnızca statik uygulama dosyalarını önbelleğe alır. Gerçek API yanıtları veya oturum bilgileri saklanmaz. Başarılı ilk çevrimiçi ziyaret ve service worker kurulumu sonrası demo çevrimdışı açılabilir. Demo eşitleme gerçek sunucu eşitlemesi değildir. Tarayıcı verisini silmek demo kayıtlarını kaldırır.

## Yayın – gobbler.megriva.com

1. Backend yöneticisi DNS, HTTPS ve Nginx vhost'u hazırlasın.
2. `docs/nginx-gobbler.conf` örneğini mevcut vhost'a uyarlasın. /gobbler/ yolunun API ve WebSocket/SignalR proxy'si için korunması zorunludur.
3. `npm run build` sonrasında dist klasörünün **içeriğini** web root'a yükleyin. Gobbler-Web-V2-Dist.zip hazır statik çıktıdır; kökünde index.html bulunur.
4. Sunucu yöneticisi `nginx -t` ile doğrulayıp reload etsin.
5. Sunum ve yetkili test hesabıyla giriş, filo, makine detayı, bağlantı durumu, bakım ve rol kapsamı kontrol edilsin.

Uygulama API'yi aynı origin üzerinden kullanır: /gobbler/api/...; hub: /gobbler/forklift-hub. Yalnızca statik dosya yüklemek canlı API için yeterli değildir.

Bu bir sunum prototipidir. Noindex erişim kontrolü değildir. Herkese açmadan önce marka/katalog görselleri için kullanım izni ve test ortamı erişimini doğrulayın.

## Doğrulama
`docs/TEST-SONUCLARI.md` dosyasına bakın. Canlı gateway'e giriş veya veri yazma yapılmadı; bu ortamda gerçek tarayıcı görsel ve etkileşim doğrulaması tamamlanamadı.
# Gobbler-Web
