import { useState } from 'react'
import { useStore } from '../data/store'
import { addDays, dateDay, dateKey, plural, weekStart } from '../domain/format'
import { level, REGION_IDS, REGIONS, regionSets, targetsOf, type Region } from '../domain/targets'
import { Body, Thumb } from './Body'
import { go } from './device'
import { Icon } from './kit'

/** Het lichaam met de werksets van een week. Tik op een spier voor de oefeningen die erbij horen. */
export function Muscles() {
  const { data } = useStore()
  const thisWeek = weekStart(dateKey(Date.now()))
  const [monday, setMonday] = useState(thisWeek)
  const [picked, setPicked] = useState<Region | null>(null)
  const now = regionSets(data.workouts, data.exercises, monday)
  const before = regionSets(data.workouts, data.exercises, addDays(monday, -7))
  const list = data.exercises.filter((e) => !e.archived).map((e) => ({ e, t: targetsOf(e) }))
  const main = picked ? list.filter(({ t }) => t.main.includes(picked)) : []
  const helps = picked ? list.filter(({ t }) => t.helps.includes(picked)) : []
  const trained = REGION_IDS.filter((r) => (now[r] ?? 0) > 0 || (before[r] ?? 0) > 0).sort((a, b) => (now[b] ?? 0) - (now[a] ?? 0))
  const max = Math.max(1, ...trained.map((r) => Math.max(now[r] ?? 0, before[r] ?? 0)))
  const group = (title: string, items: typeof list) => items.length > 0 && (
    <section>
      <h3>{title}</h3>
      <ul className="rows">
        {items.map(({ e }) => (
          <li key={e.id}><button type="button" className="row" onClick={() => go(`oefening/${e.id}`)}><Thumb exercise={e} /><span><strong>{e.name}</strong></span><Icon name="verder" /></button></li>
        ))}
      </ul>
    </section>
  )
  return (
    <>
      <section className="field-panel">
        <div className="week-nav">
          <button type="button" className="icon-button" aria-label="Week eerder" onClick={() => setMonday(addDays(monday, -7))}><Icon name="terug" /></button>
          <span aria-live="polite">{monday === thisWeek ? 'Deze week' : `${dateDay(monday)} tot ${dateDay(addDays(monday, 6))}`}</span>
          <button type="button" className="icon-button" aria-label="Week later" disabled={monday >= thisWeek} onClick={() => setMonday(addDays(monday, 7))}><Icon name="verder" /></button>
        </div>
        <Body onPick={(r) => setPicked(r === picked ? null : r)} className={(r) => `stap-${level(now[r])} ${r === picked ? 'gekozen' : ''}`} />
        <ul className="legend" aria-label="Kleuren op het lichaam">
          <li><i className="stap-1" />1 tot 4 sets</li><li><i className="stap-2" />5 tot 9</li><li><i className="stap-3" />10 of meer</li>
        </ul>
        <label className="field">Tik op een spier of kies hier
          <select value={picked ?? ''} onChange={(e) => setPicked((e.target.value || null) as Region | null)}>
            <option value="">Alle spieren</option>
            {REGION_IDS.map((r) => <option key={r} value={r}>{REGIONS[r]}</option>)}
          </select>
        </label>
      </section>
      {picked ? (
        <>
          <section role="status">
            <h2>{REGIONS[picked]}</h2>
            <p>{plural(now[picked] ?? 0, 'werkset', 'werksets')} in deze week, {before[picked] ?? 0} in de week ervoor.</p>
          </section>
          {group('Vooral getraind met', main)}
          {group('Helpt mee bij', helps)}
          {main.length + helps.length === 0 && (
            <section>
              <p>Geen oefening in je lijst traint deze spier.</p>
              <button type="button" className="secondary" onClick={() => go('oefeningen/nieuw')}>Oefening toevoegen</button>
            </section>
          )}
        </>
      ) : trained.length > 0 ? (
        <section>
          <h2>Werksets per spier</h2>
          <table className="week">
            <thead><tr><th scope="col">Spier</th><th scope="col">Sets</th><th scope="col">Week ervoor</th></tr></thead>
            <tbody>
              {trained.map((r) => (
                <tr key={r}>
                  <th scope="row">{REGIONS[r]}</th>
                  <td><span className="week-bar"><i style={{ width: `${((now[r] ?? 0) / max) * 100}%` }} /><strong>{now[r] ?? 0}</strong></span></td>
                  <td>{before[r] ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted">Telt de spier die een oefening vooral traint, zonder opwarmsets.</p>
        </section>
      ) : (
        <section>
          <h2>Nog geen sets in deze week</h2>
          <p>Na je training kleuren de spieren die je hebt getraind.</p>
          <button type="button" className="primary" onClick={() => go('')}>Naar trainen</button>
        </section>
      )}
    </>
  )
}
