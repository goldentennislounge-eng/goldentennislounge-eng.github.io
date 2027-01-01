/* Golden Tennis Lounge PWA service worker — offline shell (network-first, cache fallback) */
const CACHE_NAME = "gtl-pwa-v6";
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./seed.json",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CORE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy)).catch(() => {});
        }
        return res;
      })
      .catch(async () => {
        const cache = await caches.open(CACHE_NAME);
        const exact = await cache.match(req, { ignoreSearch: true });
        if (exact) return exact;
        if (req.mode === "navigate") {
          const shell = (await cache.match("./index.html")) || (await cache.match("./"));
          if (shell) return shell;
        }
        return new Response("오프라인 상태예요. 인터넷에 연결되면 다시 열립니다.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" }
        });
      })
  );
});
