import { useState } from 'react'
import { saveExercise, useStore } from '../data/store'
import { DEFAULT_REST } from '../domain/catalog'
import { matchesExercise } from '../domain/search'
import { KINDS, MUSCLES, type Exercise, type Kind, type Muscle } from '../domain/types'
import { newId } from '../domain/workout'
import { Thumb } from './Body'
import { Choice, Icon, Sheet } from './kit'

const KIND_NAMES: Record<Kind, string> = { gewicht: 'Gewicht', lichaam: 'Lichaam', extra: 'Extra', hulp: 'Hulp' }

export function ExercisePicker({ title, muscle, exclude, used = [], onPick, onClose }: {
  title: string; muscle?: Muscle; exclude?: string; used?: string[]; onPick: (exerciseId: string) => void; onClose: () => void
}) {
  const { data } = useStore()
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState<Muscle>(muscle ?? 'Borst')
  const [kind, setKind] = useState<Kind>('gewicht')
  const list = data.exercises.filter((e) => !e.archived && e.id !== exclude && matchesExercise(e, query))
  // Dezelfde spier eerst: dat is bij vervangen bijna altijd wat je zoekt.
  const groups = [...(muscle ? [muscle] : []), ...MUSCLES.filter((m) => m !== muscle)]
  const name = query.trim().slice(0, 80)
  const taken = data.exercises.some((e) => e.name.toLowerCase() === name.toLowerCase())
  const create = () => {
    const e: Exercise = {
      id: newId(), name: name[0]!.toUpperCase() + name.slice(1), muscle: group, size: 'klein', kind, range: null, restSec: DEFAULT_REST.klein, step: 2.5, archived: false,
    }
    void saveExercise(e)
    onPick(e.id)
  }
  return (
    <Sheet title={title} onClose={onClose}>
      <label className="field">Zoeken<input type="search" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
      {groups.map((m) => {
        const items = list.filter((e) => e.muscle === m)
        return items.length > 0 && (
          <section key={m}>
            <h3>{m}</h3>
            <ul className="rows">
              {items.map((e) => (
                <li key={e.id}><button type="button" className="row" aria-label={used.includes(e.id) ? `${e.name}, zit al in deze training` : e.name} onClick={() => onPick(e.id)}>
                  <Thumb exercise={e} /><span><strong>{e.name}</strong>{used.includes(e.id) && <small>Zit al in deze training</small>}</span><Icon name="plus" />
                </button></li>
              ))}
            </ul>
          </section>
        )
      })}
      {list.length === 0 && (taken ? <p>Deze oefening staat in je archief. Zet hem terug bij Schema’s, onder Oefeningen.</p> : (
        <section>
          <p>Geen oefening gevonden. Voeg ‘{name}’ zelf toe:</p>
          <label className="field">Spiergroep<select value={group} onChange={(e) => setGroup(e.target.value as Muscle)}>{MUSCLES.map((m) => <option key={m}>{m}</option>)}</select></label>
          <Choice<Kind> label="Wat noteer je?" options={KINDS.map((k) => [k, KIND_NAMES[k]] as const)} value={kind} onChange={(k) => k && setKind(k)} />
          <button type="button" className="primary" onClick={create}>Toevoegen en kiezen</button>
        </section>
      ))}
    </Sheet>
  )
}
