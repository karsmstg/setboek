import { describe, expect, it } from 'vitest'
import { advise, findStall, lighterNow, lowerBy, PAIN_TEXT, warmupPlan } from '../src/domain/advice'
import { addDays } from '../src/domain/format'
import type { Kind } from '../src/domain/types'
import { sessionsFor, type Session } from '../src/domain/workout'
import { session, set, workout } from './hulp'

const D = '2026-11-02'
const ask = (sessions: Session[], o: { kind?: Kind; step?: number; today?: string; painNow?: boolean } = {}) =>
  advise({ sessions, range: { min: 5, max: 9 }, step: 2.5, kind: 'gewicht', today: '2026-12-01', ...o })
/** Trainingen met steeds hetzelfde resultaat, elke 4 dagen. */
const same = (count: number, reps = 7) => Array.from({ length: count }, (_, i) => session(addDays(D, i * 4), [set(80, reps), set(80, reps)]))

describe('verhogen', () => {
  it('stelt één stap meer voor als alle werksets bovenaan zitten', () => {
    expect(ask([session(D, [set(80, 9), set(80, 9)])])).toMatchObject({ type: 'meer', kg: 82.5, title: 'Probeer 82,5 kg' })
  })
  it('zegt dat je weer onderaan begint', () => {
    expect(ask([session(D, [set(80, 9), set(80, 10)])]).reason).toContain('Begin weer bij 5')
  })
  it('verhoogt niet als één set eronder zit', () => {
    expect(ask([session(D, [set(80, 9), set(80, 8)])])).toMatchObject({ type: 'zelfde', kg: null })
  })
  it('verhoogt niet na een set met minder goede uitvoering', () => {
    const a = ask([session(D, [set(80, 9), set(80, 9, { poorForm: true })])])
    expect(a).toMatchObject({ type: 'zelfde', kg: null })
    expect(a.reason).toContain('uitvoering')
  })
  it('verhoogt niet als niet alle geplande sets zijn gedaan', () => {
    expect(ask([session(D, [set(80, 9)])])).toMatchObject({ type: 'zelfde', kg: null })
  })
  it('kijkt naar de laatste keer, niet naar een eerdere', () => {
    expect(ask([session(D, [set(80, 9), set(80, 9)]), session('2026-11-05', [set(82.5, 5), set(82.5, 5)])]).type).toBe('zelfde')
  })
  it('laat opwarmsets buiten het advies', () => {
    const w = workout(D, 'chest-press', [set(40, 5, { warmup: true, rir: 0 }), set(80, 9), set(80, 9)])
    expect(ask(sessionsFor([w], 'chest-press', 'gewicht'))).toMatchObject({ type: 'meer', kg: 82.5 })
    const light = workout(D, 'chest-press', [set(120, 9, { warmup: true }), set(80, 9), set(80, 7)])
    expect(ask(sessionsFor([light], 'chest-press', 'gewicht')).title).toBe('Blijf op 80 kg')
  })
  it('rekent netjes met kleine stappen', () => {
    expect(ask([session(D, [set(7.7, 9), set(7.7, 9)])], { step: 1.1 }).kg).toBe(8.8)
  })
})

describe('ver boven het bereik', () => {
  it('verhoogt direct, ook als de tweede set er niet boven zat', () => {
    const a = ask([session(D, [set(80, 12), set(80, 8)])])
    expect(a).toMatchObject({ type: 'meer', kg: 82.5 })
    expect(a.reason).toContain('ver boven')
  })
  it('niet bij net erboven, slechte uitvoering of een set onder het bereik', () => {
    expect(ask([session(D, [set(80, 11), set(80, 8)])]).kg).toBeNull()
    expect(ask([session(D, [set(80, 12, { poorForm: true }), set(80, 8)])]).kg).toBeNull()
    expect(ask([session(D, [set(80, 12), set(80, 4)])]).kg).toBeNull()
  })
})

describe('verlagen', () => {
  it('zit tussen 10 en 15% zodra dat met de gewichtsstap kan', () => {
    for (let kg = 5; kg <= 200; kg += 2.5) {
      const part = lowerBy(kg, 2.5) / kg
      const possible = Array.from({ length: 20 }, (_, i) => ((i + 1) * 2.5) / kg).some((p) => p >= 0.1 && p <= 0.15)
      if (possible) { expect(part, `${kg} kg`).toBeGreaterThanOrEqual(0.1 - 1e-9); expect(part, `${kg} kg`).toBeLessThanOrEqual(0.15 + 1e-9) }
    }
  })
  it('stelt 10 tot 15% minder voor bij een eerste set onder het bereik met 0 over', () => {
    expect(ask([session(D, [set(82.5, 4, { rir: 0 }), set(82.5, 3, { rir: 0 })])])).toMatchObject({ type: 'minder', kg: 72.5 })
  })
  it('blijft op gewichten die bestaan', () => {
    expect(ask([session(D, [set(82.5, 4, { rir: 0 })])], { step: 5 }).kg).toBe(72.5)
    expect(ask([session(D, [set(6, 4, { rir: 0 })])], { step: 1 }).kg).toBe(5)
  })
  it('verlaagt niet als er herhalingen over waren', () => {
    expect(ask([session(D, [set(80, 4, { rir: 1 }), set(80, 4)])])).toMatchObject({ type: 'zelfde', kg: null })
  })
  it('verlaagt niet als alleen de tweede set onder het bereik zat', () => {
    expect(ask([session(D, [set(80, 6, { rir: 0 }), set(80, 4, { rir: 0 })])]).type).toBe('zelfde')
  })
  it('gokt niet als de herhalingen over niet zijn ingevuld', () => {
    const a = ask([session(D, [set(80, 4)])])
    expect(a).toMatchObject({ type: 'zelfde', kg: null })
    expect(a.reason).toContain('Vul in')
  })
  it('stelt nooit nul kilo voor', () => {
    expect(ask([session(D, [set(2.5, 3, { rir: 0 })])]).kg).toBeNull()
  })
})

describe('hulpgewicht', () => {
  it('vooruitgang is minder hulp', () => {
    const a = ask([session(D, [set(20, 9), set(20, 9)])], { kind: 'hulp' })
    expect(a).toMatchObject({ type: 'meer', kg: 17.5, title: 'Probeer 17,5 kg hulp' })
  })
  it('te zwaar betekent meer hulp', () => {
    expect(ask([session(D, [set(20, 3, { rir: 0 })])], { kind: 'hulp' })).toMatchObject({ type: 'minder', kg: 22.5 })
  })
  it('gaat niet onder nul', () => {
    expect(ask([session(D, [set(1, 9), set(1, 9)])], { kind: 'hulp' }).kg).toBe(0)
  })
})

describe('lichaamsgewicht en extra gewicht', () => {
  it('verzint geen kilo’s bij lichaamsgewicht', () => {
    expect(ask([session(D, [set(0, 12), set(0, 12)])], { kind: 'lichaam' }).kg).toBeNull()
    expect(ask([session(D, [set(0, 2, { rir: 0 })])], { kind: 'lichaam' }).kg).toBeNull()
  })
  it('gaat van alleen lichaamsgewicht naar de eerste stap', () => {
    expect(ask([session(D, [set(0, 9), set(0, 9)])], { kind: 'extra' })).toMatchObject({ kg: 2.5, title: 'Probeer +2,5 kg' })
  })
})

describe('pijn', () => {
  const top = [set(80, 9), set(80, 9)]
  it('geeft alleen de vaste tekst en geen verhoging', () => {
    expect(ask([session(D, top, { pain: true })])).toEqual({ type: 'pijn', title: PAIN_TEXT, reason: 'Je gaf de vorige keer pijn aan.', kg: null })
    expect(PAIN_TEXT).toBe('Stop met deze oefening als het pijn doet. Blijft de pijn, ga dan naar een fysiotherapeut of huisarts.')
  })
  it('geldt meteen als je het nu aanvinkt', () => {
    expect(ask([session(D, top)], { painNow: true }).type).toBe('pijn')
  })
  it('geldt ook als je door de pijn geen werkset deed', () => {
    expect(ask([session(D, top), session('2026-11-05', [], { pain: true })]).type).toBe('pijn')
  })
  it('stopt na een training zonder pijn', () => {
    expect(ask([session(D, top, { pain: true }), session('2026-11-05', top)]).type).toBe('meer')
  })
})

describe('te weinig informatie', () => {
  it('zegt dat er nog geen advies is', () => {
    expect(ask([])).toMatchObject({ type: 'te-weinig', kg: null, title: 'Nog geen advies' })
  })
})

describe('vastzitten', () => {
  it('na twee gelijke trainingen nog niet', () => expect(findStall(same(2), 'gewicht').stage).toBe(0))
  it('na drie trainingen: 1 herhaling over', () => {
    const a = ask(same(3), { today: addDays(D, 8) })
    expect(a).toMatchObject({ type: 'vast', kg: null })
    expect(a.title).toContain('1 herhaling over')
    expect(a.reason).toContain('week 1')
  })
  it('blijft 3 weken in dezelfde stap', () => expect(findStall(same(8), 'gewicht').stage).toBe(1))
  it('daarna 2 over en daarna 1 set minder', () => {
    expect(ask(same(9)).title).toContain('2 herhalingen over')
    expect(ask(same(15)).title).toContain('1 set minder per week')
  })
  it('een lange pauze alleen is niet genoeg voor de volgende stap', () => {
    expect(findStall([...same(3), session('2027-03-01', [set(80, 7), set(80, 7)])], 'gewicht').stage).toBe(1)
  })
  it('meer herhalingen of een ander gewicht begint opnieuw', () => {
    expect(findStall([...same(3), session('2026-11-20', [set(80, 8), set(80, 7)])], 'gewicht').stage).toBe(0)
    expect(findStall([...same(3), session('2026-11-20', [set(82.5, 5), set(82.5, 5)])], 'gewicht').stage).toBe(0)
  })
  it('een nettere uitvoering is ook vooruitgang', () => {
    const s = same(3)
    s[1]!.sets[0]!.poorForm = true
    s[0]!.sets[0]!.poorForm = true
    expect(findStall(s, 'gewicht').stage).toBe(0)
  })
  it('meer herhalingen met slechte uitvoering is geen vooruitgang', () => {
    const s = same(3)
    s[1]!.sets[0] = set(80, 9, { poorForm: true })
    expect(findStall(s, 'gewicht').stage).toBe(1)
  })
  it('alles bovenaan gaat voor vastzitten', () => expect(ask(same(4, 9)).type).toBe('meer'))
  it('trainingen met pijn tellen niet mee', () => {
    const s = same(3)
    s[1]!.pain = true
    expect(findStall(s, 'gewicht').stage).toBe(0)
  })
})

describe('opwarmen', () => {
  it('stelt 50% en 70 tot 80% voor', () => {
    expect(warmupPlan(80, 2.5, 'gewicht')).toEqual([
      { kg: 40, reps: { min: 6, max: 8 }, percent: '50%' }, { kg: 60, reps: { min: 2, max: 3 }, percent: '75%' },
    ])
  })
  it('laat een stap weg als er geen passend gewicht bestaat', () => {
    expect(warmupPlan(10, 5, 'gewicht').map((s) => s.kg)).toEqual([5])
    expect(warmupPlan(5, 5, 'gewicht')).toEqual([])
  })
  it('verzint niets bij hulp of lichaamsgewicht', () => {
    expect(warmupPlan(20, 2.5, 'hulp')).toEqual([])
    expect(warmupPlan(0, 2.5, 'gewicht')).toEqual([])
  })
})

describe('volgende set lichter', () => {
  const range = { min: 5, max: 9 }
  const last = (reps: number, rir: number | null) => [{ kg: 60, reps, rir }]
  it('alleen onder het bereik en met 0 over', () => {
    expect(lighterNow(last(3, 0), range, 2.5, 'gewicht')?.kg).toBeLessThan(60)
    expect(lighterNow(last(3, 1), range, 2.5, 'gewicht')).toBeNull()
    expect(lighterNow(last(3, null), range, 2.5, 'gewicht')).toBeNull()
    expect(lighterNow(last(5, 0), range, 2.5, 'gewicht')).toBeNull()
    expect(lighterNow([], range, 2.5, 'gewicht')).toBeNull()
  })
  it('bij hulpgewicht is lichter juist meer hulp', () => expect(lighterNow(last(3, 0), range, 2.5, 'hulp')!.kg).toBeGreaterThan(60))
})
