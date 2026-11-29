/* FacultyKart service worker: shows /offline.html when a page can't be loaded (no internet or site down).
   It never caches the app or API, so users always get the latest version when online. */
const CACHE = "fk-offline-v1";
const OFFLINE_ASSETS = ["/offline.html", "/logo.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(OFFLINE_ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => (response.status >= 500 ? caches.match("/offline.html").then((page) => page || response) : response))
        .catch(() => caches.match("/offline.html"))
    );
    return;
  }

  // The offline page's own logo, when the network is gone.
  if (url.origin === self.location.origin && url.pathname === "/logo.png") {
    event.respondWith(fetch(request).catch(() => caches.match("/logo.png")));
  }
});
