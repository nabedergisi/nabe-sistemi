const CACHE_NAME = 'nabe-sistemi-shell-v29';
const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.json?v=18',
  './css/styles.css?v=24',
  './icons/wp-wallpaper-dark.png?v=8',
  './js/themes.js?v=8',
  './js/db.js',
  './js/github.js',
  './js/store.js?v=16',
  './js/demo.js?v=14',
  './js/app.js?v=27',
  './icons/icon-192.png?v=16',
  './icons/icon-512.png?v=16',
  './icons/icon-maskable-192.png?v=16',
  './icons/icon-maskable-512.png?v=16'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.hostname === 'api.github.com') return;

  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
    );
  }
});
