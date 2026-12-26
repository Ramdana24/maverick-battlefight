/* Ambil dari internet dulu (supaya update langsung masuk), pakai simpanan kalau offline. */
const CACHE = 'maverick-v65-vfx';
const scripts = async () => [...(await (await fetch('index.html', { cache: 'reload' })).text()).matchAll(/(?:src|href)="([^"#]+\.(?:js|css|png|webmanifest))"/g)].map(m => m[1]);
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  const list = ['./', 'index.html', ...await scripts(), ...['tanker', 'striker', 'controller', 'support'].map(n => `assets/rosters/${n}.jpeg`)];
  await Promise.all(list.map(u => c.add(u).catch(() => {})));
})()); });
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok && r.status === 200) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
