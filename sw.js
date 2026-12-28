// Guarda la app y todas las fotos al instalarse. Al cambiar algo, sube la versión.
importScripts('ejercicios.js', 'frases.js', 'voz.js');
const CACHE = 'pesas-9';
const ARCHIVOS = ['./', 'index.html', 'estilos.css', 'ejercicios.js', 'sesion.js', 'musica.js', 'spotify.js', 'frases.js', 'voz.js', 'app.js', 'manifest.webmanifest', 'icono.svg',
  ...textosVoz().map(audioDe),
  ...new Set(EJERCICIOS.filter(e => e.f).flatMap(e => (e.fr || [0, 1]).map(n => `${FOTOS}${e.f}-${n}.jpg`)))];
self.addEventListener('install', ev => ev.waitUntil(caches.open(CACHE)
  .then(c => c.addAll(ARCHIVOS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', ev => ev.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('pesas-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', ev => {
  if (ev.request.method !== 'GET' || !ev.request.url.startsWith(self.location.origin)) return;
  ev.respondWith(caches.open(CACHE).then(c => c.match(ev.request, { ignoreSearch: true })).then(r => r || fetch(ev.request)));
});
