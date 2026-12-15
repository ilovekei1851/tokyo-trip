// 離線快取：網站打開過一次後，沒網路也能看行程（Firebase／地圖／天氣仍需網路）
const V = "tokyo-v4";
const FILES = ["./", "index.html", "css/style.css", "js/config.js", "js/data.js", "js/store.js", "js/ui.js", "js/pay.js", "js/shop.js"];
self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  // 網路優先（有網路就拿最新），失敗才用快取
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(r => { const c = r.clone(); caches.open(V).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match("index.html"))));
});
