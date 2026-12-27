import 'fake-indexeddb/auto'
import { expect, it } from 'vitest'
import { openDb, readAll } from '../src/data/db'
import { eraseAll, flush, getData, init, replaceAll, saveExercise, saveWorkout, updateActive } from '../src/data/store'
import { patchEntry } from '../src/domain/workout'
import { appData, set, workout } from './hulp'

const onDisk = async () => {
  const db = await openDb()
  const all = await readAll(db)
  db.close()
  return all
}

it('schrijft ook na een lege wachtrij, na herstellen en na wissen', async () => {
  await init()
  const names = async () => (await onDisk()).exercises.map((e) => (e as { name: string }).name)
  await flush()
  await saveExercise({ ...getData().exercises[0]!, name: 'Na lege rij' })
  expect(await names()).toContain('Na lege rij')
  await replaceAll(appData())
  await saveExercise({ ...getData().exercises[0]!, name: 'Na herstel' })
  expect(await names()).toContain('Na herstel')
  await eraseAll()
  await saveExercise({ ...getData().exercises[0]!, name: 'Na wissen' })
  expect(await names()).toContain('Na wissen')
})

it('snelle wijzigingen achter elkaar gaan niet verloren', async () => {
  await replaceAll(appData())
  const w = workout('2026-11-01', 'chest-press', [set(80, 8)], { finishedAt: null })
  void saveWorkout(w)
  const id = w.entries[0]!.id
  void updateActive((x) => patchEntry(x, id, { note: 'a' }))
  void updateActive((x) => patchEntry(x, id, { pain: true }))
  await updateActive((x) => ({ ...x, name: 'Klaar' }))
  expect((await onDisk()).workouts).toMatchObject([{ name: 'Klaar', entries: [{ note: 'a', pain: true }] }])
})

it('een mislukte herstelactie laat geheugen en opslag zoals ze waren', async () => {
  const before = getData()
  const bad = appData({ workouts: [{ ...workout('2026-11-01', 'chest-press', []), id: undefined as unknown as string }] })
  await expect(replaceAll(bad)).rejects.toThrow()
  expect(getData()).toBe(before)
  expect((await onDisk()).workouts).toEqual(before.workouts)
})
