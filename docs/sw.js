// عامل خدمة بسيط: يخزّن ملفات الواجهة فقط، أما /api فمن الشبكة دائمًا.
const CACHE = "smm-v38";
const FILES = ["./", "style.css", "app.js", "menu.js", "stats.js", "ads.js", "art.js", "watch.js", "live.js", "markets.js", "today.js", "sponsor.js", "icons/sponsor-ma-a10.jpg", "icons/about.jpg", "icons/morocco.png", "manifest.webmanifest", "privacy.html", "terms.html", "icons/icon-512-maskable.png", "icons/icon-192.png", "icons/icon-512.png", "locales/languages.json", "locales/ar.json", "locales/en.json", "locales/fr.json", "locales/es.json", "locales/tr.json", "locales/teams.json"];
self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))));
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/")) return;
  if (u.pathname.endsWith(".json") || u.pathname.includes("/data/")) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return res;
    })));
    return;
  }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => {
    if (res.ok) {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
    }
    return res;
  })));
});
