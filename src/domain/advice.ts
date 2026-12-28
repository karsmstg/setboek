import { daysBetween, load, num, plural, range as rangeText, round2, sameKg } from './format'
import type { Kind, Range } from './types'
import type { Session } from './workout'

export const PAIN_TEXT =
  'Stop met deze oefening als het pijn doet. Blijft de pijn, ga dan naar een fysiotherapeut of huisarts.'

export interface Advice {
  type: 'pijn' | 'te-weinig' | 'meer' | 'zelfde' | 'minder' | 'vast'
  title: string
  reason: string
  /** Alleen gevuld als de app een ander gewicht voorstelt. */
  kg: number | null
}

/** Het zwaarste gewicht van een training. Bij hulpgewicht is dat de minste hulp. */
export const topKg = (sets: { kg: number }[], kind: Kind) =>
  (kind === 'hulp' ? Math.min : Math.max)(...sets.map((s) => s.kg))

const reps = (s: Session, n = s.sets.length) => s.sets.slice(0, n).reduce((sum, x) => sum + x.reps, 0)
const sloppy = (s: Session) => s.sets.some((x) => x.poorForm)
const left = (s: Session) =>
  s.sets.every((x) => x.rir !== null) ? s.sets.reduce((sum, x) => sum + (x.rir ?? 0), 0) : null

/** Is `a` beter dan `b` bij hetzelfde gewicht? */
function better(a: Session, b: Session, countLeft: boolean): boolean {
  const n = Math.min(a.sets.length, b.sets.length)
  const diff = reps(a, n) - reps(b, n)
  if (diff !== 0) return diff > 0 && !sloppy(a)
  if (sloppy(a) !== sloppy(b)) return sloppy(b)
  if (a.sets.length !== b.sets.length) return a.sets.length > b.sets.length
  const [la, lb] = [left(a), left(b)]
  return countLeft && la !== null && lb !== null && la > lb
}

export interface Stall { stage: 0 | 1 | 2 | 3; since: string }
const STALL_SESSIONS = 3
const STAGE_DAYS = 21
const STAGE_SESSIONS = 3

/** Loopt alle trainingen langs en bepaalt of iemand vastzit, en in welke stap. */
export function findStall(sessions: Session[], kind: Kind): Stall {
  let stage: Stall['stage'] = 0
  let since = ''
  let best: Session | null = null
  let count = 0
  for (const s of sessions) {
    if (s.sets.length === 0 || s.pain) continue
    const sameWeight = best !== null && sameKg(topKg(s.sets, kind), topKg(best.sets, kind))
    // In stap 1 en 2 houd je expres herhalingen over; dat telt daar dus niet als vooruitgang.
    if (!best || !sameWeight || better(s, best, stage === 0)) {
      stage = 0
      best = s
      count = 1
      continue
    }
    count++
    if (stage === 0 ? count >= STALL_SESSIONS : stage < 3 && count >= STAGE_SESSIONS && daysBetween(since, s.date) >= STAGE_DAYS) {
      stage = (stage + 1) as Stall['stage']
      since = s.date
      count = 0
    }
  }
  return { stage, since }
}

/** 10 tot 15% in hele gewichtsstappen. Past dat niet, dan de stap die het dichtst bij 10% ligt. */
export function lowerBy(kg: number, step: number): number {
  const tenth = kg * 0.1
  const up = Math.ceil(round2(tenth / step)) * step
  return up > 0 && up <= tenth * 1.5 + 1e-9 ? up : Math.max(1, Math.round(tenth / step)) * step
}

/** Zoveel herhalingen boven het bereik is ver erboven: dan is het gewicht duidelijk te licht. */
const FAR_ABOVE = 3

export function advise({ sessions, range, step, kind, today, painNow = false }: {
  /** Oudste eerst, alleen afgeronde trainingen. */
  sessions: Session[]
  range: Range
  step: number
  kind: Kind
  today: string
  painNow?: boolean
}): Advice {
  if (painNow || sessions.at(-1)?.pain) return { type: 'pijn', title: PAIN_TEXT, reason: painNow ? '' : 'Je gaf de vorige keer pijn aan.', kg: null }

  const last = sessions.filter((s) => s.sets.length > 0).at(-1)
  const first = last?.sets[0]
  if (!last || !first) {
    return {
      type: 'te-weinig', kg: null, title: 'Nog geen advies',
      reason: kind === 'lichaam'
        ? `Doe eerst een training. Je bereik is ${rangeText(range)} herhalingen.`
        : `Begin licht. Zoek een gewicht waarmee je netjes ${rangeText(range)} herhalingen haalt.`,
    }
  }

  const kg = topKg(last.sets, kind)
  const now = load(kg, kind)
  const same = (reason: string, title = `Blijf op ${now}`): Advice => ({ type: 'zelfde', title, reason, kg: null })

  if (first.reps < range.min) {
    const missed = `Je eerste set was ${first.reps}, onder je bereik van ${rangeText(range)}`
    if (first.rir === null) return same(`${missed}. Vul in hoeveel je nog had gekund, dan kan ik zeggen of het gewicht omlaag moet.`)
    if (first.rir > 0) return same(`${missed}, maar je had nog herhalingen over. Probeer er minstens ${range.min}.`)
    const change = lowerBy(first.kg, step)
    const lower = round2(kind === 'hulp' ? first.kg + change : first.kg - change)
    if (kind === 'lichaam' || lower < 0 || (kind === 'gewicht' && lower === 0)) {
      return same(`${missed}, en je kon niet meer. Lager kan hier niet. Kies een lichtere oefening.`)
    }
    return {
      type: 'minder', kg: lower, title: `Probeer ${load(lower, kind)}`,
      reason: `${missed}, en je kon niet meer. Dit is ${first.kg > 0 ? `${num((change / first.kg) * 100, 0)}% ` : ''}${kind === 'hulp' ? 'meer hulp' : 'lichter'}.`,
    }
  }

  const bad = last.sets.filter((s) => s.poorForm).length
  if (bad > 0) return same(`De uitvoering was bij ${plural(bad, 'set', 'sets')} minder goed. Maak eerst alle sets netjes.`)

  const far = first.reps >= range.max + FAR_ABOVE && last.sets.every((s) => s.reps >= range.min)
  if (far || last.sets.every((s) => s.reps >= range.max)) {
    if (!far && last.sets.length < last.targetSets) {
      return same(`Je haalde ${range.max} of meer, maar deed ${last.sets.length} van ${plural(last.targetSets, 'set', 'sets')}. Doe eerst alle sets.`)
    }
    const why = far ? `Je eerste set was ${first.reps}, ver boven je bereik van ${rangeText(range)}.` : `Je haalde in alle sets ${range.max} of meer.`
    if (kind === 'lichaam') return same(`${why} Kies een zwaardere oefening, of doe er een herhaling bij.`, 'Klaar voor een zwaardere oefening')
    if (kind === 'hulp' && kg === 0) return same(`${why} Je hebt geen hulp meer nodig. Kies een oefening met extra gewicht.`, 'Klaar voor een zwaardere oefening')
    const more = kind === 'hulp' ? Math.max(0, round2(kg - step)) : round2(kg + step)
    // Van 5 naar 6 kg is 20%: dan is meer herhalingen op het oude gewicht een goed alternatief.
    const big = kind === 'gewicht' && step / kg > 0.1 ? ` Dat is ${num((step / kg) * 100, 0)}% zwaarder. Lukt het niet netjes, blijf dan op ${now} en doe meer herhalingen.` : ''
    return { type: 'meer', kg: more, title: `Probeer ${load(more, kind)}`, reason: `${why} Begin weer bij ${range.min}.${big}` }
  }

  const stall = findStall(sessions, kind)
  if (stall.stage > 0) {
    const week = Math.floor(Math.max(0, daysBetween(stall.since, today)) / 7) + 1
    const inWeek = week <= 4 ? `Je zit nu in week ${week}.` : 'Die weken zijn voorbij.'
    const texts = {
      1: ['houd 1 herhaling over', `Je ging drie trainingen niet vooruit. Stop 3 tot 4 weken lang één herhaling eerder, dan herstel je beter. ${inWeek}`],
      2: ['houd 2 herhalingen over', `Met 1 herhaling over kwam er geen vooruitgang. Stop 3 tot 4 weken lang twee herhalingen eerder. ${inWeek}`],
      3: ['doe 1 set minder per week', 'Ook met 2 herhalingen over kwam er geen vooruitgang. Minder sets geeft meer herstel.'],
    } as const
    const [what, reason] = texts[stall.stage as 1 | 2 | 3]
    return { type: 'vast', kg: null, title: `Blijf op ${now}, ${what}`, reason }
  }

  return same(`Eén herhaling meer als het lukt. Je zit nog niet in alle sets op ${range.max}.`)
}

/** Haalde je vandaag het bereik niet en kon je niet meer, dan is voor de volgende set lichter slimmer. */
export function lighterNow(today: { kg: number; reps: number; rir: number | null }[], range: Range, step: number, kind: Kind): Advice | null {
  const last = today.at(-1)
  if (!last || last.reps >= range.min || last.rir !== 0 || kind === 'lichaam') return null
  const change = lowerBy(last.kg, step)
  const kg = round2(kind === 'hulp' ? last.kg + change : last.kg - change)
  if (kg < 0 || (kind === 'gewicht' && kg === 0)) return null
  return { type: 'minder', kg, title: `Volgende set: ${load(kg, kind)}`, reason: `Je haalde er ${last.reps} en kon niet meer.` }
}

export interface WarmupStep { kg: number; reps: Range; percent: string }

/** 50% voor 6 tot 8 en 70 tot 80% voor 2 tot 3. Laat een stap weg als dat gewicht niet bestaat. */
export function warmupPlan(workKg: number, step: number, kind: Kind): WarmupStep[] {
  if (kind !== 'gewicht' || workKg <= 0) return []
  const near = (part: number) => round2(workKg - Math.round((workKg * (1 - part)) / step) * step)
  const steps: WarmupStep[] = []
  const half = near(0.5)
  const heavy = near(0.75)
  if (half >= workKg * 0.4 && half <= workKg * 0.6) steps.push({ kg: half, reps: { min: 6, max: 8 }, percent: `${num((half / workKg) * 100, 0)}%` })
  if (heavy >= workKg * 0.7 && heavy <= workKg * 0.8) steps.push({ kg: heavy, reps: { min: 2, max: 3 }, percent: `${num((heavy / workKg) * 100, 0)}%` })
  return steps
}
