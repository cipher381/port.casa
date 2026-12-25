
/* PORT.CASA OFFLINE ENGINE */

const CACHE_NAME = "port-casa-v2";

const FILES = [
    "./",
    "./index.html",
    "./styles.css",
    "./manifest.json",
    "./app.js",
    "./dashboard.js",
    "./workspace.js",
    "./designer.js",
    "./assetEngine.js",
    "./backupEngine.js",
    "./threeDEngine.js",
    "./assistantEngine.js",
    "./backupEngine.js",
    "./assistantEngine.js",
    "./syncEngine.js",
    "./core/foundation.js",
    "./core/storage.js",
    "./modules/projectManager.js"
];

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache =>
            cache.addAll(FILES)
        ).then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(
                keys.filter(key => key !== CACHE_NAME)
                    .map(key => caches.delete(key))
            )
        ).then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", event => {
    if (event.request.method !== "GET") return;

    event.respondWith(
        caches.match(event.request).then(cached => {
            if (cached) return cached;

            return fetch(event.request).then(response => {
                if (response.ok) {
                    const copy = response.clone();
                    caches.open(CACHE_NAME).then(cache =>
                        cache.put(event.request, copy)
                    );
                }
                return response;
            });
        })
    );
});
