'use strict';
// Hace que la página abra aunque no haya internet y muestra los avisos de la escuela.
// Siempre va primero a la red: lo guardado solo se usa sin conexión, así una versión nueva se ve enseguida.
// Los datos de las familias no pasan por aquí.
const CAJA = 'dojang-1';
const PAGINAS = {
  '/': ['familia', 'pagar', 'entrada'],
  '/maestro/': ['escuela', 'comunica', 'padres']
};

self.addEventListener('install', (e) => {
  const inicio = new URL(self.registration.scope).pathname;
  const archivos = [inicio, '/css/app.css', '/assets/logo-mdk.png', '/assets/logo-moonmoowon.png', ...['nucleo', 'hojas', 'telefono', 'recibo', ...(PAGINAS[inicio] || []), 'app'].map(n => `/js/${n}.js`)];
  e.waitUntil(caches.open(CAJA).then(c => Promise.allSettled(archivos.map(a => c.add(a)))));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const c of await caches.keys()) if (c !== CAJA) await caches.delete(c);
  await self.clients.claim();
})()));

self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  // Una dirección con ?cobro=… es la misma página: se guarda sin eso
  const clave = u.origin + u.pathname;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok && r.type === 'basic') { const copia = r.clone(); e.waitUntil(caches.open(CAJA).then(c => c.put(clave, copia))); }
    return r;
  }).catch(async (x) => { const g = await caches.match(clave); if (g) return g; throw x; }));
});

self.addEventListener('push', (e) => {
  let m = {}; try { m = e.data.json(); } catch (_) {}
  e.waitUntil(Promise.all([
    self.registration.showNotification(m.titulo || 'MMW MDK La Industrial', { body: m.texto || '', tag: m.etiqueta || undefined, icon: '/assets/icono-192.png', lang: 'es', data: { url: m.url || '/' } }),
    abiertas().then(cs => cs.forEach(c => c.postMessage('hay-novedades')))
  ]));
});
const abiertas = async () => {
  const inicio = new URL(self.registration.scope).pathname, cs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  return cs.filter(c => new URL(c.url).pathname.startsWith('/maestro/') === (inicio === '/maestro/'));
};
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(abiertas().then(cs => cs.length ? cs[0].focus() : self.clients.openWindow(new URL(e.notification.data.url, self.location.origin).href)));
});
