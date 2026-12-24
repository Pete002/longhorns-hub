/* Offline support: keep a copy of the app on the device so it opens with no signal.
   Bump VERSION (and config.js version) whenever files change. List EVERY file the app needs in FILES. */
const VERSION = 'longhorns-hub-0.14.0';
const FILES = [
  './', 'index.html', 'styles.css', 'manifest.webmanifest',
  'js/config.js', 'js/core.js', 'js/api.js', 'js/app.js',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/longhorn.png', 'icons/crest.png'
];

self.addEventListener('install', e => {
  // cache: 'reload' skips the browser's own cache so a new version gets the new files, not old copies
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('longhorns-hub-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// (Photos and documents already opened are kept in 'lh-photos', which stays through updates. The PDF viewer in vendor/ is kept the first time it is used.)
// Cache first (works offline), refresh in the background when online. Data calls to Google are not cached here.
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => {
    const net = fetch(req).then(res => {
      // copy it straight away: once the page starts reading the answer it can no longer be copied
      if (res && res.ok) { const copy = res.clone(); e.waitUntil(caches.open(VERSION).then(c => c.put(req, copy)).catch(() => {})); }
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
