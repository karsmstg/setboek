import { sameKg, dateKey, round2 } from './format'
import type {
  AppData, Draft, Entry, Exercise, Kind, ProgramDay, Range, Settings, Workout, WorkoutSet,
} from './types'

export const newId = (): string => {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  // randomUUID ontbreekt op een onbeveiligde pagina
  return [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export const MAX_KG = 1000
export const MAX_REPS = 200
/** Na een lichte opwarmset is een minuut genoeg. */
export const WARMUP_REST = 60

export const defaultRange = (s: Pick<Settings, 'beginner'>): Range => (s.beginner ? { min: 8, max: 12 } : { min: 5, max: 9 })
export const effectiveRange = (own: Range | null, exercise: Exercise, settings: Pick<Settings, 'beginner'>): Range =>
  own ?? exercise.range ?? defaultRange(settings)

/** Het bereik waar je nu mee traint: dat van je schema gaat voor de standaard. */
export function currentRange({ programs, workouts, settings }: Pick<AppData, 'programs' | 'workouts' | 'settings'>, exercise: Exercise): Range {
  const item = programs.find((p) => p.id === settings.activeProgramId)?.days.flatMap((d) => d.items).find((i) => i.exerciseId === exercise.id)
  if (item) return effectiveRange(item.range, exercise, settings)
  const last = workouts.findLast((w) => w.finishedAt !== null && w.entries.some((e) => e.exercise.exerciseId === exercise.id))
  return last?.entries.find((e) => e.exercise.exerciseId === exercise.id)?.range ?? effectiveRange(null, exercise, settings)
}

export const workSets = (e: Pick<Entry, 'sets'>) => e.sets.filter((s) => !s.warmup)

export function makeEntry(exercise: Exercise, targetSets: number, range: Range): Entry {
  const { id: exerciseId, name, muscle, size, kind, step } = exercise
  return {
    id: newId(),
    exercise: { exerciseId, name, muscle, size, kind, step },
    targetSets, range: { ...range }, sets: [], draft: null, planKg: null, note: '', pain: false, skipped: false,
  }
}

export function startWorkout(
  data: Pick<AppData, 'exercises' | 'settings'>, day: ProgramDay | null, programId: string | null, now: number,
): Workout {
  const byId = new Map(data.exercises.map((e) => [e.id, e]))
  const entries: Entry[] = []
  for (const item of day?.items ?? []) {
    const exercise = byId.get(item.exerciseId)
    if (!exercise || exercise.archived) continue
    entries.push(makeEntry(exercise, item.sets, effectiveRange(item.range, exercise, data.settings)))
  }
  return {
    id: newId(), name: day?.name ?? 'Losse training', programId, dayId: day?.id ?? null,
    date: dateKey(now), startedAt: now, finishedAt: null, entries,
    currentEntryId: entries[0]?.id ?? null, timer: null,
  }
}

/** Eén eerdere keer dat een oefening is gedaan. Alleen werksets. */
export interface Session {
  workoutId: string
  date: string
  startedAt: number
  sets: WorkoutSet[]
  targetSets: number
  pain: boolean
  note: string
}

/** Alle keren van één oefening, oudste eerst. Een ander soort gewicht is niet vergelijkbaar. */
export function sessionsFor(workouts: Workout[], exerciseId: string, kind: Kind): Session[] {
  const out: Session[] = []
  for (const w of workouts) {
    if (w.finishedAt === null) continue
    const entries = w.entries.filter((e) => e.exercise.exerciseId === exerciseId && e.exercise.kind === kind)
    if (entries.length === 0) continue
    const sets = entries.flatMap(workSets)
    const pain = entries.some((e) => e.pain)
    if (sets.length === 0 && !pain) continue
    out.push({
      workoutId: w.id, date: w.date, startedAt: w.startedAt, sets, pain,
      targetSets: Math.max(...entries.map((e) => e.targetSets)),
      note: entries.map((e) => e.note.trim()).filter(Boolean).join(' '),
    })
  }
  return out.sort((a, b) => a.startedAt - b.startedAt)
}

/** De vorige keer met echte werksets. */
export const lastSession = (sessions: Session[]) => sessions.filter((s) => s.sets.length > 0).at(-1) ?? null

/** Zet de waarden van de vorige keer klaar voor de volgende set. */
export function nextDraft(entry: Entry, previous: Session | null): Draft {
  const done = workSets(entry)
  const before = previous?.sets ?? []
  const match = before[Math.min(done.length, before.length - 1)]
  const last = done.at(-1)
  const lastBefore = before[done.length - 1]
  // Koos je vandaag een ander gewicht dan de vorige keer, dan gaat dat gewicht door.
  const followsPlan = last === undefined || (lastBefore !== undefined && sameKg(last.kg, lastBefore.kg))
  return {
    id: newId(),
    kg: (last === undefined ? entry.planKg : null) ?? (followsPlan ? match?.kg : last?.kg) ?? last?.kg ?? 0,
    reps: (followsPlan ? match?.reps : last?.reps) ?? last?.reps ?? entry.range.min,
    warmup: false, rir: null, poorForm: false,
  }
}

export const canSave = (d: Pick<Draft, 'kg' | 'reps'>, kind: Kind) =>
  Number.isInteger(d.reps) && d.reps >= 1 && d.reps <= MAX_REPS &&
  Number.isFinite(d.kg) && d.kg <= MAX_KG && (kind === 'gewicht' ? d.kg > 0 : d.kg >= 0)

const patch = (w: Workout, entryId: string, fn: (e: Entry) => Entry): Workout => ({
  ...w, entries: w.entries.map((e) => (e.id === entryId ? fn(e) : e)),
})
export const patchEntry = (w: Workout, entryId: string, change: Partial<Entry>) => patch(w, entryId, (e) => ({ ...e, ...change }))

/**
 * Legt een set vast. Dezelfde set twee keer sturen geeft één set, want de concept-id wordt de set-id.
 */
export function completeSet(w: Workout, entryId: string, draft: Draft, restSec: number, now: number): Workout {
  const entry = w.entries.find((e) => e.id === entryId)
  if (!entry || w.finishedAt !== null || entry.sets.some((s) => s.id === draft.id) || !canSave(draft, entry.exercise.kind)) return w
  const set: WorkoutSet = { ...draft, kg: entry.exercise.kind === 'lichaam' ? 0 : round2(draft.kg), doneAt: now }
  const rest = draft.warmup ? Math.min(restSec, WARMUP_REST) : restSec
  return {
    ...patch(w, entryId, (e) => ({ ...e, sets: [...e.sets, set], draft: null, skipped: false })),
    timer: rest > 0 ? { endAt: now + rest * 1000, seconds: rest, entryId } : null,
  }
}

export const updateSet = (w: Workout, entryId: string, setId: string, change: Partial<Omit<WorkoutSet, 'id'>>) =>
  patch(w, entryId, (e) => ({ ...e, sets: e.sets.map((s) => (s.id === setId ? { ...s, ...change } : s)) }))

export const removeSet = (w: Workout, entryId: string, setId: string) =>
  patch(w, entryId, (e) => ({ ...e, sets: e.sets.filter((s) => s.id !== setId) }))

export const isDone = (e: Entry) => e.skipped || workSets(e).length >= e.targetSets

/** Zoveel meer dan normaal dat het bijna zeker een tikfout is, zoals 625 in plaats van 62,5. */
export function looksOdd(d: Pick<Draft, 'kg' | 'reps'>, kind: Kind, usualKg: number | null): boolean {
  if (d.reps > 30 && kind !== 'lichaam') return true
  if (kind === 'lichaam') return d.reps > 100
  return usualKg !== null && usualKg > 0 ? d.kg > usualKg * 1.5 && d.kg - usualKg > 10 : d.kg > 400
}

/** Zet een set terug op zijn oude plek. */
export const restoreSet = (w: Workout, entryId: string, set: WorkoutSet, at: number) =>
  patch(w, entryId, (e) => (e.sets.some((s) => s.id === set.id) ? e : { ...e, sets: [...e.sets.slice(0, at), set, ...e.sets.slice(at)] }))

/** Apparaat bezet: deze oefening gaat naar het eind en je gaat door met de volgende. */
export function postpone(w: Workout, entryId: string): Workout {
  const entry = w.entries.find((e) => e.id === entryId)
  const next = nextOpen(w, entryId)
  if (!entry || !next) return w
  return { ...w, entries: [...w.entries.filter((e) => e !== entry), entry], currentEntryId: next.id }
}

const SET_SEC = 45
const SWITCH_SEC = 90
/** Ruwe schatting van de duur: elke set, de rust erna en het wisselen van apparaat. */
export const estimateMinutes = (items: { sets: number; restSec: number }[]) =>
  Math.round(items.reduce((sum, i) => sum + i.sets * SET_SEC + (i.sets - 1) * i.restSec + SWITCH_SEC, 0) / 300) * 5

/** De eerstvolgende open oefening, eerst na de huidige en daarna van voren af aan. */
export function nextOpen(w: Workout, afterId: string | null): Entry | null {
  const i = w.entries.findIndex((e) => e.id === afterId)
  const order = [...w.entries.slice(i + 1), ...w.entries.slice(0, Math.max(0, i))]
  return order.find((e) => !isDone(e)) ?? null
}

/** Vervangt een oefening. Al gedane sets blijven bij de oude oefening staan. */
export function replaceEntry(w: Workout, entryId: string, replacement: Entry): Workout {
  const entries = w.entries.flatMap((e) => {
    if (e.id !== entryId) return [e]
    return e.sets.length > 0 || e.pain ? [{ ...e, skipped: true, draft: null }, replacement] : [replacement]
  })
  return { ...w, entries, currentEntryId: replacement.id }
}

export function finishWorkout(w: Workout, now: number): Workout {
  if (w.finishedAt !== null) return w
  return {
    ...w, finishedAt: Math.max(now, w.startedAt), timer: null, currentEntryId: null,
    entries: w.entries.map((e) => ({ ...e, draft: null })),
  }
}

/** De dag na de laatst afgeronde training van dit schema. */
export function nextDay(days: ProgramDay[], programId: string, workouts: Workout[]): ProgramDay | null {
  const last = workouts
    .filter((w) => w.finishedAt !== null && w.programId === programId)
    .sort((a, b) => b.startedAt - a.startedAt)[0]
  const i = days.findIndex((d) => d.id === last?.dayId)
  return days[(i + 1) % days.length] ?? null
}
