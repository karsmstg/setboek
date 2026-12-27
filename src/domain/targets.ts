import { weekStart } from './format'
import type { Exercise, Muscle, Workout } from './types'
import { workSets } from './workout'

/** Spieren zoals ze op het lichaam te zien zijn. Fijner dan de spiergroep van een oefening. */
export const REGIONS = {
  borst: 'Borst',
  'schouder-voor': 'Schouders',
  'schouder-achter': 'Achterkant schouders',
  biceps: 'Biceps',
  triceps: 'Triceps',
  onderarm: 'Onderarmen',
  buik: 'Buik',
  schuin: 'Schuine buikspieren',
  lat: 'Brede rugspier',
  bovenrug: 'Bovenrug',
  trapezius: 'Monnikskapspier',
  onderrug: 'Onderrug',
  bil: 'Billen',
  quadriceps: 'Bovenbenen voor',
  hamstring: 'Bovenbenen achter',
  adductor: 'Binnenkant bovenbeen',
  kuit: 'Kuiten',
  scheen: 'Scheenbeenspier',
  nek: 'Nek',
} as const
export type Region = keyof typeof REGIONS
export const REGION_IDS = Object.keys(REGIONS) as Region[]

export interface Targets { main: Region[]; helps: Region[] }

const BY_MUSCLE: Record<Muscle, Region[]> = {
  Borst: ['borst'], Rug: ['lat', 'bovenrug'], Schouders: ['schouder-voor'], Triceps: ['triceps'], Biceps: ['biceps'],
  'Bovenbenen voor': ['quadriceps'], 'Bovenbenen achter': ['hamstring'], Billen: ['bil'],
  'Binnenkant bovenbeen': ['adductor'], Kuiten: ['kuit'], Buik: ['buik'],
}

/** Spieren die meehelpen bij de meegeleverde oefeningen. */
const HELPS: Record<string, Region[]> = {
  'pec-deck': ['schouder-voor'],
  'chest-press': ['schouder-voor', 'triceps'],
  'incline-press': ['schouder-voor', 'triceps'],
  'lat-pulldown': ['biceps', 'bovenrug', 'onderarm'],
  'smalle-row': ['biceps', 'trapezius', 'schouder-achter', 'onderarm'],
  'brede-row': ['lat', 'trapezius', 'schouder-achter', 'biceps'],
  'shoulder-press': ['triceps', 'trapezius'],
  'lateral-raise': ['trapezius'],
  dips: ['borst', 'schouder-voor'],
  'preacher-curl': ['onderarm'],
  'incline-curl': ['onderarm'],
  'hammer-curl': ['onderarm'],
  'hack-squat': ['bil', 'adductor'],
  'leg-press': ['bil', 'adductor'],
  'seated-leg-curl': ['kuit'],
  'stiff-leg-deadlift': ['bil', 'onderrug'],
  'hip-thrust': ['hamstring'],
  crunch: ['schuin'],
  'kabel-fly': ['schouder-voor'],
  'eenarmige-row': ['biceps', 'trapezius', 'schouder-achter', 'onderarm'],
  'kabel-pullover': ['triceps', 'bovenrug'],
  'reverse-pec-deck': ['bovenrug', 'trapezius'],
  'kabel-lateral-raise': ['trapezius'],
  'kabel-curl': ['onderarm'],
  'split-squat': ['bil', 'adductor'],
  kickback: ['hamstring'],
  'kabel-crunch': ['schuin'],
  knieheffen: ['schuin', 'onderarm'],
}
/** Bij deze oefeningen ligt de nadruk duidelijk op één deel. */
const MAIN: Record<string, { muscle: Muscle; main: Region[] }> = {
  'lat-pulldown': { muscle: 'Rug', main: ['lat'] },
  'brede-row': { muscle: 'Rug', main: ['bovenrug'] },
  'kabel-pullover': { muscle: 'Rug', main: ['lat'] },
  'reverse-pec-deck': { muscle: 'Schouders', main: ['schouder-achter'] },
}

export function targetsOf(e: Pick<Exercise, 'id' | 'muscle' | 'helps'>): Targets {
  const special = MAIN[e.id]
  const main = special?.muscle === e.muscle ? special.main : BY_MUSCLE[e.muscle]
  return { main, helps: (e.helps ?? HELPS[e.id] ?? []).filter((r) => !main.includes(r)) }
}

/** Alles wat een groep oefeningen samen traint. Een hoofdspier gaat voor meehelpen. */
export function combine(list: Targets[]): Targets {
  const main = [...new Set(list.flatMap((t) => t.main))]
  return { main, helps: [...new Set(list.flatMap((t) => t.helps))].filter((r) => !main.includes(r)) }
}

/** Werksets per spier in een week, alleen voor de spier die de oefening vooral traint. */
export function regionSets(workouts: Workout[], exercises: Exercise[], monday: string): Partial<Record<Region, number>> {
  const byId = new Map(exercises.map((e) => [e.id, e]))
  const out: Partial<Record<Region, number>> = {}
  for (const w of workouts) {
    if (weekStart(w.date) !== monday) continue
    for (const { exercise, sets } of w.entries) {
      const own = byId.get(exercise.exerciseId)
      // De spier van toen telt, ook als de oefening later is gewijzigd.
      for (const r of targetsOf({ id: exercise.exerciseId, muscle: exercise.muscle, helps: own?.helps }).main) {
        out[r] = (out[r] ?? 0) + workSets({ sets }).length
      }
    }
  }
  return out
}

/** Kleurstap voor het lichaam: 1 tot 4, 5 tot 9, en 10 of meer werksets. */
export const level = (sets = 0): 0 | 1 | 2 | 3 => (sets === 0 ? 0 : sets < 5 ? 1 : sets < 10 ? 2 : 3)
