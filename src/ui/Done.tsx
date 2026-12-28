import { useStore } from '../data/store'
import { advise } from '../domain/advice'
import { dateKey, load, num, plural, setsText } from '../domain/format'
import { records } from '../domain/progress'
import { sessionsFor, workSets } from '../domain/workout'
import { combine, targetsOf } from '../domain/targets'
import { AdviceNote } from './AdviceNote'
import { Body } from './Body'
import { go } from './device'
import { HeroPage, Page } from './kit'

export function Done({ id }: { id: string }) {
  const { data } = useStore()
  const w = data.workouts.find((x) => x.id === id)
  if (!w || w.finishedAt === null) return <Page title="Deze training is er niet meer"><button type="button" className="primary" onClick={() => go('')}>Naar het begin</button></Page>
  const sets = w.entries.reduce((n, e) => n + workSets(e).length, 0)
  const seen = new Set<string>()
  const list = w.entries.filter((e) => {
    const key = e.exercise.exerciseId
    if (seen.has(key) || (workSets(e).length === 0 && !e.pain)) return false
    return seen.add(key)
  })
  const trained = combine(list.map((e) => targetsOf(data.exercises.find((x) => x.id === e.exercise.exerciseId) ?? { id: e.exercise.exerciseId, muscle: e.exercise.muscle })))
  // Tot de laatste set: vergat je af te ronden, dan telt die tijd niet mee.
  const end = Math.max(w.startedAt, ...w.entries.flatMap((e) => e.sets.map((s) => s.doneAt)))
  return (
    <HeroPage title="Training bewaard" hero={<>
      <p>{w.name}: {plural(sets, 'werkset', 'werksets')} in {plural(Math.max(1, Math.round((end - w.startedAt) / 60_000)), 'minuut', 'minuten')}.</p>
      <div className="small-body"><Body targets={trained} /></div>
    </>}>
      {list.length > 0 && (
        <section>
          <h2>Vandaag en volgende keer</h2>
          <ul className="rows">
            {list.map((e) => {
              const { exerciseId, kind, name, step } = e.exercise
              const own = data.exercises.find((x) => x.id === exerciseId)
              const sessions = sessionsFor(data.workouts, exerciseId, kind)
              const before = records(sessions.filter((s) => s.startedAt < w.startedAt), kind)
              const now = records(sessions, kind)
              const heavier = before.heaviest && now.heaviest?.workoutId === w.id && now.heaviest.kg !== before.heaviest.kg
              const stronger = before.best && now.best?.workoutId === w.id
              return (
                <li key={e.id} className="next-time">
                  <h3>{name}</h3>
                  {workSets(e).length > 0 && <p>Vandaag <strong>{setsText(workSets(e), kind)}</strong></p>}
                  {heavier && <p>Nieuw record: {load(now.heaviest!.kg, kind)} × {now.heaviest!.reps}</p>}
                  {!heavier && stronger && <p>Nieuw geschat maximum: {num(now.best!.value, 1)} kg</p>}
                  <AdviceNote later advice={advise({ sessions, kind, step: own?.step ?? step, today: dateKey(Date.now()), range: e.range })} />
                </li>
              )
            })}
          </ul>
        </section>
      )}
      <button type="button" className="primary" onClick={() => go('', true)}>Klaar</button>
      <button type="button" className="secondary" onClick={() => go(`geschiedenis/${w.id}`)}>Training bekijken of verbeteren</button>
    </HeroPage>
  )
}
