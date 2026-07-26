/*
 * OutTheGroupchat service worker — minimal offline shell.
 *
 * Strategy:
 *  - Precache a tiny app shell (offline fallback + brand mark) on install.
 *  - Navigation requests: network-first, falling back to the cached offline
 *    shell when the network is unavailable (so a cold launch offline still
 *    renders something instead of the browser error page).
 *  - Static same-origin GETs (fonts, svg, css, js chunks): stale-while-revalidate.
 *  - Everything else (API calls, cross-origin, non-GET): pass straight through
 *    to the network — we never cache authenticated/dynamic data.
 *
 * Intentionally dependency-free (no Workbox) to avoid adding a build step.
 */

const CACHE_VERSION = 'otg-shell-v1';
const OFFLINE_URL = '/offline.html';
const PRECACHE_URLS = [OFFLINE_URL, '/logo-mark.svg', '/manifest.json'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => key !== CACHE_VERSION).map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

function isStaticAsset(url) {
  return /\.(?:js|css|woff2?|ttf|svg|png|ico|webp|jpg|jpeg)$/i.test(url.pathname);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Never touch non-GET or cross-origin or API requests.
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  // Navigations: network-first with offline-shell fallback.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(() =>
        caches.match(OFFLINE_URL).then((cached) => cached || Response.error())
      )
    );
    return;
  }

  // Static assets: stale-while-revalidate.
  if (isStaticAsset(url)) {
    event.respondWith(
      caches.open(CACHE_VERSION).then((cache) =>
        cache.match(request).then((cached) => {
          const network = fetch(request)
            .then((response) => {
              if (response && response.status === 200) {
                cache.put(request, response.clone());
              }
              return response;
            })
            .catch(() => cached);
          return cached || network;
        })
      )
    );
  }
});
