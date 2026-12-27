/** Maakt een jaar aan trainingen in een lege back-up: 4 per week, met opbouw. */
export function year(backup, lastDay, weeks = 52) {
  const { data } = backup
  const program = data.programs.find((p) => p.id === 'boven-onder-4')
  const byId = new Map(data.exercises.map((e) => [e.id, e]))
  const start = { 'chest-press': 50, 'leg-press': 100, 'hack-squat': 60, 'hip-thrust': 60 }
  const state = {}
  let n = 0
  const from = new Date(`${lastDay}T18:00:00+01:00`).getTime() - (weeks * 7 - 1) * 86_400_000
  for (let week = 0; week < weeks; week++) {
    program.days.forEach((day, d) => {
      const startedAt = from + (week * 7 + [0, 1, 3, 4][d]) * 86_400_000
      data.workouts.push({
        id: `w${++n}`, name: day.name, programId: program.id, dayId: day.id, date: new Date(startedAt).toISOString().slice(0, 10),
        startedAt, finishedAt: startedAt + 65 * 60_000, currentEntryId: null, timer: null,
        entries: day.items.map((item, i) => {
          const { id: exerciseId, name, muscle, size, kind, step } = byId.get(item.exerciseId)
          const s = (state[exerciseId] ??= { kg: start[exerciseId] ?? 20, reps: 5 })
          const make = (kg, reps, warmup) => ({ id: `s${++n}`, kg, reps, warmup, rir: warmup ? null : 1, poorForm: false, doneAt: startedAt + (i * 8 + 1) * 60_000 })
          const sets = [...(i === 0 ? [make(Math.round(s.kg / 2 / step) * step, 8, true)] : []), make(s.kg, s.reps, false), make(s.kg, Math.max(5, s.reps - (n % 2)), false)]
          // Elke twee weken een herhaling erbij, daarna een stap zwaarder.
          if (week % 2 === 1 && ++s.reps > 9) { s.reps = 5; s.kg += step }
          return { id: `e${++n}`, exercise: { exerciseId, name, muscle, size, kind, step }, targetSets: 2, range: { min: 5, max: 9 }, sets, draft: null, planKg: null, note: n % 9 === 0 ? 'Stoel op stand 4' : '', pain: false, skipped: false }
        }),
      })
    })
  }
  for (let i = 0; i < 60; i++) data.bodyweights.push({ id: `b${i}`, date: new Date(from + (weeks * 7 - 60 + i) * 86_400_000).toISOString().slice(0, 10), kg: Math.round((80 + i * 0.02 + Math.sin(i * 2) * 0.6) * 10) / 10 })
  data.settings.activeProgramId = program.id
  data.settings.trackBodyWeight = true
  return backup
}
