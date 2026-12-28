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
  'brede-row': ['lat', 'schouder-achter', 'biceps'],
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
  bankdrukken: ['schouder-voor', 'triceps'],
  'bankdrukken-dumbbell': ['schouder-voor', 'triceps'],
  'push-up': ['schouder-voor', 'triceps', 'buik'],
  'pull-up': ['biceps', 'bovenrug', 'onderarm'],
  'pull-up-hulp': ['biceps', 'bovenrug', 'onderarm'],
  'row-stang': ['biceps', 'trapezius', 'schouder-achter', 'onderrug', 'onderarm'],
  'shoulder-press-dumbbell': ['triceps', 'trapezius'],
  'curl-dumbbell': ['onderarm'],
  squat: ['bil', 'adductor', 'onderrug'],
  'goblet-squat': ['bil', 'adductor', 'buik'],
  lunge: ['bil', 'adductor', 'hamstring'],
  deadlift: ['bil', 'onderrug', 'trapezius', 'onderarm', 'quadriceps'],
  'roemeense-deadlift': ['bil', 'onderrug', 'onderarm'],
  'liggende-leg-curl': ['kuit'],
  'glute-bridge': ['hamstring'],
  'back-extension': ['hamstring', 'onderrug'],
}
/** Bij deze oefeningen ligt de nadruk duidelijk op één deel. */
const MAIN: Record<string, { muscle: Muscle; main: Region[] }> = {
  'lat-pulldown': { muscle: 'Rug', main: ['lat'] },
  'brede-row': { muscle: 'Rug', main: ['bovenrug', 'trapezius'] },
  'kabel-pullover': { muscle: 'Rug', main: ['lat'] },
  'pull-up': { muscle: 'Rug', main: ['lat'] },
  'pull-up-hulp': { muscle: 'Rug', main: ['lat'] },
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

export type RegionSets = Partial<Record<Region, number>>

/** Spieren die in het overzicht altijd meedoen, ook met 0 sets: juist die sla je makkelijk over. */
export const TRAINABLE = REGION_IDS.filter((r) => r === 'schouder-achter' || Object.values(BY_MUSCLE).some((list) => list.includes(r)))

/** Werksets per spier van en met `from` tot en met `to`, apart voor hoofdspieren en spieren die meehelpen. */
export function regionSets(workouts: Workout[], exercises: Exercise[], from: string, to: string): { main: RegionSets; helps: RegionSets } {
  const byId = new Map(exercises.map((e) => [e.id, e]))
  const out: { main: RegionSets; helps: RegionSets } = { main: {}, helps: {} }
  for (const w of workouts) {
    if (w.date < from || w.date > to) continue
    for (const { exercise, sets } of w.entries) {
      const own = byId.get(exercise.exerciseId)
      // De spier van toen telt, ook als de oefening later is gewijzigd.
      const targets = targetsOf({ id: exercise.exerciseId, muscle: exercise.muscle, helps: own?.helps })
      const n = workSets({ sets }).length
      if (n > 0) for (const part of ['main', 'helps'] as const) for (const r of targets[part]) out[part][r] = (out[part][r] ?? 0) + n
    }
  }
  return out
}

/** Kleurstap voor het lichaam: 1 tot 4, 5 tot 9, en 10 of meer werksets. */
export const level = (sets = 0): 0 | 1 | 2 | 3 => (sets === 0 ? 0 : sets < 5 ? 1 : sets < 10 ? 2 : 3)
