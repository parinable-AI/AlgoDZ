// الشبكة أولاً حتى تصل التحديثات، والنسخة المخزنة عند انقطاع الإنترنت
const CACHE_NAME = "algo-dz-v4";
const FILES = [
    "./", "./index.html", "./css/style.css", "./js/interpreter.js", "./js/app.js", "./js/flowchart.js",
    "./manifest.json", "./icon-192.png", "./icon-512.png",
    "./fonts/plex-arabic-400.woff2",
    "./fonts/plex-arabic-600.woff2",
    "./fonts/plex-arabic-700.woff2",
    "./fonts/plex-latin-400.woff2",
    "./fonts/plex-latin-600.woff2",
    "./fonts/plex-latin-700.woff2",
];

self.addEventListener("install", event => {
    event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(FILES)));
    self.skipWaiting();
});

self.addEventListener("activate", event => {
    event.waitUntil(caches.keys().then(keys => Promise.all(
        // لا نحذف تخزين التطبيقات الأخرى على نفس الموقع
        keys.filter(k => k.startsWith("algo-dz-") && k !== CACHE_NAME).map(k => caches.delete(k))
    )));
    self.clients.claim();
});

self.addEventListener("fetch", event => {
    if (event.request.method !== "GET") return;
    event.respondWith(fetch(event.request).then(response => {
        if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        }
        return response;
    }).catch(() => caches.match(event.request)));
});
