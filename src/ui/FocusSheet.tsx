import { useState } from 'react'
import { useStore } from '../data/store'
import { FOCUS, FOCUS_IDS, FOCUS_SETS, focusOptions, plannedSets, suggestFocus, type Focus, type FocusPlan } from '../domain/focus'
import type { ProgramDay } from '../domain/types'
import { Thumb } from './Body'
import { Choice, Sheet } from './kit'

/** Kies een spiergroep voor deze ene training, met 1 of 2 extra oefeningen. */
export function FocusSheet({ name, days, used, plan = null, action, onSave, onClose }: {
  name: string; days: ProgramDay[]; used: string[]; plan?: FocusPlan | null; action: string
  onSave: (plan: FocusPlan | null) => void; onClose: () => void
}) {
  const { exercises } = useStore().data
  const [focus, setFocus] = useState<Focus | null>(plan?.focus ?? null)
  const [count, setCount] = useState<1 | 2>(plan?.ids.length === 2 ? 2 : 1)
  const [picks, setPicks] = useState(plan?.ids ?? [])
  const suggest = (f: Focus, n: 1 | 2) => { setFocus(f); setCount(n); setPicks(suggestFocus(days, used, f, n, exercises)) }
  const options = focus ? focusOptions(used, focus, exercises) : []
  const swap = (id: string) => {
    const at = options.findIndex((e) => e.id === id)
    const next = [...options.slice(at + 1), ...options.slice(0, at)].find((e) => !picks.includes(e.id))
    if (next) setPicks(picks.map((p) => (p === id ? next.id : p)))
  }
  const extra = (muscle: string) => picks.filter((id) => exercises.find((e) => e.id === id)?.muscle === muscle).length * FOCUS_SETS
  return (
    <Sheet title={`Focus voor ${name}`} onClose={onClose}>
      <div className="focus-grid" role="group" aria-label="Spiergroep">
        {FOCUS_IDS.map((f) => <button key={f} type="button" aria-pressed={f === focus} onClick={() => suggest(f, count)}>{FOCUS[f][0]}</button>)}
      </div>
      {focus && (
        <>
          <Choice<1 | 2> label="Extra oefeningen" options={[[1, '1'], [2, '2']]} value={count} onChange={(n) => n && suggest(focus, n)} />
          <ul className="rows">
            {picks.map((id) => {
              const e = exercises.find((x) => x.id === id)
              return e && (
                <li key={id} className="row"><Thumb exercise={e} /><span><strong>{e.name}</strong><small>{FOCUS_SETS} sets</small></span>
                  {options.length > picks.length && <button type="button" className="text-button" aria-label={`${e.name} wisselen`} onClick={() => swap(id)}>Wisselen</button>}
                </li>
              )
            })}
          </ul>
          {picks.length < count && <p>{picks.length === 0 ? 'Alle oefeningen voor deze spiergroep zitten al in deze training.' : 'Er is nog maar 1 oefening die niet in deze training zit.'}</p>}
          <button type="button" className="primary" disabled={picks.length === 0} onClick={() => { onSave({ focus, ids: picks }); onClose() }}>{action}</button>
          <p className="muted">
            {days.length > 1 && FOCUS[focus][1].filter((m) => extra(m) > 0).map((m) => `${m}: in je schema ${plannedSets(days, exercises, m)} sets per week, nu ${extra(m)} erbij. `)}
            Geldt alleen voor deze training. Je schema verandert niet.
          </p>
        </>
      )}
      {plan && <button type="button" className="secondary" onClick={() => { onSave(null); onClose() }}>Zonder focus trainen</button>}
    </Sheet>
  )
}
