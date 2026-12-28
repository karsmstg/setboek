import { useEffect } from 'react'
import { activeWorkout, flush, useStore } from '../data/store'
import { applyUpdate, go, useRoute, useUpdate } from './device'
import { BodyDefs } from './Body'
import { Done } from './Done'
import { History, WorkoutDetail } from './History'
import { Home } from './Home'
import { Icon, type IconName } from './kit'
import { ExerciseEditor, Exercises, ProgramEditor, Programs } from './Programs'
import { ExerciseProgress, Progress, Weight } from './Progress'
import { Settings } from './Settings'
import { Train } from './Train'
import { UndoBar } from './undo'

const TABS: [string, string, IconName][] = [
  ['', 'Trainen', 'trainen'],
  ['voortgang', 'Voortgang', 'voortgang'],
  ['geschiedenis', 'Geschiedenis', 'geschiedenis'],
  ['schemas', 'Schema’s', 'schemas'],
  ['meer', 'Meer', 'opties'],
]

export function App() {
  const { status, error, saveError, temporary, data } = useStore()
  const [screen = '', id] = useRoute()
  const update = useUpdate()
  const { theme } = data.settings

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'auto') delete root.dataset.theme
    else root.dataset.theme = theme
  }, [theme])
  useEffect(() => { scrollTo(0, 0) }, [screen, id])

  if (status === 'laden') return null
  if (status === 'fout') {
    return (
      <main className="page">
        <h1>Je gegevens konden niet worden geopend</h1>
        <p>Er is niets gewist. Sluit andere vensters met Setboek en probeer het opnieuw.</p>
        <p className="muted">Melding van de browser: {error}</p>
        <button type="button" className="primary" onClick={() => location.reload()}>Opnieuw proberen</button>
      </main>
    )
  }

  const tab = { oefeningen: 'schemas', oefening: 'schemas', gewicht: 'voortgang', klaar: '' }[screen] ?? screen
  const view = () => {
    switch (screen) {
      case 'klaar': return <Done id={id ?? ''} />
      case 'oefening':
      case 'voortgang': {
        const exercise = data.exercises.find((e) => e.id === id)
        return exercise ? <ExerciseProgress key={id} exercise={exercise} from={screen === 'oefening' ? 'oefeningen' : 'voortgang'} /> : <Progress />
      }
      case 'gewicht': return <Weight />
      case 'geschiedenis': return id ? <WorkoutDetail key={id} id={id} /> : <History />
      case 'schemas': return id ? <ProgramEditor key={id} id={id} /> : <Programs />
      case 'oefeningen': return id ? <ExerciseEditor key={id} id={id} /> : <Exercises />
      case 'meer': return <Settings />
      default: return <Home />
    }
  }
  const training = screen === 'training' && activeWorkout(data)
  return (
    <div className={training ? 'app training' : 'app'}>
      <BodyDefs />
      {temporary && <p className="notice">Voorbeeld: deze browser bewaart hier niets. Alles is weg als je dit sluit.</p>}
      {saveError && (
        <div className="notice bad" role="alert">
          <span>Opslaan is niet gelukt. Laat de app open. ({saveError})</span>
          <button type="button" onClick={() => void flush()}>Opnieuw opslaan</button>
        </div>
      )}
      {update && !training && (
        <div className="notice">
          <span>Er is een nieuwe versie. Je trainingen blijven staan.</span>
          <button type="button" onClick={applyUpdate}>Vernieuwen</button>
        </div>
      )}
      {training ? <Train workout={training} /> : view()}
      <UndoBar />
      {!training && (
        <nav aria-label="Hoofdmenu">
          {TABS.map(([path, label, icon]) => (
            <button key={path} type="button" aria-current={tab === path ? 'page' : undefined} onClick={() => go(path)}>
              <Icon name={icon} />{label}
            </button>
          ))}
        </nav>
      )}
    </div>
  )
}
