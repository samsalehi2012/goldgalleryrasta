/* Rasta PWA service worker.
   Pages, scripts and styles: network first (checked with the server every time, so an update shows on the very next visit); the cached copy only when offline.
   index.html and admin.html load scripts as file.js?v=N (scripts/release.py), so a new page never gets old scripts from the browser's memory.
   Images and fonts: cache first (every release has a new VERSION, which empties the cache). Video: always the network. */
const VERSION = 'rasta-v73';
const SHELL = [
  './',
  './index.html',
  './assets/js/data.js',
  './assets/js/atelier.js',
  './assets/js/atelier-store.js',
  './assets/js/finance.js',
  './assets/js/season.js',
  './assets/js/pinfo.js',
  './assets/js/finance-store.js',
  './assets/css/atelier.css',
  './assets/css/finance.css',
  './assets/css/season.css',
  './assets/css/pinfo.css',
  './assets/css/desk.css',
  './manifest.webmanifest',
  './assets/img/logo.svg',
  './assets/fonts/vazirmatn-arabic.woff2',
  './assets/fonts/vazirmatn-latin.woff2',
  './assets/icons/icon-192.png',
  './assets/icons/apple-touch-icon.png',
  './assets/img/hero_d.webp',
  './assets/img/poster_hero.webp'
];

const CODE = /(?:\/|\.html|\.js|\.css|\.json|\.webmanifest)$/;
const keep = (key, res) => { if (res && res.ok && res.type === 'basic') { const copy = res.clone(); return caches.open(VERSION).then((c) => c.put(key, copy)).then(() => res, () => res); } return res; };

self.addEventListener('install', (event) => {
  // cache: 'reload' skips the browser's HTTP cache, so a new release never stores the files of the old one
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// the page asks which release this is, to reload only when it is older
self.addEventListener('message', (event) => { if (event.data === 'version' && event.ports && event.ports[0]) event.ports[0].postMessage(VERSION); });

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('.mp4')) return; // range requests: leave video to the network

  if (req.mode === 'navigate') {
    const page = /\/admin\.html$/.test(url.pathname) ? './admin.html' : './index.html';
    event.respondWith(
      fetch(url.href, { cache: 'no-cache', credentials: 'same-origin', redirect: 'manual' })
        .then((res) => keep(page, res))
        .catch(() => caches.match(page).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }

  if (CODE.test(url.pathname)) {
    event.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then((res) => keep(req, res))
        .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || Response.error())) // ?v= addresses fall back to the copy kept at install
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((hit) => hit || fetch(req).then((res) => keep(req, res)))
  );
});
