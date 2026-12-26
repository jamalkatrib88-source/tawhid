// Mizan V47.1 Cache-Busting Service Worker Killer
// On Capacitor Android, all files in www/ are ALREADY bundled locally offline inside the APK.
// Old Cache-First Service Workers trap the UI on V45.0 after in-place APK updates.
// This worker immediately deletes all old caches and unregisters itself so every APK update appears instantly!
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
      .then(() => self.registration.unregister())
      .then(() => self.clients.matchAll({ type: 'window' }))
      .then((clients) => {
        clients.forEach((client) => {
          if (client && 'navigate' in client) client.navigate(client.url);
        });
      })
  );
});

self.addEventListener('fetch', () => {
  // Pass-through directly to APK local assets / network (never serve stale cache)
});
