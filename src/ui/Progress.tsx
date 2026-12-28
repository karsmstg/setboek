import { useMemo, useState } from 'react'
import { deleteBodyWeight, saveBodyWeight, useStore } from '../data/store'
import { advise } from '../domain/advice'
import { addDays, ago, dateDay, dateKey, dateShort, load, num, plural, setsText } from '../domain/format'
import { average7, e1rm, MAX_E1RM_REPS, records, series, trend, type Metric } from '../domain/progress'
import { targetsOf } from '../domain/targets'
import type { Exercise } from '../domain/types'
import { matchesExercise } from '../domain/search'
import { currentRange, newId, sessionsFor } from '../domain/workout'
import { AdviceNote } from './AdviceNote'
import { Body, TargetText, Thumb } from './Body'
import { Chart } from './Chart'
import { go } from './device'
import { Choice, Empty, HeroPage, Icon, Page, Stepper } from './kit'
import { Muscles } from './Muscles'
import { offerUndo } from './undo'
import { TipList } from './TipList'

type Part = 'spieren' | 'oefeningen'
let part: Part = 'spieren'

export function Progress() {
  const { data } = useStore()
  const [view, setView] = useState<Part>(part)
  const [query, setQuery] = useState('')
  const today = dateKey(Date.now())
  const last = useMemo(() => {
    const out = new Map<string, string>()
    for (const w of data.workouts) if (w.finishedAt !== null) for (const e of w.entries) if (e.sets.some((s) => !s.warmup)) out.set(e.exercise.exerciseId, w.date)
    return out
  }, [data.workouts])
  const exercises = data.exercises.filter((e) => last.has(e.id)).sort((a, b) => last.get(b.id)!.localeCompare(last.get(a.id)!) || a.name.localeCompare(b.name))
  const change = (e: Exercise) => {
    const t = trend(sessionsFor(data.workouts, e.id, e.kind), e.kind, today)
    if (!t) return ''
    const now = e.kind === 'lichaam' ? plural(t.now, 'herhaling', 'herhalingen') : load(t.now, e.kind)
    if (t.since === last.get(e.id)) return `${now}, eerste keer`
    const unit = e.kind === 'lichaam' ? '' : e.kind === 'hulp' ? ' kg hulp' : ' kg'
    return `${now}, ${t.diff === 0 ? 'gelijk' : `${t.diff > 0 ? '+' : '−'}${num(Math.abs(t.diff))}${unit}`} sinds ${dateDay(t.since)}`
  }
  return (
    <Page title="Voortgang">
      <Choice<Part | 'gewicht'> label="Onderdeel" hideLabel value={view}
        options={[['spieren', 'Spieren'], ['oefeningen', 'Oefeningen'], ...(data.settings.trackBodyWeight ? [['gewicht', 'Gewicht'] as const] : [])]}
        onChange={(v) => { if (v === 'gewicht') go('gewicht'); else if (v) { part = v; setView(v) } }} />
      {view === 'spieren' ? <Muscles /> : exercises.length === 0
        ? <Empty title="Nog niets om te vergelijken" text="Na je eerste training zie je hier per oefening een grafiek en je records." action="Naar trainen" onAction={() => go('')} />
        : (
          <>
          <label className="field">Zoek een oefening of spier<input type="search" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
          <ul className="rows">
            {exercises.filter((e) => matchesExercise(e, query)).map((e) => (
              <li key={e.id}>
                <button type="button" className="row" onClick={() => go(`voortgang/${e.id}`)}>
                  <Thumb exercise={e} /><span><strong>{e.name}</strong><small>{change(e)}</small><small>Laatst {ago(last.get(e.id)!, today)}</small></span><Icon name="verder" />
                </button>
              </li>
            ))}
          </ul>
          </>
        )}
    </Page>
  )
}

const METRICS: [Metric, string][] = [['gewicht', 'Gewicht'], ['herhalingen', 'Herhalingen'], ['maximum', 'Maximum']]
const PERIODS = [[91, '3 maanden'], [365, '1 jaar'], [0, 'Alles']] as const

export function ExerciseProgress({ exercise, from }: { exercise: Exercise; from: 'voortgang' | 'oefeningen' }) {
  const { data } = useStore()
  const { kind } = exercise
  const today = dateKey(Date.now())
  const [metric, setMetric] = useState<Metric>(kind === 'lichaam' ? 'herhalingen' : 'gewicht')
  const [period, setPeriod] = useState(91)
  const [all, setAll] = useState(false)
  const sessions = useMemo(() => sessionsFor(data.workouts, exercise.id, kind), [data.workouts, exercise.id, kind])
  const points = useMemo(
    () => series(sessions, kind, metric).filter((p) => period === 0 || p.date > addDays(today, -period)),
    [sessions, kind, metric, period, today],
  )
  // Een oefening open je vanaf verschillende schermen, dus terug naar waar je vandaan kwam.
  const back = () => (from === 'oefeningen' && history.length > 1 ? history.back() : go(from))
  const targets = targetsOf(exercise)
  const hero = <><Body targets={targets} /><TargetText targets={targets} /></>
  const edit = <button type="button" className="icon-button" aria-label="Oefening wijzigen" onClick={() => go(`oefeningen/${exercise.id}`)}><Icon name="wijzig" /></button>
  if (!sessions.some((s) => s.sets.length > 0)) {
    return <HeroPage title={exercise.name} back={back} action={edit} hero={hero}><TipList id={exercise.id} name={exercise.name} /><Empty title="Nog geen werksets" text="Na je eerste training staan hier je grafiek en records." action="Naar trainen" onAction={() => go('')} /></HeroPage>
  }
  const r = records(sessions, kind)
  const newest = sessions.filter((s) => s.sets.length > 0).reverse()
  const show = (v: number) => (metric === 'herhalingen' ? `${num(v)} herhalingen` : metric === 'maximum' ? `ongeveer ${num(v, 1)} kg` : load(v, kind))
  const metrics = METRICS.filter(([m]) => (m !== 'gewicht' || kind !== 'lichaam') && (m !== 'maximum' || kind === 'gewicht'))
  return (
    <HeroPage title={exercise.name} back={back} action={edit} hero={from === 'voortgang' ? <TargetText targets={targets} /> : hero}>
      {from === 'oefeningen' && <TipList id={exercise.id} name={exercise.name} />}
      <section>
        <h2>Volgende keer</h2>
        <AdviceNote advice={advise({ sessions, kind, step: exercise.step, today, range: currentRange(data, exercise) })} />
      </section>
      <section>
        <h2>Verloop</h2>
        {metrics.length > 1 && <Choice label="Wat wil je zien?" hideLabel options={metrics} value={metric} onChange={(m) => m && setMetric(m)} />}
        {points.length > 0
          ? <Chart points={points} title={`${exercise.name}, ${metric}`} format={show} />
          : <p>Geen gegevens in deze periode.</p>}
        <Choice label="Periode" hideLabel options={PERIODS} value={period} onChange={(p) => p !== null && setPeriod(p)} />
        <p className="muted">
          {metric === 'gewicht' && (kind === 'hulp' ? 'Je minste hulp per training. Lager is beter.' : 'Je zwaarste werkset per training.')}
          {metric === 'herhalingen' && (kind === 'lichaam' ? 'Je beste set per training.' : 'De meeste herhalingen bij je zwaarste gewicht van die training.')}
          {metric === 'maximum' && `Een schatting van wat je één keer kunt tillen. Alleen berekend uit sets tot en met ${MAX_E1RM_REPS} herhalingen. Net na een verhoging zakt de lijn vaak even: je begint dan weer met minder herhalingen.`}
        </p>
      </section>
      <section>
        <h2>Records</h2>
        {r.repsAt.length === 0 && <p>Nog geen record. Sets met een minder goede uitvoering tellen niet mee.</p>}
        <dl className="records">
          {r.heaviest && <><dt>{kind === 'hulp' ? 'Minste hulp' : 'Zwaarste set'}</dt><dd><strong>{load(r.heaviest.kg, kind)} × {r.heaviest.reps}</strong><small>{dateShort(r.heaviest.date)}</small></dd></>}
          {r.best && <><dt>Beste geschatte maximum</dt><dd><strong>{num(r.best.value, 1)} kg</strong><small>uit {num(r.best.kg)} kg × {r.best.reps}</small></dd></>}
          {kind === 'lichaam' && r.repsAt[0] && <><dt>Meeste herhalingen</dt><dd><strong>{r.repsAt[0].reps}</strong><small>{dateShort(r.repsAt[0].date)}</small></dd></>}
        </dl>
        {kind !== 'lichaam' && r.repsAt.length > 0 && (
          <details>
            <summary>Meeste herhalingen per gewicht</summary>
            <table><thead><tr><th scope="col">Gewicht</th><th scope="col">Herhalingen</th><th scope="col">Datum</th></tr></thead>
              <tbody>{r.repsAt.map((x) => <tr key={x.kg}><td>{load(x.kg, kind)}</td><td>{x.reps}</td><td>{dateDay(x.date)}</td></tr>)}</tbody></table>
          </details>
        )}
      </section>
      <section>
        <h2>Alle keren</h2>
        <ul className="rows">
          {newest.slice(0, all ? undefined : 10).map((s) => {
            const best = kind === 'gewicht' ? Math.max(0, ...s.sets.map((x) => e1rm(x.kg, x.reps) ?? 0)) : 0
            return (
              <li key={s.workoutId}>
                <button type="button" className="row" onClick={() => go(`geschiedenis/${s.workoutId}`)}>
                  <span><strong>{setsText(s.sets, kind)}</strong><small>{dateShort(s.date)}{best > 0 ? `, geschat maximum ${num(best, 1)} kg` : ''}</small></span><Icon name="verder" />
                </button>
              </li>
            )
          })}
        </ul>
        {!all && newest.length > 10 && <button type="button" className="secondary" onClick={() => setAll(true)}>Alle {newest.length} tonen</button>}
      </section>
      {from === 'voortgang' && <><section className="field-panel"><Body targets={targets} /></section><TipList id={exercise.id} name={exercise.name} /></>}
    </HeroPage>
  )
}

export function Weight() {
  const { data } = useStore()
  const list = data.bodyweights
  const today = dateKey(Date.now())
  const last = list.at(-1)
  const [kg, setKg] = useState(last?.kg ?? 75)
  const [date, setDate] = useState(today)
  const [all, setAll] = useState(false)
  const points = useMemo(() => list.map((b) => ({ date: b.date, value: average7(list, b.date)!.kg })), [list])
  const mean = average7(list, today)
  const valid = date !== '' && date <= today && kg >= 20 && kg <= 400
  const save = () => {
    // Eén meting per dag: een tweede keer vervangt de eerste.
    const same = list.find((b) => b.date === date)
    void saveBodyWeight({ id: same?.id ?? newId(), date, kg })
  }
  return (
    <Page title="Lichaamsgewicht" back={() => go('voortgang')}>
      <section>
        <Stepper label="Gewicht" unit="kg" decimals value={kg} step={0.1} min={20} max={400} onChange={setKg} />
        <label className="field">Datum<input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} /></label>
        <button type="button" className="primary" disabled={!valid} onClick={save}>{list.some((b) => b.date === date) ? 'Meting vervangen' : 'Meting bewaren'}</button>
      </section>
      {last && (
        <section>
          <h2>Gemiddelde over 7 dagen</h2>
          <p>{mean ? `${num(mean.kg, 1)} kg, uit ${plural(mean.count, 'meting', 'metingen')}.` : 'Geen metingen in de laatste 7 dagen.'}</p>
          {points.length > 1 && <Chart points={points} title="Gemiddeld lichaamsgewicht" format={(v) => `${num(v, 1)} kg`} />}
          <ul className="rows">
            {list.toReversed().slice(0, all ? undefined : 10).map((b) => (
              <li key={b.id} className="row"><span><strong>{num(b.kg)} kg</strong><small>{dateShort(b.date)}</small></span>
                <button type="button" className="icon-button" aria-label={`Meting van ${dateShort(b.date)} verwijderen`} onClick={() => { void deleteBodyWeight(b.id); offerUndo('Meting verwijderd', () => void saveBodyWeight(b)) }}><Icon name="sluit" /></button></li>
            ))}
          </ul>
          {!all && list.length > 10 && <button type="button" className="secondary" onClick={() => setAll(true)}>Alle {list.length} tonen</button>}
        </section>
      )}
    </Page>
  )
}
