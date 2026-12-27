import type { Entry, Exercise, Muscle, ProgramDay, ProgramItem, Workout } from './types'

/** Waar je in een training extra op kunt letten. */
export const FOCUS = {
  borst: ['Borst', ['Borst']],
  rug: ['Rug', ['Rug']],
  schouders: ['Schouders', ['Schouders']],
  armen: ['Armen', ['Biceps', 'Triceps']],
  biceps: ['Biceps', ['Biceps']],
  triceps: ['Triceps', ['Triceps']],
  benen: ['Benen', ['Bovenbenen voor', 'Bovenbenen achter']],
  billen: ['Billen', ['Billen']],
  kuiten: ['Kuiten', ['Kuiten']],
  buik: ['Buik', ['Buik']],
} as const satisfies Record<string, readonly [string, readonly Muscle[]]>
export type Focus = keyof typeof FOCUS
export const FOCUS_IDS = Object.keys(FOCUS) as Focus[]
export const FOCUS_SETS = 2

/** Een gekozen focus. Geldt voor één training; het schema zelf verandert nooit. */
export interface FocusPlan { focus: Focus; ids: string[] }

/** Werksets per spier als je elke dag van het schema één keer per week doet. */
export function plannedSets(days: Pick<ProgramDay, 'items'>[], exercises: Exercise[], muscle: Muscle): number {
  const byId = new Map(exercises.map((e) => [e.id, e]))
  return days.flatMap((d) => d.items).reduce((n, i) => {
    const e = byId.get(i.exerciseId)
    return n + (e && !e.archived && e.muscle === muscle ? i.sets : 0)
  }, 0)
}

/** Oefeningen voor deze focus die nog niet in de training zitten. */
export function focusOptions(used: string[], focus: Focus, exercises: Exercise[]): Exercise[] {
  const muscles: readonly Muscle[] = FOCUS[focus][1]
  return exercises.filter((e) => !e.archived && muscles.includes(e.muscle) && !used.includes(e.id))
}

/** Kiest steeds de spier die in het schema de minste sets krijgt, en daarvan de eerste oefening. */
export function suggestFocus(days: Pick<ProgramDay, 'items'>[], used: string[], focus: Focus, count: number, exercises: Exercise[]): string[] {
  let options = focusOptions(used, focus, exercises)
  const sets = new Map(FOCUS[focus][1].map((m) => [m as Muscle, plannedSets(days, exercises, m)]))
  const picks: string[] = []
  while (picks.length < count && options.length > 0) {
    const best = options.reduce((a, b) => (sets.get(b.muscle)! < sets.get(a.muscle)! ? b : a))
    picks.push(best.id)
    sets.set(best.muscle, sets.get(best.muscle)! + FOCUS_SETS)
    options = options.filter((e) => e !== best)
  }
  return picks
}

const PRESSES = ['hack-squat', 'leg-press']

/** Voegt in op plek `at`. Alleen hack squat en leg press wachten tot na een leg extension die nog komt. */
function insert<T>(list: T[], extra: T[], at: number, idOf: (x: T) => string): T[] {
  const all = [...list.slice(0, at), ...extra, ...list.slice(at)]
  const ext = all.findIndex((x, i) => i >= at && idOf(x) === 'leg-extension')
  const late = all.slice(at, at + extra.length).filter((x, i) => PRESSES.includes(idOf(x)) && at + i < ext)
  if (late.length === 0) return all
  const rest = all.filter((x) => !late.includes(x))
  rest.splice(rest.findIndex((x) => idOf(x) === 'leg-extension') + 1, 0, ...late)
  return rest
}

/** De dag van vandaag met de extra oefeningen vooraan, want daar train je ze met de meeste kracht. */
export const withFocus = (day: ProgramDay, ids: string[]): ProgramDay => ({
  ...day,
  items: insert<ProgramItem>(day.items, ids.map((exerciseId) => ({ id: `focus-${exerciseId}`, exerciseId, sets: FOCUS_SETS, range: null })), 0, (i) => i.exerciseId),
})

/** Focus tijdens een training: vooraan als je nog niets deed, anders direct na de huidige oefening. */
export function addFocus(w: Workout, extra: Entry[]): Workout {
  if (extra.length === 0) return w
  const started = w.entries.some((e) => e.sets.length > 0 || e.skipped)
  const at = started ? w.entries.findIndex((e) => e.id === w.currentEntryId) + 1 : 0
  const entries = insert(w.entries, extra, at, (e) => e.exercise.exerciseId)
  return { ...w, entries, currentEntryId: started ? w.currentEntryId : entries[0]!.id }
}
