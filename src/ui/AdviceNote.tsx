import type { Advice } from '../domain/advice'
import { Icon } from './kit'

export const AdviceNote = ({ advice, action }: { advice: Advice; action?: { label: string; run: () => void } }) => (
  <div className={advice.type === 'pijn' ? 'advice pain' : 'advice'}>
    {advice.type === 'pijn' && <Icon name="let" />}
    <div><strong>{advice.title}</strong>{advice.reason && <span>{advice.reason}</span>}</div>
    {action && <button type="button" onClick={action.run}>{action.label}</button>}
  </div>
)
