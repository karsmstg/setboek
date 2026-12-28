import { activeWorkout, deleteWorkout, saveWorkout } from '../data/store'
import { finishWorkout, isDone } from '../domain/workout'
import type { Workout } from '../domain/types'
import { plural } from '../domain/format'
import { go } from './device'

/** Rondt de open training af. Een training zonder sets verdwijnt. */
export function finish() {
  const w = activeWorkout()
  if (!w) return
  if (!w.entries.some((e) => e.sets.length > 0)) {
    void deleteWorkout(w.id)
    go('', true)
    return
  }
  void saveWorkout(finishWorkout(w, Date.now()))
  go(`klaar/${w.id}`, true)
}

export function finishQuestion(w: Workout) {
  const open = w.entries.filter((e) => !isDone(e)).length
  if (!w.entries.some((e) => e.sets.length > 0)) return { title: 'Training weggooien?', text: 'Je hebt nog geen set vastgelegd.', action: 'Weggooien', danger: true }
  return {
    title: 'Training afronden?', action: 'Afronden', danger: false,
    text: open > 0 ? `Nog ${plural(open, 'oefening is', 'oefeningen zijn')} niet klaar. Wat je hebt gedaan, blijft bewaard.` : 'Alle oefeningen zijn klaar.',
  }
}
