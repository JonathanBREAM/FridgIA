const CACHE_NAME = "fridgia-v2";
const PRECACHE_URLS = [
  "./index.html",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  if (event.request.method !== "GET" || url.pathname.startsWith("/api/") || url.pathname.startsWith("/.netlify/functions/")) {
    // Appels API : jamais mis en cache, toujours vers le réseau.
    event.respondWith(fetch(event.request));
    return;
  }

  const isAppShell = event.request.mode === "navigate" || url.pathname.endsWith("/index.html") || url.pathname === "/";

  if (isAppShell) {
    // Coquille de l'app (index.html) : toujours essayer le réseau en premier,
    // pour que les mises à jour soient visibles immédiatement. Le cache ne
    // sert que de secours si le téléphone est hors-ligne.
    event.respondWith(
      fetch(event.request)
        .then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          return response;
        })
        .catch(() => caches.match(event.request))
    );
    return;
  }

  // Fichiers statiques (icônes, manifest) : cache d'abord, réseau en secours.
  event.respondWith(
    caches.match(event.request).then((cached) => {
      return (
        cached ||
        fetch(event.request).then((response) => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          return response;
        })
      );
    })
  );
});
