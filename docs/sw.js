const CACHE_NAME = "smm-cache-v22";
const CODE = /\.(?:js|css|html|webmanifest)$/;
const wait = (p, ms) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error("timeout")), ms); p.then((r) => { clearTimeout(t); ok(r); }, (e) => { clearTimeout(t); no(e); }); });

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter((k) => k !== CACHE_NAME);
    await Promise.all(old.map((k) => caches.delete(k)));
    await self.clients.claim();
    if (old.length) (await self.clients.matchAll({ type: "window" })).forEach((c) => c.postMessage({ type: "smm-updated" }));
  })());
});

async function fresh(req, ms) {
  const cache = await caches.open(CACHE_NAME);
  const net = fetch(new Request(req.url, { cache: "no-cache", credentials: "same-origin" })).then((res) => { if (res && res.ok) cache.put(req, res.clone()); return res; });
  net.catch(() => {});
  try { return await wait(net, ms); } catch (e) {
    const hit = await cache.match(req);
    if (hit) return hit;
    if (req.mode === "navigate") { const home = (await cache.match("index.html")) || (await cache.match("./")); if (home) return home; }
    return net;
  }
}

async function quick(req) {
  const cache = await caches.open(CACHE_NAME);
  const hit = await cache.match(req);
  const net = fetch(req).then((res) => { if (res && res.ok) cache.put(req, res.clone()); return res; }).catch(() => hit);
  return hit || net;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const p = url.pathname;
  if (req.mode === "navigate" || CODE.test(p) || p.endsWith("/")) return event.respondWith(fresh(req, 4000));
  if (p.endsWith(".json") || p.includes("/data/") || p.includes("/locales/")) return event.respondWith(fresh(req, 3000));
  event.respondWith(quick(req));
});
