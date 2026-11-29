try { localStorage.setItem('greenapps.family.nuestro-bebe', '1'); } catch (_) {}
// Service worker propio del lanzador: con él, Android ofrece «Instalar aplicación» apenas se abre el enlace.
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js?v=2', { scope: './' }).catch(() => {});
}
