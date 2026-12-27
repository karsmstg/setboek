import { useState } from 'react'
import { activeWorkout, getData, saveSettings, saveWorkout, useStore } from '../data/store'
import { backupDue } from '../domain/backup'
import { ago, dateKey, plural } from '../domain/format'
import type { Program, ProgramDay } from '../domain/types'
import { isDone, nextDay, startWorkout } from '../domain/workout'
import { go } from './device'
import { Icon, Page, Toggle } from './kit'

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
  const program = programs.find((p) => p.id === settings.activeProgramId && !p.archived)

  if (active) {
    const done = active.entries.filter(isDone).length
    return (
      <Page title="Je training loopt nog">
        <p className="lead">{active.name}, {ago(active.date, dateKey(Date.now()))} begonnen. {done} van {plural(active.entries.length, 'oefening', 'oefeningen')} klaar.</p>
        <button type="button" className="primary" onClick={() => go('training')}>Verder met {active.name}</button>
      </Page>
    )
  }

  if (!program || choosing) {
    return (
      <Page title="Hoe vaak wil je trainen?" back={choosing ? () => setChoosing(false) : undefined}>
        <p>Kies een schema. Je kunt later alles aanpassen.</p>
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
      </Page>
    )
  }

  const names = new Map(exercises.filter((e) => !e.archived).map((e) => [e.id, e.name]))
  const list = (d: ProgramDay) => d.items.map((i) => names.get(i.exerciseId)).filter(Boolean)
  const next = nextDay(program.days, program.id, workouts)
  const due = backupDue(data, Date.now())
  const last = workouts.findLast((w) => w.finishedAt !== null)
  return (
    <Page title={next ? next.name : program.name}>
      {!next && (
        <section>
          <p>Dit schema heeft nog geen trainingen.</p>
          <button type="button" className="primary" onClick={() => go(`schemas/${program.id}`)}>Schema invullen</button>
        </section>
      )}
      {next && (
        <section>
          <p className="muted">{last ? `Volgende training. Laatst getraind: ${ago(last.date, dateKey(Date.now()))}.` : 'Je eerste training van dit schema.'}</p>
          <ol className="plain">{list(next).map((n, i) => <li key={i}>{n}</li>)}</ol>
          <button type="button" className="primary" onClick={() => start(program, next)}>Start {next.name}</button>
        </section>
      )}
      <section>
        <h2>Andere training</h2>
        <ul className="rows">
          {program.days.filter((d) => d !== next).map((d) => (
            <li key={d.id}>
              <button type="button" className="row" onClick={() => start(program, d)}>
                <span><strong>{d.name}</strong><small>{list(d).join(', ')}</small></span><Icon name="verder" />
              </button>
            </li>
          ))}
          <li><button type="button" className="row" onClick={() => start(null, null)}><span><strong>Losse training</strong><small>Kies zelf je oefeningen</small></span><Icon name="verder" /></button></li>
        </ul>
        <button type="button" className="secondary" onClick={() => setChoosing(true)}>Ander schema kiezen</button>
      </section>
      {due !== null && (
        <section>
          <p className="muted">{settings.lastBackupAt ? `Je laatste back-up is ${due} dagen oud.` : 'Je hebt nog geen back-up van je trainingen.'}</p>
          <button type="button" className="secondary" onClick={() => go('meer')}>Naar back-up</button>
        </section>
      )}
    </Page>
  )
}
