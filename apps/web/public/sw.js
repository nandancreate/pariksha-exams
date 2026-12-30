/* PARIKSHA lightweight offline Service Worker for active PYQ mock tests */
const CACHE_NAME = "pariksha-offline-v1";
const PRECACHE_URLS = ["/", "/pyq", "/eligibility", "/icon.svg", "/manifest.webmanifest"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/admin")) return;

  // Network-first with cache fallback for PYQ pages, API papers, and exam pages
  if (
    url.pathname.startsWith("/pyq") ||
    url.pathname.startsWith("/api/pyq") ||
    url.pathname.startsWith("/exams") ||
    url.pathname.startsWith("/api/exams") ||
    request.mode === "navigate"
  ) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(async () => {
          const cached = await caches.match(request);
          if (cached) return cached;
          const ignoredSearch = await caches.match(request, {
            ignoreSearch: true,
          });
          if (ignoredSearch) return ignoredSearch;
          if (request.mode === "navigate") {
            const fallback = await caches.match("/pyq");
            if (fallback) return fallback;
          }
          return new Response("Offline", {
            status: 503,
            statusText: "Service Unavailable",
          });
        })
    );
    return;
  }

  // Stale-while-revalidate for static assets
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/brand/") ||
    url.pathname === "/icon.svg" ||
    url.pathname === "/manifest.webmanifest"
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((response) => {
            if (response && response.status === 200) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          })
          .catch(
            () =>
              cached ||
              new Response("Offline", {
                status: 503,
                statusText: "Service Unavailable",
              })
          );
        return cached || networkFetch;
      })
    );
  }
});
