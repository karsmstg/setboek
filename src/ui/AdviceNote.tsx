import type { Advice } from '../domain/advice'
import { Icon } from './kit'

export const AdviceNote = ({ advice, action, short = false }: { advice: Advice; short?: boolean; action?: { label: string; run: () => void } }) => (
  <div className={advice.type === 'pijn' ? 'advice pain' : 'advice'}>
    {advice.type === 'pijn' && <Icon name="let" />}
    <div><strong>{advice.title}</strong>{advice.reason && !short && <span>{advice.reason}</span>}</div>
    {action && <button type="button" onClick={action.run}>{action.label}</button>}
  </div>
)
