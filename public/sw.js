/* Wanderbook Atlas — Zero-Maintenance Auto-Updating Service Worker (Shared-Origin Safe) */
const CACHE_PREFIX = 'wanderbook-atlas-';
const CACHE_NAME = `${CACHE_PREFIX}shell-v2`;

// Install immediately without waiting for old tabs to close
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        cache.addAll(['./', './index.html', './manifest.webmanifest']).catch(() => undefined)
      )
      .then(() => self.skipWaiting())
  );
});

// Clean up ONLY older caches belonging to Wanderbook Atlas (never touch sibling apps on the same origin!)
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Only handle same-origin requests within this app's scope; never touch PeerJS, Google Fonts, or external APIs
  if (url.origin !== self.location.origin) return;

  // 1. HTML navigations & manifest: NETWORK-FIRST so deployments update automatically!
  if (
    request.mode === 'navigate' ||
    url.pathname.endsWith('/') ||
    url.pathname.endsWith('.html') ||
    url.pathname.endsWith('.webmanifest')
  ) {
    event.respondWith(
      fetch(request, { cache: 'no-cache' })
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() =>
          caches
            .match(request)
            .then((cached) => cached || caches.match('./index.html') || caches.match('./'))
        )
    );
    return;
  }

  // 2. Hashed immutable Vite bundles (/assets/*): Cache-First for instant launches
  if (url.pathname.includes('/assets/')) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((response) => {
            if (response && response.ok) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          })
      )
    );
    return;
  }

  // 3. Other static same-origin files (icons, favicon): Network-First with cache fallback
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});
