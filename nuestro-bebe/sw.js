/* Lanzador de Nuestro Bebé: permite instalarla como aplicación en Android (Chrome pide un service worker).
 * No guarda nada: siempre usa la red; sin conexión muestra un aviso simple. La app real vive en Vercel. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).catch(() => new Response(
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Nuestro Bebé</title>' +
    '<body style="margin:0;display:grid;place-items:center;height:100vh;background:#E7F4EE;color:#0B7353;font:600 18px -apple-system,sans-serif;text-align:center;padding:24px">Sin conexión. Nuestro Bebé se abrirá cuando vuelva internet.</body>',
    { headers: { 'content-type': 'text/html; charset=utf-8' } })));
});
