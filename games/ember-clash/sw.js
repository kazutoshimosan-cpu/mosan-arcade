const CACHE = 'ember-clash-v2';
const ASSETS = [
  './', './index.html', './screen.css', './manifest.webmanifest',
  './icon-192.png', './icon-512.png', './icon-180.png',
  './src/combat.js', './src/controls.js', './src/audio.js', './src/stage.js',
  './src/fighters.js', './src/effects.js', './src/presentation.js',
  './src/scenes.js', './src/game.js', './touch.js', './cpu.js',
];
self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(ASSETS.map((a) => c.add(a).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy));
      return res;
    }))
  );
});
