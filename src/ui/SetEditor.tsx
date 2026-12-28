import { useState } from 'react'
import { PER_DUMBBELL } from '../domain/tips'
import type { ExerciseSnapshot, Kind, Rir, WorkoutSet } from '../domain/types'
import { canSave, MAX_KG, MAX_REPS } from '../domain/workout'
import { Choice, Sheet, Stepper, Toggle } from './kit'

const KG_LABEL: Record<Kind, string> = { gewicht: 'Gewicht', extra: 'Extra gewicht', hulp: 'Hulpgewicht', lichaam: 'Gewicht' }
export const kgLabel = (e: ExerciseSnapshot) => (e.kind === 'gewicht' && PER_DUMBBELL.includes(e.exerciseId) ? 'Gewicht per dumbbell' : KG_LABEL[e.kind])

export function SetEditor({ set, exercise, title = 'Set wijzigen', onSave, onDelete, onClose }: {
  set: WorkoutSet; exercise: ExerciseSnapshot; title?: string
  onSave: (s: WorkoutSet) => void; onDelete?: () => void; onClose: () => void
}) {
  const [s, setS] = useState(set)
  const change = (c: Partial<WorkoutSet>) => setS({ ...s, ...c })
  return (
    <Sheet title={title} onClose={onClose}>
      {exercise.kind !== 'lichaam' && <Stepper label={kgLabel(exercise)} unit="kg" decimals value={s.kg} step={exercise.step} max={MAX_KG} onChange={(kg) => change({ kg })} />}
      <Stepper label="Herhalingen" value={s.reps} step={1} min={1} max={MAX_REPS} onChange={(reps) => change({ reps })} />
      <Toggle label="Opwarmset" on={s.warmup} onChange={(warmup) => change({ warmup })} />
      {!s.warmup && (
        <>
          <Choice label="Hoeveel had je er nog gekund?" options={[[0, '0'], [1, '1'], [2, '2'], [3, '3+']] as const} value={s.rir} clearable onChange={(rir) => change({ rir: rir as Rir })} />
          <Toggle label="Uitvoering minder goed" on={s.poorForm} onChange={(poorForm) => change({ poorForm })} />
        </>
      )}
      <button type="button" className="primary" disabled={!canSave(s, exercise.kind)} onClick={() => onSave(s)}>Set bewaren</button>
      {onDelete && <button type="button" className="secondary danger-text" onClick={onDelete}>Set verwijderen</button>}
    </Sheet>
  )
}
