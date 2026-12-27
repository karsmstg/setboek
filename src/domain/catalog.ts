import type { Exercise, Kind, Muscle, Program, Size } from './types'

export const DEFAULT_REST = { klein: 120, groot: 180 } as const

const ex = (
  id: string, name: string, muscle: Muscle, size: Size, step = 2.5, kind: Kind = 'gewicht',
): Exercise => ({
  id, name, muscle, size, kind, step, range: null, restSec: DEFAULT_REST[size], archived: false,
})

export const CATALOG: readonly Exercise[] = [
  ex('pec-deck', 'Pec deck', 'Borst', 'klein'),
  ex('chest-press', 'Chest press', 'Borst', 'groot'),
  ex('incline-press', 'Incline press', 'Borst', 'groot'),
  ex('lat-pulldown', 'Lat pulldown', 'Rug', 'groot'),
  ex('smalle-row', 'Smalle row', 'Rug', 'groot'),
  ex('brede-row', 'Brede row met borststeun', 'Rug', 'groot'),
  ex('shoulder-press', 'Shoulder press', 'Schouders', 'groot'),
  ex('lateral-raise', 'Lateral raise', 'Schouders', 'klein', 1),
  ex('triceps-pushdown', 'Triceps pushdown', 'Triceps', 'klein'),
  ex('overhead-triceps', 'Overhead triceps extension', 'Triceps', 'klein'),
  ex('dips', 'Dips', 'Triceps', 'groot', 2.5, 'extra'),
  ex('preacher-curl', 'Preacher curl', 'Biceps', 'klein'),
  ex('incline-curl', 'Incline curl', 'Biceps', 'klein', 1),
  ex('hammer-curl', 'Hammer curl', 'Biceps', 'klein', 1),
  ex('leg-extension', 'Leg extension', 'Bovenbenen voor', 'klein'),
  ex('hack-squat', 'Hack squat', 'Bovenbenen voor', 'groot', 5),
  ex('leg-press', 'Leg press', 'Bovenbenen voor', 'groot', 5),
  ex('seated-leg-curl', 'Seated leg curl', 'Bovenbenen achter', 'klein'),
  ex('stiff-leg-deadlift', 'Stiff-leg deadlift', 'Bovenbenen achter', 'groot'),
  ex('hip-thrust', 'Hip thrust', 'Billen', 'groot', 5),
  ex('adductor', 'Adductor', 'Binnenkant bovenbeen', 'klein'),
  ex('kuitheffen', 'Kuitheffen', 'Kuiten', 'klein'),
  ex('crunch', 'Crunch met gewicht', 'Buik', 'klein'),
]

const program = (id: string, order: number, name: string, note: string, days: [string, string][]): Program => ({
  id, order, name, note, archived: false,
  days: days.map(([dayName, list], d) => ({
    id: `${id}-${d + 1}`,
    name: dayName,
    items: list.split(' ').map((exerciseId) => ({
      id: `${id}-${d + 1}-${exerciseId}`, exerciseId, sets: 2, range: null,
    })),
  })),
})

export const PROGRAMS: readonly Program[] = [
  program('heel-2', 1, '2 dagen hele lichaam', 'Laat minstens twee dagen rust tussen de trainingen.', [
    ['Hele lichaam A', 'leg-press seated-leg-curl chest-press brede-row shoulder-press triceps-pushdown preacher-curl kuitheffen crunch'],
    ['Hele lichaam B', 'hack-squat stiff-leg-deadlift incline-press lat-pulldown lateral-raise overhead-triceps incline-curl kuitheffen crunch'],
  ]),
  program('heel-3', 2, '3 dagen hele lichaam', 'Train om de dag, bijvoorbeeld maandag, woensdag en vrijdag.', [
    ['Hele lichaam A', 'hack-squat chest-press lat-pulldown lateral-raise triceps-pushdown kuitheffen crunch'],
    ['Hele lichaam B', 'seated-leg-curl incline-press brede-row shoulder-press preacher-curl hip-thrust kuitheffen'],
    ['Hele lichaam C', 'leg-press stiff-leg-deadlift pec-deck smalle-row overhead-triceps hammer-curl crunch'],
  ]),
  program('boven-onder-4', 3, '4 dagen boven en onder', 'Boven, onder, rust, boven, onder, rust, rust.', [
    ['Boven A', 'chest-press brede-row shoulder-press lat-pulldown triceps-pushdown preacher-curl'],
    ['Onder A', 'hack-squat seated-leg-curl hip-thrust adductor kuitheffen crunch'],
    ['Boven B', 'incline-press smalle-row pec-deck lateral-raise overhead-triceps hammer-curl'],
    ['Onder B', 'leg-press stiff-leg-deadlift leg-extension adductor kuitheffen crunch'],
  ]),
  program('split-5', 4, '5 dagen duwen, trekken, benen, boven, onder', 'Duwen, trekken, benen, rust, boven, onder, rust.', [
    ['Duwen', 'chest-press incline-press shoulder-press lateral-raise triceps-pushdown'],
    ['Trekken', 'lat-pulldown brede-row smalle-row preacher-curl hammer-curl'],
    ['Benen', 'leg-extension hack-squat seated-leg-curl stiff-leg-deadlift kuitheffen crunch'],
    ['Boven', 'pec-deck lat-pulldown lateral-raise overhead-triceps incline-curl'],
    ['Onder', 'leg-press seated-leg-curl hip-thrust adductor kuitheffen crunch'],
  ]),
]
