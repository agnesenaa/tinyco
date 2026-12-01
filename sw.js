const CACHE_NAME = 'tinyco-pwa-v9';

const PRECACHE_URLS = [
  './',
  './index.html',
  './manifest.json',
  './product/index.html',
  './shop/index.html',
  './cart/index.html',
  './contact/index.html',
  './sample-page/index.html',
  './best-seller/index.html',
  './keychains/index.html',
  './mirror/index.html',
  './bros/index.html',
  './clawclip/index.html',
  './hairclip/index.html',
  './hairband/index.html',
  './bouquet/index.html',
  './assets/css/style.css',
  './assets/js/data.js',
  './assets/js/app.js',
  './assets/images/tinyco-logo.png',
  './assets/images/hero-bg.jpg',
  './assets/images/icon-192.png',
  './assets/images/icon-512.png',
  './assets/images/hero-craft.svg',
  './assets/images/cat-keychain.svg',
  './assets/images/cat-mirror.svg',
  './assets/images/cat-bros.svg',
  './assets/images/cat-clawclip.svg',
  './assets/images/cat-hairclip.svg',
  './assets/images/cat-hairband.svg',
  './assets/images/cat-bouquet.svg',
  './assets/images/xmas-tree.svg',
  './assets/images/xmas-hairband.svg',
  './assets/images/xmas-hairclip.svg',
  './assets/images/custom-sample.svg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_URLS).catch(() => Promise.resolve());
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) {
        // Stale-while-revalidate for local assets
        fetch(event.request)
          .then((fresh) => {
            if (fresh && fresh.status === 200) {
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, fresh.clone()));
            }
          })
          .catch(() => {});
        return cached;
      }

      return fetch(event.request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        })
        .catch(() => {
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return new Response('Offline', { status: 503, statusText: 'Offline' });
        });
    })
  );
});
