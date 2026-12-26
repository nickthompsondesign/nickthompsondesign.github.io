// Lets browsers offer to install Confidence. Always checks the server for the latest version,
// so changes show the next time the app opens instead of after the browser's cache runs out.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req.url, { cache: "no-cache", credentials: "same-origin" }).catch(() => fetch(req)));
});
