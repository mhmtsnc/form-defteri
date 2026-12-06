/* Form Defteri service worker: uygulama dosyalarını önbelleğe alır, internetsiz çalışır. */
const CACHE = 'form-defteri-1.2.1';
const ASSETS = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css', 'css/fig.css',
  'js/data.js', 'js/foods-base.js', 'js/figures.js', 'js/store.js', 'js/app.js', 'js/plus.js',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(caches.match('index.html').then((r) => r || fetch(req)));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((r) => r || fetch(req)));
});
