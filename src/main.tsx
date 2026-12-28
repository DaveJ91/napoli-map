import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'

// One-shot auto-recovery if a stale cached shell references a removed hashed Vite chunk.
const RECOVER_KEY = 'napoli-chunk-recover-at'
function recoverStaleChunk() {
  try {
    const last = Number(sessionStorage.getItem(RECOVER_KEY) || '0')
    if (Date.now() - last < 30_000) return
    sessionStorage.setItem(RECOVER_KEY, String(Date.now()))
  } catch {
    return
  }
  const clearAndReload = () => window.location.reload()
  if ('caches' in window) {
    caches
      .keys()
      .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
      .finally(clearAndReload)
  } else {
    clearAndReload()
  }
}

window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault()
  recoverStaleChunk()
})

window.addEventListener('unhandledrejection', (event) => {
  const msg = String((event.reason && (event.reason.message || event.reason)) || '')
  if (
    msg.includes('Failed to fetch dynamically imported module') ||
    msg.includes('Importing a module script failed')
  ) {
    recoverStaleChunk()
  }
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Offline support: register the service worker with updateViaCache: 'none',
// auto-reload once when a new SW replaces an existing controller, then warm-cache photos.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  const base = import.meta.env.BASE_URL
  const hadController = Boolean(navigator.serviceWorker.controller)
  let reloading = false

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return
    reloading = true
    window.location.reload()
  })

  const warm = (reg: ServiceWorkerRegistration) => {
    const worker = reg.active
    if (!worker) return
    const send = () => worker.postMessage({ type: 'WARM_PHOTOS' })
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number })
      .requestIdleCallback
    window.setTimeout(() => (idle ? idle(send, { timeout: 4000 }) : send()), 3000)
  }

  const register = () => {
    navigator.serviceWorker
      .register(base + 'sw.js', { scope: base, updateViaCache: 'none' })
      .then((reg) => {
        reg.update().catch(() => undefined)
        if (reg.active && navigator.serviceWorker.controller) warm(reg)
        navigator.serviceWorker.ready.then(warm).catch(() => undefined)
      })
      .catch(() => undefined)
  }

  if (document.readyState === 'complete') register()
  else window.addEventListener('load', register, { once: true })
}
