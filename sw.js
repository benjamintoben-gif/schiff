// Rhein-Navigation – macht die Seite installierbar und hält die App offline bereit.
// Eigene Dateien: erst aus dem Netz (immer aktuell), ohne Netz aus dem Speicher.
const SPEICHER = 'rhein-navigation-v3';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(SPEICHER).then(c => c.addAll(['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'])).catch(() => {}));
  self.skipWaiting();
});
// Alte Speicher (z. B. „rheinplaner-v2“) beim Aktivieren löschen
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(namen => Promise.all(namen.filter(n => n !== SPEICHER).map(n => caches.delete(n)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;   // Karten, Pegel usw. direkt aus dem Netz
  // no-cache: immer beim Server nachfragen, sonst zeigt das Handy bis zu 10 Minuten den alten Stand
  e.respondWith(fetch(url.href, {cache: 'no-cache'}).then(r => {
    if (r.ok) { const kopie = r.clone(); caches.open(SPEICHER).then(c => c.put(e.request, kopie)); }
    return r;
  }).catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match('./index.html'))));
});
