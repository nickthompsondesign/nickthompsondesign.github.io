// Saves the whole game on the phone the first time it opens, so it works with no signal.
// With a signal it always asks the server first, so changes still show the next time the app opens.
const CACHE = "pinpoint " + self.registration.scope;
const FILES = ["./", "lookup.js", "questions.js", "questions-more.js", "fonts/sour-gummy.woff2", "fonts/numbers.woff2", "fonts/figtree.woff2", "manifest.webmanifest", "icon.svg", "icon-48.png", "icon-180.png", "icon-192.png", "icon-512.png"];
const WAIT = 3000; // on a very weak signal, stop waiting and use the saved copy

self.addEventListener("install", e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
  const key = url.origin + url.pathname.replace(/index\.html$/, "");
  const saved = () => caches.open(CACHE).then(c => c.match(key));
  const fresh = fetch(req.url, { cache: "no-cache", credentials: "same-origin" }).then(async res => {
    if (res.ok) { const copy = res.clone(); await caches.open(CACHE).then(c => c.put(key, copy)).catch(() => {}); }
    return res;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(Promise.race([fresh, new Promise((_, no) => setTimeout(no, WAIT))]).catch(async () => (await saved()) || fresh));
});
