import type { Exercise } from './types'

/** Andere namen waaronder mensen een oefening kennen. */
const ALIASES: Record<string, string> = {
  'pec-deck': 'butterfly fly machine borst', 'chest-press': 'borstpers machine press', 'incline-press': 'schuin bankdrukken incline bench',
  'lat-pulldown': 'pulldown optrekken aan de kabel', 'smalle-row': 'cable row seated row roeien', 'brede-row': 'chest supported row roeien t-bar',
  'shoulder-press': 'schouderpers overhead press', 'lateral-raise': 'zijwaarts heffen side raise', 'triceps-pushdown': 'pressdown triceps kabel',
  'overhead-triceps': 'french press skull crusher', 'preacher-curl': 'larry scott curl', 'incline-curl': 'curl schuine bank', 'leg-extension': 'benen strekken quad extension',
  'hack-squat': 'squat machine', 'leg-press': 'beenpers', 'seated-leg-curl': 'hamstring curl zittend', 'stiff-leg-deadlift': 'gestrekte benen sldl',
  'hip-thrust': 'heupstoot bilspieren', adductor: 'binnenkant benen dijen', abductor: 'buitenkant benen heup', kuitheffen: 'calf raise kuiten', crunch: 'sit-up buikspieren abs',
  'kabel-fly': 'cable crossover', 'eenarmige-row': 'one arm dumbbell row roeien', 'reverse-pec-deck': 'reverse fly rear delt achterkant schouder', 'split-squat': 'bulgarian lunge',
  knieheffen: 'hanging knee raise leg raise', bankdrukken: 'bench press barbell', 'bankdrukken-dumbbell': 'dumbbell bench press', 'push-up': 'opdrukken pushup',
  'pull-up': 'optrekken pullup chin-up', 'pull-up-hulp': 'optrekken assisted pullup chin-up', 'row-stang': 'barbell row bent over roeien', 'shoulder-press-dumbbell': 'schouderpers overhead press',
  'curl-dumbbell': 'biceps curl', squat: 'back squat kniebuiging barbell', 'goblet-squat': 'kniebuiging dumbbell', lunge: 'uitvalspas walking lunge', deadlift: 'conventional barbell',
  'roemeense-deadlift': 'rdl romanian', 'liggende-leg-curl': 'lying leg curl hamstring', 'glute-bridge': 'bilbrug heupbrug', 'back-extension': 'hyperextension rug strekken',
}

/** Zonder accenten, spaties en streepjes, zodat "chestpress" ook "Chest press" vindt. */
const plain = (s: string) => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')

export function matchesExercise(e: Pick<Exercise, 'id' | 'name' | 'muscle'>, query: string): boolean {
  if (!plain(query)) return true
  const parts = [e.name, e.muscle, ALIASES[e.id] ?? '']
  if (parts.some((p) => plain(p).includes(plain(query)))) return true
  const all = plain(parts.join(' '))
  return query.split(/\s+/).map(plain).every((w) => all.includes(w))
}
