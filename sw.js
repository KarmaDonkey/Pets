var CACHE_NAME = 'pets-v1.5';
var APP_SHELL = ['./', './index.html', './core.js', './onedrive.js', './guest.js', './weight.js', './fields.js', './import.js', './sitter.js', './journal.js', './photos.js', './docx.js', './pdf.js', './ai.js', './qr.js', './vendor/jsQR-1.4.0.js', './vendor/jspdf-4.2.1.mjs', './vendor/anthropic-sdk-1.17.0.mjs'];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE_NAME).then(function (c) { return c.addAll(APP_SHELL); }));
});

// The family apps share one address, so only Pets' own old caches are removed.
// 'pets-photos' has photos that may not have reached OneDrive yet (photos.js).
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('pets-') === 0 && k !== CACHE_NAME && k !== 'pets-photos'; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

/* Network first, so a new version is picked up. The saved copy is used when
   offline, and when the network is slow: the emergency view must open quickly.
   Addresses with a sign-in answer (?code=) are never stored. */
self.addEventListener('fetch', function (e) {
  var url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  function saved() {
    return caches.open(CACHE_NAME).then(function (c) {
      return c.match(e.request, { ignoreSearch: true }).then(function (r) { return r || (e.request.mode === 'navigate' ? c.match('./index.html') : undefined); });
    });
  }
  var net = fetch(e.request).then(function (res) {
    if (res.ok && !url.search) { var copy = res.clone(); e.waitUntil(caches.open(CACHE_NAME).then(function (c) { return c.put(e.request, copy); })); }
    return res;
  });
  var slow = new Promise(function (ok) { setTimeout(ok, 3000); }).then(saved).then(function (r) { return r || net; });
  e.respondWith(Promise.race([net, slow]).catch(function () {
    return saved().then(function (r) { return r || Response.error(); });
  }));
});
