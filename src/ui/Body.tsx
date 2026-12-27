import type { Exercise } from '../domain/types'
import { REGION_IDS, REGIONS, targetsOf, type Region, type Targets } from '../domain/targets'
import { BODY, type Side } from './body-paths'

const VIEW: Record<Side, string> = { voor: '58 100 640 1262', achter: '768 100 640 1262' }
const SIDES: Side[] = ['voor', 'achter']

/** Eén keer in de pagina. Kleine plaatjes verwijzen hiernaar, zodat een lange lijst licht blijft. */
export const BodyDefs = () => (
  <svg width="0" height="0" className="body-defs" aria-hidden="true">
    <defs>{SIDES.map((side) => <path key={side} id={`lijf-${side}`} d={Object.values(BODY[side]).flat().join(' ')} />)}</defs>
  </svg>
)

const mark = (r: Region, { main, helps }: Targets) => (main.includes(r) ? 'hoofd' : helps.includes(r) ? 'hulp' : '')

/** Het hele lichaam, voor en achter. Aantikken mag, maar er staat altijd ook een lijst of tekst bij. */
export function Body({ targets, className, onPick }: {
  targets?: Targets; className?: (r: Region) => string; onPick?: (r: Region) => void
}) {
  const style = className ?? ((r: Region) => (targets ? mark(r, targets) : ''))
  return (
    <div className={onPick ? 'body pickable' : 'body'} aria-hidden="true">
      {SIDES.map((side) => (
        <figure key={side}>
          <svg viewBox={VIEW[side]}>
            {(Object.entries(BODY[side]) as [Region | 'rest', string[]][]).map(([r, paths]) => (
              <path key={r} d={paths.join(' ')} className={r === 'rest' ? 'rest' : `spier ${style(r)}`} data-spier={r}
                onClick={onPick && r !== 'rest' ? () => onPick(r) : undefined} />
            ))}
          </svg>
          <figcaption>{side === 'voor' ? 'Voorkant' : 'Achterkant'}</figcaption>
        </figure>
      ))}
    </div>
  )
}

/** Uitsnede rond de hoofdspier, zodat je in een lijst meteen ziet wat een oefening traint. */
const CROP: { regions: Region[]; y: number; size: number }[] = [
  { regions: ['kuit', 'scheen'], y: 900, size: 440 },
  { regions: ['quadriceps', 'hamstring', 'adductor', 'bil'], y: 600, size: 460 },
  { regions: ['buik', 'schuin', 'onderrug'], y: 400, size: 420 },
  { regions: REGION_IDS, y: 265, size: 460 },
]
export function Thumb({ exercise }: { exercise: Pick<Exercise, 'id' | 'muscle' | 'helps'> }) {
  const targets = targetsOf(exercise)
  const first = targets.main[0]!
  // De kant waar de hoofdspier het grootst te zien is.
  const back = ['triceps', 'kuit'].includes(first) || !BODY.voor[first]
  const side: Side = back ? 'achter' : 'voor'
  const { y, size } = CROP.find((c) => c.regions.includes(first))!
  const x = (back ? 1088 : 378) - size / 2
  return (
    <svg className="thumb" viewBox={`${x} ${y} ${size} ${size}`} aria-hidden="true">
      <use href={`#lijf-${side}`} className="spier" />
      {[...targets.helps, ...targets.main].map((r) => BODY[side][r] && <path key={r} d={BODY[side][r].join(' ')} className={`spier ${mark(r, targets)}`} />)}
    </svg>
  )
}

export const names = (list: Region[]) => {
  const words = list.map((r, i) => (i === 0 ? REGIONS[r] : REGIONS[r].toLowerCase()))
  return words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} en ${words.at(-1)}`
}

export const TargetText = ({ targets }: { targets: Targets }) => (
  <dl className="targets">
    <div><dt><i className="hoofd" />Traint vooral</dt><dd>{names(targets.main)}</dd></div>
    {targets.helps.length > 0 && <div><dt><i className="hulp" />Helpt mee</dt><dd>{names(targets.helps)}</dd></div>}
  </dl>
)
