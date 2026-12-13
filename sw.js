// Yksinkertainen offline-välimuisti: sovellus toimii myös ilman verkkoa.
const CACHE = 'lily-v11';
const ASSETS = ['./', 'index.html', 'styles.css', 'app.js', 'manifest.webmanifest',
  'icons/logo.png', 'icons/favicon-32.png', 'icons/apple-touch-icon.png', 'icons/icon-192.png', 'icons/icon-512.png'];

// GitHub Pages sallii selaimen pitää tiedostot välimuistissa 10 min (max-age=600).
// 'no-cache' tarkistaa aina palvelimelta, onko tiedosto muuttunut, joten päivitys näkyy heti.
const fresh = (url) => fetch(new Request(url, { cache: 'no-cache' }));

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => Promise.all(ASSETS.map((a) => fresh(a).then((res) => { if (res.ok) return c.put(a, res); }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Verkko ensin, välimuisti varalla: päivitykset näkyvät heti kun verkko on saatavilla.
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fresh(e.request.url)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('index.html')))
  );
});
