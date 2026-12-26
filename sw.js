const C = 'att-v2';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
// show the saved copy at once, fetch the new one in the background
self.addEventListener('fetch', e => {
  const q = e.request;
  if (q.method !== 'GET' || new URL(q.url).origin !== location.origin) return;
  const cache = caches.open(C);
  const net = fetch(q, { cache: 'no-cache' }).then(async r => {
    if (r.ok) await (await cache).put(q, r.clone());
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  e.respondWith(cache.then(c => c.match(q)).then(hit => hit || net));
});
