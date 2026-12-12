// Offline support: keeps a copy of the app on the phone.
// When online, the app page always checks for the newest version first.
const CACHE = 'thai-app-v1';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => (k.startsWith('thai-quiz-v') || k.startsWith('thai-app-v')) && k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const isPage = e.request.mode === 'navigate';
  e.respondWith(caches.open(CACHE).then(async cache => {
    if (isPage) {
      // Newest version when online, saved copy when offline.
      try {
        const res = await Promise.race([
          fetch(e.request, { cache: 'no-store' }),
          new Promise((_, no) => setTimeout(() => no(new Error('slow')), 4000)) // weak signal: use saved copy
        ]);
        if (res && res.ok) cache.put('./index.html', res.clone());
        return res;
      } catch (err) {
        return (await cache.match('./index.html')) || (await cache.match('./')) || Response.error();
      }
    }
    const saved = await cache.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request).then(res => { if (res && res.ok) cache.put(e.request, res.clone()); return res; }).catch(() => saved);
    return saved || fresh;
  }));
});
