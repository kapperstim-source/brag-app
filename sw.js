/* Brag PWA service worker — app-shell cache, network-first voor de rest (Supabase blijft live) */
const CACHE = 'brag-v2';
const SHELL = ['./', './index.html', './manifest.webmanifest',
  './apple-touch-icon.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;                 // laat POST/PATCH (Supabase) altijd door
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;  // Supabase/CDN: gewoon netwerk, niet cachen

  // Navigaties: netwerk eerst, val terug op gecachte app-shell (offline)
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match('./index.html')));
    return;
  }
  // Eigen assets (icons/manifest): cache eerst, anders netwerk
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req)));
});
