
const CACHE = "gobbler-shell-bf649a49567158e7";
const ASSETS = ["/index.html","/icon.png","/icon-192.png","/icon-512.png","/manifest.webmanifest","/assets/api-vendor-Bq3l5nDo.js","/assets/gobbler-c320-BXVmYVpz.jpg","/assets/gobbler-c420-Dk0cERbm.jpg","/assets/gobbler-c430-DSXaCLXW.jpg","/assets/gobbler-c435-CAkEZfWW.jpg","/assets/gobbler-rt160-CtoJnaYn.jpg","/assets/gobbler-s160-Dds7ZgZQ.jpg","/assets/icon-DfyyLvkK.png","/assets/icons-DBfXXEfa.js","/assets/index-DPQjvsn1.js","/assets/index-InPzgfoj.css","/assets/react-vendor-DUiIdsIw.js"];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('gobbler-shell-') && k !== CACHE).map(k => caches.delete(k))))));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin || u.pathname.startsWith('/gobbler/')) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).catch(() => caches.open(CACHE).then(c=>c.match('/index.html'))));
  } else if (ASSETS.includes(u.pathname)) {
    e.respondWith(caches.open(CACHE).then(c => c.match(u.pathname)).then(r => r || fetch(e.request)));
  }
});
