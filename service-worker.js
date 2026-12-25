
/* ==================================================
   PORT.CASA — OFFLINE ENGINE v1.0
================================================== */

const CACHE_NAME = "port-casa-offline-v1";

const APP_FILES = [
    "./",
    "./index.html",
    "./styles.css",
    "./app.js",
    "./dashboard.js",
    "./workspace.js",
    "./designer.js",
    "./assetEngine.js",
    "./backupEngine.js",
    "./threeDEngine.js",
    "./assistantEngine.js",
    "./syncEngine.js",
    "./manifest.json",
    "../core/foundation.js",
    "../core/storage.js",
    "../modules/projectManager.js"
];

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(APP_FILES))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(
                keys
                    .filter(key => key !== CACHE_NAME)
                    .map(key => caches.delete(key))
            )
        ).then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", event => {
    if (event.request.method !== "GET") return;

    const url = new URL(event.request.url);

    if (url.origin !== self.location.origin) return;

    event.respondWith(
        caches.match(event.request).then(cached => {
            if (cached) return cached;

            return fetch(event.request).then(response => {
                if (response && response.ok) {
                    const copy = response.clone();

                    caches.open(CACHE_NAME)
                        .then(cache => cache.put(event.request, copy));
                }

                return response;
            }).catch(() => {
                if (event.request.mode === "navigate") {
                    return caches.match("./index.html");
                }
            });
        })
    );
});
