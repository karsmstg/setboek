import { useState } from 'react'
import { useStore } from '../data/store'
import { MUSCLES, type Muscle } from '../domain/types'
import { Thumb } from './Body'
import { Icon, Sheet } from './kit'

export function ExercisePicker({ title, muscle, exclude, onPick, onClose }: {
  title: string; muscle?: Muscle; exclude?: string; onPick: (exerciseId: string) => void; onClose: () => void
}) {
  const { data } = useStore()
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const list = data.exercises.filter((e) => !e.archived && e.id !== exclude && `${e.name} ${e.muscle}`.toLowerCase().includes(q))
  // Dezelfde spier eerst: dat is bij vervangen bijna altijd wat je zoekt.
  const groups = [...(muscle ? [muscle] : []), ...MUSCLES.filter((m) => m !== muscle)]
  return (
    <Sheet title={title} onClose={onClose}>
      <label className="field">Zoeken<input type="search" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
      {list.length === 0 && <p>Geen oefening gevonden. Maak hem aan bij Schema’s, onder Oefeningen.</p>}
      {groups.map((m) => {
        const items = list.filter((e) => e.muscle === m)
        return items.length > 0 && (
          <section key={m}>
            <h3>{m}</h3>
            <ul className="rows">
              {items.map((e) => <li key={e.id}><button type="button" className="row" onClick={() => onPick(e.id)}><Thumb exercise={e} /><span><strong>{e.name}</strong></span><Icon name="plus" /></button></li>)}
            </ul>
          </section>
        )
      })}
    </Sheet>
  )
}
