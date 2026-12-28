import { topKg } from './advice'
import { addDays, round2, sameKg } from './format'
import type { BodyWeight, Kind } from './types'
import type { Session } from './workout'

export const MAX_E1RM_REPS = 12

/** Schatting van het maximum voor één herhaling (Epley). null als schatten niet eerlijk is. */
export function e1rm(kg: number, reps: number): number | null {
  if (kg <= 0 || reps < 1 || reps > MAX_E1RM_REPS) return null
  return reps === 1 ? kg : kg * (1 + reps / 30)
}

export interface RecordSet { kg: number; reps: number; date: string; workoutId: string }
export interface Records {
  heaviest: RecordSet | null
  best: (RecordSet & { value: number }) | null
  /** Meeste herhalingen per gewicht, zwaarste gewicht eerst. */
  repsAt: RecordSet[]
}

/** Opwarmsets zitten niet in sessies. Sets met een minder goede uitvoering tellen niet mee. */
export function records(sessions: Session[], kind: Kind): Records {
  const byKg = new Map<number, RecordSet>()
  let best: Records['best'] = null
  for (const { sets, date, workoutId } of sessions) {
    for (const { kg, reps, warmup, poorForm } of sets) {
      if (warmup || poorForm) continue
      const key = Math.round(kg * 100)
      const current = byKg.get(key)
      if (!current || reps > current.reps) byKg.set(key, { kg, reps, date, workoutId })
      const value = kind === 'gewicht' ? e1rm(kg, reps) : null
      if (value !== null && (!best || value > best.value)) best = { kg, reps, date, workoutId, value }
    }
  }
  const repsAt = [...byKg.values()].sort((a, b) => (kind === 'hulp' ? a.kg - b.kg : b.kg - a.kg))
  return { heaviest: kind === 'lichaam' ? null : (repsAt[0] ?? null), best, repsAt }
}

export type Metric = 'gewicht' | 'herhalingen' | 'maximum'
export interface Point { date: string; value: number; label?: string }

/** Eén punt per training. */
export function series(sessions: Session[], kind: Kind, metric: Metric): Point[] {
  return sessions.flatMap(({ sets, date }) => {
    if (sets.length === 0) return []
    const top = topKg(sets, kind)
    if (metric === 'gewicht') return [{ date, value: top }]
    if (metric === 'herhalingen') return [{ date, value: Math.max(...sets.filter((s) => sameKg(s.kg, top)).map((s) => s.reps)) }]
    const values = sets.map((s) => (kind === 'gewicht' ? e1rm(s.kg, s.reps) : null)).filter((v) => v !== null)
    return values.length > 0 ? [{ date, value: Math.max(...values) }] : []
  })
}

export interface Trend { now: number; diff: number; since: string }
/** Hoe het zwaarste gewicht (of bij lichaamsgewicht de beste set) veranderde in ongeveer drie maanden. */
export function trend(sessions: Session[], kind: Kind, today: string): Trend | null {
  const points = series(sessions, kind, kind === 'lichaam' ? 'herhalingen' : 'gewicht')
  const last = points.at(-1)
  if (!last) return null
  const from = addDays(today, -91)
  const base = points.findLast((p) => p.date <= from) ?? points[0]!
  return { now: last.value, diff: round2(last.value - base.value), since: base.date }
}

/** Gemiddelde over de 7 dagen tot en met deze datum. */
export function average7(list: BodyWeight[], date: string): { kg: number; count: number } | null {
  const from = addDays(date, -6)
  const hits = list.filter((b) => b.date >= from && b.date <= date)
  if (hits.length === 0) return null
  return { kg: round2(hits.reduce((sum, b) => sum + b.kg, 0) / hits.length), count: hits.length }
}
