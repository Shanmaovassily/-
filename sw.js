const CACHE_NAME = 'cat-srr-v1';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './index.tsx',
  './App.tsx',
  './types.ts',
  './constants.ts',
  './services/storage.ts',
  './components/BlindTapCounter.tsx',
  './components/HistoryChart.tsx',
  './components/HistoryList.tsx',
  './components/RippleEffect.tsx',
  './manifest.json',
  './icon.svg'
];

// Install Event: Cache core assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    })
  );
  self.skipWaiting();
});

// Activate Event: Clean up old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Fetch Event: Network First, fallback to Cache (Stale-while-revalidate strategy logic)
// For a critical app like this, we want to ensure it loads even if offline.
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Handle external CDN requests (esm.sh, tailwind, fonts)
  if (url.origin !== self.location.origin) {
    event.respondWith(
      caches.match(event.request).then((cachedResponse) => {
        // Return cached response immediately if available
        const fetchPromise = fetch(event.request).then((networkResponse) => {
          // Update cache with new response
          if (networkResponse && networkResponse.status === 200 && networkResponse.type === 'basic' || networkResponse.type === 'cors') {
             const responseToCache = networkResponse.clone();
             caches.open(CACHE_NAME).then((cache) => {
               cache.put(event.request, responseToCache);
             });
          }
          return networkResponse;
        }).catch(() => {
           // Network failed, nothing to do here as we rely on cache match below or final fallback
        });

        return cachedResponse || fetchPromise;
      })
    );
    return;
  }

  // Handle local requests
  event.respondWith(
    caches.match(event.request).then((response) => {
      return response || fetch(event.request).catch(() => {
        // If both fail and it's a navigation request, return index.html (SPA Fallback)
        if (event.request.mode === 'navigate') {
          return caches.match('./index.html');
        }
      });
    })
  );
});