import { describe, expect, it } from 'vitest'
import { CATALOG, PROGRAMS } from '../src/domain/catalog'
import { load, parseNum, setsText, weekStart } from '../src/domain/format'
import { adjust, remaining } from '../src/domain/timer'
import { MUSCLES } from '../src/domain/types'
import * as W from '../src/domain/workout'
import { appData, ex, set, workout } from './hulp'

const NOW = new Date(2026, 11, 1, 18, 0).getTime()
const data = appData()
const begin = (d = data) => W.startWorkout(d, d.programs[2]!.days[0]!, d.programs[2]!.id, NOW)

describe('schema’s', () => {
  it('bevat alle gevraagde oefeningen', () => expect(CATALOG.map((e) => e.id)).toEqual(expect.arrayContaining([
    'pec-deck', 'chest-press', 'incline-press', 'lat-pulldown', 'smalle-row', 'brede-row', 'shoulder-press', 'lateral-raise',
    'triceps-pushdown', 'overhead-triceps', 'dips', 'preacher-curl', 'incline-curl', 'hammer-curl', 'leg-extension', 'hack-squat',
    'leg-press', 'seated-leg-curl', 'stiff-leg-deadlift', 'hip-thrust', 'adductor', 'kuitheffen', 'crunch',
  ])))
  it.each(PROGRAMS.map((p) => [p.name, p] as const))('%s: elke spier ongeveer 2 keer per week', (_name, p) => {
    const count = Object.fromEntries(MUSCLES.map((m) => [m, 0]))
    for (const d of p.days) {
      const muscles = new Set(d.items.map((i) => CATALOG.find((e) => e.id === i.exerciseId)!.muscle))
      for (const m of muscles) count[m]!++
      expect(d.items.every((i) => i.sets === 2)).toBe(true)
    }
    // Billen en binnenkant bovenbeen trainen mee met leg press, hack squat en stiff-leg deadlift.
    for (const m of MUSCLES.filter((x) => x !== 'Billen' && x !== 'Binnenkant bovenbeen')) {
      expect(count[m], m).toBeGreaterThanOrEqual(2)
      expect(count[m], m).toBeLessThanOrEqual(3)
    }
  })
  it('gebruikt 5 tot 9, en 8 tot 12 voor wie begint', () => {
    expect(begin().entries[0]!.range).toEqual({ min: 5, max: 9 })
    expect(begin(appData({ settings: { ...data.settings, beginner: true } })).entries[0]!.range).toEqual({ min: 8, max: 12 })
  })
  it('een wijziging verandert een oude training niet', () => {
    const d = appData()
    const w = begin(d)
    const before = structuredClone(w)
    const e = d.exercises.find((x) => x.id === 'chest-press')!
    e.name = 'Anders'; e.muscle = 'Rug'; e.step = 10; e.range = { min: 1, max: 2 }
    d.programs[2]!.days[0]!.items.length = 0
    expect(w).toEqual(before)
  })
  it('slaat gearchiveerde oefeningen over', () => {
    const d = appData()
    d.exercises.find((x) => x.id === 'chest-press')!.archived = true
    expect(begin(d).entries.some((e) => e.exercise.exerciseId === 'chest-press')).toBe(false)
  })
  it('stelt steeds de volgende dag voor', () => {
    const p = PROGRAMS[2]!
    expect(W.nextDay(p.days, p.id, [])?.name).toBe('Boven A')
    const last = workout('2026-11-01', 'pec-deck', [], { programId: p.id, dayId: p.days[3]!.id })
    expect(W.nextDay(p.days, p.id, [last])?.name).toBe('Boven A')
    expect(W.nextDay(p.days, p.id, [{ ...last, dayId: p.days[0]!.id }])?.name).toBe('Onder A')
  })
})

describe('sets vastleggen', () => {
  const draft = { id: 'a', kg: 82.5, reps: 8, warmup: false, rir: 1 as const, poorForm: false }
  it('dezelfde set twee keer geeft één set', () => {
    const w = begin()
    const once = W.completeSet(w, w.entries[0]!.id, draft, 180, NOW)
    expect(W.completeSet(once, w.entries[0]!.id, draft, 180, NOW + 10)).toBe(once)
    expect(once.entries[0]!.sets).toHaveLength(1)
    expect(once.timer).toMatchObject({ endAt: NOW + 180_000, seconds: 180 })
  })
  it('weigert onmogelijke waarden', () => {
    const w = begin()
    for (const bad of [{ kg: 0 }, { kg: NaN }, { kg: 1001 }, { reps: 0 }, { reps: 2.5 }]) {
      expect(W.completeSet(w, w.entries[0]!.id, { ...draft, ...bad }, 180, NOW)).toBe(w)
    }
  })
  it('zet de vorige waarden klaar, per set', () => {
    const w = begin()
    const prev = W.sessionsFor([workout('2026-11-01', 'chest-press', [set(40, 8, { warmup: true }), set(80, 9), set(75, 7)])], 'chest-press', 'gewicht')[0]!
    expect(W.nextDraft(w.entries[0]!, prev)).toMatchObject({ kg: 80, reps: 9, rir: null, warmup: false })
    const next = W.completeSet(w, w.entries[0]!.id, { ...draft, kg: 80 }, 0, NOW)
    expect(W.nextDraft(next.entries[0]!, prev)).toMatchObject({ kg: 75, reps: 7 })
    const heavier = W.completeSet(w, w.entries[0]!.id, { ...draft, kg: 85, reps: 5 }, 0, NOW)
    expect(W.nextDraft(heavier.entries[0]!, prev)).toMatchObject({ kg: 85, reps: 5 })
  })
  it('opwarmsets maken een oefening niet klaar', () => {
    const e = { ...begin().entries[0]!, sets: [set(40, 8, { warmup: true }), set(60, 3, { warmup: true })] }
    expect(W.isDone(e)).toBe(false)
  })
  it('vervangen houdt gedane sets bij de oude oefening', () => {
    const w = begin()
    const id = w.entries[0]!.id
    const other = W.makeEntry(ex('pec-deck'), 2, { min: 5, max: 9 })
    expect(W.replaceEntry(w, id, other).entries).toHaveLength(w.entries.length)
    const done = W.completeSet(w, id, draft, 0, NOW)
    const swapped = W.replaceEntry(done, id, other)
    expect(swapped.entries[0]!.sets).toHaveLength(1)
    expect(swapped.entries[1]!.exercise.name).toBe('Pec deck')
  })
  it('een open training telt niet als vorige keer', () => {
    const open = workout('2026-11-01', 'pec-deck', [set(50, 8)], { finishedAt: null })
    expect(W.sessionsFor([open], 'pec-deck', 'gewicht')).toEqual([])
  })
  it('een ander soort gewicht is niet vergelijkbaar', () => {
    expect(W.sessionsFor([workout('2026-11-01', 'dips', [set(20, 8)])], 'dips', 'hulp')).toEqual([])
  })
  it('een training over middernacht houdt de datum van de start', () => {
    const late = new Date(2026, 11, 31, 23, 50).getTime()
    const w = W.startWorkout(data, PROGRAMS[0]!.days[0]!, null, late)
    const done = W.finishWorkout(W.completeSet(w, w.entries[0]!.id, draft, 60, late + 1_200_000), late + 1_300_000)
    expect(done.date).toBe('2026-12-31')
    expect(done.finishedAt! - done.startedAt).toBe(1_300_000)
  })
})

describe('timer', () => {
  const t = { endAt: 100_000, seconds: 120, entryId: 'x' }
  it('rekent met de eindtijd', () => {
    expect(remaining(t, 40_000)).toBe(60)
    expect(remaining(t, 9_999_999)).toBe(0)
  })
  it('gaat niet boven de rusttijd als de klok wordt teruggezet', () => expect(remaining(t, -9_999_999)).toBe(120))
  it('aanpassen', () => {
    expect(remaining(adjust(t, 15, 40_000), 40_000)).toBe(75)
    expect(remaining(adjust(t, -90, 40_000), 40_000)).toBe(0)
  })
})

describe('getallen en datums', () => {
  it('leest komma en punt, weigert de rest', () => {
    expect([parseNum('82,5'), parseNum('82.5'), parseNum(' 7 ')]).toEqual([82.5, 82.5, 7])
    for (const bad of ['', '-5', '8,5,5', '1e3', 'acht', '82,555', '99999']) expect(parseNum(bad), bad).toBeNull()
  })
  it('schrijft kilo’s met een komma', () => {
    expect(load(82.5, 'gewicht')).toBe('82,5 kg')
    expect(setsText([set(80, 9), set(80, 8), set(75, 8)], 'gewicht')).toBe('80 kg × 9, 8 / 75 kg × 8')
  })
  it('week begint op maandag, ook rond nieuwjaar', () => {
    expect(weekStart('2026-12-27')).toBe('2026-12-21')
    expect(weekStart('2027-01-01')).toBe('2026-12-28')
    expect(weekStart('2026-12-28')).toBe('2026-12-28')
  })
})

describe('na het testen door sporters', () => {
  const start = () => W.startWorkout(appData(), appData().programs[0]!.days[0]!, 'p', 0)
  it('na een opwarmset is de rust hooguit een minuut', () => {
    const w = start()
    const draft = { kg: 40, reps: 8, warmup: true, rir: null, poorForm: false }
    expect(W.completeSet(w, w.entries[0]!.id, { id: 'a', ...draft }, 180, 0).timer!.seconds).toBe(60)
    expect(W.completeSet(w, w.entries[0]!.id, { id: 'a', ...draft, warmup: false }, 180, 0).timer!.seconds).toBe(180)
  })
  it('vraagt na bij een tikfout, niet bij een gewone verhoging', () => {
    expect(W.looksOdd({ kg: 625, reps: 8 }, 'gewicht', 62.5)).toBe(true)
    expect(W.looksOdd({ kg: 62.5, reps: 55 }, 'gewicht', 62.5)).toBe(true)
    expect(W.looksOdd({ kg: 65, reps: 5 }, 'gewicht', 62.5)).toBe(false)
    expect(W.looksOdd({ kg: 10, reps: 8 }, 'gewicht', 5)).toBe(false)
    expect(W.looksOdd({ kg: 140, reps: 5 }, 'gewicht', null)).toBe(false)
  })
  it('een verwijderde set komt terug op zijn oude plek, en maar één keer', () => {
    let w = start()
    const id = w.entries[0]!.id
    for (const s of ['a', 'b', 'c']) w = W.completeSet(w, id, { id: s, kg: 40, reps: 8, warmup: false, rir: null, poorForm: false }, 60, 0)
    const b = w.entries[0]!.sets[1]!
    const back = W.restoreSet(W.removeSet(w, id, 'b'), id, b, 1)
    expect(W.restoreSet(back, id, b, 1).entries[0]!.sets.map((s) => s.id)).toEqual(['a', 'b', 'c'])
  })
  it('later doen zet de oefening achteraan en raakt niets kwijt', () => {
    const w = start()
    const [first, second] = w.entries
    const next = W.postpone(w, first!.id)
    expect(next.entries.at(-1)).toBe(first)
    expect(next.currentEntryId).toBe(second!.id)
    expect(next.entries).toHaveLength(w.entries.length)
  })
  it('het advies volgt het bereik van je schema, niet de standaard', () => {
    const d = appData()
    const p = d.programs[0]!
    d.settings.activeProgramId = p.id
    const item = p.days[0]!.items[0]!
    item.range = { min: 3, max: 5 }
    expect(W.currentRange(d, d.exercises.find((e) => e.id === item.exerciseId)!)).toEqual({ min: 3, max: 5 })
  })
})
