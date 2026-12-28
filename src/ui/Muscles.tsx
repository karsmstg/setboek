import { useState } from 'react'
import { useStore } from '../data/store'
import { addDays, dateDay, dateKey, daysBetween, num, weekStart } from '../domain/format'
import { level, REGION_IDS, REGIONS, regionSets, targetsOf, TRAINABLE, type Region } from '../domain/targets'
import { Body, Thumb } from './Body'
import { go } from './device'
import { Choice, Icon } from './kit'

const WEEKS = 4

/** Het lichaam met de werksets van een week, of gemiddeld over de laatste vier weken. Tik op een spier voor de oefeningen die erbij horen. */
export function Muscles() {
  const { data } = useStore()
  const today = dateKey(Date.now())
  const thisWeek = weekStart(today)
  const [mode, setMode] = useState<'maand' | 'week'>('maand')
  const [monday, setMonday] = useState(thisWeek)
  const [picked, setPicked] = useState<Region | null>(null)
  // Train je nog geen vier weken, dan delen we door de weken die er wel zijn.
  const first = data.workouts.find((w) => w.finishedAt !== null)?.date ?? today
  const weeks = Math.min(WEEKS, Math.max(1, Math.ceil((daysBetween(first, today) + 1) / 7)))
  const period = mode === 'week'
    ? regionSets(data.workouts, data.exercises, monday, addDays(monday, 6))
    : regionSets(data.workouts, data.exercises, addDays(today, 1 - 7 * weeks), today)
  const by = mode === 'week' ? 1 : weeks
  const now = Object.fromEntries(Object.entries(period.main).map(([r, n]) => [r, n / by])) as typeof period.main
  const helping = (r: Region) => (period.helps[r] ?? 0) / by
  const before = regionSets(data.workouts, data.exercises, addDays(monday, -7), addDays(monday, -1)).main
  const list = data.exercises.filter((e) => !e.archived).map((e) => ({ e, t: targetsOf(e) }))
  const main = picked ? list.filter(({ t }) => t.main.includes(picked)) : []
  const helps = picked ? list.filter(({ t }) => t.helps.includes(picked)) : []
  const second = (r: Region) => (mode === 'week' ? before[r] ?? 0 : helping(r))
  const shown = REGION_IDS.filter((r) => TRAINABLE.includes(r) || now[r] || second(r)).sort((a, b) => (now[b] ?? 0) - (now[a] ?? 0) || helping(b) - helping(a))
  const missed = TRAINABLE.filter((r) => !now[r])
  const any = shown.some((r) => now[r] || second(r))
  const max = Math.max(1, ...shown.map((r) => now[r] ?? 0))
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
        <Choice<'maand' | 'week'> label="Periode" hideLabel options={[['maand', 'Laatste 4 weken'], ['week', 'Per week']]} value={mode} onChange={(m) => m && setMode(m)} />
        {mode === 'week' && <div className="week-nav">
          <button type="button" className="icon-button" aria-label="Week eerder" onClick={() => setMonday(addDays(monday, -7))}><Icon name="terug" /></button>
          <span aria-live="polite">{monday === thisWeek ? 'Deze week' : `${dateDay(monday)} tot ${dateDay(addDays(monday, 6))}`}</span>
          <button type="button" className="icon-button" aria-label="Week later" disabled={monday >= thisWeek} onClick={() => setMonday(addDays(monday, 7))}><Icon name="verder" /></button>
        </div>}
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
            <p>{mode === 'week' ? `${now[picked] ?? 0} werksets in deze week, ${before[picked] ?? 0} in de week ervoor.` : `Gemiddeld ${num(now[picked] ?? 0, 1)} werksets per week.`}{helping(picked) > 0 && ` Hielp mee bij nog ${num(helping(picked), 1)} sets${mode === 'week' ? '' : ' per week'}.`}</p>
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
      ) : any ? (
        <section>
          <h2>Werksets per spier</h2>
          {mode === 'maand' && <p>{weeks > 1 ? `Gemiddeld per week, over de laatste ${weeks} weken.` : 'In je eerste week.'}</p>}
          {missed.length > 0 && <p>Niet direct getraind: {missed.map((r) => REGIONS[r].toLowerCase()).join(', ')}.</p>}
          <table className="week">
            <thead><tr><th scope="col">Spier</th><th scope="col">Sets</th><th scope="col">{mode === 'week' ? 'Week ervoor' : 'Helpt mee'}</th></tr></thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r} className={now[r] ? undefined : 'none'}>
                  <th scope="row">{REGIONS[r]}</th>
                  <td><span className="week-bar"><i style={{ width: `${((now[r] ?? 0) / max) * 100}%` }} /><strong>{num(now[r] ?? 0, 1)}</strong></span></td>
                  <td>{num(second(r), 1)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="muted">Sets telt de spier die een oefening vooral traint, zonder opwarmsets. Een spier die meehelpt, zoals je triceps bij chest press, krijgt ook een deel van het werk.</p>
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
