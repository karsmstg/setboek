import { useEffect, useState, useSyncExternalStore } from 'react'

/* Nieuwe versie van de app */
let waiting: ServiceWorker | null = null
const listeners = new Set<() => void>()
const found = (worker: ServiceWorker | null) => { waiting = worker; for (const l of listeners) l() }
export const useUpdate = () => useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => waiting)

export function registerServiceWorker() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator) || !location.protocol.startsWith('http')) return
  addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js')
      const watch = (worker: ServiceWorker | null) => worker?.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) found(worker)
      })
      if (reg.waiting && navigator.serviceWorker.controller) found(reg.waiting)
      watch(reg.installing)
      reg.addEventListener('updatefound', () => watch(reg.installing))
    } catch (error) {
      console.warn('Offline gebruik kon niet worden ingesteld', error)
    }
  })
}
export function applyUpdate() {
  navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true })
  waiting?.postMessage('activeer')
}

/* Scherm aanhouden */
export const canKeepAwake = 'wakeLock' in navigator
export function useWakeLock() {
  useEffect(() => {
    if (!canKeepAwake) return
    let lock: WakeLockSentinel | null = null
    let stopped = false
    const request = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const next = await navigator.wakeLock.request('screen')
        if (stopped) void next.release()
        else lock = next
      } catch { /* geweigerd, bijvoorbeeld bij energiebesparing */ }
    }
    void request()
    document.addEventListener('visibilitychange', request)
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', request)
      void lock?.release()
    }
  }, [])
}

/* Signaal als de rust voorbij is */
let audio: AudioContext | null = null
/** Moet in een tik worden aangeroepen, anders houdt de telefoon het geluid tegen. */
export function unlockSound() {
  try {
    audio ??= new AudioContext()
    void audio.resume()
  } catch { /* geen geluid beschikbaar */ }
}
export function signal(sound: boolean) {
  navigator.vibrate?.([200, 100, 200])
  if (!sound || audio?.state !== 'running') return
  for (const [i, hz] of [660, 880].entries()) {
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    const t = audio.currentTime + i * 0.22
    osc.frequency.value = hz
    gain.gain.setValueAtTime(0.25, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2)
    osc.connect(gain).connect(audio.destination)
    osc.start(t)
    osc.stop(t + 0.2)
  }
}

export function useNow(ms: number | null) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (ms === null) return
    const tick = () => setNow(Date.now())
    tick()
    const id = setInterval(tick, ms)
    document.addEventListener('visibilitychange', tick)
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick) }
  }, [ms])
  return now
}

/* Adresregel als navigatie, zodat de terugknop van de telefoon werkt */
const hash = () => location.hash.replace(/^#\/?/, '')
export const useRoute = () =>
  useSyncExternalStore((l) => { addEventListener('hashchange', l); return () => removeEventListener('hashchange', l) }, hash).split('/')
export const go = (path: string, replace = false) => {
  // Volledig adres: in een ingesloten voorbeeld zou '#/' naar de omliggende pagina wijzen.
  if (replace) location.replace(`${location.href.split('#')[0]}#/${path}`)
  else location.hash = `/${path}`
}
