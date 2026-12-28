import { describe, expect, it } from 'vitest'
import { addFocus, FOCUS_IDS, suggestFocus, swapFocus, withFocus } from '../src/domain/focus'
import { completeSet, makeEntry, startWorkout } from '../src/domain/workout'
import { appData, ex } from './hulp'

const d = appData()
const upper = d.programs.find((p) => p.id === 'boven-onder-4')!
const [boven] = upper.days
const idsOf = (day: { items: { exerciseId: string }[] }) => day.items.map((i) => i.exerciseId)
const legOrder = (ids: string[]) => {
  const at = ids.indexOf('leg-extension')
  for (const press of ['hack-squat', 'leg-press']) if (at >= 0 && ids.includes(press)) expect(at).toBeLessThan(ids.indexOf(press))
}

describe('focus voor één training', () => {
  it.each(FOCUS_IDS)('%s: bij elke training van elk schema zijn 2 extra oefeningen te kiezen', (focus) => {
    for (const p of d.programs) for (const day of p.days) {
      const picks = suggestFocus(p.days, idsOf(day), focus, 2, d.exercises)
      expect(picks, `${p.name}, ${day.name}`).toHaveLength(2)
      expect(suggestFocus(p.days, idsOf(day), focus, 1, d.exercises)).toEqual(picks.slice(0, 1))
      for (const late of [false, true]) {
        const ids = idsOf(withFocus(day, { ids: picks, late }, d.exercises))
        expect(new Set(ids).size, 'geen dubbele oefening').toBe(day.items.length + 2)
        legOrder(ids)
      }
    }
  })
  it('armen geeft één oefening voor biceps en één voor triceps', () => {
    const picks = suggestFocus(upper.days, idsOf(boven!), 'armen', 2, d.exercises)
    expect(picks.map((p) => ex(p).muscle).sort()).toEqual(['Biceps', 'Triceps'])
  })
  it('wisselen blijft bij dezelfde spier en geeft nooit wat er al is', () => {
    const used = idsOf(boven!)
    const picks = suggestFocus(upper.days, used, 'armen', 2, d.exercises)
    for (const id of picks) {
      const other = swapFocus(used, picks, id, d.exercises)!
      expect(ex(other).muscle).toBe(ex(id).muscle)
      expect([...used, ...picks]).not.toContain(other)
    }
  })
  it('kiest twee verschillende bewegingen als dat kan', () => {
    for (const p of d.programs) for (const day of p.days) {
      const picks = suggestFocus(p.days, idsOf(day), 'schouders', 2, d.exercises)
      expect(picks.filter((id) => id.includes('lateral-raise')).length, `${p.name}, ${day.name}`).toBeLessThan(2)
    }
  })
  it('later: na de laatste grote oefening, zodat die er niet onder lijdt', () => {
    const ids = idsOf(withFocus(boven!, { ids: ['kabel-curl', 'overhead-triceps'], late: true }, d.exercises))
    const lastBig = Math.max(...idsOf(boven!).filter((id) => ex(id).size === 'groot').map((id) => ids.indexOf(id)))
    expect(ids.indexOf('kabel-curl')).toBe(lastBig + 1)
  })
  it('staat vooraan in de training, na de eigen grote oefening voor die spier, en laat het schema ongemoeid', () => {
    const before = structuredClone(d)
    const w = startWorkout(d, withFocus(boven!, { ids: ['smalle-row', 'eenarmige-row'], late: false }, d.exercises), upper.id, 0)
    expect(w.entries.map((e) => e.exercise.exerciseId).slice(0, 5)).toEqual(['brede-row', 'lat-pulldown', 'smalle-row', 'eenarmige-row', 'chest-press'])
    expect(w.entries[2]!.targetSets).toBe(2)
    expect(w.dayId).toBe(boven!.id)
    expect(d).toStrictEqual(before)
  })
  it('slaat gearchiveerde oefeningen over', () => {
    const list = d.exercises.map((e) => (e.id === 'smalle-row' ? { ...e, archived: true } : e))
    expect(suggestFocus(upper.days, idsOf(boven!), 'rug', 2, list)).not.toContain('smalle-row')
  })
  it('tijdens een training: vooraan zolang er niets is gedaan, daarna na de huidige oefening', () => {
    const extra = [makeEntry(ex('kabel-curl'), 2, { min: 5, max: 9 })]
    const w = startWorkout(d, boven!, upper.id, 0)
    const fresh = addFocus(w, extra, false)
    expect(fresh.entries[0]).toBe(extra[0])
    expect(fresh.currentEntryId).toBe(extra[0]!.id)
    const busy = completeSet(w, w.entries[0]!.id, { id: 'a', kg: 80, reps: 8, warmup: false, rir: null, poorForm: false }, 180, 0)
    const later = addFocus(busy, extra, false)
    expect(later.entries[1]).toBe(extra[0])
    expect(later.currentEntryId).toBe(busy.currentEntryId)
    expect(later.entries[0]!.sets).toHaveLength(1)
  })
})
