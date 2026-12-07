/*
 * Service worker de l’application Centre Informatique (application installable).
 *
 * - Pages : réseau d'abord ; sans réseau, dernière version connue de l'application, sinon la page hors ligne.
 * - Fichiers /assets/* (noms versionnés par Vite, donc immuables) : cache d'abord.
 * - Les données (API, autre domaine) ne sont jamais mises en cache : elles restent privées et à jour.
 *
 * Changer VERSION invalide les caches à la prochaine visite.
 */
const VERSION = 'v3'
const SHELL_CACHE = `notes-ci-shell-${VERSION}`
const ASSET_CACHE = `notes-ci-assets-${VERSION}`
const OFFLINE_URL = '/offline.html'
const PRECACHE = [OFFLINE_URL, '/icons/icon-192.png', '/manifest.webmanifest']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('notes-ci-') && k !== SHELL_CACHE && k !== ASSET_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

async function networkFirstPage(request) {
  const cache = await caches.open(SHELL_CACHE)
  try {
    const response = await fetch(request)
    // Toutes les routes servent la même application : on garde la dernière copie de index.html.
    if (response.ok) cache.put('/index.html', response.clone())
    return response
  } catch {
    return (await cache.match('/index.html')) || (await cache.match(OFFLINE_URL)) || Response.error()
  }
}

async function cacheFirstAsset(request) {
  const cache = await caches.open(ASSET_CACHE)
  const cached = await cache.match(request)
  if (cached) return cached
  const response = await fetch(request)
  if (response.ok) cache.put(request, response.clone())
  return response
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET') return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin) return

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstPage(request))
  } else if (url.pathname.startsWith('/assets/')) {
    event.respondWith(cacheFirstAsset(request))
  }
})
