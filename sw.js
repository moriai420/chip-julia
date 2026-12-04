const V = "softsignal-v9";
const CORE = ["./", "index.html", "style.css", "app.js", "suonerie.js", "manifest.json", "assets/foto/icon-192.png", "assets/foto/icon-512.png", "tamagochi/pou.html", "tamagochi/pou.css", "tamagochi/pou.js", "cooking-mama/mama.html", "cooking-mama/mama.css", "cooking-mama/mama.js"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(V).then((c) => Promise.all(CORE.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x !== V).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok && new URL(e.request.url).origin === location.origin) { const cp = r.clone(); caches.open(V).then((c) => c.put(e.request, cp)); } return r; }).catch(() => caches.match(e.request)));
});