import { CATALOG, PROGRAMS } from '../src/domain/catalog'
import { DEFAULT_SETTINGS, type AppData, type Kind, type WorkoutSet, type Workout } from '../src/domain/types'
import { makeEntry, type Session } from '../src/domain/workout'

let n = 0
export const set = (kg: number, reps: number, o: Partial<WorkoutSet> = {}): WorkoutSet => ({
  id: `s${++n}`, kg, reps, warmup: false, rir: null, poorForm: false, doneAt: 0, ...o,
})
export const session = (date: string, sets: WorkoutSet[], o: Partial<Session> = {}): Session => ({
  workoutId: `w${++n}`, date, startedAt: Date.parse(`${date}T10:00:00Z`), sets, targetSets: 2, pain: false, note: '', ...o,
})
export const ex = (id: string, kind?: Kind) => {
  const e = structuredClone(CATALOG.find((x) => x.id === id)!)
  return kind ? { ...e, kind } : e
}
export const workout = (date: string, exerciseId: string, sets: WorkoutSet[], o: Partial<Workout> = {}): Workout => {
  const startedAt = Date.parse(`${date}T10:00:00Z`)
  return {
    id: `w${++n}`, name: 'Test', programId: null, dayId: null, date, startedAt, finishedAt: startedAt + 3_600_000,
    entries: [{ ...makeEntry(ex(exerciseId), 2, { min: 5, max: 9 }), sets }], currentEntryId: null, timer: null, ...o,
  }
}
export const appData = (o: Partial<AppData> = {}): AppData => ({
  exercises: structuredClone([...CATALOG]), programs: structuredClone([...PROGRAMS]), workouts: [], bodyweights: [], settings: { ...DEFAULT_SETTINGS }, ...o,
})
