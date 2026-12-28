import type { Advice } from '../domain/advice'
import { Icon } from './kit'

export const AdviceNote = ({ advice, action, short = false, later = false }: { advice: Advice; short?: boolean; later?: boolean; action?: { label: string; run: () => void } }) => (
  <div className={advice.type === 'pijn' ? 'advice pain' : `advice ${advice.type}`}>
    {advice.type === 'pijn' && <Icon name="let" />}
    <div>{later && advice.type !== 'pijn' && <span>Volgende keer</span>}<strong>{advice.title}</strong>{advice.reason && !short && <span>{advice.reason}</span>}</div>
    {action && <button type="button" onClick={action.run}>{action.label}</button>}
  </div>
)
