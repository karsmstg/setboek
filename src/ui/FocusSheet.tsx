import { useState } from 'react'
import { useStore } from '../data/store'
import { FOCUS, FOCUS_IDS, FOCUS_SETS, plannedSets, suggestFocus, swapFocus, type Focus, type FocusPlan } from '../domain/focus'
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
  const [late, setLate] = useState(plan?.late ?? false)
  const swap = (id: string) => {
    const next = swapFocus(used, picks, id, exercises)
    if (next) setPicks(picks.map((p) => (p === id ? next : p)))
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
                  {swapFocus(used, picks, id, exercises) !== null && <button type="button" className="text-button" aria-label={`${e.name} wisselen`} onClick={() => swap(id)}>Wisselen</button>}
                </li>
              )
            })}
          </ul>
          {picks.length < count && <p>{picks.length === 0 ? 'Alle oefeningen voor deze spiergroep zitten al in deze training.' : 'Er is nog maar 1 oefening die niet in deze training zit.'}</p>}
          {days.length > 1 && picks.length > 0 && <p>Sets deze week: {FOCUS[focus][1].filter((m) => extra(m) > 0).map((m) => `${m.toLowerCase()} van ${plannedSets(days, exercises, m)} naar ${plannedSets(days, exercises, m) + extra(m)}`).join(', ')}.</p>}
          <Choice<'eerst' | 'later'> label="Wanneer?" options={[['eerst', 'Vooraan'], ['later', 'Na de grote']]} value={late ? 'later' : 'eerst'} onChange={(v) => v && setLate(v === 'later')} />
          <button type="button" className="primary" disabled={picks.length === 0} onClick={() => { onSave({ focus, ids: picks, late }); onClose() }}>{action}</button>
          <p className="muted">
            Geldt alleen voor deze training. Je schema verandert niet.
          </p>
        </>
      )}
      {plan && <button type="button" className="secondary" onClick={() => { onSave(null); onClose() }}>Zonder focus trainen</button>}
    </Sheet>
  )
}
