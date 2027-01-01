// Guarda la app para abrirla sin internet. Con conexión siempre usa la versión más nueva.
const CACHE = 'mi-control';
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'fredoka.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const big = /pdf\..*mjs$|\/ocr\//.test(url.pathname); if (big) { const hit = await cache.match(key); if (hit) return hit; } // el lector de PDF es grande y no cambia
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), e.request.mode === 'navigate' ? 4000 : big ? 600000 : 60000);
    try { const r = await fetch(e.request.url, { signal: stop.signal, cache: 'no-cache' }); if (r.ok) await cache.put(key, r.clone()); return r; }
    catch (err) { return (await cache.match(key)) || Response.error(); }
    finally { clearTimeout(timer); }
  })());
});
// Compara la versión abierta con la publicada y avisa a la app
self.addEventListener('message', e => {
  if (e.data?.type !== 'check') return;
  e.waitUntil((async () => {
    try {
      const r = await fetch('./', { cache: 'no-cache' }), copy = r.clone(), v = (await r.text()).match(/const VERSION = '([^']+)'/)?.[1]; if (!r.ok || !v) throw 0;
      if (v !== e.data.version) await (await caches.open(CACHE)).put('./', copy);
      e.source.postMessage(v === e.data.version ? { type: 'same' } : { type: 'update', version: v });
    } catch (_) { e.source.postMessage({ type: 'error' }); }
  })());
});
