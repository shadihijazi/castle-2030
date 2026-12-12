const CACHE_NAME = 'castle-2030-tv-v2.0.3';
const LOCAL_ASSETS = [
  './',
  './index.html',
  './controller.html',
  './styles.css?v=2.0.3',
  './controller.css?v=2.0.3',
  './game.bundle.js?v=2.0.3',
  './controller.bundle.js?v=2.0.3',
  './manifest.webmanifest',
  './assets/icon.svg',
  './assets/icon.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(LOCAL_ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
      .then(() => self.clients.matchAll({ type: 'window', includeUncontrolled: true }))
      .then((clients) => {
        // Start the one-time refresh, but do not await navigation from inside
        // activation: doing so can deadlock the page waiting for this worker.
        clients.forEach((client) => client.navigate(client.url).catch(() => {}));
      })
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;

  if (event.request.mode === 'navigate') {
    const fallback = url.pathname.endsWith('/controller.html') ? './controller.html' : './index.html';
    event.respondWith(
      fetch(event.request, { cache: 'no-store' })
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(fallback, copy));
          }
          return response;
        })
        .catch(() => caches.match(fallback))
    );
    return;
  }

  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request).then((response) => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
      }
      return response;
    }))
  );
});
