/**
 * Application installable (PWA) — plateforme de notes uniquement (jamais sur les sites de programmes).
 *
 * ``setupPwa()`` est appelé au démarrage (main.jsx) : il ajoute le manifeste et les balises iOS,
 * enregistre le service worker en production et capte ``beforeinstallprompt`` (qui peut survenir
 * avant le montage de React) pour que l'interface propose l'installation au bon moment.
 */

/** Événement pour rouvrir l'invitation à la demande (bouton « Installer l'application » du menu). */
export const OPEN_INSTALL_EVENT = 'gestion_ci:pwa-open'
const DISMISS_KEY = 'gestion_ci.pwa.dismissed_at'
const DISMISS_DAYS = 14

let deferredPrompt = null
let installed = false
const listeners = new Set()

function emit() {
  for (const fn of listeners) fn()
}

function addHeadTag(tag, attrs) {
  const el = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v)
  document.head.appendChild(el)
}

export function setupPwa() {
  if (typeof window === 'undefined') return
  addHeadTag('link', { rel: 'manifest', href: '/manifest.webmanifest' })
  addHeadTag('link', { rel: 'apple-touch-icon', href: '/icons/apple-touch-icon.png' })
  addHeadTag('meta', { name: 'theme-color', content: '#4f46e5' })
  addHeadTag('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' })
  addHeadTag('meta', { name: 'mobile-web-app-capable', content: 'yes' })
  addHeadTag('meta', { name: 'apple-mobile-web-app-title', content: 'Centre Informatique' })
  addHeadTag('meta', { name: 'apple-mobile-web-app-status-bar-style', content: 'default' })

  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault() // on affiche notre propre invitation
    deferredPrompt = event
    emit()
  })
  window.addEventListener('appinstalled', () => {
    installed = true
    deferredPrompt = null
    emit()
  })

  if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {
        /* sans service worker, le site fonctionne normalement */
      })
    })
  }
}

export function openInstallPrompt() {
  window.dispatchEvent(new Event(OPEN_INSTALL_EVENT))
}

export function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function isStandalone() {
  if (typeof window === 'undefined') return false
  return window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true
}

/** iPhone / iPad (y compris iPadOS qui se présente comme un Mac) : pas d'invite native, guide manuel. */
export function isIos() {
  if (typeof navigator === 'undefined') return false
  const ua = navigator.userAgent || ''
  return /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

export function getInstallState() {
  if (installed || isStandalone()) return 'installed'
  if (deferredPrompt) return 'prompt'
  if (isIos()) return 'ios'
  return 'unavailable'
}

/** Ouvre l'invite native ; renvoie ``accepted`` | ``dismissed`` | ``unavailable``. */
export async function promptInstall() {
  if (!deferredPrompt) return 'unavailable'
  const event = deferredPrompt
  deferredPrompt = null
  emit()
  await event.prompt()
  const { outcome } = await event.userChoice
  return outcome
}

export function wasDismissedRecently() {
  try {
    const at = Number(window.localStorage.getItem(DISMISS_KEY))
    return Boolean(at) && Date.now() - at < DISMISS_DAYS * 24 * 3600 * 1000
  } catch {
    return false
  }
}

export function rememberDismissal() {
  try {
    window.localStorage.setItem(DISMISS_KEY, String(Date.now()))
  } catch {
    /* stockage indisponible : l'invitation reviendra à la prochaine visite */
  }
}
