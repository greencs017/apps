/* Lanzador de Nuestro Bebé.
 * - Permite instalarla como aplicación en Android (Chrome pide un service worker).
 * - Guarda el lanzador en el celular para que abra aunque no haya señal: primero intenta la red
 *   (para recibir arreglos) y, si no hay, usa lo guardado. La app de adentro tiene su propia copia
 *   y los datos quedan en el celular. */
const CACHE = 'nb-lanzador-v1';
const SHELL = ['./', './index.html', './fit.js?v=1', './family-flag.js?v=3', './manifest.webmanifest?v=2', './icon-180.png?v=1', './icon-192.png?v=1',
  '../access-bridge.js?v=20261117-bebe3', '../install-guide.js?v=20261006-install3', '../sin-rebote.js?v=1'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('nb-lanzador-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(fetch(req).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return r;
  }).catch(() => caches.match(req, { ignoreSearch: req.mode === 'navigate' }).then(r => r || (req.mode === 'navigate' ? caches.match('./index.html') : undefined))
    .then(r => r || new Response('', { status: 504 }))));
});
