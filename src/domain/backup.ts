import { DAY, isDateKey, num } from './format'
import {
  KINDS, MUSCLES, type AppData, type BodyWeight, type Draft, type Entry, type Exercise, type Program, type ProgramDay,
  type Range, type Rir, type Settings, type Workout, type WorkoutSet,
} from './types'
import { REGION_IDS } from './targets'
import { MAX_KG, MAX_REPS } from './workout'

export const FORMAT = 'setboek-backup'
export const VERSION = 1
export const MAX_BYTES = 50_000_000
export const REMIND_DAYS = 14

export function exportJson(data: AppData, now: number): string {
  return JSON.stringify({ format: FORMAT, version: VERSION, exportedAt: now, data })
}

/* Controle: elk veld wordt nagekeken en overgenomen. Onbekende velden vallen weg. */
export class BackupError extends Error {}
const fail = (path: string, why: string): never => { throw new BackupError(`${path}: ${why}`) }

type Reader<T> = (v: unknown, path: string) => T
const text = (max: number, min = 0): Reader<string> => (v, p) =>
  typeof v === 'string' && v.length >= min && v.length <= max ? v : fail(p, 'geen geldige tekst')
const id = text(100, 1)
const number = (min: number, max: number, whole = false): Reader<number> => (v, p) =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max && (!whole || Number.isInteger(v)) ? v : fail(p, 'geen geldig getal')
const bool: Reader<boolean> = (v, p) => (typeof v === 'boolean' ? v : fail(p, 'geen ja of nee'))
const time = number(0, 8.64e15, true)
const date: Reader<string> = (v, p) => (typeof v === 'string' && isDateKey(v) ? v : fail(p, 'geen geldige datum'))
const oneOf = <T>(options: readonly T[]): Reader<T> => (v, p) => (options.includes(v as T) ? (v as T) : fail(p, 'onbekende waarde'))
const maybe = <T>(r: Reader<T>): Reader<T | null> => (v, p) => (v === null ? null : r(v, p))
const list = <T>(r: Reader<T>, max: number, min = 0): Reader<T[]> => (v, p) =>
  Array.isArray(v) && v.length >= min && v.length <= max ? v.map((x, i) => r(x, `${p}[${i + 1}]`)) : fail(p, 'geen geldige lijst')
const object = <T>(fields: { [K in keyof T]-?: Reader<T[K]> }): Reader<T> => (v, p) => {
  if (typeof v !== 'object' || v === null || Array.isArray(v)) return fail(p, 'geen geldig onderdeel')
  const out: Partial<T> = {}
  for (const key of Object.keys(fields) as (keyof T & string)[]) {
    const value = fields[key]!((v as Record<string, unknown>)[key], `${p}.${key}`)
    if (value !== undefined) out[key] = value
  }
  return out as T
}
const unique = <T extends { id: string }>(r: Reader<T[]>): Reader<T[]> => (v, p) => {
  const items = r(v, p)
  return new Set(items.map((x) => x.id)).size === items.length ? items : fail(p, 'dezelfde id komt twee keer voor')
}

const range: Reader<Range> = (v, p) => {
  const r = object<Range>({ min: number(1, MAX_REPS, true), max: number(1, MAX_REPS, true) })(v, p)
  return r.min <= r.max ? r : fail(p, 'laagste is hoger dan hoogste')
}
const kg = number(0, MAX_KG)
const rir = oneOf<Rir>([0, 1, 2, 3, null])
const muscle = oneOf(MUSCLES)
const kind = oneOf(KINDS)
const size = oneOf(['klein', 'groot'] as const)
const step = number(0.01, 100)

const exercise = object<Exercise>({
  id, name: text(80, 1), muscle, size, kind, step, range: maybe(range), restSec: number(0, 3600, true), archived: bool,
  // Bestaat pas sinds de spierkaart; oude back-ups hebben dit veld niet.
  helps: (v, p) => (v === undefined ? undefined : list(oneOf(REGION_IDS), REGION_IDS.length)(v, p)),
})
const day = object<ProgramDay>({
  id, name: text(80, 1),
  items: unique(list(object<ProgramDay['items'][number]>({ id, exerciseId: id, sets: number(1, 20, true), range: maybe(range) }), 100)),
})
const program = object<Program>({ id, name: text(80, 1), note: text(500), days: unique(list(day, 50)), archived: bool, order: number(-1e9, 1e9) })
const draftFields = { id, kg, reps: number(1, MAX_REPS, true), warmup: bool, rir, poorForm: bool }
const entry = object<Entry>({
  id,
  exercise: object<Entry['exercise']>({ exerciseId: id, name: text(80, 1), muscle, size, kind, step }),
  targetSets: number(1, 20, true), range,
  sets: unique(list(object<WorkoutSet>({ ...draftFields, doneAt: time }), 200)),
  draft: maybe(object<Draft>(draftFields)), planKg: (v, p) => (v === undefined ? null : maybe(kg)(v, p)), note: text(500), pain: bool, skipped: bool,
})
const workout = object<Workout>({
  id, name: text(80, 1), programId: maybe(id), dayId: maybe(id), date, startedAt: time, finishedAt: maybe(time),
  entries: unique(list(entry, 100)), currentEntryId: maybe(id),
  timer: maybe(object<NonNullable<Workout['timer']>>({ endAt: time, seconds: number(0, 7200, true), entryId: id })),
})
const settings = object<Settings>({
  activeProgramId: maybe(id), beginner: bool, sound: bool, theme: oneOf(['auto', 'licht', 'donker'] as const),
  trackBodyWeight: bool, lastBackupAt: maybe(time),
  // Oude back-ups hebben dit veld niet en horen bij versie 1.
  catalog: (v, p) => (v === undefined ? 1 : number(1, 1e6, true)(v, p)),
})
const appData = object<AppData>({
  exercises: unique(list(exercise, 5000)), programs: unique(list(program, 1000)), workouts: unique(list(workout, 50_000)),
  bodyweights: unique(list(object<BodyWeight>({ id, date, kg: number(1, 500) }), 50_000)), settings,
})

export interface Backup { exportedAt: number; data: AppData }

/** Leest een back-up. Geeft een BackupError bij de eerste fout; er wordt hier niets opgeslagen. */
export function parseBackup(json: string): Backup {
  let raw: unknown
  try { raw = JSON.parse(json) } catch { throw new BackupError('Dit is geen geldig JSON-bestand. Misschien is het niet helemaal gedownload.') }
  const head = object<{ format: string }>({ format: (v, p) => (v === FORMAT ? FORMAT : fail(p, 'dit is geen back-up van Setboek')) })
  head(raw, 'bestand')
  const { version, exportedAt } = object<{ version: number; exportedAt: number }>({ version: number(1, 1e6, true), exportedAt: time })(raw, 'bestand')
  if (version > VERSION) throw new BackupError('Deze back-up komt uit een nieuwere versie van Setboek. Werk eerst de app bij.')
  const data = appData((raw as { data: unknown }).data, 'gegevens')

  const known = new Set(data.exercises.map((e) => e.id))
  for (const p of data.programs) for (const d of p.days) for (const i of d.items) {
    if (!known.has(i.exerciseId)) fail(`schema ${p.name}`, 'verwijst naar een oefening die niet in het bestand staat')
  }
  for (const w of data.workouts) {
    if (w.finishedAt !== null && w.finishedAt < w.startedAt) fail(`training ${w.date}`, 'eindigt voor het begin')
    if (w.entries.some((e) => !known.has(e.exercise.exerciseId))) fail(`training ${w.date}`, 'verwijst naar een oefening die niet in het bestand staat')
  }
  if (data.workouts.filter((w) => w.finishedAt === null).length > 1) fail('trainingen', 'er staat meer dan één training open')
  if (data.settings.activeProgramId !== null && !data.programs.some((p) => p.id === data.settings.activeProgramId)) {
    fail('instellingen', 'het gekozen schema staat niet in het bestand')
  }
  return { exportedAt, data }
}

const cell = (v: string | number) => {
  if (typeof v === 'number') return num(v)
  // Een naam die met = + - of @ begint, mag in een spreadsheet geen formule worden.
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v
  return `"${safe.replaceAll('"', '""')}"`
}

/** Losse sets, met puntkomma en komma als decimaalteken, zoals Excel in Nederland verwacht. */
export function exportCsv(workouts: Workout[]): string {
  const rows: (string | number)[][] = [[
    'Datum', 'Training', 'Oefening', 'Spiergroep', 'Soort', 'Set', 'Opwarmset', 'Kilo', 'Herhalingen', 'Herhalingen over', 'Uitvoering minder goed', 'Pijn', 'Notitie',
  ]]
  for (const w of workouts) for (const e of w.entries) e.sets.forEach((s, i) => rows.push([
    w.date, w.name, e.exercise.name, e.exercise.muscle, e.exercise.kind, i + 1, s.warmup ? 'ja' : 'nee', s.kg, s.reps,
    s.rir === null ? '' : s.rir === 3 ? '3 of meer' : s.rir, s.poorForm ? 'ja' : 'nee', e.pain ? 'ja' : 'nee', e.note,
  ]))
  return `\uFEFF${rows.map((r) => r.map(cell).join(';')).join('\r\n')}\r\n`
}

/** Hoeveel dagen oud de laatste back-up is, als herinneren nodig is. Anders null. */
export function backupDue(data: AppData, now: number): number | null {
  const finished = data.workouts.filter((w) => w.finishedAt !== null)
  const from = data.settings.lastBackupAt ?? finished[0]?.startedAt
  if (from === undefined || !finished.some((w) => w.finishedAt! > from)) return null
  const days = Math.floor((now - from) / DAY)
  return days > REMIND_DAYS ? days : null
}
