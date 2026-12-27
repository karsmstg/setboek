import { useState } from 'react'
import { activeWorkout, getData, saveSettings, saveWorkout, useStore } from '../data/store'
import { backupDue } from '../domain/backup'
import { ago, dateKey, plural, range } from '../domain/format'
import { FOCUS, withFocus, type FocusPlan } from '../domain/focus'
import type { Program, ProgramDay } from '../domain/types'
import { combine, targetsOf } from '../domain/targets'
import { effectiveRange, isDone, nextDay, startWorkout } from '../domain/workout'
import { go } from './device'
import { Body, names, Thumb } from './Body'
import { FocusSheet } from './FocusSheet'
import { HeroPage, Icon, Toggle } from './kit'

/** Gekozen focus voor de volgende training. Blijft staan als je even een ander scherm bekijkt. */
let planned: (FocusPlan & { dayId: string }) | null = null

function start(program: Program | null, day: ProgramDay | null) {
  // Er is altijd hooguit één open training, ook na dubbel tikken.
  if (!activeWorkout()) void saveWorkout(startWorkout(getData(), day, program?.id ?? null, Date.now()))
  void navigator.storage?.persist?.().catch(() => false)
  go('training')
}

export function Home() {
  const { data } = useStore()
  const { settings, programs, workouts, exercises } = data
  const active = activeWorkout(data)
  const [choosing, setChoosing] = useState(false)
  const [focusing, setFocusing] = useState(false)
  const [focus, setFocus] = useState(planned)
  const program = programs.find((p) => p.id === settings.activeProgramId && !p.archived)

  const byId = new Map(exercises.map((e) => [e.id, e]))
  const targetsFor = (ids: string[]) => combine(ids.flatMap((id) => { const e = byId.get(id); return e && !e.archived ? [targetsOf(e)] : [] }))

  if (active) {
    const done = active.entries.filter(isDone).length
    return (
      <HeroPage title={active.name} hero={
        <>
          <p>Je training loopt nog, {ago(active.date, dateKey(Date.now()))} begonnen. {done} van {plural(active.entries.length, 'oefening', 'oefeningen')} klaar.</p>
          <Body targets={targetsFor(active.entries.map((e) => e.exercise.exerciseId))} />
          <button type="button" className="primary" onClick={() => go('training')}>Verder met {active.name}</button>
        </>
      } />
    )
  }

  if (!program || choosing) {
    return (
      <HeroPage title="Hoe vaak wil je trainen?" back={choosing ? () => setChoosing(false) : undefined} hero={
        <>
          <Body targets={targetsFor(['chest-press', 'lat-pulldown', 'leg-press', 'seated-leg-curl'])} />
          <p>Kies een schema. Bij elke oefening zie je welke spieren je traint.</p>
        </>
      }>
        <Toggle label="Ik begin net met krachttraining" note={settings.beginner ? '8 tot 12 herhalingen per set' : '5 tot 9 herhalingen per set'}
          on={settings.beginner} onChange={(beginner) => void saveSettings({ beginner })} />
        <ul className="rows">
          {programs.filter((p) => !p.archived && p.days.length > 0).map((p) => (
            <li key={p.id}>
              <button type="button" className="row" onClick={() => { setChoosing(false); void saveSettings({ activeProgramId: p.id }) }}>
                <span><strong>{p.name}</strong><small>{p.note}</small></span><Icon name="verder" />
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="secondary" onClick={() => start(null, null)}>Losse training zonder schema</button>
      </HeroPage>
    )
  }

  const list = (d: ProgramDay) => d.items.flatMap((i) => { const e = byId.get(i.exerciseId); return e && !e.archived ? [{ item: i, e }] : [] })
  const next = nextDay(program.days, program.id, workouts)
  const due = backupDue(data, Date.now())
  const last = workouts.findLast((w) => w.finishedAt !== null)
  // De keuze hoort bij deze ene training en komt nooit in het schema terecht.
  const plan = next && focus?.dayId === next.id ? focus : null
  const chosen = next && plan ? withFocus(next, plan.ids) : next
  const today = chosen && targetsFor(chosen.items.map((i) => i.exerciseId))
  return (
    <HeroPage title={next ? next.name : program.name} hero={next && chosen && today ? (
      <>
        <p>{last ? `Je volgende training. Laatst getraind: ${ago(last.date, dateKey(Date.now()))}.` : 'Je eerste training van dit schema.'}</p>
        <Body targets={today} />
        <p className="hero-names">{names(today.main)}</p>
        <button type="button" className="primary" onClick={() => { planned = null; start(program, chosen) }}>Start {next.name}</button>
        <button type="button" className="secondary" onClick={() => setFocusing(true)}>{plan ? `Focus: ${FOCUS[plan.focus][0].toLowerCase()}` : 'Extra focus kiezen'}</button>
      </>
    ) : (
      <>
        <p>Dit schema heeft nog geen trainingen.</p>
        <button type="button" className="primary" onClick={() => go(`schemas/${program.id}`)}>Schema invullen</button>
      </>
    )}>
      {due !== null && (
        <section>
          <p>{settings.lastBackupAt ? `Je laatste back-up is ${due} dagen oud.` : 'Je hebt nog geen back-up van je trainingen.'}</p>
          <button type="button" className="secondary" onClick={() => go('meer')}>Naar back-up</button>
        </section>
      )}
      {chosen && (
        <section>
          <h2>Deze oefeningen</h2>
          <ol className="rows">
            {list(chosen).map(({ item, e }) => (
              <li key={item.id}>
                <button type="button" className="row" onClick={() => go(`oefening/${e.id}`)}>
                  <Thumb exercise={e} />
                  <span><strong>{e.name}</strong><small>{plural(item.sets, 'set', 'sets')} van {range(effectiveRange(item.range, e, settings))}{item.id.startsWith('focus-') && plan && `, extra voor ${FOCUS[plan.focus][0].toLowerCase()}`}</small></span><Icon name="verder" />
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}
      <section>
        <h2>Liever een andere training?</h2>
        <ul className="rows">
          {program.days.filter((d) => d !== next).map((d) => (
            <li key={d.id}>
              <button type="button" className="row" onClick={() => start(program, d)}>
                <span><strong>{d.name}</strong><small>{names(targetsFor(d.items.map((i) => i.exerciseId)).main)}</small></span><Icon name="verder" />
              </button>
            </li>
          ))}
          <li><button type="button" className="row" onClick={() => start(null, null)}><span><strong>Losse training</strong><small>Kies zelf je oefeningen</small></span><Icon name="verder" /></button></li>
        </ul>
        <button type="button" className="secondary" onClick={() => setChoosing(true)}>Ander schema kiezen</button>
      </section>
      {focusing && next && (
        <FocusSheet name={next.name} days={program.days} used={next.items.map((i) => i.exerciseId)} plan={plan} action="Focus toevoegen" onClose={() => setFocusing(false)}
          onSave={(p) => { planned = p && { ...p, dayId: next.id }; setFocus(planned) }} />
      )}
    </HeroPage>
  )
}
