// De regels uit het fitnessdocument, naast de meegeleverde schema's gelegd.
import { describe, expect, it } from 'vitest'
import { CATALOG, DEFAULT_REST, PROGRAMS, upgradeCatalog } from '../src/domain/catalog'
import { TIPS } from '../src/domain/tips'
import { MUSCLES } from '../src/domain/types'
import { appData } from './hulp'

/** Billen en binnenkant bovenbeen staan niet in het document. */
const DOC = MUSCLES.filter((m) => m !== 'Billen' && m !== 'Binnenkant bovenbeen')
const muscleOf = (id: string) => CATALOG.find((e) => e.id === id)!.muscle

describe.each(PROGRAMS.map((p) => [p.name, p] as const))('%s', (_n, p) => {
  const ids = p.days.map((d) => d.items.map((i) => i.exerciseId))
  const has = (...any: string[]) => any.some((id) => ids.flat().includes(id))
  it('elke spier 2 tot 3 keer en 3 tot 8 sets per week', () => {
    for (const m of DOC) {
      const days = p.days.filter((d) => d.items.some((i) => muscleOf(i.exerciseId) === m)).length
      const sets = p.days.flatMap((d) => d.items).filter((i) => muscleOf(i.exerciseId) === m).reduce((n, i) => n + i.sets, 0)
      expect(days, `${m}, dagen`).toBeGreaterThanOrEqual(2)
      expect(days, `${m}, dagen`).toBeLessThanOrEqual(3)
      expect(sets, `${m}, sets`).toBeGreaterThanOrEqual(3)
      expect(sets, `${m}, sets`).toBeLessThanOrEqual(8)
    }
  })
  it('bevat per spier de oefeningen uit het document', () => {
    expect(has('pec-deck', 'chest-press') && has('incline-press'), 'borst').toBe(true)
    expect(has('lat-pulldown') && has('smalle-row') && has('brede-row'), 'rug').toBe(true)
    expect(has('lateral-raise') && has('shoulder-press'), 'schouders').toBe(true)
    expect(has('triceps-pushdown') && has('overhead-triceps', 'dips'), 'triceps').toBe(true)
    expect(has('preacher-curl', 'incline-curl'), 'biceps').toBe(true)
    expect(has('leg-extension') && has('hack-squat', 'leg-press'), 'bovenbenen voor').toBe(true)
    expect(has('seated-leg-curl') && has('stiff-leg-deadlift'), 'bovenbenen achter').toBe(true)
    expect(has('kuitheffen') && has('crunch'), 'kuiten en buik').toBe(true)
  })
  it('leg extension komt voor hack squat en leg press', () => {
    for (const day of ids) {
      const at = day.indexOf('leg-extension')
      for (const press of ['hack-squat', 'leg-press']) if (at >= 0 && day.includes(press)) expect(at).toBeLessThan(day.indexOf(press))
    }
  })
})

it('2 en 3 dagen hele lichaam, 4 dagen om en om, 5 dagen in de goede volgorde', () => {
  expect(PROGRAMS.map((p) => p.days.map((d) => d.name.replace(/ [ABC]$/, '')))).toEqual([
    ['Hele lichaam', 'Hele lichaam'], ['Hele lichaam', 'Hele lichaam', 'Hele lichaam'],
    ['Boven', 'Onder', 'Boven', 'Onder'], ['Duwen', 'Trekken', 'Benen', 'Boven', 'Onder'],
  ])
})
it('rust 2 minuten klein en 3 groot, en stappen van 1 tot 2,5 kg', () => {
  expect(DEFAULT_REST).toEqual({ klein: 120, groot: 180 })
  for (const e of CATALOG) { expect(e.step, e.name).toBeGreaterThanOrEqual(1); expect(e.step, e.name).toBeLessThanOrEqual(2.5) }
})
it('elke meegeleverde oefening heeft tips, en er zijn geen losse tips', () => {
  expect(Object.keys(TIPS).sort()).toEqual(CATALOG.map((e) => e.id).sort())
  for (const t of Object.values(TIPS)) { expect(t.steps).toHaveLength(3); expect(t.mistake).toBeTruthy() }
})

describe('schema’s bijwerken op een telefoon met de vorige versie', () => {
  const old = () => {
    const d = appData()
    d.settings.catalog = 1
    const day = d.programs[2]!.days[3]!
    const [ext, press, stiff, ...rest] = day.items
    day.items = [press!, stiff!, ext!, ...rest]
    d.exercises.find((e) => e.id === 'leg-press')!.step = 5
    return d
  }
  it('vult ontbrekende oefeningen aan zonder iets anders te wijzigen', () => {
    const d = appData()
    d.settings.catalog = 2
    d.exercises = d.exercises.slice(0, 23)
    d.exercises.find((e) => e.id === 'leg-press')!.step = 5
    const next = upgradeCatalog(d)
    expect(next.exercises.slice(0, 23)).toEqual(d.exercises)
    expect(next.exercises.map((e) => e.id)).toEqual(CATALOG.map((e) => e.id))
    expect(next.programs).toBe(d.programs)
  })
  it('zet een ongewijzigde dag en stap goed, en maar één keer', () => {
    const next = upgradeCatalog(old())
    expect(next).toStrictEqual(appData())
    expect(upgradeCatalog(next)).toBe(next)
  })
  it('laat een dag en een stap die je zelf wijzigde staan', () => {
    const d = old()
    d.programs[2]!.days[3]!.items[0]!.sets = 3
    d.exercises.find((e) => e.id === 'leg-press')!.step = 10
    const next = upgradeCatalog(d)
    expect(next.programs[2]!.days[3]).toStrictEqual(d.programs[2]!.days[3])
    expect(next.exercises.find((e) => e.id === 'leg-press')!.step).toBe(10)
  })
})
