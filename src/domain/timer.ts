import type { RestTimer } from './types'

/** Rekent met de eindtijd, dus klopt ook nadat de app op de achtergrond stond. */
export function remaining(timer: RestTimer, now: number): number {
  return Math.max(0, Math.min(timer.seconds, Math.ceil((timer.endAt - now) / 1000)))
}

export function adjust(timer: RestTimer, delta: number, now: number): RestTimer {
  const left = Math.max(0, remaining(timer, now) + delta)
  return { ...timer, endAt: now + left * 1000, seconds: Math.max(timer.seconds, left) }
}
