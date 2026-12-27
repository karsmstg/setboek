// Bewaart alleen app-bestanden. Trainingen staan in IndexedDB en worden hier nooit aangeraakt.
const PREFIX = 'setboek-app-'
const CACHE = PREFIX + 'e71b224e576e'
const FILES = ["assets/cijfers-_W4WZ2RR.woff2","assets/index-DarPtZJp.css","assets/index-Dzfxn5cA.js","assets/tekst-400-szvvFNgt.woff2","assets/tekst-600-DFH1XzM5.woff2","icoon-180.png","icoon-192.png","icoon-512.png","icoon.svg","index.html","licenties.txt","manifest.webmanifest"]

self.addEventListener('install', (event) => {
  // cache: 'reload' voorkomt dat een oude kopie uit de browsercache in een nieuwe versie belandt
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

// De nieuwe versie start pas als de gebruiker daar zelf op tikt.
self.addEventListener('message', (event) => {
  if (event.data === 'activeer') self.skipWaiting()
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return
  const key = request.mode === 'navigate' ? 'index.html' : request
  event.respondWith(
    caches.open(CACHE).then((cache) => cache.match(key, { ignoreSearch: true })).then((hit) => hit ?? fetch(request)),
  )
})
