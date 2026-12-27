import { describe, expect, it } from 'vitest'
import { average7, e1rm, records, series, weekSets } from '../src/domain/progress'
import { sessionsFor, updateSet } from '../src/domain/workout'
import { session, set, workout } from './hulp'

describe('geschat maximum', () => {
  it('alleen tot en met 12 herhalingen', () => {
    expect(e1rm(100, 1)).toBe(100)
    expect(e1rm(90, 10)).toBeCloseTo(120)
    expect(e1rm(60, 12)).toBeCloseTo(84)
    expect(e1rm(60, 13)).toBeNull()
  })
})

describe('records', () => {
  it('zwaarste, meeste herhalingen per gewicht en beste schatting', () => {
    const r = records([session('2026-11-01', [set(80, 9), set(85, 3)]), session('2026-11-04', [set(80, 8)])], 'gewicht')
    expect(r.heaviest).toMatchObject({ kg: 85, reps: 3 })
    expect(r.repsAt).toMatchObject([{ kg: 85, reps: 3 }, { kg: 80, reps: 9, date: '2026-11-01' }])
    expect(r.best).toMatchObject({ kg: 80, reps: 9 })
  })
  it('een opwarmset of slechte set is nooit een record', () => {
    const w = workout('2026-11-01', 'chest-press', [set(200, 9, { warmup: true }), set(150, 9, { poorForm: true }), set(80, 8)])
    const r = records(sessionsFor([w], 'chest-press', 'gewicht'), 'gewicht')
    expect(r.heaviest?.kg).toBe(80)
    expect(r.best?.kg).toBe(80)
    expect(r.repsAt).toHaveLength(1)
    expect(records([session('2026-11-01', [set(200, 9, { warmup: true })])], 'gewicht').heaviest).toBeNull()
  })
  it('bij hulp is minste hulp het record en is er geen schatting', () => {
    const r = records([session('2026-11-01', [set(30, 9), set(20, 5)])], 'hulp')
    expect(r.heaviest?.kg).toBe(20)
    expect(r.best).toBeNull()
  })
  it('verbeteren van een oude set past records en grafiek aan', () => {
    const wrong = workout('2026-11-01', 'chest-press', [set(800, 8, { id: 'x' })])
    const fixed = updateSet(wrong, wrong.entries[0]!.id, 'x', { kg: 80 })
    const sessions = sessionsFor([fixed], 'chest-press', 'gewicht')
    expect(records(sessions, 'gewicht').heaviest?.kg).toBe(80)
    expect(series(sessions, 'gewicht', 'gewicht')).toEqual([{ date: '2026-11-01', value: 80 }])
  })
})

it('grafiek toont herhalingen bij de zwaarste set', () => {
  expect(series([session('2026-11-01', [set(80, 5), set(80, 7), set(60, 12)])], 'gewicht', 'herhalingen')[0]!.value).toBe(7)
})

it('werksets per week per spier, zonder opwarmsets', () => {
  const list = [
    workout('2026-12-21', 'chest-press', [set(40, 8, { warmup: true }), set(80, 8), set(80, 8)]),
    workout('2026-12-27', 'pec-deck', [set(50, 8)]),
    workout('2026-12-20', 'pec-deck', [set(50, 8)]),
  ]
  expect(weekSets(list, '2026-12-21').Borst).toBe(3)
  expect(weekSets(list, '2026-12-14').Borst).toBe(1)
  expect(weekSets(list, '2026-12-21').Rug).toBe(0)
})

it('lichaamsgewicht: gemiddelde over 7 dagen', () => {
  const list = [{ id: 'a', date: '2026-12-01', kg: 90 }, { id: 'b', date: '2026-12-02', kg: 80 }, { id: 'c', date: '2026-12-08', kg: 81 }]
  expect(average7(list, '2026-12-08')).toEqual({ kg: 80.5, count: 2 })
  expect(average7(list, '2026-11-01')).toBeNull()
})
