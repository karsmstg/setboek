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
export interface FocusPlan { focus: Focus; ids: string[]; late: boolean }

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

/** Bijna dezelfde beweging. Twee daarvan in één training voegt weinig toe. */
const SAME: Record<string, string> = {
  'kabel-lateral-raise': 'lateral-raise', 'kabel-crunch': 'crunch', 'kabel-fly': 'pec-deck', 'shoulder-press-dumbbell': 'shoulder-press',
  'bankdrukken-dumbbell': 'bankdrukken', 'pull-up-hulp': 'pull-up', 'roemeense-deadlift': 'stiff-leg-deadlift', 'glute-bridge': 'hip-thrust',
  'liggende-leg-curl': 'seated-leg-curl', 'kuit-leg-press': 'kuitheffen', 'kuit-een-been': 'kuitheffen', 'goblet-squat': 'squat',
}
const move = (id: string) => SAME[id] ?? id

/**
 * Kiest steeds de spier die in het schema de minste sets krijgt. Daarbinnen eerst een andere beweging
 * dan wat er al is, voor armen eerst een oefening die alleen die arm traint, en dan de volgorde van de lijst.
 */
export function suggestFocus(days: Pick<ProgramDay, 'items'>[], used: string[], focus: Focus, count: number, exercises: Exercise[]): string[] {
  let options = focusOptions(used, focus, exercises)
  const sets = new Map(FOCUS[focus][1].map((m) => [m as Muscle, plannedSets(days, exercises, m)]))
  const moves = used.map(move)
  const picks: string[] = []
  const score = (e: Exercise) => [sets.get(e.muscle)!, moves.includes(move(e.id)) ? 1 : 0, (e.muscle === 'Biceps' || e.muscle === 'Triceps') && e.size === 'groot' ? 1 : 0]
  const before = (a: Exercise, b: Exercise) => {
    const [x, y] = [score(a), score(b)]
    const i = x.findIndex((v, n) => v !== y[n])
    return i >= 0 && x[i]! < y[i]!
  }
  while (picks.length < count && options.length > 0) {
    const best = options.reduce((a, b) => (before(b, a) ? b : a))
    picks.push(best.id)
    moves.push(move(best.id))
    sets.set(best.muscle, sets.get(best.muscle)! + FOCUS_SETS)
    options = options.filter((e) => e !== best)
  }
  return picks
}

/** Een andere oefening voor dezelfde spier, zodat armen altijd biceps én triceps blijft. */
export function swapFocus(used: string[], picks: string[], id: string, exercises: Exercise[]): string | null {
  const own = exercises.find((e) => e.id === id)
  const same = exercises.filter((e) => !e.archived && e.muscle === own?.muscle && !used.includes(e.id))
  const at = same.findIndex((e) => e.id === id)
  return [...same.slice(at + 1), ...same.slice(0, Math.max(0, at))].find((e) => !picks.includes(e.id))?.id ?? null
}

const PRESSES = ['hack-squat', 'leg-press']
interface Info { id: string; muscle: Muscle; big: boolean }

/** Hack squat en leg press komen altijd na een leg extension die nog moet. */
function extensionFirst<T>(list: T[], info: (x: T) => Info): T[] {
  const ext = list.findIndex((x) => info(x).id === 'leg-extension')
  const press = list.findIndex((x) => PRESSES.includes(info(x).id))
  if (ext < 0 || press < 0 || press > ext) return list
  const out = list.filter((_, i) => i !== ext)
  out.splice(press, 0, list[ext]!)
  return out
}

/**
 * Voegt de extra oefeningen toe aan wat nog moet. Vooraan: eerst de grote oefeningen voor die spier die
 * al in de training zitten, dan de extra's. Later: direct na de laatste grote oefening.
 */
function place<T>(rest: T[], extra: T[], late: boolean, info: (x: T) => Info): T[] {
  const bigFirst = [...extra.filter((x) => info(x).big), ...extra.filter((x) => !info(x).big)]
  if (late) {
    const at = rest.findLastIndex((x) => info(x).big) + 1
    return extensionFirst([...rest.slice(0, at), ...bigFirst, ...rest.slice(at)], info)
  }
  const muscles = extra.map((x) => info(x).muscle)
  const own = rest.filter((x) => info(x).big && muscles.includes(info(x).muscle))
  return extensionFirst([...own, ...bigFirst, ...rest.filter((x) => !own.includes(x))], info)
}

/** De dag van vandaag met de extra oefeningen erbij. */
export function withFocus(day: ProgramDay, plan: Pick<FocusPlan, 'ids' | 'late'>, exercises: Exercise[]): ProgramDay {
  const extra: ProgramItem[] = plan.ids.map((exerciseId) => ({ id: `focus-${exerciseId}`, exerciseId, sets: FOCUS_SETS, range: null }))
  return {
    ...day,
    items: place(day.items, extra, plan.late, ({ exerciseId: id }) => {
      const e = exercises.find((x) => x.id === id)
      return { id, muscle: e?.muscle ?? 'Buik', big: e?.size === 'groot' }
    }),
  }
}

/** Focus tijdens een training: alleen wat na de huidige oefening komt, verschuift. */
export function addFocus(w: Workout, extra: Entry[], late: boolean): Workout {
  if (extra.length === 0) return w
  const started = w.entries.some((e) => e.sets.length > 0 || e.skipped)
  const at = started ? w.entries.findIndex((e) => e.id === w.currentEntryId) + 1 : 0
  const rest = place(w.entries.slice(at), extra, late, ({ exercise: e }) => ({ id: e.exerciseId, muscle: e.muscle, big: e.size === 'groot' }))
  const entries = [...w.entries.slice(0, at), ...rest]
  return { ...w, entries, currentEntryId: started ? w.currentEntryId : entries[0]!.id }
}
