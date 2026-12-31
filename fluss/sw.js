// Fluss-Navigation – macht die Seite installierbar und hält die App offline bereit.
// Eigene Dateien: erst aus dem Netz (immer aktuell), ohne Netz aus dem Speicher.
const SPEICHER = 'fluss-navigation-v1';
self.addEventListener('install', e => {
  e.waitUntil(caches.open(SPEICHER).then(c => c.addAll(['./', './index.html', './gewaesser.js', './eigenes.js', './gewaesser.json', '../netz.json', './manifest.webmanifest', './icon-192.png', './icon-512.png'])).catch(() => {}));
  self.skipWaiting();
});
// Eigene alte Speicher beim Aktivieren löschen, die der Rhein-Navigation nicht anfassen
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(namen => Promise.all(namen.filter(n => n.startsWith('fluss-') && n !== SPEICHER).map(n => caches.delete(n)))).then(() => self.clients.claim())
));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;   // Karten, Pegel usw. direkt aus dem Netz
  // no-cache: immer beim Server nachfragen, sonst zeigt das Handy bis zu 10 Minuten den alten Stand
  e.respondWith(fetch(url.href, {cache: 'no-cache'}).then(r => {
    if (r.ok) { const kopie = r.clone(); caches.open(SPEICHER).then(c => c.put(e.request, kopie)); }
    return r;
  }).catch(() => caches.open(SPEICHER).then(c => c.match(e.request, {ignoreSearch: true})).then(r => r || caches.open(SPEICHER).then(c => c.match('./index.html')))));
});
