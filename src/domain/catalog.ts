import type { AppData, Exercise, Kind, Muscle, Program, ProgramItem, Size } from './types'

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
  ex('hack-squat', 'Hack squat', 'Bovenbenen voor', 'groot'),
  ex('leg-press', 'Leg press', 'Bovenbenen voor', 'groot'),
  ex('seated-leg-curl', 'Seated leg curl', 'Bovenbenen achter', 'klein'),
  ex('stiff-leg-deadlift', 'Stiff-leg deadlift', 'Bovenbenen achter', 'groot'),
  ex('hip-thrust', 'Hip thrust', 'Billen', 'groot'),
  ex('adductor', 'Adductor', 'Binnenkant bovenbeen', 'klein'),
  ex('kuitheffen', 'Kuitheffen', 'Kuiten', 'klein'),
  ex('crunch', 'Crunch met gewicht', 'Buik', 'klein'),
  // Extra keuze voor een focus. Deze staan in geen enkel schema, tot je ze zelf kiest.
  ex('kabel-fly', 'Kabel fly', 'Borst', 'klein'),
  ex('eenarmige-row', 'Eenarmige row', 'Rug', 'groot'),
  ex('kabel-pullover', 'Kabel pullover', 'Rug', 'klein'),
  ex('reverse-pec-deck', 'Reverse pec deck', 'Schouders', 'klein'),
  ex('kabel-lateral-raise', 'Lateral raise aan de kabel', 'Schouders', 'klein', 1),
  ex('kabel-curl', 'Kabel curl', 'Biceps', 'klein'),
  ex('split-squat', 'Bulgaarse split squat', 'Bovenbenen voor', 'groot'),
  ex('abductor', 'Abductor', 'Billen', 'klein'),
  ex('kickback', 'Kickback aan de kabel', 'Billen', 'klein'),
  ex('kuit-leg-press', 'Kuitheffen op de leg press', 'Kuiten', 'klein'),
  ex('kuit-een-been', 'Kuitheffen op één been', 'Kuiten', 'klein', 2.5, 'extra'),
  ex('kabel-crunch', 'Crunch aan de kabel', 'Buik', 'klein'),
  ex('knieheffen', 'Hangend knieheffen', 'Buik', 'klein', 2.5, 'lichaam'),
  // Met losse gewichten of je eigen lichaam, voor thuis of als een apparaat bezet is.
  ex('bankdrukken', 'Bankdrukken', 'Borst', 'groot'),
  ex('bankdrukken-dumbbell', 'Bankdrukken met dumbbells', 'Borst', 'groot', 2),
  ex('push-up', 'Push-up', 'Borst', 'groot', 2.5, 'lichaam'),
  ex('pull-up', 'Pull-up', 'Rug', 'groot', 2.5, 'extra'),
  ex('pull-up-hulp', 'Pull-up met hulp', 'Rug', 'groot', 2.5, 'hulp'),
  ex('row-stang', 'Row met stang', 'Rug', 'groot'),
  ex('shoulder-press-dumbbell', 'Shoulder press met dumbbells', 'Schouders', 'groot', 2),
  ex('curl-dumbbell', 'Curl met dumbbells', 'Biceps', 'klein', 1),
  ex('squat', 'Squat', 'Bovenbenen voor', 'groot'),
  ex('goblet-squat', 'Goblet squat', 'Bovenbenen voor', 'groot', 2),
  ex('lunge', 'Lunge met dumbbells', 'Bovenbenen voor', 'groot', 2),
  ex('deadlift', 'Deadlift', 'Bovenbenen achter', 'groot'),
  ex('roemeense-deadlift', 'Roemeense deadlift', 'Bovenbenen achter', 'groot'),
  ex('liggende-leg-curl', 'Liggende leg curl', 'Bovenbenen achter', 'klein'),
  ex('glute-bridge', 'Glute bridge', 'Billen', 'groot'),
  ex('back-extension', 'Back extension', 'Billen', 'klein', 2.5, 'extra'),
]

const items = (dayId: string, list: string) =>
  list.split(' ').map((exerciseId) => ({ id: `${dayId}-${exerciseId}`, exerciseId, sets: 2, range: null }))

const program = (id: string, order: number, name: string, note: string, days: [string, string][]): Program => ({
  id, order, name, note, archived: false,
  days: days.map(([dayName, list], d) => ({ id: `${id}-${d + 1}`, name: dayName, items: items(`${id}-${d + 1}`, list) })),
})

export const PROGRAMS: readonly Program[] = [
  program('heel-2', 1, '2 dagen hele lichaam', 'Laat minstens twee dagen rust tussen de trainingen.', [
    ['Hele lichaam A', 'leg-extension leg-press seated-leg-curl chest-press brede-row shoulder-press triceps-pushdown preacher-curl kuitheffen crunch'],
    ['Hele lichaam B', 'hack-squat stiff-leg-deadlift incline-press lat-pulldown smalle-row lateral-raise overhead-triceps incline-curl kuitheffen crunch'],
  ]),
  program('heel-3', 2, '3 dagen hele lichaam', 'Train om de dag, bijvoorbeeld maandag, woensdag en vrijdag.', [
    ['Hele lichaam A', 'leg-extension hack-squat chest-press lat-pulldown lateral-raise triceps-pushdown kuitheffen crunch'],
    ['Hele lichaam B', 'seated-leg-curl incline-press brede-row shoulder-press preacher-curl hip-thrust kuitheffen'],
    ['Hele lichaam C', 'leg-press stiff-leg-deadlift pec-deck smalle-row overhead-triceps hammer-curl crunch'],
  ]),
  program('boven-onder-4', 3, '4 dagen boven en onder', 'Boven, onder, rust, boven, onder, rust, rust.', [
    ['Boven A', 'chest-press brede-row shoulder-press lat-pulldown triceps-pushdown preacher-curl'],
    ['Onder A', 'hack-squat seated-leg-curl hip-thrust adductor kuitheffen crunch'],
    ['Boven B', 'incline-press smalle-row pec-deck lateral-raise overhead-triceps hammer-curl'],
    ['Onder B', 'leg-extension leg-press stiff-leg-deadlift adductor kuitheffen crunch'],
  ]),
  program('split-5', 4, '5 dagen duwen, trekken, benen, boven, onder', 'Duwen, trekken, benen, rust, boven, onder, rust.', [
    ['Duwen', 'chest-press incline-press shoulder-press lateral-raise triceps-pushdown'],
    ['Trekken', 'lat-pulldown brede-row smalle-row preacher-curl hammer-curl'],
    ['Benen', 'leg-extension hack-squat seated-leg-curl stiff-leg-deadlift kuitheffen crunch'],
    ['Boven', 'pec-deck lat-pulldown lateral-raise overhead-triceps incline-curl'],
    ['Onder', 'leg-press seated-leg-curl hip-thrust adductor kuitheffen crunch'],
  ]),
]

/** Hoog dit op als meegeleverde schema's of oefeningen wijzigen, en breid `upgradeCatalog` uit. */
export const CATALOG_VERSION = 4

/** Zoals deze dagen en gewichtsstappen in versie 1 waren. */
const OLD_DAYS: Record<string, string> = {
  'heel-2-1': 'leg-press seated-leg-curl chest-press brede-row shoulder-press triceps-pushdown preacher-curl kuitheffen crunch',
  'heel-2-2': 'hack-squat stiff-leg-deadlift incline-press lat-pulldown lateral-raise overhead-triceps incline-curl kuitheffen crunch',
  'heel-3-1': 'hack-squat chest-press lat-pulldown lateral-raise triceps-pushdown kuitheffen crunch',
  'boven-onder-4-4': 'leg-press stiff-leg-deadlift leg-extension adductor kuitheffen crunch',
}
const OLD_STEP_5 = ['hack-squat', 'leg-press', 'hip-thrust']

/**
 * Werkt meegeleverde schema's bij op een telefoon die de app al had. Een dag die je zelf hebt
 * gewijzigd, blijft precies zoals hij is. Trainingen worden nooit aangeraakt.
 */
export function upgradeCatalog(data: AppData): AppData {
  if (data.settings.catalog >= CATALOG_VERSION) return data
  const next = data.settings.catalog < 2 ? correctDays(data) : data
  const have = new Set(next.exercises.map((e) => e.id))
  // Maakte je zelf al een "Squat", dan komt er geen tweede bij.
  const names = new Set(next.exercises.map((e) => e.name.trim().toLowerCase()))
  return {
    ...next,
    exercises: [...next.exercises, ...structuredClone(CATALOG.filter((e) => !have.has(e.id) && !names.has(e.name.toLowerCase())))],
    settings: { ...next.settings, catalog: CATALOG_VERSION },
  }
}

/** Van versie 1 naar 2: dagen en gewichtsstappen gelijk aan het fitnessdocument. */
function correctDays(data: AppData): AppData {
  const days = new Map(PROGRAMS.flatMap((p) => p.days.map((d) => [d.id, d] as const)))
  const known = new Set(data.exercises.map((e) => e.id))
  const same = (a: ProgramItem[], b: ProgramItem[]) =>
    a.length === b.length && a.every((x, i) => x.exerciseId === b[i]!.exerciseId && x.sets === b[i]!.sets && x.range === null)
  return {
    ...data,
    exercises: data.exercises.map((e) => (OLD_STEP_5.includes(e.id) && e.step === 5 ? { ...e, step: 2.5 } : e)),
    programs: data.programs.map((p) => ({
      ...p,
      days: p.days.map((d) => {
        const old = OLD_DAYS[d.id]
        const next = days.get(d.id)
        if (!old || !next || !same(d.items, items(d.id, old)) || !next.items.every((i) => known.has(i.exerciseId))) return d
        return { ...d, items: structuredClone(next.items) }
      }),
    })),
  }
}
