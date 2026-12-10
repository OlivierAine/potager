// Service worker du potager : permet l'utilisation hors connexion.
// Changer le numéro de version force la mise à jour du cache.
const CACHE = "potager-v2";
const CORE = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE).then(() => c.add("./plantes.webp").catch(() => {}))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const host = new URL(req.url).hostname;
  // Les échanges en direct avec Firebase (compte, base de données) ne sont jamais mis en cache.
  if (/googleapis\.com$|firebaseio\.com$|firebaseapp\.com$/.test(host)) return;
  const store = (res) => {
    if (res && (res.ok || res.type === "opaque")) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  };
  if (req.mode === "navigate") {
    // Page : réseau d'abord (mises à jour), cache si hors connexion
    e.respondWith(fetch(req).then(store).catch(() => caches.match(req).then((r) => r || caches.match("./index.html"))));
    return;
  }
  // Bibliothèques et images : cache d'abord, sinon réseau puis mise en cache
  e.respondWith(caches.match(req).then((r) => r || fetch(req).then(store)));
});
