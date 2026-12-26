/* keeps the whole app on the phone. VERSION changes by itself with every build */
var MINE = "trip " + self.registration.scope + " ", // other apps on the same address keep theirs
  VERSION = MINE + "trip-19c345bfb9",
  FILES = ["./", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(VERSION).then(function (c) {
      return c.addAll(FILES);
    }),
  );
  self.skipWaiting();
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches
      .keys()
      .then(function (all) {
        return Promise.all(
          all.map(function (k) {
            return k !== VERSION && k.indexOf(MINE) === 0 ? caches.delete(k) : null;
          }),
        );
      })
      .then(function () {
        return self.clients.claim();
      }),
  );
});

/* the newest version when there is signal (three seconds at most), the saved one otherwise */
self.addEventListener("fetch", function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  var page = e.request.mode === "navigate",
    key = page ? "./" : e.request;
  var fresh = fetch(e.request).then(function (r) {
    if (r.ok) {
      var copy = r.clone();
      caches.open(VERSION).then(function (c) {
        c.put(key, copy);
      });
    }
    return r;
  });
  var slow = new Promise(function (ok) {
    setTimeout(ok, 3000);
  });
  e.respondWith(
    caches.match(key).then(function (old) {
      if (!old) return fresh;
      return Promise.race([fresh, slow]).then(
        function (r) {
          return r && r.ok ? r : old;
        },
        function () {
          return old;
        },
      );
    }),
  );
});
