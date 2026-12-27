import { TIPS } from '../domain/tips'
import { Icon } from './kit'

/** Hoe je de oefening goed uitvoert. Eigen oefeningen hebben geen tips. */
export function TipList({ id }: { id: string }) {
  const tips = TIPS[id]
  if (!tips) return null
  return (
    <section className="tips">
      <h2>Zo voer je hem goed uit</h2>
      <ol>{tips.steps.map((s) => <li key={s}>{s}</li>)}</ol>
      <p><Icon name="let" /><span><strong>Vaak fout</strong> {tips.mistake}</span></p>
    </section>
  )
}
