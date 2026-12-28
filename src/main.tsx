import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Offline support: register the service worker, then warm-cache the spot photos
// in the background once the page has loaded and the map has settled.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  const base = import.meta.env.BASE_URL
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
      .register(base + 'sw.js', { scope: base })
      .then((reg) => {
        if (reg.active && navigator.serviceWorker.controller) warm(reg)
        navigator.serviceWorker.ready.then(warm).catch(() => undefined)
      })
      .catch(() => undefined)
  }
  if (document.readyState === 'complete') register()
  else window.addEventListener('load', register, { once: true })
}
