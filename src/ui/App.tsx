import { useEffect } from 'react'
import { activeWorkout, flush, useStore } from '../data/store'
import { applyUpdate, go, useRoute, useUpdate } from './device'
import { Home } from './Home'
import { Icon, type IconName } from './kit'
import { Train } from './Train'

const TABS: [string, string, IconName][] = [
  ['', 'Trainen', 'trainen'],
]

export function App() {
  const { status, error, saveError, temporary, data } = useStore()
  const [screen = ''] = useRoute()
  const update = useUpdate()
  const { theme } = data.settings

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'auto') delete root.dataset.theme
    else root.dataset.theme = theme
  }, [theme])
  useEffect(() => { scrollTo(0, 0) }, [screen])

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

  const training = screen === 'training' && activeWorkout(data)
  return (
    <div className={training ? 'app training' : 'app'}>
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
      {training ? <Train workout={training} /> : <Home />}
      {!training && TABS.length > 1 && (
        <nav aria-label="Hoofdmenu">
          {TABS.map(([path, label, icon]) => (
            <button key={path} type="button" aria-current={screen === path ? 'page' : undefined} onClick={() => go(path)}>
              <Icon name={icon} />{label}
            </button>
          ))}
        </nav>
      )}
    </div>
  )
}
