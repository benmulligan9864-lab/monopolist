// ===== Offline support: keeps a copy of the game so it works without internet =====
// Bump VERSION whenever you change the game so players get the update.
const VERSION = 'monopolist-v3';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'style.css',
  'cities.js', 'industries.js', 'event-list.js',
  'config.js', 'util.js', 'sound.js', 'company.js', 'market.js', 'rivals.js', 'government.js',
  'life.js', 'events.js', 'game.js', 'charts.js', 'map.js', 'ui.js', 'online.js',
  'save.js', 'tutorial.js', 'app.js', 'main.js',
  'icon-192.png', 'icon-512.png', 'maskable-512.png', 'apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).pathname.includes('/api/')) return; // multiplayer always goes online
  // Use the network when possible (so updates show up), fall back to the saved copy when offline
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('index.html')))
  );
});
