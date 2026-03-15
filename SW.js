const CACHE_NAME = 'guia-cultural-offline-v1';
const ASSETS = [
    './',
    './index.html',
    './style.css',
    './app.js',
    './manifest.json',
    './html5-qrcode.min.js', // Ahora es local
    './assets/fachada-museo.jpg' // Agrega aquí tus imágenes principales
];

// Instalación: Se ejecuta una sola vez y guarda todo en el disco del celular
self.addEventListener('install', (e) => {
    e.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            console.log('Cacheando archivos para modo offline...');
            return cache.addAll(ASSETS);
        })
    );
});

// Activación: Borra versiones viejas si cambias el CACHE_NAME
self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches.keys().then((keys) => {
            return Promise.all(keys.map((k) => {
                if (k !== CACHE_NAME) return caches.delete(k);
            }));
        })
    );
});

// Estrategia Offline Real: Primero busca en Caché, si no está, intenta Internet
self.addEventListener('fetch', (e) => {
    e.respondWith(
        caches.match(e.request).then((response) => {
            // Si está en caché, lo devuelve. Si no, lo busca en la red.
            return response || fetch(e.request).then((fetchRes) => {
                return caches.open(CACHE_NAME).then((cache) => {
                    // Guarda dinámicamente nuevas imágenes que el usuario vea
                    cache.put(e.request.url, fetchRes.clone());
                    return fetchRes;
                });
            });
        }).catch(() => {
            // Si falla todo (no hay red y no está en caché), puedes mostrar un error
        })
    );
});