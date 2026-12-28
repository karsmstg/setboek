import { expect, it } from 'vitest'
import { CATALOG } from '../src/domain/catalog'
import { trend } from '../src/domain/progress'
import { matchesExercise } from '../src/domain/search'
import { session, set } from './hulp'

const find = (q: string) => CATALOG.filter((e) => matchesExercise(e, q)).map((e) => e.id)
it.each([['chestpress', 'chest-press'], ['bench press', 'bankdrukken'], ['rdl', 'roemeense-deadlift'], ['optrekken', 'pull-up'], ['kuiten', 'kuitheffen'], ['push up', 'push-up'], ['deadlift stiff', 'stiff-leg-deadlift']])(
  'zoeken op %s vindt %s', (q, id) => expect(find(q)).toContain(id))
it('leeg zoeken toont alles, onzin niets', () => {
  expect(find(' ')).toHaveLength(CATALOG.length)
  expect(find('zwemmen')).toEqual([])
})
it('de ontwikkeling vergelijkt met ongeveer drie maanden terug', () => {
  const list = [session('2026-06-01', [set(50, 8)]), session('2026-09-01', [set(60, 8)]), session('2026-12-20', [set(70, 8)])]
  expect(trend(list, 'gewicht', '2026-12-28')).toEqual({ now: 70, diff: 10, since: '2026-09-01' })
  expect(trend([], 'gewicht', '2026-12-28')).toBeNull()
})
