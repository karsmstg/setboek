import { describe, expect, it } from 'vitest'
import { backupDue, BackupError, exportCsv, exportJson, parseBackup } from '../src/domain/backup'
import { DAY } from '../src/domain/format'
import { startWorkout } from '../src/domain/workout'
import { appData, set, workout } from './hulp'

const full = () => {
  const d = appData({
    workouts: [workout('2026-11-01', 'chest-press', [set(82.5, 8, { rir: 3 }), set(80, 9, { poorForm: true })])],
    bodyweights: [{ id: 'b', date: '2026-11-01', kg: 81.3 }],
  })
  const open = startWorkout(d, d.programs[0]!.days[0]!, 'heel-2', Date.parse('2026-11-05T10:00:00Z'))
  open.entries[0]!.draft = { id: 'dr', kg: 100, reps: 5, warmup: true, rir: null, poorForm: false }
  open.timer = { endAt: 5, seconds: 60, entryId: open.entries[0]!.id }
  d.workouts.push(open)
  d.settings.activeProgramId = 'heel-2'
  return d
}

const full2 = full()
it('export en herstel geven precies dezelfde gegevens, ook met een open training', () => {
  expect(parseBackup(exportJson(full2, 123))).toEqual({ exportedAt: 123, data: full2 })
})

describe('een fout bestand wordt geweigerd', () => {
  const change = (fn: (raw: any) => void) => () => {
    const raw = JSON.parse(exportJson(full(), 1))
    fn(raw)
    return parseBackup(JSON.stringify(raw))
  }
  it.each<[string, () => unknown]>([
    ['half gedownload', () => parseBackup(exportJson(full(), 1).slice(0, -50))],
    ['leeg', () => parseBackup('')],
    ['iets anders', () => parseBackup('{"hallo":1}')],
    ['een lijst', () => parseBackup('[]')],
    ['nieuwere versie', change((r) => { r.version = 2 })],
    ['trainingen ontbreken', change((r) => { delete r.data.workouts })],
    ['kilo’s als tekst', change((r) => { r.data.workouts[0].entries[0].sets[0].kg = '80' })],
    ['negatieve kilo’s', change((r) => { r.data.workouts[0].entries[0].sets[0].kg = -5 })],
    ['halve herhaling', change((r) => { r.data.workouts[0].entries[0].sets[0].reps = 7.5 })],
    ['datum bestaat niet', change((r) => { r.data.workouts[0].date = '2026-02-30' })],
    ['dubbele id', change((r) => { r.data.workouts.push(r.data.workouts[0]) })],
    ['onbekende oefening', change((r) => { r.data.programs[0].days[0].items[0].exerciseId = 'weg' })],
    ['onbekende spier', change((r) => { r.data.exercises[0].muscle = 'Vleugel' })],
    ['twee open trainingen', change((r) => { r.data.workouts[0].finishedAt = null })],
    ['bereik omgekeerd', change((r) => { r.data.workouts[0].entries[0].range = { min: 9, max: 5 } })],
  ])('%s', (_name, fn) => expect(fn).toThrow(BackupError))
})

it('onbekende velden komen niet mee', () => {
  const raw = JSON.parse(exportJson(full2, 1))
  raw.data.settings.vreemd = '<script>'
  expect(parseBackup(JSON.stringify(raw)).data.settings).not.toHaveProperty('vreemd')
})

it('csv gebruikt een komma, puntkomma en maakt formules onschadelijk', () => {
  const w = workout('2026-11-01', 'chest-press', [set(82.5, 8)])
  w.name = '=1+1'
  w.entries[0]!.note = 'zei "au"; en stopte'
  const csv = exportCsv([w])
  expect(csv).toContain(';82,5;8;')
  expect(csv).toContain(`"'=1+1"`)
  expect(csv).toContain('"zei ""au""; en stopte"')
})

it('herinnert pas na 14 dagen, en alleen als er iets nieuws is', () => {
  const d = appData({ workouts: [workout('2026-11-01', 'pec-deck', [set(50, 8)])] })
  const t = d.workouts[0]!.startedAt
  expect(backupDue(d, t + 14 * DAY)).toBeNull()
  expect(backupDue(d, t + 15 * DAY)).toBe(15)
  d.settings.lastBackupAt = t + DAY
  expect(backupDue(d, t + 60 * DAY)).toBeNull()
  expect(backupDue(appData(), t)).toBeNull()
})
