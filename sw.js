// Puffkin service worker: caches the app's own files so it opens offline.
// It never sees or stores your entries (those live in localStorage).
// Only the files listed below are ever cached, and only successful responses,
// so odd URLs (e.g. random query strings) can't fill up the cache.
const CACHE = 'puffkin-v28';
const FILES = [
  './', './index.html', './manifest.webmanifest', './css/app.css',
  './js/app.js', './js/store.js', './js/themes.js', './js/characters.js', './js/icons.js',
  './js/ui.js', './js/preload.js', './js/activities.js', './js/guide-content.js',
  './js/lines.js', './js/games.js', './js/goodmate.js', './js/buddy.js', './js/onboarding.js', './js/feedback.js', './js/config.js', './js/partners.js',
  './js/insights.js', './js/products.js', './js/legal.js', './js/progress.js', './js/splash.js', './js/sound.js', './js/platform.js', './js/hero.js', './js/nicknames.js', './js/native.js', './js/reminders.js', './js/howto.js', './js/voice.js',
  './assets/icon-180.png', './assets/icon-192.png', './assets/icon-512.png',
  './assets/icon.svg', './assets/fonts/fredoka-latin.woff2', './assets/fonts/nunito-latin.woff2',
];
const ALLOWED = new Set(FILES.map((f) => new URL(f, self.location).pathname));

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

// Network first (so updates arrive), fall back to cache when offline.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const known = ALLOWED.has(url.pathname);
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (known && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(url.pathname, copy));
        }
        return res;
      })
      .catch(() => caches.match(known ? url.pathname : './index.html').then((r) => r || caches.match('./index.html')))
  );
});
