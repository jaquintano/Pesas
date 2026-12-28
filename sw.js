// Guarda la app, las fotos y las voces para usarlas sin conexión.
// Una versión nueva baja solo el código: las fotos y voces ya guardadas se copian de la anterior y las que
// falten se bajan después, de una en una. Si cambias una foto, una voz o un vídeo, ponle otro nombre.
importScripts('version.js', 'ejercicios.js', 'frases.js', 'voz.js');
const CACHE = 'pesas-' + VERSION;
const CODIGO = ['./', 'index.html', 'estilos.css', 'version.js', 'ejercicios.js', 'sesion.js', 'musica.js', 'spotify.js', 'frases.js', 'voz.js', 'app.js', 'manifest.webmanifest', 'icono.svg'];
const MEDIOS = [...textosVoz().map(audioDe), ...EJERCICIOS.filter(e => e.v).flatMap(e => [`${VIDEOS}${e.v}.jpg`, `${VIDEOS}${e.v}.mp4`]),
  ...new Set(EJERCICIOS.filter(e => e.f).flatMap(e => (e.fr || [0, 1]).map(n => `${FOTOS}${e.f}-${n}.jpg`)))];
const nuestras = async () => (await caches.keys()).filter(k => k.startsWith('pesas-') && k !== CACHE);

async function instalar() {
  const c = await caches.open(CACHE);
  await c.addAll(CODIGO.map(u => new Request(u, { cache: 'reload' })));
  for (const k of await nuestras()) {
    const vieja = await caches.open(k);
    await Promise.all(MEDIOS.map(async u => { const r = await vieja.match(u); if (r) await c.put(u, r); }));
  }
  await self.skipWaiting();
}
self.addEventListener('install', ev => ev.waitUntil(instalar()));
self.addEventListener('activate', ev => ev.waitUntil(nuestras()
  .then(ks => Promise.all(ks.map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', ev => {
  if (ev.request.method !== 'GET' || !ev.request.url.startsWith(self.location.origin)) return;
  ev.respondWith(caches.open(CACHE).then(c => c.match(ev.request, { ignoreSearch: true })).then(r => r ? trozo(ev.request, r) : fetch(ev.request)));
});
// Los vídeos se piden por trozos: sin esto no se puede saltar a otro punto ni repetirlos sin conexión.
async function trozo(peticion, r) {
  const m = /^bytes=(\d+)-(\d*)$/.exec(peticion.headers.get('range') ?? '');
  if (!m) return r;
  const b = await r.blob(), desde = +m[1], hasta = Math.min(m[2] ? +m[2] : Infinity, b.size - 1);
  if (desde > hasta) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${b.size}` } });
  return new Response(b.slice(desde, hasta + 1), { status: 206, headers: {
    'Content-Type': r.headers.get('Content-Type') ?? 'video/mp4', 'Content-Length': hasta - desde + 1, 'Content-Range': `bytes ${desde}-${hasta}/${b.size}`, 'Accept-Ranges': 'bytes' } });
}

// Al abrir la app se baja lo que falte (también si otra app de la misma dirección borró la caché).
// Cada archivo se guarda por separado: si se corta, la próxima vez sigue donde iba.
let completando = null;
async function completar() {
  const c = await caches.open(CACHE), hay = new Set((await c.keys()).map(r => r.url));
  const faltan = [...CODIGO, ...MEDIOS].filter(u => !hay.has(new URL(u, self.location).href));
  const cola = [...faltan];
  let fallos = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let u; (u = cola.shift());) await c.add(u).catch(() => { fallos++; });
  }));
  return { faltaban: faltan.length, fallos };
}
self.addEventListener('message', ev => {
  if (ev.data !== 'completar') return;
  completando ??= completar().finally(() => { completando = null; });
  ev.waitUntil(completando.then(r => ev.source?.postMessage(r)).catch(() => {}));
});
