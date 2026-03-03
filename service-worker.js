// service-worker.js
// CineMate PWA Service Worker — caches app shell for offline use

const CACHE_NAME = 'cinemate-v1';

// App shell files to cache immediately on install
const APP_SHELL = [
  '/',
  '/index.html',
  '/css/style.css',
  '/js/tmdb.js',
  '/js/ui.js',
  '/js/main.js',
  '/manifest.json',
  'https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:ital,wght@0,300;0,400;0,500;1,300&display=swap'
];

// Install: cache the app shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(APP_SHELL).catch(() => {
        // Some resources may fail (e.g. Google Fonts offline) — that's OK
      });
    })
  );
  self.skipWaiting();
});

// Activate: clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch: network-first for TMDB API, cache-first for app shell
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Always go network for TMDB API (live data)
  if (url.hostname === 'api.themoviedb.org' || url.hostname === 'image.tmdb.org') {
    event.respondWith(
      fetch(event.request).catch(() => {
        // If offline and we have a cached version, use it
        return caches.match(event.request);
      })
    );
    return;
  }

  // Cache-first for everything else (app shell, fonts, CSS, JS)
  event.respondWith(
    caches.match(event.request).then((cached) => {
      return cached || fetch(event.request).then((response) => {
        // Cache successful GET responses
        if (response && response.status === 200 && event.request.method === 'GET') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return response;
      });
    })
  );
});
