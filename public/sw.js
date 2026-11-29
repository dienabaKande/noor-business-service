/* NOOR BUSINESS SERVICE — service worker : installation PWA + tolérance aux coupures réseau */
const VERSION = "noor-v1";
const SHELL = `${VERSION}-shell`;
const ASSETS = `${VERSION}-assets`;
const IMAGES = `${VERSION}-images`;
const PAGES = `${VERSION}-pages`;
const OFFLINE_URL = "/offline.html";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL).then((c) => c.addAll([OFFLINE_URL, "/manifest.webmanifest", "/icon-192.png"])).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const trim = async (cacheName, max) => {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  if (keys.length > max) await Promise.all(keys.slice(0, keys.length - max).map((k) => cache.delete(k)));
};

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  const sameOrigin = url.origin === self.location.origin;

  // Jamais de cache pour les appels API / auth
  if (url.pathname.startsWith("/_serverFn") || url.pathname.startsWith("/api/") || /supabase\.co$/.test(url.hostname)) {
    return;
  }

  // Navigations : réseau d'abord, page en cache puis page hors-ligne en secours
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(request);
          const cache = await caches.open(PAGES);
          cache.put(request, fresh.clone());
          void trim(PAGES, 30);
          return fresh;
        } catch {
          return (await caches.match(request)) ?? (await caches.match(OFFLINE_URL)) ?? Response.error();
        }
      })(),
    );
    return;
  }

  // Images : cache d'abord (rapide sur réseau mobile)
  if (request.destination === "image") {
    event.respondWith(
      (async () => {
        const hit = await caches.match(request);
        if (hit) return hit;
        try {
          const res = await fetch(request);
          if (res.ok || res.type === "opaque") {
            const cache = await caches.open(IMAGES);
            cache.put(request, res.clone());
            void trim(IMAGES, 120);
          }
          return res;
        } catch {
          return Response.error();
        }
      })(),
    );
    return;
  }

  // JS / CSS / polices : stale-while-revalidate
  if (sameOrigin && ["script", "style", "font"].includes(request.destination)) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(ASSETS);
        const hit = await cache.match(request);
        const network = fetch(request)
          .then((res) => {
            if (res.ok) cache.put(request, res.clone());
            return res;
          })
          .catch(() => hit);
        return hit ?? (await network) ?? Response.error();
      })(),
    );
  }
});
