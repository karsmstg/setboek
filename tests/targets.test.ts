import { expect, it } from 'vitest'
import { exportJson, parseBackup } from '../src/domain/backup'
import { CATALOG } from '../src/domain/catalog'
import { combine, level, REGION_IDS, regionSets, targetsOf } from '../src/domain/targets'
import { BODY } from '../src/ui/body-paths'
import { appData, ex, set, workout } from './hulp'

it('elke oefening heeft een hoofdspier en noemt geen spier dubbel', () => {
  for (const e of CATALOG) {
    const { main, helps } = targetsOf(e)
    expect(main.length, e.name).toBeGreaterThan(0)
    expect(new Set([...main, ...helps]).size, e.name).toBe(main.length + helps.length)
  }
})
it('elke spier is op het lichaam te zien', () => {
  for (const r of REGION_IDS) expect(BODY.voor[r]?.length ?? BODY.achter[r]?.length, r).toBeGreaterThan(0)
})
it('de brede rugspier ligt onder de spieren op het schouderblad', () => {
  const top = (d: string) => Number(d.match(/^M\s*-?[\d.]+[ ,]+(-?[\d.]+)/)![1])
  expect(Math.min(...BODY.achter.lat!.map(top))).toBeGreaterThan(Math.max(...BODY.achter.bovenrug!.map(top)))
})
it('een andere spiergroep of eigen hulpspieren gaan voor', () => {
  expect(targetsOf({ ...ex('lat-pulldown'), muscle: 'Borst' }).main).toEqual(['borst'])
  expect(targetsOf({ ...ex('chest-press'), helps: ['nek'] }).helps).toEqual(['nek'])
  expect(targetsOf({ ...ex('chest-press'), helps: [] }).helps).toEqual([])
})
it('in een training gaat hoofdspier voor meehelpen', () => {
  const t = combine([targetsOf(ex('chest-press')), targetsOf(ex('triceps-pushdown'))])
  expect(t).toEqual({ main: ['borst', 'triceps'], helps: ['schouder-voor'] })
})
it('telt werksets per spier, zonder opwarmsets', () => {
  const w = workout('2026-12-22', 'lat-pulldown', [set(30, 8, { warmup: true }), set(60, 8), set(60, 8)])
  expect(regionSets([w], [...CATALOG], '2026-12-21', '2026-12-27')).toEqual({ main: { lat: 2 }, helps: { biceps: 2, bovenrug: 2, onderarm: 2 } })
  expect(regionSets([w], [...CATALOG], '2026-12-14', '2026-12-20')).toEqual({ main: {}, helps: {} })
  expect([0, 1, 4, 5, 9, 10].map(level)).toEqual([0, 1, 1, 2, 2, 3])
})
it('eigen hulpspieren gaan mee in de back-up, en oude back-ups zonder dat veld blijven werken', () => {
  const d = appData()
  d.exercises[0]!.helps = ['nek']
  const back = parseBackup(exportJson(d, 1)).data
  expect(back).toStrictEqual(d)
  expect(back.exercises[1]).not.toHaveProperty('helps')
})
