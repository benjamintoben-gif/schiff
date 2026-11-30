// Rhein-Navigation – macht die Seite installierbar und hält die App offline bereit.
// Eigene Dateien: erst aus dem Netz (immer aktuell), ohne Netz aus dem Speicher.
const SPEICHER = 'rheinplaner-v2';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(SPEICHER).then(c => c.addAll(['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'])).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;   // Karten, Pegel usw. direkt aus dem Netz
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const kopie = r.clone(); caches.open(SPEICHER).then(c => c.put(e.request, kopie)); }
    return r;
  }).catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match('./index.html'))));
});
