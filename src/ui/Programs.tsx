import { useState } from 'react'
import { getData, saveExercise, savePrograms, saveSettings, useStore } from '../data/store'
import { DEFAULT_REST } from '../domain/catalog'
import { matchesExercise } from '../domain/search'
import { clock, plural, range } from '../domain/format'
import { MUSCLES, type Exercise, type Kind, type Muscle, type Program, type ProgramDay, type Range, type Size } from '../domain/types'
import { defaultRange, effectiveRange, newId } from '../domain/workout'
import { REGION_IDS, REGIONS, targetsOf } from '../domain/targets'
import { Body, TargetText, Thumb } from './Body'
import { go } from './device'
import { ExercisePicker } from './ExercisePicker'
import { offerUndo } from './undo'
import { Choice, Confirm, Empty, Icon, Page, Sheet, Stepper, Toggle } from './kit'

export function swap<T>(list: T[], i: number, by: -1 | 1): T[] {
  const j = i + by
  if (j < 0 || j >= list.length) return list
  const out = [...list]
  ;[out[i], out[j]] = [out[j]!, out[i]!]
  return out
}

const Tabs = ({ value }: { value: 'schemas' | 'oefeningen' }) => (
  <Choice label="Onderdeel" hideLabel options={[['schemas', 'Schema’s'], ['oefeningen', 'Oefeningen']]} value={value} onChange={(v) => v && go(v, true)} />
)

/** Bewaart zodra er tekst staat; een leeg veld verandert niets. */
function NameField({ label, value, onSave, max = 80, optional = false }: { label: string; value: string; onSave: (v: string) => void; max?: number; optional?: boolean }) {
  const [text, setText] = useState(value)
  return (
    <label className="field">{label}
      <input type="text" value={text} maxLength={max} onBlur={() => { if (!optional && !text.trim()) setText(value) }}
        onChange={(e) => { setText(e.target.value); if (optional || e.target.value.trim()) onSave(e.target.value.trim()) }} />
    </label>
  )
}

const Order = ({ index, length, onMove }: { index: number; length: number; onMove: (by: -1 | 1) => void }) => (
  <div className="pair even">
    <button type="button" className="secondary" disabled={index === 0} onClick={() => onMove(-1)}>Omhoog</button>
    <button type="button" className="secondary" disabled={index === length - 1} onClick={() => onMove(1)}>Omlaag</button>
  </div>
)

export function Programs() {
  const { data } = useStore()
  const active = data.programs.filter((p) => !p.archived)
  const archived = data.programs.filter((p) => p.archived)
  const create = () => {
    const id = newId()
    const order = Math.max(0, ...data.programs.map((p) => p.order)) + 1
    void savePrograms({ id, name: 'Mijn schema', note: '', archived: false, order, days: [{ id: newId(), name: 'Dag 1', items: [] }] })
    go(`schemas/${id}`)
  }
  const move = (i: number, by: -1 | 1) => {
    const [a, b] = [active[i], active[i + by]]
    if (a && b) void savePrograms({ ...a, order: b.order }, { ...b, order: a.order })
  }
  return (
    <Page title="Schema’s">
      <Tabs value="schemas" />
      {active.length === 0
        ? <Empty title="Geen schema’s" text="Maak een schema of haal er een terug uit het archief." action="Schema maken" onAction={create} />
        : (
          <section>
            <ul className="rows">
              {active.map((p, i) => (
                <li key={p.id} className="with-order">
                  <button type="button" className="row" onClick={() => go(`schemas/${p.id}`)}>
                    <span><strong>{p.name}</strong><small>{p.id === data.settings.activeProgramId ? 'Dit gebruik je nu' : plural(p.days.length, 'training', 'trainingen')}</small></span>
                  </button>
                  <button type="button" className="icon-button" aria-label={`${p.name} omhoog`} disabled={i === 0} onClick={() => move(i, -1)}><Icon name="op" /></button>
                  <button type="button" className="icon-button" aria-label={`${p.name} omlaag`} disabled={i === active.length - 1} onClick={() => move(i, 1)}><Icon name="neer" /></button>
                </li>
              ))}
            </ul>
            <button type="button" className="secondary" onClick={create}>Nieuw schema</button>
          </section>
        )}
      {archived.length > 0 && (
        <details>
          <summary>Archief ({archived.length})</summary>
          <ul className="rows">
            {archived.map((p) => <li key={p.id} className="row"><strong>{p.name}</strong><button type="button" className="text-button" onClick={() => void savePrograms({ ...p, archived: false })}>Terugzetten</button></li>)}
          </ul>
        </details>
      )}
    </Page>
  )
}

export function ProgramEditor({ id }: { id: string }) {
  const { data } = useStore()
  const [day, setDay] = useState<string | null>(null)
  const [item, setItem] = useState<{ dayId: string; itemId: string } | null>(null)
  const [adding, setAdding] = useState<string | null>(null)
  const [replacing, setReplacing] = useState(false)
  const [removing, setRemoving] = useState<ProgramDay | null>(null)
  const back = () => go('schemas')
  const p = data.programs.find((x) => x.id === id)
  if (!p) return <Page title="Dit schema is er niet" back={back}><button type="button" className="primary" onClick={back}>Naar schema’s</button></Page>

  const update = (fn: (p: Program) => Partial<Program>) => {
    const latest = getData().programs.find((x) => x.id === id)!
    void savePrograms({ ...latest, ...fn(latest) })
  }
  const updateDay = (dayId: string, fn: (d: ProgramDay) => Partial<ProgramDay>) =>
    update((x) => ({ days: x.days.map((d) => (d.id === dayId ? { ...d, ...fn(d) } : d)) }))
  const byId = new Map(data.exercises.map((e) => [e.id, e]))
  const openDay = p.days.find((d) => d.id === day)
  const itemDay = p.days.find((d) => d.id === item?.dayId)
  const openItem = itemDay?.items.find((i) => i.id === item?.itemId)
  const itemExercise = openItem && byId.get(openItem.exerciseId)
  const isActive = data.settings.activeProgramId === p.id
  return (
    <Page title="Schema wijzigen" back={back}>
      <NameField label="Naam" value={p.name} onSave={(name) => update(() => ({ name }))} />
      <NameField label="Toelichting" value={p.note} max={500} optional onSave={(note) => update(() => ({ note }))} />
      {!isActive && <button type="button" className="primary" disabled={p.days.length === 0} onClick={() => { void saveSettings({ activeProgramId: p.id }); go('') }}>Dit schema gebruiken</button>}
      <p className="muted">Zet een spier die achterblijft vooraan. Houd dezelfde oefeningen lang aan, dan kun je vergelijken.</p>
      {p.days.map((d) => (
        <section key={d.id}>
          <div className="section-head"><h2>{d.name}</h2><button type="button" className="icon-button" aria-label={`Opties voor ${d.name}`} onClick={() => setDay(d.id)}><Icon name="meer" /></button></div>
          {d.items.length > 0 && (
            <ol className="rows">
              {d.items.map((i) => {
                const e = byId.get(i.exerciseId)
                return (
                  <li key={i.id}>
                    <button type="button" className="row" onClick={() => setItem({ dayId: d.id, itemId: i.id })}>
                      {e && <Thumb exercise={e} />}<span><strong>{e?.name}</strong><small>{e?.archived ? 'Gearchiveerd, wordt overgeslagen' : e && `${plural(i.sets, 'set', 'sets')} van ${range(effectiveRange(i.range, e, data.settings))} herhalingen`}</small></span><Icon name="meer" />
                    </button>
                  </li>
                )
              })}
            </ol>
          )}
          <button type="button" className="secondary" onClick={() => setAdding(d.id)}>Oefening toevoegen</button>
        </section>
      ))}
      <button type="button" className="secondary" onClick={() => update((x) => ({ days: [...x.days, { id: newId(), name: `Dag ${x.days.length + 1}`, items: [] }] }))}>Trainingsdag toevoegen</button>
      <button type="button" className="secondary" onClick={() => {
        update(() => ({ archived: true }))
        if (isActive) void saveSettings({ activeProgramId: null })
        back()
        offerUndo(`${p.name} staat in het archief`, () => { update(() => ({ archived: false })); if (isActive) void saveSettings({ activeProgramId: p.id }) })
      }}>Schema archiveren</button>
      <p className="muted">Wijzigingen gelden vanaf je volgende training. Oude trainingen veranderen niet.</p>

      {adding && (
        <ExercisePicker title="Oefening toevoegen" onClose={() => setAdding(null)}
          onPick={(exerciseId) => { updateDay(adding, (d) => ({ items: [...d.items, { id: newId(), exerciseId, sets: 2, range: null }] })); setAdding(null) }} />
      )}
      {openDay && (
        <Sheet title={openDay.name} onClose={() => setDay(null)}>
          <NameField label="Naam" value={openDay.name} onSave={(name) => updateDay(openDay.id, () => ({ name }))} />
          <Order index={p.days.indexOf(openDay)} length={p.days.length} onMove={(by) => update((x) => ({ days: swap(x.days, x.days.findIndex((d) => d.id === openDay.id), by) }))} />
          <button type="button" className="secondary danger-text" onClick={() => { setDay(null); setRemoving(openDay) }}>Trainingsdag verwijderen</button>
        </Sheet>
      )}
      {removing && (
        <Confirm title={`${removing.name} verwijderen?`} text="De dag verdwijnt uit dit schema. Trainingen die je al deed, blijven bewaard." action="Verwijderen" danger
          onClose={() => setRemoving(null)} onYes={() => update((x) => ({ days: x.days.filter((d) => d.id !== removing.id) }))} />
      )}
      {openItem && itemDay && itemExercise && replacing && (
        <ExercisePicker title="Vervangen door" muscle={itemExercise.muscle} exclude={itemExercise.id} used={itemDay.items.map((i) => i.exerciseId)} onClose={() => setReplacing(false)}
          onPick={(exerciseId) => {
            const swapTo = (to: string) => updateDay(itemDay.id, (d) => ({ items: d.items.map((i) => (i.id === openItem.id ? { ...i, exerciseId: to } : i)) }))
            swapTo(exerciseId)
            setReplacing(false)
            setItem(null)
            offerUndo(`${itemExercise.name} vervangen`, () => swapTo(itemExercise.id))
          }} />
      )}
      {openItem && itemDay && itemExercise && !replacing && (
        <Sheet title={itemExercise.name} onClose={() => setItem(null)}>
          <Stepper label="Werksets" value={openItem.sets} step={1} min={1} max={10} onChange={(sets) => updateDay(itemDay.id, (d) => ({ items: d.items.map((i) => (i.id === openItem.id ? { ...i, sets } : i)) }))} />
          <RangeFields value={openItem.range} fallback={effectiveRange(null, itemExercise, data.settings)} label="Eigen bereik in dit schema"
            onChange={(r) => updateDay(itemDay.id, (d) => ({ items: d.items.map((i) => (i.id === openItem.id ? { ...i, range: r } : i)) }))} />
          <Order index={itemDay.items.indexOf(openItem)} length={itemDay.items.length}
            onMove={(by) => updateDay(itemDay.id, (d) => ({ items: swap(d.items, d.items.findIndex((i) => i.id === openItem.id), by) }))} />
          <button type="button" className="secondary" onClick={() => setReplacing(true)}>Vervangen</button>
          <button type="button" className="secondary" onClick={() => go(`oefeningen/${itemExercise.id}`)}>Oefening zelf wijzigen</button>
          <button type="button" className="secondary danger-text" onClick={() => {
            const at = itemDay.items.indexOf(openItem)
            setItem(null)
            updateDay(itemDay.id, (d) => ({ items: d.items.filter((i) => i.id !== openItem.id) }))
            offerUndo(`${itemExercise.name} verwijderd`, () => updateDay(itemDay.id, (d) => ({ items: [...d.items.slice(0, at), openItem, ...d.items.slice(at)] })))
          }}>Uit dit schema halen</button>
        </Sheet>
      )}
    </Page>
  )
}

function RangeFields({ value, fallback, label, onChange }: { value: Range | null; fallback: Range; label: string; onChange: (r: Range | null) => void }) {
  return (
    <>
      <Toggle label={label} note={value ? undefined : `Nu: ${range(fallback)} herhalingen`} on={value !== null} onChange={(on) => onChange(on ? { ...fallback } : null)} />
      {value && (
        <>
          <Stepper label="Minstens" value={value.min} step={1} min={1} max={50} onChange={(min) => onChange({ min, max: Math.max(min, value.max) })} />
          <Stepper label="Hoogstens" value={value.max} step={1} min={1} max={50} onChange={(max) => onChange({ min: Math.min(value.min, max), max })} />
        </>
      )}
    </>
  )
}

export function Exercises() {
  const { data } = useStore()
  const [query, setQuery] = useState('')
  const archived = data.exercises.filter((e) => e.archived)
  const list = data.exercises.filter((e) => !e.archived && matchesExercise(e, query))
  return (
    <Page title="Oefeningen">
      <Tabs value="oefeningen" />
      <button type="button" className="secondary" onClick={() => go('oefeningen/nieuw')}>Nieuwe oefening</button>
      <label className="field">Zoeken<input type="search" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
      {list.length === 0 && <p>Geen oefening gevonden.</p>}
      {MUSCLES.map((m) => {
        const items = list.filter((e) => e.muscle === m)
        return items.length > 0 && (
          <section key={m}>
            <h2>{m}</h2>
            <ul className="rows">
              {items.map((e) => (
                <li key={e.id}><button type="button" className="row" onClick={() => go(`oefening/${e.id}`)}>
                  <Thumb exercise={e} /><span><strong>{e.name}</strong><small>Rust {clock(e.restSec)}{e.kind !== 'lichaam' ? `, stap ${String(e.step).replace('.', ',')} kg` : ''}</small></span><Icon name="verder" />
                </button></li>
              ))}
            </ul>
          </section>
        )
      })}
      {archived.length > 0 && (
        <details>
          <summary>Archief ({archived.length})</summary>
          <ul className="rows">
            {archived.map((e) => <li key={e.id} className="row"><strong>{e.name}</strong><button type="button" className="text-button" onClick={() => void saveExercise({ ...e, archived: false })}>Terugzetten</button></li>)}
          </ul>
        </details>
      )}
    </Page>
  )
}

const KIND_OPTIONS: [Kind, string, string][] = [
  ['gewicht', 'Gewicht', 'Je noteert het gewicht dat je tilt.'],
  ['lichaam', 'Lichaam', 'Alleen je lichaamsgewicht. Je noteert herhalingen.'],
  ['extra', 'Extra', 'Je lichaamsgewicht plus extra kilo’s.'],
  ['hulp', 'Hulp', 'Een apparaat helpt je. Minder hulp is vooruitgang.'],
]

export function ExerciseEditor({ id }: { id: string }) {
  const { data } = useStore()
  const existing = data.exercises.find((e) => e.id === id)
  const isNew = id === 'nieuw'
  const [e, setE] = useState<Exercise>(() => existing ?? {
    id: newId(), name: '', muscle: 'Borst', size: 'klein', kind: 'gewicht', range: null, restSec: DEFAULT_REST.klein, step: 2.5, archived: false,
  })
  const back = () => go('oefeningen')
  if (!isNew && !existing) return <Page title="Deze oefening is er niet" back={back}><button type="button" className="primary" onClick={back}>Naar oefeningen</button></Page>
  const change = (c: Partial<Exercise>) => setE({ ...e, ...c })
  const name = e.name.trim()
  const targets = targetsOf(e)
  const taken = data.exercises.some((x) => x.id !== e.id && x.name.toLowerCase() === name.toLowerCase())
  return (
    <Page title={isNew ? 'Nieuwe oefening' : 'Oefening wijzigen'} back={back}>
      <label className="field">Naam<input type="text" maxLength={80} value={e.name} onChange={(ev) => change({ name: ev.target.value })} aria-invalid={taken} /></label>
      {taken && <p className="hint-bad" role="alert">Er is al een oefening met deze naam. Kijk ook in het archief.</p>}
      <label className="field">Spiergroep<select value={e.muscle} onChange={(ev) => change({ muscle: ev.target.value as Muscle })}>{MUSCLES.map((m) => <option key={m}>{m}</option>)}</select></label>
      <section className="field-panel"><Body targets={targets} /><TargetText targets={targets} /></section>
      <details>
        <summary>Spieren die meehelpen aanpassen</summary>
        <div className="checks">
          {REGION_IDS.filter((r) => !targets.main.includes(r)).map((r) => (
            <Toggle key={r} label={REGIONS[r]} on={targets.helps.includes(r)}
              onChange={(on) => change({ helps: on ? [...targets.helps, r] : targets.helps.filter((x) => x !== r) })} />
          ))}
        </div>
      </details>
      <Choice<Size> label="Grootte" options={[['klein', 'Klein'], ['groot', 'Groot']]} value={e.size}
        onChange={(size) => size && change({ size, restSec: e.restSec === DEFAULT_REST[e.size] ? DEFAULT_REST[size] : e.restSec })} />
      <div>
        <Choice<Kind> label="Soort" options={KIND_OPTIONS.map(([k, t]) => [k, t] as const)} value={e.kind} onChange={(kind) => kind && change({ kind })} />
        <small>{KIND_OPTIONS.find(([k]) => k === e.kind)![2]}</small>
        {existing && existing.kind !== e.kind && <small>Eerdere trainingen houden hun oude soort en worden niet met nieuwe vergeleken.</small>}
      </div>
      {e.kind !== 'lichaam' && <Stepper label="Kleinste gewichtsstap" unit="kg" decimals value={e.step} step={0.5} min={0.25} max={50} onChange={(step) => change({ step })} />}
      <Stepper label="Rusttijd" unit="sec" value={e.restSec} step={15} max={900} onChange={(restSec) => change({ restSec })} />
      <RangeFields label="Eigen bereik" value={e.range} fallback={defaultRange(data.settings)} onChange={(r) => change({ range: r })} />
      <button type="button" className="primary" disabled={!name || taken} onClick={() => { void saveExercise({ ...e, name }); back() }}>Oefening bewaren</button>
      {existing && <button type="button" className="secondary" onClick={() => { void saveExercise({ ...existing, archived: true }); back() }}>Oefening archiveren</button>}
      <p className="muted">Oude trainingen veranderen niet.</p>
    </Page>
  )
}
