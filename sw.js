// Offline support. Change VERSION whenever any app file changes.
const VERSION = "clauditorium-1.3.0";
const FILES = ["./", "index.html", "styles.css", "engine.js", "app.js", "manifest.webmanifest",
  "data/blueprint.js", "data/q-associate.js", "data/q-agents.js", "data/q-build.js", "data/q-operate.js", "data/q-extra.js", "data/q-hard.js", "data/cards.js",
  "icons/icon.svg", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png"];
self.addEventListener("install", e => e.waitUntil(
  caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("clauditorium-") && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
