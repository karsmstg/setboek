import { useSyncExternalStore } from 'react'
import { CATALOG, PROGRAMS, upgradeCatalog } from '../domain/catalog'
import { DEFAULT_SETTINGS, type AppData, type BodyWeight, type Exercise, type Program, type Settings, type Workout } from '../domain/types'
import { openDb, readAll, STORES, write, type Op } from './db'

export interface State {
  status: 'laden' | 'klaar' | 'fout'
  error: string | null
  /** Opslaan lukte niet; de wijzigingen staan nog in het geheugen. */
  saveError: string | null
  /** De browser geeft geen opslag. Alles verdwijnt bij het sluiten. */
  temporary: boolean
  data: AppData
}

const empty: AppData = { exercises: [], programs: [], workouts: [], bodyweights: [], settings: DEFAULT_SETTINGS }
let state: State = { status: 'laden', error: null, saveError: null, temporary: false, data: empty }
let db: IDBDatabase | null = null
let pending: Op[] = []
let busy: Promise<void> | null = null
const listeners = new Set<() => void>()
const channel = 'BroadcastChannel' in globalThis ? new BroadcastChannel('setboek') : null

function set(change: Partial<State>) {
  state = { ...state, ...change }
  for (const l of listeners) l()
}
export const getState = () => state
export const getData = () => state.data
export const useStore = () =>
  useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, getState)

const firstData = (): AppData => ({
  ...empty, exercises: structuredClone([...CATALOG]), programs: structuredClone([...PROGRAMS]), settings: { ...DEFAULT_SETTINGS },
})
export const allOps = (d: AppData): Op[] => [
  ...d.exercises.map((put): Op => ({ store: 'exercises', put })),
  ...d.programs.map((put): Op => ({ store: 'programs', put })),
  ...d.workouts.map((put): Op => ({ store: 'workouts', put })),
  ...d.bodyweights.map((put): Op => ({ store: 'bodyweights', put })),
  { store: 'meta', put: { key: 'settings', value: d.settings } },
]

async function load(database: IDBDatabase): Promise<AppData | null> {
  const raw = await readAll(database)
  const meta = raw.meta as { key: string; value: unknown }[]
  const settings = meta.find((m) => m.key === 'settings')
  if (!settings) return null
  return {
    exercises: raw.exercises as Exercise[],
    programs: (raw.programs as Program[]).sort((a, b) => a.order - b.order),
    workouts: (raw.workouts as Workout[]).sort((a, b) => a.startedAt - b.startedAt),
    bodyweights: (raw.bodyweights as BodyWeight[]).sort((a, b) => a.date.localeCompare(b.date)),
    settings: { ...DEFAULT_SETTINGS, catalog: 1, ...(settings.value as Partial<Settings>) },
  }
}

export async function init() {
  try {
    db = await openDb()
  } catch (error) {
    // Alleen als er echt geen opslag is. Bestaat de database wel, dan nooit doen alsof hij leeg is.
    const noStorage = typeof indexedDB === 'undefined' || (error instanceof DOMException && error.name === 'SecurityError')
    if (noStorage) set({ status: 'klaar', temporary: true, data: firstData() })
    else set({ status: 'fout', error: error instanceof Error ? error.message : String(error) })
    return
  }
  try {
    db.onversionchange = () => { db?.close(); location.reload() }
    let data = await load(db)
    if (!data) {
      data = firstData()
      await write(db, allOps(data))
    }
    const next = upgradeCatalog(data)
    if (next !== data) {
      try {
        await write(db, allOps({ ...next, workouts: [], bodyweights: [] }))
        data = next
      } catch { /* Lukt bijwerken niet, dan werkt de app door met de schema's die er staan. */ }
    }
    set({ status: 'klaar', data })
  } catch (error) {
    set({ status: 'fout', error: error instanceof Error ? error.message : String(error) })
  }
}

channel?.addEventListener('message', async () => {
  // Een ander venster heeft iets gewijzigd.
  if (db && pending.length === 0) {
    const data = await load(db)
    if (data) set({ data })
  }
})

/** Schrijft alles wat klaarstaat, in volgorde. Mislukt het, dan blijft het klaarstaan. */
export function flush(): Promise<void> {
  if (!db) { pending = []; return Promise.resolve() }
  // Zonder werk niet starten: dan zou `busy` na afloop blijven staan en schrijft niets meer.
  if (!busy && pending.length === 0) return Promise.resolve()
  busy ??= (async () => {
    try {
      while (pending.length > 0) {
        const batch = pending
        await write(db!, batch)
        pending = pending.slice(batch.length)
      }
      if (state.saveError) set({ saveError: null })
      channel?.postMessage('gewijzigd')
    } catch (error) {
      set({ saveError: error instanceof Error ? error.message : String(error) })
    } finally {
      busy = null
    }
  })()
  return busy
}

function commit(data: Partial<AppData>, ops: Op[]) {
  // De lijst is altijd een nieuwe array, zodat flush weet wat er intussen bij kwam.
  pending = [...pending, ...ops]
  set({ data: { ...state.data, ...data } })
  return flush()
}

const upsert = <T extends { id: string }>(list: T[], item: T) =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item]

export const saveExercise = (e: Exercise) =>
  commit({ exercises: upsert(state.data.exercises, e) }, [{ store: 'exercises', put: e }])

export const savePrograms = (...programs: Program[]) =>
  commit(
    { programs: programs.reduce(upsert, state.data.programs).toSorted((a, b) => a.order - b.order) },
    programs.map((put) => ({ store: 'programs', put })),
  )

export const saveWorkout = (w: Workout) =>
  commit(
    { workouts: upsert(state.data.workouts, w).toSorted((a, b) => a.startedAt - b.startedAt) },
    [{ store: 'workouts', put: w }],
  )

export const deleteWorkout = (id: string) =>
  commit({ workouts: state.data.workouts.filter((w) => w.id !== id) }, [{ store: 'workouts', delete: id }])

export const saveBodyWeight = (b: BodyWeight) =>
  commit(
    { bodyweights: upsert(state.data.bodyweights, b).toSorted((x, y) => x.date.localeCompare(y.date)) },
    [{ store: 'bodyweights', put: b }],
  )

export const deleteBodyWeight = (id: string) =>
  commit({ bodyweights: state.data.bodyweights.filter((b) => b.id !== id) }, [{ store: 'bodyweights', delete: id }])

/** Vervangt alles in één keer. Lukt dat niet, dan blijft alles zoals het was. */
export async function replaceAll(given: AppData) {
  const data = upgradeCatalog(given)
  await flush()
  if (db) {
    await write(db, [...STORES.map((store): Op => ({ store, clear: true })), ...allOps(data)])
    channel?.postMessage('gewijzigd')
  }
  pending = []
  set({ data, saveError: null })
}
export const eraseAll = () => replaceAll(firstData())

export function saveSettings(change: Partial<Settings>) {
  const settings = { ...state.data.settings, ...change }
  return commit({ settings }, [{ store: 'meta', put: { key: 'settings', value: settings } }])
}

export const activeWorkout = (d: AppData = state.data) => d.workouts.find((w) => w.finishedAt === null) ?? null

/** Past de open training aan op basis van de nieuwste stand, niet van een oud scherm. */
export function updateActive(fn: (w: Workout) => Workout) {
  const w = activeWorkout()
  if (!w) return Promise.resolve()
  const next = fn(w)
  return next === w ? Promise.resolve() : saveWorkout(next)
}
