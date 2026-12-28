import { useEffect, useMemo, useRef, useState } from 'react'
import { getData, saveExercise, updateActive, useStore } from '../data/store'
import { clock, dateKey, dateDay, load, num, plural, range, sameKg, setText, setsText } from '../domain/format'
import { FocusSheet } from './FocusSheet'
import { TipList } from './TipList'
import { addFocus, FOCUS_SETS, type FocusPlan } from '../domain/focus'
import { targetsOf } from '../domain/targets'
import { adjust, remaining } from '../domain/timer'
import type { Draft, Entry, Kind, RestTimer, Rir, Workout } from '../domain/types'
import {
  canSave, completeSet, effectiveRange, isDone, lastSession, looksOdd, makeEntry, MAX_KG, MAX_REPS, nextDraft, nextOpen,
  patchEntry, postpone, removeSet, replaceEntry, restoreSet, sessionsFor, updateSet, workSets,
} from '../domain/workout'
import { advise, lighterNow, topKg, warmupPlan } from '../domain/advice'
import { DEFAULT_REST } from '../domain/catalog'
import { canKeepAwake, go, signal, unlockSound, useNow, useWakeLock } from './device'
import { ExercisePicker } from './ExercisePicker'
import { AdviceNote } from './AdviceNote'
import { Body, TargetText, Thumb } from './Body'
import { Bar, Choice, Confirm, Icon, Sheet, Stepper, Toggle } from './kit'
import { kgLabel, SetEditor } from './SetEditor'
import { finish, finishQuestion } from './finish'
import { offerUndo } from './undo'

const RIRS = [[0, '0'], [1, '1'], [2, '2'], [3, '3+']] as const
/** Een tweede tik zo kort na de eerste is een dubbele tik, geen nieuwe set. */
const DOUBLE_TAP_MS = 700

export function Train({ workout }: { workout: Workout }) {
  useWakeLock()
  const { data } = useStore()
  const [sheet, setSheet] = useState<'lijst' | 'toevoegen' | 'focus' | 'afronden' | null>(null)
  const entry = workout.entries.find((e) => e.id === workout.currentEntryId) ?? workout.entries[0]

  const open = workout.entries.filter((e) => !isDone(e)).length
  const addExercise = (exerciseId: string) => {
    const d = getData()
    const exercise = d.exercises.find((e) => e.id === exerciseId)
    if (!exercise) return
    const e = makeEntry(exercise, 2, effectiveRange(null, exercise, d.settings))
    void updateActive((w) => ({ ...w, entries: [...w.entries, e], currentEntryId: e.id }))
    setSheet(null)
  }
  const addExtra = (plan: FocusPlan | null) => {
    const d = getData()
    const extra = (plan?.ids ?? []).flatMap((id) => d.exercises.find((e) => e.id === id) ?? []).map((e) => makeEntry(e, FOCUS_SETS, effectiveRange(null, e, d.settings)))
    void updateActive((w) => addFocus(w, extra, plan?.late ?? false))
  }
  const used = workout.entries.map((e) => e.exercise.exerciseId)
  const days = data.programs.find((p) => p.id === workout.programId)?.days ?? []

  return (
    <main className="train">
      <header className="train-head">
        <button type="button" className="icon-button" aria-label="Terug naar het begin" onClick={() => go('')}><Icon name="terug" /></button>
        <button type="button" className="overview" onClick={() => setSheet('lijst')}>
          <span>{entry ? `Oefening ${workout.entries.indexOf(entry) + 1} van ${workout.entries.length}` : workout.name}<Icon name="omlaag" /></span>
          <Bar plates={workout.entries.map((e) => ({ id: e.id, big: e.exercise.size === 'groot', state: e === entry ? 'nu' : isDone(e) ? 'klaar' : 'open' }))} />
        </button>
      </header>

      {entry
        ? <Current key={entry.id} workout={workout} entry={entry} onFinish={() => (open > 0 ? setSheet('afronden') : finish())} onAdd={() => setSheet('toevoegen')} />
        : (
          <section className="empty">
            <h1>Kies je eerste oefening</h1>
            <p>Deze training is nog leeg.</p>
            <button type="button" className="primary" onClick={() => setSheet('toevoegen')}>Oefening kiezen</button>
          </section>
        )}

      {sheet === 'lijst' && (
        <Sheet title={workout.name} onClose={() => setSheet(null)}>
          <ul className="rows">
            {workout.entries.map((e) => (
              <li key={e.id}>
                <button type="button" className="row" aria-current={e === entry ? 'step' : undefined}
                  onClick={() => { void updateActive((w) => ({ ...w, currentEntryId: e.id })); setSheet(null) }}>
                  <Thumb exercise={data.exercises.find((x) => x.id === e.exercise.exerciseId) ?? { id: e.exercise.exerciseId, muscle: e.exercise.muscle }} />
                  <span>
                    <strong>{e.exercise.name}</strong>
                    <small>{e.skipped ? (workSets(e).length > 0 ? `Gestopt na ${plural(workSets(e).length, 'set', 'sets')}` : 'Overgeslagen') : `${workSets(e).length} van ${plural(e.targetSets, 'set', 'sets')} klaar`}</small>
                  </span>
                  {isDone(e) && !e.skipped && <Icon name="klaar" />}
                </button>
              </li>
            ))}
          </ul>
          <button type="button" className="secondary" onClick={() => setSheet('focus')}>Extra focus kiezen</button>
          <button type="button" className="secondary" onClick={() => setSheet('toevoegen')}>Oefening toevoegen</button>
          <button type="button" className="secondary" onClick={() => { if (open === 0 && entry) { setSheet(null); finish() } else setSheet('afronden') }}>Training afronden</button>
        </Sheet>
      )}
      {sheet === 'focus' && <FocusSheet name={workout.name} days={days} used={used} action="Focus toevoegen" onSave={addExtra} onClose={() => setSheet(null)} />}
      {sheet === 'toevoegen' && <ExercisePicker title="Oefening toevoegen" used={used} onPick={addExercise} onClose={() => setSheet(null)} />}
      {sheet === 'afronden' && (
        <Confirm {...finishQuestion(workout)} onYes={finish} onClose={() => setSheet(null)} />
      )}
    </main>
  )
}

function Current({ workout, entry, onFinish, onAdd }: { workout: Workout; entry: Entry; onFinish: () => void; onAdd: () => void }) {
  const { data } = useStore()
  const { exercise } = entry
  const [sheet, setSheet] = useState<'opties' | 'vervangen' | 'timer' | 'spieren' | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [extra, setExtra] = useState(false)
  const [spoken, setSpoken] = useState('')
  /** De waarde die je al een keer bevestigde, zodat een echte uitschieter gewoon kan. */
  const [asked, setAsked] = useState('')
  const lastTap = useRef(-Infinity)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus({ preventScroll: true }); scrollTo(0, 0) }, [])

  const sessions = useMemo(() => sessionsFor(data.workouts, exercise.exerciseId, exercise.kind), [data.workouts, exercise.exerciseId, exercise.kind])
  const previous = lastSession(sessions)
  const own = data.exercises.find((e) => e.id === exercise.exerciseId)
  const shown = own ?? { id: exercise.exerciseId, muscle: exercise.muscle }
  const step = own?.step ?? exercise.step
  const warmups = entry.sets.filter((s) => s.warmup).length
  const fresh = useMemo(() => {
    const d = nextDraft(entry, previous)
    // Na de eerste opwarmset staat de tweede klaar, daarna de werksets.
    const w = warmups > 0 && warmups === entry.sets.length ? warmupPlan(d.kg, step, exercise.kind)[warmups] : undefined
    return w ? { ...d, warmup: true, kg: w.kg, reps: w.reps.max } : d
  }, [entry.sets, entry.planKg, previous, step])
  const draft = entry.draft ?? fresh
  const done = workSets(entry).length
  const finished = isDone(entry) && !extra
  const today = dateKey(Date.now())
  // Is de oefening klaar, dan gaat het advies al over de volgende keer.
  const upTo = finished && done > 0
    ? [...sessions, { workoutId: workout.id, date: workout.date, startedAt: workout.startedAt, sets: workSets(entry), targetSets: entry.targetSets, pain: entry.pain, note: '' }]
    : sessions
  const lighter = !finished && !entry.pain ? lighterNow(workSets(entry), entry.range, step, exercise.kind) : null
  const advice = lighter ?? advise({ sessions: upTo, range: entry.range, step, kind: exercise.kind, today, painNow: entry.pain })
  const usual = done > 0 ? topKg(workSets(entry), exercise.kind) : previous ? topKg(previous.sets, exercise.kind) : null
  const odd = looksOdd(draft, exercise.kind, exercise.kind === 'gewicht' ? usual : null) && asked !== `${draft.kg}x${draft.reps}`
  const kgField = useRef<HTMLDivElement>(null)
  const next = nextOpen(workout, entry.id)
  const restSec = own?.restSec ?? DEFAULT_REST[exercise.size]

  const change = (c: Partial<Draft>) => void updateActive((w) => patchEntry(w, entry.id, { draft: { ...draft, ...c } }))
  const toggleWarmup = (warmup: boolean) => {
    if (!warmup) {
      void updateActive((w) => patchEntry(w, entry.id, { draft: { ...nextDraft(entry, previous), id: draft.id } }))
      return
    }
    const planKg = draft.kg > 0 ? draft.kg : null
    const plan = warmupPlan(draft.kg, step, exercise.kind)[warmups]
    void updateActive((w) => patchEntry(w, entry.id, {
      planKg, draft: { ...draft, warmup, rir: null, poorForm: false, ...(plan ? { kg: plan.kg, reps: plan.reps.max } : {}) },
    }))
  }
  const save = () => {
    const now = performance.now()
    if (now - lastTap.current < DOUBLE_TAP_MS) return
    if (!canSave(draft, exercise.kind)) {
      kgField.current?.querySelector('input')?.focus()
      return
    }
    if (odd) {
      lastTap.current = now
      setAsked(`${draft.kg}x${draft.reps}`)
      setSpoken(`${setText(draft, exercise.kind)} is veel meer dan normaal. Klopt dat?`)
      return
    }
    lastTap.current = now
    unlockSound()
    void updateActive((w) => completeSet(w, entry.id, draft, restSec, Date.now()))
    setExtra(false)
    setSpoken(`${draft.warmup ? 'Opwarmset' : `Set ${done + 1}`} bewaard: ${setText(draft, exercise.kind)}.`)
  }
  const skip = () => {
    setSheet(null)
    void updateActive((w) => {
      const skipped = patchEntry(w, entry.id, { skipped: true, draft: null })
      return { ...skipped, currentEntryId: nextOpen(skipped, entry.id)?.id ?? entry.id }
    })
  }
  const nextExercise = () => {
    if (performance.now() - lastTap.current < DOUBLE_TAP_MS) return
    if (next) void updateActive((w) => ({ ...w, currentEntryId: next.id }))
    else onFinish()
  }
  const pain = <Toggle label="Pijn" on={entry.pain} onChange={(pain) => void updateActive((w) => patchEntry(w, entry.id, { pain }))} />
  const edited = entry.sets.find((s) => s.id === editing)

  return (
    <>
      <div className={done > 0 && !finished ? 'train-body busy' : 'train-body'}>
        <div className="train-top">
        <div className="train-title">
          <button type="button" className="thumb-button" aria-label={`Spieren en uitvoering van ${exercise.name}`} onClick={() => setSheet('spieren')}><Thumb exercise={shown} /></button>
          <h1 ref={heading} tabIndex={-1}>{exercise.name}</h1>
          <button type="button" className="icon-button" aria-label="Opties voor deze oefening" onClick={() => setSheet('opties')}><Icon name="meer" /></button>
        </div>
        <p className="previous">
          {previous
            ? <span>Vorige keer ({dateDay(previous.date)}) <strong>{setsText(previous.sets, exercise.kind)}</strong></span>
            : <span>Je doet deze oefening voor het eerst.</span>}
          {previous?.note && <span>Notitie: {previous.note}</span>}
        </p>

        {entry.pain || !draft.warmup || finished
          ? (
            <AdviceNote advice={advice} short={done > 0 && !finished && !lighter} later={finished && done > 0} action={advice.kg !== null && !finished && (done === 0 || lighter !== null) && !sameKg(advice.kg, draft.kg)
              ? { label: `Gebruik ${num(advice.kg)} kg`, run: () => change({ kg: advice.kg!, reps: entry.range.min }) } : undefined} />
          )
          : <WarmupNote kg={entry.planKg ?? 0} step={step} kind={exercise.kind} index={warmups} />}
        {advice.type === 'pijn' && !finished && (
          <div className="pair even">
            <button type="button" className="secondary" onClick={() => setSheet('vervangen')}>Andere oefening</button>
            <button type="button" className="secondary" onClick={skip}>Overslaan</button>
          </div>
        )}
        </div>
        <div className="train-work">

        {entry.sets.length > 0 && (
          <ul className="sets" aria-label="Sets van vandaag">
            {entry.sets.map((s) => (
              <li key={s.id}>
                <button type="button" onClick={() => setEditing(s.id)} aria-label={`${s.warmup ? 'Opwarmset' : 'Set'} ${setText(s, exercise.kind)}, wijzigen`}>
                  <Icon name="klaar" />{setText(s, exercise.kind)}{s.warmup && <small>warm</small>}{s.poorForm && <small>minder goed</small>}
                </button>
              </li>
            ))}
          </ul>
        )}

        {!finished && (
          <section className="current" aria-label="Huidige set">
            <div className="current-head">
              <h2>{draft.warmup ? 'Opwarmset' : `Set ${done + 1}${done < entry.targetSets ? ` van ${entry.targetSets}` : ''}`}</h2>
              {(done === 0 || draft.warmup) && (
                <button type="button" className="text-button" onClick={() => toggleWarmup(!draft.warmup)}>
                  {draft.warmup ? 'Naar werkset' : warmups > 0 ? 'Nog een opwarmset' : 'Eerst opwarmen'}
                </button>
              )}
            </div>
            {exercise.kind !== 'lichaam' && (
              <div ref={kgField}><Stepper big label={kgLabel(exercise)} unit="kg" decimals value={draft.kg} step={step} max={MAX_KG} onChange={(kg) => change({ kg })} /></div>
            )}
            <Stepper big label="Herhalingen" value={draft.reps} step={1} min={1} max={MAX_REPS} onChange={(reps) => change({ reps })} />
            {!draft.warmup && (
              <>
                <Choice label="Hoeveel had je er nog gekund?" hint="Mag je overslaan" options={RIRS} value={draft.rir} clearable onChange={(rir) => change({ rir: rir as Rir })} />
                <div className="pair">
                  <Toggle label="Uitvoering minder goed" on={draft.poorForm} onChange={(poorForm) => change({ poorForm })} />
                  {pain}
                </div>
              </>
            )}
            {draft.warmup && pain}
          </section>
        )}
        {finished && (
          <section className="current finished">
            <h2>{!entry.skipped ? 'Deze oefening is klaar' : done > 0 ? `Gestopt na ${plural(done, 'set', 'sets')}` : 'Overgeslagen'}</h2>
            <button type="button" className="secondary" onClick={() => { setExtra(true); if (entry.skipped) void updateActive((w) => patchEntry(w, entry.id, { skipped: false })) }}>
              {entry.skipped ? 'Toch doen' : 'Nog een set'}
            </button>
            {pain}
          </section>
        )}
        <p className="sr" role="status">{spoken}</p>
        </div>
      </div>

      <footer className="train-foot">
        {workout.timer && <Timer timer={workout.timer} sound={data.settings.sound} onOpen={() => setSheet('timer')} />}
        {finished
          ? !next && workout.dayId === null
            // Een losse training heeft geen eind: doorgaan is dan de gewone volgende stap.
            ? (
              <>
                <button type="button" className="primary" onClick={onAdd}>Volgende oefening kiezen</button>
                <button type="button" className="secondary" onClick={nextExercise}>Training afronden</button>
              </>
            )
            : <button type="button" className="primary" onClick={nextExercise}>{next ? `Verder: ${next.exercise.name}` : 'Training afronden'}</button>
          : (
            <button type="button" className="primary" onClick={save}>
              {!canSave(draft, exercise.kind) ? 'Vul eerst je kilo’s in'
                : asked === `${draft.kg}x${draft.reps}` && looksOdd(draft, exercise.kind, exercise.kind === 'gewicht' ? usual : null) ? `Ja, ${setText(draft, exercise.kind)} klopt`
                  : draft.warmup ? 'Opwarmset klaar' : `Set ${done + 1} klaar`}
            </button>
          )}
      </footer>

      {sheet === 'opties' && (
        <Sheet title={exercise.name} onClose={() => setSheet(null)}>
          <label className="field">Notitie
            <textarea rows={3} maxLength={500} value={entry.note} placeholder="Bijvoorbeeld: stoel op stand 4"
              onChange={(e) => { const note = e.target.value; void updateActive((w) => patchEntry(w, entry.id, { note })) }} />
          </label>
          <button type="button" className="secondary" onClick={() => setSheet('spieren')}>Spieren en uitvoering</button>
          <button type="button" className="secondary" onClick={() => setSheet('timer')}>Rusttijd aanpassen</button>
          <button type="button" className="secondary" onClick={() => setSheet('vervangen')}>Oefening vervangen</button>
          {!finished && next && <button type="button" className="secondary" onClick={() => { setSheet(null); void updateActive((w) => postpone(w, entry.id)) }}>Apparaat bezet, later doen</button>}
          {!entry.skipped && <button type="button" className="secondary" onClick={skip}>Oefening overslaan</button>}
        </Sheet>
      )}
      {sheet === 'spieren' && (
        <Sheet title={exercise.name} onClose={() => setSheet(null)}>
          <div className="field-panel"><Body targets={targetsOf(shown)} /><TargetText targets={targetsOf(shown)} /></div>
          <TipList id={exercise.exerciseId} name={exercise.name} />
        </Sheet>
      )}
      {sheet === 'vervangen' && (
        <ExercisePicker title="Vervangen door" muscle={exercise.muscle} exclude={exercise.exerciseId} used={workout.entries.map((e) => e.exercise.exerciseId)} onClose={() => setSheet(null)}
          onPick={(id) => {
            const other = getData().exercises.find((e) => e.id === id)
            if (other) void updateActive((w) => replaceEntry(w, entry.id, makeEntry(other, Math.max(1, entry.targetSets - done), effectiveRange(null, other, data.settings))))
            setSheet(null)
          }} />
      )}
      {sheet === 'timer' && (
        <Sheet title="Rust" onClose={() => setSheet(null)}>
          <Stepper label={`Rusttijd voor ${exercise.name}`} unit="sec" value={restSec} step={15} max={900}
            onChange={(sec) => { if (own) void saveExercise({ ...own, restSec: sec }) }} />
          <p className="muted">Geldt vanaf de volgende set. Nu loopt: {workout.timer ? clock(remaining(workout.timer, Date.now())) : 'geen timer'}.</p>
          <p>De timer blijft kloppen als je een andere app opent. Je hoort alleen een signaal als Setboek open op je scherm staat: op een vergrendelde telefoon kan een webapp je niet betrouwbaar waarschuwen.</p>
          <p>{canKeepAwake ? 'Daarom vraagt Setboek je telefoon om het scherm tijdens de training aan te houden.' : 'Deze browser kan het scherm niet aanhouden. Zet de schermtime-out van je telefoon zelf langer.'}</p>
        </Sheet>
      )}
      {edited && (
        <SetEditor set={edited} exercise={exercise} onClose={() => setEditing(null)}
          onSave={(c) => { void updateActive((w) => updateSet(w, entry.id, edited.id, c)); setEditing(null) }}
          onDelete={() => {
            const at = entry.sets.indexOf(edited)
            void updateActive((w) => removeSet(w, entry.id, edited.id))
            setEditing(null)
            offerUndo('Set verwijderd', () => void updateActive((w) => restoreSet(w, entry.id, edited, at)))
          }} />
      )}
    </>
  )
}

function WarmupNote({ kg, step, kind, index }: { kg: number; step: number; kind: Kind; index: number }) {
  const plan = warmupPlan(kg, step, kind)
  const now = plan[index]
  return (
    <p className="advice">
      {now
        ? <><strong>Warm op met {load(now.kg, kind)}, {range(now.reps)} herhalingen</strong><span>Dat is {now.percent} van {load(kg, kind)}.</span></>
        : plan.length > 0
          ? <><strong>Je bent opgewarmd</strong><span>Tik op Naar werkset.</span></>
          : <><strong>Geen opwarmvoorstel</strong><span>{kind === 'gewicht' ? (kg > 0 ? 'Bij dit lichte gewicht is er geen passende stap.' : 'Vul hieronder een licht gewicht in. Voor een voorstel kies je Naar werkset en vul je eerst je werkgewicht in.') : 'Doe een paar makkelijke herhalingen vooraf.'}</span></>}
    </p>
  )
}

function Timer({ timer, sound, onOpen }: { timer: RestTimer; sound: boolean; onOpen: () => void }) {
  const now = useNow(250)
  const left = remaining(timer, now)
  const signalled = useRef(left === 0 ? timer.endAt : 0)
  useEffect(() => {
    if (left > 0 || signalled.current === timer.endAt) return
    signalled.current = timer.endAt
    // Niet alsnog piepen als de rust allang voorbij is.
    if (Date.now() - timer.endAt < 3000) signal(sound)
  }, [left, timer.endAt, sound])
  const shift = (sec: number) => void updateActive((w) => (w.timer ? { ...w, timer: adjust(w.timer, sec, Date.now()) } : w))
  const over = Math.floor((now - timer.endAt) / 1000)
  return (
    <div className={left === 0 ? 'timer over' : 'timer'}>
      <progress max={timer.seconds || 1} value={left} aria-hidden="true" />
      {left > 0 && <button type="button" onClick={() => shift(-15)} aria-label="15 seconden minder rust">−15</button>}
      <button type="button" className="timer-time" onClick={onOpen} aria-label={left > 0 ? `Rust, nog ${clock(left)}` : 'Rust voorbij'}>
        {left > 0 ? <strong>{clock(left)}</strong> : <span>Rust voorbij{over < 3600 && over > 0 ? `, ${clock(over)} geleden` : ''}</span>}
      </button>
      {left > 0 && <button type="button" onClick={() => shift(15)} aria-label="15 seconden meer rust">+15</button>}
      <button type="button" onClick={() => void updateActive((w) => ({ ...w, timer: null }))}>Stop</button>
      <span className="sr" role="status">{left === 0 ? 'Rust voorbij' : ''}</span>
    </div>
  )
}
