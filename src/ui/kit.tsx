import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { num, parseNum } from '../domain/format'

const PATHS = {
  terug: 'M15 5l-7 7 7 7', verder: 'M9 5l7 7-7 7', plus: 'M12 5v14M5 12h14', min: 'M5 12h14',
  klaar: 'M5 13l4 4L19 7', sluit: 'M6 6l12 12M18 6L6 18', op: 'M12 19V5M6 11l6-6 6 6', neer: 'M12 5v14M6 13l6 6 6-6', omlaag: 'M6 10l6 6 6-6',
  meer: 'M5 12h.01M12 12h.01M19 12h.01', let: 'M12 8v5M12 16.5h.01M12 3l9.5 17h-19z',
  trainen: 'M3 12h18M7 6v12M17 6v12M4 9v6M20 9v6', voortgang: 'M4 19h16M5 15l4-5 4 3 6-8',
  geschiedenis: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', schemas: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  wijzig: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4', opties: 'M4 8h9M17 8h3M4 16h3M11 16h9M15 6v4M9 14v4',
} as const
export type IconName = keyof typeof PATHS
export const Icon = ({ name }: { name: IconName }) => (
  <svg className={`icon icon-${name}`} viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>
)

export function Stepper({ label, value, step, min = 0, max, decimals = false, big = false, unit, onChange }: {
  label: string; value: number; step: number; min?: number; max: number; decimals?: boolean; big?: boolean
  unit?: string; onChange: (v: number) => void
}) {
  const id = useId()
  const [text, setText] = useState<string | null>(null)
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v * 100) / 100))
  const type = (raw: string) => {
    setText(raw)
    const v = parseNum(raw)
    // Direct doorgeven, zodat ook een half getypt getal niet verloren gaat bij afsluiten.
    if (v !== null && v >= min && v <= max && (decimals || Number.isInteger(v))) onChange(v)
  }
  const bad = text !== null && text !== '' && (() => {
    const v = parseNum(text)
    return v === null || v < min || v > max || (!decimals && !Number.isInteger(v))
  })()
  return (
    <div className={big ? 'stepper big' : 'stepper'}>
      <label htmlFor={id}>{label}</label>
      <div className="stepper-row">
        <button type="button" aria-label={`${label}: ${num(step)} minder`} disabled={value <= min} onClick={() => { setText(null); onChange(clamp(value - step)) }}><Icon name="min" /></button>
        <span className="stepper-value">
          <input
            id={id} type="text" inputMode={decimals ? 'decimal' : 'numeric'} autoComplete="off" value={text ?? num(value)} aria-invalid={bad}
            onFocus={(e) => e.target.select()} onChange={(e) => type(e.target.value)} onBlur={() => setText(null)}
            onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }}
          />
          {unit && <span className="unit">{unit}</span>}
        </span>
        <button type="button" aria-label={`${label}: ${num(step)} meer`} disabled={value >= max} onClick={() => { setText(null); onChange(clamp(value + step)) }}><Icon name="plus" /></button>
      </div>
      {bad && <p className="hint-bad" role="alert">Vul een getal in van {num(min)} tot {num(max)}.</p>}
    </div>
  )
}

export function Choice<T extends string | number>({ label, options, value, onChange, hint, hideLabel = false, clearable = false }: {
  label: string; hint?: string; options: readonly (readonly [T, string])[]; value: T | null; hideLabel?: boolean
  onChange: (v: T | null) => void; clearable?: boolean
}) {
  const id = useId()
  return (
    <div className="choice" role="group" aria-labelledby={id}>
      <span id={id} className={hideLabel ? 'sr' : 'choice-label'}>{label}{hint && <span>{hint}</span>}</span>
      <div className="choice-row">
        {options.map(([v, text]) => (
          <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(clearable && v === value ? null : v)}>{text}</button>
        ))}
      </div>
    </div>
  )
}

export const Toggle = ({ label, on, onChange, note }: { label: string; on: boolean; onChange: (v: boolean) => void; note?: string }) => (
  <button type="button" className="toggle" role="switch" aria-checked={on} onClick={() => onChange(!on)}>
    <span className="toggle-box">{on && <Icon name="klaar" />}</span>
    <span>{label}{note && <small>{note}</small>}</span>
  </button>
)

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  const [closing, setClosing] = useState(false)
  const close = () => {
    if (closing) return
    // Sluiten gaat sneller dan openen; zonder beweging meteen.
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { onClose(); return }
    setClosing(true)
    setTimeout(onClose, 160)
  }
  useEffect(() => {
    const opener = document.activeElement
    const d = ref.current
    if (d && !d.open) d.showModal()
    return () => { if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true }) }
  }, [])
  return (
    <dialog ref={ref} className={closing ? 'closing' : undefined} aria-labelledby={id} onCancel={(e) => { e.preventDefault(); close() }} onClick={(e) => { if (e.target === ref.current) close() }}>
      <div className="sheet">
        <header>
          <h2 id={id}>{title}</h2>
          <button type="button" className="icon-button" aria-label="Sluiten" onClick={close}><Icon name="sluit" /></button>
        </header>
        {children}
      </div>
    </dialog>
  )
}

export const Confirm = ({ title, text, action, danger = false, onYes, onClose }: {
  title: string; text: string; action: string; danger?: boolean; onYes: () => void; onClose: () => void
}) => (
  <Sheet title={title} onClose={onClose}>
    <p>{text}</p>
    <button type="button" className={danger ? 'primary danger' : 'primary'} onClick={() => { onClose(); onYes() }}>{action}</button>
    <button type="button" className="secondary" onClick={onClose}>Annuleren</button>
  </Sheet>
)

export const Page = ({ title, back, children, action }: { title: string; back?: () => void; children: ReactNode; action?: ReactNode }) => (
  <main className="page">
    <header className="page-head">
      {back && <button type="button" className="icon-button" aria-label="Terug" onClick={back}><Icon name="terug" /></button>}
      <h1>{title}</h1>
      {action}
    </header>
    {children}
  </main>
)

/** Scherm met een donker veld bovenaan, waarin het lichaam de hoofdrol heeft. */
export const HeroPage = ({ title, back, action, hero, children }: { title: string; back?: () => void; action?: ReactNode; hero: ReactNode; children?: ReactNode }) => (
  <main className="page with-hero">
    <div className="hero">
      <header className="page-head">
        {back && <button type="button" className="icon-button" aria-label="Terug" onClick={back}><Icon name="terug" /></button>}
        <h1>{title}</h1>
        {action}
      </header>
      {hero}
    </div>
    {children}
  </main>
)

export const Empty = ({ title, text, action, onAction }: { title: string; text: string; action: string; onAction: () => void }) => (
  <section className="empty">
    <h2>{title}</h2>
    <p>{text}</p>
    <button type="button" className="primary" onClick={onAction}>{action}</button>
  </section>
)

/** Voortgang van de training als halterstang: elke oefening is een schijf. */
export const Bar = ({ plates }: { plates: { id: string; big: boolean; state: 'open' | 'nu' | 'klaar' }[] }) => (
  <span className="bar" aria-hidden="true">
    {plates.map((p) => <i key={p.id} className={`${p.big ? 'big' : ''} ${p.state}`} />)}
  </span>
)
