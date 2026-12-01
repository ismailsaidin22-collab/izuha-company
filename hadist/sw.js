/* Service worker GAME HAFALAN HADIST.
   Setiap kali index.html diganti, naikkan angka VERSI (hadist-v2, hadist-v3, ...). */
const VERSI = 'hadist-v1';
const INTI = [
  './',
  './index.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(VERSI).then(function (cache) {
      // satu per satu supaya satu file hilang tidak menggagalkan semuanya
      return Promise.all(INTI.map(function (u) {
        return cache.add(u).catch(function () {});
      }));
    })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (names) {
      return Promise.all(names.filter(function (n) {
        return n.indexOf('hadist-') === 0 && n !== VERSI;
      }).map(function (n) { return caches.delete(n); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Firebase, WhatsApp, Maps tidak disimpan

  // Halaman: ambil yang terbaru dulu, kalau offline pakai simpanan
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        const salinan = res.clone();
        caches.open(VERSI).then(function (c) { c.put('./index.html', salinan); });
        return res;
      }).catch(function () {
        return caches.match('./index.html').then(function (r) { return r || caches.match('./'); });
      })
    );
    return;
  }

  // File lain (ikon, manifest): pakai simpanan, perbarui di belakang layar
  e.respondWith(
    caches.match(req).then(function (cached) {
      const ambil = fetch(req).then(function (res) {
        if (res && res.ok) {
          const salinan = res.clone();
          caches.open(VERSI).then(function (c) { c.put(req, salinan); });
        }
        return res;
      }).catch(function () { return cached; });
      return cached || ambil;
    })
  );
});
