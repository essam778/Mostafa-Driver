// Kill switch service worker for Submarina Trips.
// Replaces legacy caching service worker ('ride-luxor-v1') to eliminate stale-asset errors.
// Purges all caches and unregisters immediately.
// NOTE: Keep this file deployed for several months so returning visitors with
// stale service workers installed receive this script and clean themselves up.

self.addEventListener('install', () => {
  self.skipWaiting()
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(keys.map((key) => caches.delete(key)))
    }).then(() => {
      return self.registration.unregister()
    })
  )
})
