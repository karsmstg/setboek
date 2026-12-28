import type { Kind, Range, WorkoutSet } from './types'

/** Rondt af op 2 decimalen, zodat 0,1 + 0,2 geen rare gewichten geeft. */
export const round2 = (n: number) => Math.round(n * 100) / 100
export const sameKg = (a: number, b: number) => Math.round(a * 100) === Math.round(b * 100)

export const num = (n: number, decimals = 2) =>
  String(Math.round(n * 10 ** decimals) / 10 ** decimals).replace('.', ',')

/** Leest "82,5" of "82.5". Geeft null bij alles wat geen gewoon getal is. */
export function parseNum(text: string): number | null {
  const t = text.trim()
  if (!/^\d{1,4}([.,]\d{0,2})?$/.test(t)) return null
  return round2(Number(t.replace(',', '.')))
}

export function load(kg: number, kind: Kind): string {
  if (kind === 'lichaam' || (kind === 'extra' && kg === 0)) return 'lichaamsgewicht'
  if (kind === 'hulp') return kg === 0 ? 'zonder hulp' : `${num(kg)} kg hulp`
  return kind === 'extra' ? `+${num(kg)} kg` : `${num(kg)} kg`
}

export const range = (r: Range) => (r.min === r.max ? `${r.min}` : `${r.min} tot ${r.max}`)
export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export const setText = (s: Pick<WorkoutSet, 'kg' | 'reps'>, kind: Kind) => `${load(s.kg, kind)} × ${s.reps}`

/** Voegt gelijke gewichten samen: "80 kg × 8, 7". */
export function setsText(sets: Pick<WorkoutSet, 'kg' | 'reps'>[], kind: Kind): string {
  const parts: { kg: number; reps: number[] }[] = []
  for (const s of sets) {
    const last = parts.at(-1)
    if (last && sameKg(last.kg, s.kg)) last.reps.push(s.reps)
    else parts.push({ kg: s.kg, reps: [s.reps] })
  }
  return parts.map((p) => `${load(p.kg, kind)} × ${p.reps.join(', ')}`).join(' / ')
}

export const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`

const pad = (n: number) => String(n).padStart(2, '0')
/** Lokale datum als JJJJ-MM-DD. */
export function dateKey(ms: number): string {
  const d = new Date(ms)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
const asUtc = (key: string) => Date.parse(`${key}T00:00:00Z`)
export const DAY = 86_400_000
export const daysBetween = (a: string, b: string) => Math.round((asUtc(b) - asUtc(a)) / DAY)
export const addDays = (key: string, days: number) => new Date(asUtc(key) + days * DAY).toISOString().slice(0, 10)
/** Maandag van de week waarin deze datum valt. */
export const weekStart = (key: string) => addDays(key, -((new Date(asUtc(key)).getUTCDay() + 6) % 7))

const df = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('nl-NL', { timeZone: 'UTC', ...o })
const short = df({ weekday: 'short', day: 'numeric', month: 'short' })
const dayMonth = df({ day: 'numeric', month: 'short' })
const long = df({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const month = df({ month: 'long', year: 'numeric' })
/** Het jaar staat erbij zodra het niet dit jaar is. Anders lijkt december vorig jaar op deze week. */
const year = (key: string) => (key.startsWith(String(new Date().getFullYear())) ? '' : ` ${key.slice(0, 4)}`)
export const dateShort = (key: string) => short.format(asUtc(key)) + year(key)
export const dateDay = (key: string) => dayMonth.format(asUtc(key)) + year(key)
export const dateMonth = (key: string) => month.format(asUtc(key))
export const dateLong = (key: string) => long.format(asUtc(key))
export const isDateKey = (v: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(asUtc(v)) && new Date(asUtc(v)).toISOString().slice(0, 10) === v

export function ago(key: string, today: string): string {
  const d = daysBetween(key, today)
  if (d <= 0) return 'vandaag'
  if (d === 1) return 'gisteren'
  return `${d} dagen geleden`
}
