// Cesaret Adımı — çevrimdışı çalışma (service worker)
// Sayfa her açılışta önce internetten güncellenir; internet yoksa kayıtlı kopya açılır.
const CACHE = "cesaret-adimi-v10";
const CORE = ["./", "./index.html", "./share.js", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k=>k.startsWith('cesaret-adimi-')&&k!==CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Sayfanın kendisi: önce internet, olmazsa kayıtlı kopya
  if (req.mode === "navigate" || (url.origin === location.origin && url.pathname.endsWith(".js"))) {
    const key = req.mode === "navigate" ? "./index.html" : "./" + url.pathname.split("/").pop();
    e.respondWith(
      fetch(req).then(res => {
        const copy = res.clone();
        if (res.ok) caches.open(CACHE).then(c => c.put(key, copy));
        return res;
      }).catch(() => caches.match(key))
    );
    return;
  }

  // Yazı tipleri, kütüphaneler, ikonlar: kayıtlı kopyayı hemen ver, arkada güncelle
  e.respondWith(
    caches.open(CACHE).then(cache => cache.match(req).then(cached => {
      const net = fetch(req).then(res => {
        if (res && (res.ok || res.type === "opaque")) cache.put(req, res.clone());
        return res;
      }).catch(() => cached);
      return cached || net;
    }))
  );
});
