import { useState } from 'react'
import { deleteWorkout, getData, saveWorkout, useStore } from '../data/store'
import { dateKey, dateLong, dateMonth, dateShort, isDateKey, plural, setText, setsText } from '../domain/format'
import type { Workout } from '../domain/types'
import { newId, patchEntry, removeSet, restoreSet, updateSet, workSets } from '../domain/workout'
import { go } from './device'
import { Confirm, Empty, Icon, Page, Toggle } from './kit'
import { SetEditor } from './SetEditor'
import { offerUndo } from './undo'

const PAGE = 30
const haystack = (w: Workout) =>
  [w.name, dateLong(w.date), w.date, ...w.entries.flatMap((e) => [e.exercise.name, e.exercise.muscle, e.note])].join(' ').toLowerCase()

export function History() {
  const { data } = useStore()
  const [query, setQuery] = useState('')
  const [count, setCount] = useState(PAGE)
  const all = data.workouts.filter((w) => w.finishedAt !== null).reverse()
  if (all.length === 0) {
    return <Page title="Geschiedenis"><Empty title="Nog geen trainingen" text="Een afgeronde training staat hier, en kun je hier verbeteren." action="Naar trainen" onAction={() => go('')} /></Page>
  }
  // Eerst de hele zin: "stand 4" vindt dan je notitie en niet elke training op de vierde.
  const phrase = query.toLowerCase().trim()
  const exact = phrase.includes(' ') ? all.filter((w) => haystack(w).includes(phrase)) : []
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const hits = exact.length > 0 ? exact : words.length === 0 ? all : all.filter((w) => { const h = haystack(w); return words.every((q) => h.includes(q)) })
  return (
    <Page title="Geschiedenis">
      <label className="field">Zoek op oefening, training, notitie of datum
        <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setCount(PAGE) }} />
      </label>
      <section>
        <p className="muted" role="status">{plural(hits.length, 'training', 'trainingen')}</p>
        {hits.length === 0 && <button type="button" className="secondary" onClick={() => setQuery('')}>Zoekopdracht wissen</button>}
        {hits.length > 0 && (
          <ul className="rows">
            {hits.slice(0, count).map((w, i) => (
              <li key={w.id}>
                {w.date.slice(0, 7) !== hits[i - 1]?.date.slice(0, 7) && <h2 className="month">{dateMonth(w.date)}</h2>}
                <button type="button" className="row" onClick={() => go(`geschiedenis/${w.id}`)}>
                  <span><strong>{w.name}, {dateShort(w.date)}</strong><small>{w.entries.filter((e) => e.sets.length > 0).map((e) => e.exercise.name).join(', ') || 'Geen sets'}</small>
                    {words.length > 0 && w.entries.filter((e) => e.note && words.some((q) => e.note.toLowerCase().includes(q))).map((e) => <small key={e.id}>Notitie bij {e.exercise.name}: {e.note}</small>)}
                  </span>
                  <Icon name="verder" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {hits.length > count && <button type="button" className="secondary" onClick={() => setCount(count + PAGE)}>Meer tonen</button>}
      </section>
    </Page>
  )
}

export function WorkoutDetail({ id }: { id: string }) {
  const { data } = useStore()
  const [editing, setEditing] = useState<{ entryId: string; setId: string | null } | null>(null)
  const [removing, setRemoving] = useState(false)
  const w = data.workouts.find((x) => x.id === id && x.finishedAt !== null)
  const back = () => go('geschiedenis')
  if (!w) return <Page title="Deze training is er niet" back={back}><button type="button" className="primary" onClick={back}>Naar geschiedenis</button></Page>

  // Altijd vanaf de nieuwste stand, zodat snelle wijzigingen elkaar niet overschrijven.
  const update = (fn: (w: Workout) => Workout) => {
    const latest = getData().workouts.find((x) => x.id === id)
    if (latest) void saveWorkout(fn(latest))
  }
  const move = (date: string) => {
    if (!isDateKey(date) || date > dateKey(Date.now()) || date === w.date) return
    const old = w
    offerUndo(`Verplaatst naar ${dateShort(date)}`, () => update((x) => ({ ...x, date: old.date, startedAt: old.startedAt, finishedAt: old.finishedAt })))
    update((x) => {
      const start = new Date(x.startedAt)
      const [y, m, d] = date.split('-').map(Number) as [number, number, number]
      start.setFullYear(y, m - 1, d)
      const shift = start.getTime() - x.startedAt
      return { ...x, date, startedAt: x.startedAt + shift, finishedAt: x.finishedAt! + shift }
    })
  }
  const entry = w.entries.find((e) => e.id === editing?.entryId)
  const base = entry?.sets.at(-1)
  const set = entry && (entry.sets.find((s) => s.id === editing?.setId) ?? {
    id: newId(), kg: base?.kg ?? 0, reps: base?.reps ?? entry.range.min, warmup: false, rir: null, poorForm: false, doneAt: w.finishedAt!,
  })
  const isNew = editing?.setId === null
  return (
    <Page title={w.name} back={back}>
      <p className="lead">{dateLong(w.date)}</p>
      <label className="field">Datum<input type="date" value={w.date} max={dateKey(Date.now())} onChange={(e) => move(e.target.value)} /></label>
      {w.entries.map((e) => (
        <section key={e.id}>
          <h2>{e.exercise.name}</h2>
          <p className="muted">{workSets(e).length > 0 ? setsText(workSets(e), e.exercise.kind) : 'Geen werksets'}{e.skipped ? ', overgeslagen' : ''}</p>
          <ul className="sets">
            {e.sets.map((s) => (
              <li key={s.id}>
                <button type="button" aria-label={`${s.warmup ? 'Opwarmset' : 'Set'} ${setText(s, e.exercise.kind)}, wijzigen`} onClick={() => setEditing({ entryId: e.id, setId: s.id })}>
                  {setText(s, e.exercise.kind)}{s.warmup && <small>warm</small>}{s.rir !== null && <small>nog {s.rir === 3 ? '3+' : s.rir} gekund</small>}{s.poorForm && <small>minder goed</small>}
                </button>
              </li>
            ))}
            <li><button type="button" aria-label={`Set toevoegen aan ${e.exercise.name}`} onClick={() => setEditing({ entryId: e.id, setId: null })}><Icon name="plus" />Set</button></li>
          </ul>
          <Toggle label="Pijn" on={e.pain} onChange={(pain) => update((x) => patchEntry(x, e.id, { pain }))} />
          <label className="field">Notitie<input type="text" maxLength={500} value={e.note} onChange={(ev) => { const note = ev.target.value; update((x) => patchEntry(x, e.id, { note })) }} /></label>
        </section>
      ))}
      <p className="muted">Wijzigingen worden direct bewaard. Grafieken, records en advies passen zich aan.</p>
      <button type="button" className="secondary danger-text" onClick={() => setRemoving(true)}>Training verwijderen</button>
      {set && entry && (
        <SetEditor key={set.id} set={set} exercise={entry.exercise} title={isNew ? 'Set toevoegen' : 'Set wijzigen'} onClose={() => setEditing(null)}
          onSave={(s) => {
            update((x) => (isNew
              ? patchEntry(x, entry.id, { sets: [...x.entries.find((e) => e.id === entry.id)!.sets.filter((y) => y.id !== s.id), s], skipped: false })
              : updateSet(x, entry.id, s.id, s)))
            setEditing(null)
          }}
          onDelete={isNew ? undefined : () => {
            const at = entry.sets.findIndex((s) => s.id === set.id)
            update((x) => removeSet(x, entry.id, set.id))
            setEditing(null)
            offerUndo('Set verwijderd', () => update((x) => restoreSet(x, entry.id, set, at)))
          }} />
      )}
      {removing && (
        <Confirm title="Training verwijderen?" text={`${w.name} van ${dateLong(w.date)} verdwijnt, ook uit grafieken en records. Dit kun je niet terugdraaien.`}
          action="Verwijderen" danger onClose={() => setRemoving(false)} onYes={() => { void deleteWorkout(w.id); go('geschiedenis', true) }} />
      )}
    </Page>
  )
}
