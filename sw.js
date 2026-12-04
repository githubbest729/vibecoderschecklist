/* 2026 Checklist PWA App — service worker */
"use strict";

var VERSION = "v2.0.0";
var STATIC_CACHE = "vcc-static-" + VERSION;
var RUNTIME_CACHE = "vcc-runtime-" + VERSION;
var OFFLINE_URL = "./offline.html";

var PRECACHE = [
  "./",
  "./index.html",
  "./offline.html",
  "./manifest.webmanifest",
  "./css/styles.css",
  "./js/checklist-data.js",
  "./js/app.js",
  "./favicon.ico",
  "./favicon.svg",
  "./apple-touch-icon.png",
  "./icons/icon-72.png",
  "./icons/icon-96.png",
  "./icons/icon-128.png",
  "./icons/icon-144.png",
  "./icons/icon-152.png",
  "./icons/icon-192.png",
  "./icons/icon-384.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-192.png",
  "./icons/icon-maskable-512.png",
  "./icons/favicon-16x16.png",
  "./icons/favicon-32x32.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(STATIC_CACHE).then(function (cache) {
      return cache.addAll(PRECACHE.map(function (u) { return new Request(u, { cache: "reload" }); }));
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        return k.indexOf("vcc-") === 0 && k !== STATIC_CACHE && k !== RUNTIME_CACHE;
      }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("message", function (event) {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

function networkFirstNavigation(request) {
  return fetch(request).then(function (response) {
    if (response && response.ok) {
      var copy = response.clone();
      caches.open(RUNTIME_CACHE).then(function (c) { c.put(request, copy); });
    }
    return response;
  }).catch(function () {
    return caches.match(request, { ignoreSearch: true }).then(function (hit) {
      return hit || caches.match("./index.html").then(function (home) {
        return home || caches.match(OFFLINE_URL);
      });
    });
  });
}

function cacheFirst(request) {
  return caches.match(request).then(function (hit) {
    if (hit) return hit;
    return fetch(request).then(function (response) {
      if (response && response.ok) {
        var copy = response.clone();
        caches.open(STATIC_CACHE).then(function (c) { c.put(request, copy); });
      }
      return response;
    });
  });
}

function staleWhileRevalidate(request) {
  return caches.open(RUNTIME_CACHE).then(function (cache) {
    return cache.match(request).then(function (hit) {
      var network = fetch(request).then(function (response) {
        if (response && response.ok) cache.put(request, response.clone());
        return response;
      }).catch(function () { return hit; });
      return hit || network;
    });
  });
}

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") return;
  var url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirstNavigation(request).then(function (r) { return r || caches.match(OFFLINE_URL); }));
    return;
  }

  if (/\.(?:css|js|png|ico|svg|webmanifest|woff2?)$/i.test(url.pathname)) {
    if (/\/(?:css|js)\//.test(url.pathname) || url.pathname.endsWith(".webmanifest")) {
      event.respondWith(staleWhileRevalidate(request));
    } else {
      event.respondWith(cacheFirst(request));
    }
    return;
  }

  event.respondWith(staleWhileRevalidate(request).catch(function () { return caches.match(OFFLINE_URL); }));
});
