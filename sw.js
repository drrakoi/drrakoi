/* Keeps the whole site, game included, working without internet. Change VERSION whenever you change a file. */
const VERSION = 'drrakoi-19';
const FILES = [
  './',
  'index.html',
  '404.html',
  'offline.html',
  'site.webmanifest',
  'assets/css/base.css',
  'assets/css/components.css',
  'assets/css/game.css',
  'assets/css/choir.css',
  'assets/css/pet.css',
  'assets/css/sections.css',
  'assets/css/style.css',
  'assets/fonts/host-grotesk.woff2',
  'assets/fonts/jersey-10.woff2',
  'assets/js/config.js',
  'assets/js/choir/mount.js',
  'assets/js/game/engine.js',
  'assets/js/game/input.js',
  'assets/js/game/mount.js',
  'assets/js/game/renderer.js',
  'assets/js/main.js',
  'assets/js/page/contact.js',
  'assets/js/page/motion.js',
  'assets/js/page/ride.js',
  'assets/js/page/scrollbar.js',
  'assets/js/pet/actions.js',
  'assets/js/pet/controller.js',
  'assets/js/pet/customize.js',
  'assets/js/pet/sprites.js',
  'assets/js/shared/dom.js',
  'assets/js/shared/landscape.js',
  'assets/js/shared/storage.js',
  'assets/js/shared/theme.js',
  'assets/js/sound.js',
  'assets/vendor/ScrollTrigger.min.js',
  'assets/vendor/gsap.min.js',
  'assets/vendor/lenis.min.js',
  'favicon.ico',
  'assets/img/icon-64.png',
  'assets/img/icon-512.png',
  'assets/img/icon.svg'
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
      .then(k =>
        Promise.all(
          k.filter(n => n.startsWith('drrakoi-') && n !== VERSION).map(n => caches.delete(n))
        )
      )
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
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(c => c || fetch(r)));
});
