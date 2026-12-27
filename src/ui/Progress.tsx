import { useMemo, useState } from 'react'
import { deleteBodyWeight, saveBodyWeight, useStore } from '../data/store'
import { advise } from '../domain/advice'
import { addDays, ago, dateDay, dateKey, dateShort, load, num, plural, setsText, weekStart } from '../domain/format'
import { average7, e1rm, MAX_E1RM_REPS, records, series, weekSets, type Metric } from '../domain/progress'
import { MUSCLES, type Exercise } from '../domain/types'
import { effectiveRange, newId, sessionsFor } from '../domain/workout'
import { AdviceNote } from './AdviceNote'
import { Chart } from './Chart'
import { go } from './device'
import { Choice, Empty, Icon, Page, Stepper } from './kit'

export function Progress() {
  const { data } = useStore()
  const thisWeek = weekStart(dateKey(Date.now()))
  const [monday, setMonday] = useState(thisWeek)
  const last = useMemo(() => {
    const out = new Map<string, string>()
    for (const w of data.workouts) if (w.finishedAt !== null) for (const e of w.entries) if (e.sets.some((s) => !s.warmup)) out.set(e.exercise.exerciseId, w.date)
    return out
  }, [data.workouts])
  const weight = data.settings.trackBodyWeight && (
    <button type="button" className="secondary" onClick={() => go('gewicht')}>Lichaamsgewicht</button>
  )
  if (last.size === 0) {
    return (
      <Page title="Voortgang">
        <Empty title="Nog niets om te vergelijken" text="Na je eerste training zie je hier je sets per spier, grafieken en records." action="Naar trainen" onAction={() => go('')} />
        {weight}
      </Page>
    )
  }
  const now = weekSets(data.workouts, monday)
  const before = weekSets(data.workouts, addDays(monday, -7))
  const max = Math.max(1, ...Object.values(now), ...Object.values(before))
  const exercises = data.exercises.filter((e) => last.has(e.id)).sort((a, b) => last.get(b.id)!.localeCompare(last.get(a.id)!) || a.name.localeCompare(b.name))
  return (
    <Page title="Voortgang">
      <section>
        <h2>Werksets per spier</h2>
        <div className="week-nav">
          <button type="button" className="icon-button" aria-label="Week eerder" onClick={() => setMonday(addDays(monday, -7))}><Icon name="terug" /></button>
          <span aria-live="polite">{monday === thisWeek ? 'Deze week' : `${dateDay(monday)} tot ${dateDay(addDays(monday, 6))}`}</span>
          <button type="button" className="icon-button" aria-label="Week later" disabled={monday >= thisWeek} onClick={() => setMonday(addDays(monday, 7))}><Icon name="verder" /></button>
        </div>
        <table className="week">
          <thead><tr><th scope="col">Spier</th><th scope="col">Sets</th><th scope="col">Week ervoor</th></tr></thead>
          <tbody>
            {MUSCLES.map((m) => (
              <tr key={m}>
                <th scope="row">{m}</th>
                <td><span className="week-bar"><meter min={0} max={max} value={now[m]} aria-hidden="true" /><strong>{now[m]}</strong></span></td>
                <td>{before[m]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted">Telt alleen de hoofdspier van een oefening, zonder opwarmsets.</p>
      </section>
      <section>
        <h2>Per oefening</h2>
        <ul className="rows">
          {exercises.map((e) => (
            <li key={e.id}>
              <button type="button" className="row" onClick={() => go(`voortgang/${e.id}`)}>
                <span><strong>{e.name}</strong><small>Laatst {ago(last.get(e.id)!, dateKey(Date.now()))}</small></span><Icon name="verder" />
              </button>
            </li>
          ))}
        </ul>
      </section>
      {weight}
    </Page>
  )
}

const METRICS: [Metric, string][] = [['gewicht', 'Gewicht'], ['herhalingen', 'Herhalingen'], ['maximum', 'Maximum']]
const PERIODS = [[91, '3 maanden'], [365, '1 jaar'], [0, 'Alles']] as const

export function ExerciseProgress({ exercise }: { exercise: Exercise }) {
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
  const back = () => go('voortgang')
  if (!sessions.some((s) => s.sets.length > 0)) {
    return <Page title={exercise.name} back={back}><Empty title="Nog geen werksets" text="Er zijn nog geen sets met deze soort gewicht." action="Naar trainen" onAction={() => go('')} /></Page>
  }
  const r = records(sessions, kind)
  const newest = sessions.filter((s) => s.sets.length > 0).reverse()
  const show = (v: number) => (metric === 'herhalingen' ? `${num(v)} herhalingen` : metric === 'maximum' ? `ongeveer ${num(v, 1)} kg` : load(v, kind))
  const metrics = METRICS.filter(([m]) => (m !== 'gewicht' || kind !== 'lichaam') && (m !== 'maximum' || kind === 'gewicht'))
  return (
    <Page title={exercise.name} back={back}>
      <AdviceNote advice={advise({ sessions, kind, step: exercise.step, today, range: effectiveRange(null, exercise, data.settings) })} />
      <section>
        {metrics.length > 1 && <Choice label="Wat wil je zien?" hideLabel options={metrics} value={metric} onChange={(m) => m && setMetric(m)} />}
        {points.length > 0
          ? <Chart points={points} title={`${exercise.name}, ${metric}`} format={show} />
          : <p>Geen gegevens in deze periode.</p>}
        <Choice label="Periode" hideLabel options={PERIODS} value={period} onChange={(p) => p !== null && setPeriod(p)} />
        <p className="muted">
          {metric === 'gewicht' && (kind === 'hulp' ? 'Je minste hulp per training. Lager is beter.' : 'Je zwaarste werkset per training.')}
          {metric === 'herhalingen' && (kind === 'lichaam' ? 'Je beste set per training.' : 'De meeste herhalingen bij je zwaarste gewicht van die training.')}
          {metric === 'maximum' && `Een schatting van wat je één keer kunt tillen. Alleen berekend uit sets tot en met ${MAX_E1RM_REPS} herhalingen.`}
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
    </Page>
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
                <button type="button" className="icon-button" aria-label={`Meting van ${dateShort(b.date)} verwijderen`} onClick={() => void deleteBodyWeight(b.id)}><Icon name="sluit" /></button></li>
            ))}
          </ul>
          {!all && list.length > 10 && <button type="button" className="secondary" onClick={() => setAll(true)}>Alle {list.length} tonen</button>}
        </section>
      )}
    </Page>
  )
}
