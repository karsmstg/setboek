import { TIPS } from '../domain/tips'
import { Icon } from './kit'

/** Hoe je de oefening goed uitvoert. Eigen oefeningen hebben geen tips, wel een zoekknop voor een filmpje. */
export function TipList({ id, name }: { id: string; name: string }) {
  const tips = TIPS[id]
  return (
    <section className="tips">
      {tips && (
        <>
          <h2>Zo voer je hem goed uit</h2>
          <ol>{tips.steps.map((s) => <li key={s}>{s}</li>)}</ol>
          <p><Icon name="let" /><span><strong>Vaak fout</strong> {tips.mistake}</span></p>
        </>
      )}
      <a className="secondary link" target="_blank" rel="noreferrer" href={`https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} uitvoering oefening`)}`}>
        Filmpje zoeken<small>Opent YouTube, buiten Setboek</small>
      </a>
    </section>
  )
}
