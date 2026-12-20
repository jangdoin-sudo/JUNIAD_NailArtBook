const CACHE_NAME = 'nail-artbook-shell-v3';
const BASE_URL = new URL('./', self.location).pathname;
const SHELL = [
  BASE_URL,
  new URL('index.html', self.registration.scope).pathname,
  new URL('manifest.webmanifest?v=3', self.registration.scope).pathname,
  new URL('icons/icon-192-v3.png', self.registration.scope).pathname,
  new URL('icons/icon-512-v3.png', self.registration.scope).pathname,
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  if (new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;
        if (request.mode === 'navigate') return caches.match(new URL('index.html', self.registration.scope));
        return Response.error();
      }),
  );
});
