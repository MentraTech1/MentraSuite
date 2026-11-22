/* =========================================================
   MentraSuite Service Worker
   - precaches the shell (tolerant: one missing file never breaks install)
   - pages: network-first (fresh when online) → cache fallback offline
   - static assets: stale-while-revalidate
   - fonts / remote images: runtime cache with a size cap
   Bump VERSION whenever you ship new files.
   ========================================================= */
const VERSION = 'v2';
const CORE_CACHE = 'mentrasuite-core-' + VERSION;
const RUNTIME_CACHE = 'mentrasuite-runtime-' + VERSION;
const RUNTIME_MAX = 80;

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './assets/hub.css',
  './assets/hub.js',
  './icon.png',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './favicon.svg',
  // games (any that don't exist yet are simply skipped)
  './Mentra-2048/index.html',
  './Mentra-2048/style/main.css',
  './Mentra-2048/js/keyboard_input_manager.js',
  './Mentra-2048/js/html_actuator.js',
  './Mentra-2048/js/grid.js',
  './Mentra-2048/js/tile.js',
  './Mentra-2048/js/local_storage_manager.js',
  './Mentra-2048/js/game_manager.js',
  './Mentra-2048/js/application.js',
  './Mentra-2048/js/mentra.js',
  './Mentra-PacMan/index.html',
  './Mentra-TRex/index.html',
  './Mentra-Bird/index.html',
  './Mentra-Box/index.html',
  './Mentra-Space/index.html',
  './Mentra-Tetris/index.html',
  './Mentra-Memory/index.html',
  './Mentra-Snack/index.html'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CORE_CACHE);
    await Promise.all(CORE_ASSETS.map(async (url) => {
      try {
        const res = await fetch(new Request(url, { cache: 'reload' }));
        if (res && res.ok) await cache.put(url, res);
      } catch (e) { /* offline or missing — skip */ }
    }));
    // No skipWaiting here: the page offers "Refresh" so a game is never reloaded mid-play.
  })());
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keep = [CORE_CACHE, RUNTIME_CACHE];
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith('mentrasuite') && !keep.includes(n)).map((n) => caches.delete(n)));
    if (self.registration.navigationPreload) { try { await self.registration.navigationPreload.enable(); } catch (e) {} }
    await self.clients.claim();
  })());
});

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length > max) await Promise.all(keys.slice(0, keys.length - max).map((k) => cache.delete(k)));
}

async function networkFirst(event) {
  const req = event.request;
  try {
    const preload = await event.preloadResponse;
    const res = preload || await fetch(req);
    if (res && res.ok) {
      const copy = res.clone();
      caches.open(CORE_CACHE).then((c) => c.put(req, copy));
    }
    return res;
  } catch (err) {
    const cached = await caches.match(req, { ignoreSearch: true });
    if (cached) return cached;
    const shell = await caches.match('./index.html');
    if (shell) return shell;
    return new Response('<h1>Offline</h1>', { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  }
}

async function staleWhileRevalidate(req, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(req);
  const network = fetch(req).then((res) => {
    // cache OK responses and opaque (cross-origin no-cors: fonts, images)
    if (res && (res.ok || res.type === 'opaque')) {
      cache.put(req, res.clone()).then(() => cacheName === RUNTIME_CACHE && trim(RUNTIME_CACHE, RUNTIME_MAX));
    }
    return res;
  }).catch(() => null);
  if (cached) { network.catch(() => {}); return cached; }
  const res = await network;
  return res || new Response('', { status: 504, statusText: 'Offline' });
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (!/^https?:$/.test(url.protocol)) return;

  // HTML pages
  if (req.mode === 'navigate') {
    event.respondWith(networkFirst(event));
    return;
  }

  // same-origin static files (css/js/icons/json…) → keep in the core cache
  if (url.origin === self.location.origin) {
    event.respondWith(staleWhileRevalidate(req, CORE_CACHE));
    return;
  }

  // cross-origin: Google Fonts, Unsplash covers, etc.
  event.respondWith(staleWhileRevalidate(req, RUNTIME_CACHE));
});
