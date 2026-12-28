/* Keeps the whole site, game included, working without internet. Change VERSION whenever you change a file. */
const VERSION = 'drrakoi-3';
const FILES = [
  './',
  'index.html',
  '404.html',
  'offline.html',
  'site.webmanifest',
  'assets/css/style.css',
  'assets/fonts/host-grotesk.woff2',
  'assets/fonts/jersey-10.woff2',
  'assets/img/icon-512.png',
  'assets/img/icon.svg',
  'assets/js/config.js',
  'assets/js/game.js',
  'assets/js/main.js',
  'assets/js/pet.js',
  'assets/js/sound.js',
  'assets/vendor/ScrollTrigger.min.js',
  'assets/vendor/gsap.min.js',
  'assets/vendor/lenis.min.js'
];
self.addEventListener('install', e =>
  e.waitUntil(
    caches
      .open(VERSION)
      .then(c => c.addAll(FILES))
      .then(() => self.skipWaiting())
  )
);
self.addEventListener('activate', e =>
  e.waitUntil(
    caches
      .keys()
      .then(k => Promise.all(k.filter(n => n !== VERSION).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  )
);
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode === 'navigate') {
    e.respondWith(
      fetch(r).catch(
        async () => (await caches.match(r, { ignoreSearch: true })) || caches.match('offline.html')
      )
    );
    return;
  }
  e.respondWith(caches.match(r).then(c => c || fetch(r)));
});
