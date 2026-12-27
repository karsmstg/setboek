import 'fake-indexeddb/auto'
import { expect, it } from 'vitest'
import { MIGRATIONS, openDb, readAll, write } from '../src/data/db'
import { set, workout } from './hulp'

const read = (db: IDBDatabase, store: string) => new Promise<unknown[]>((resolve) => {
  const r = db.transaction(store).objectStore(store).getAll()
  r.onsuccess = () => resolve(r.result)
})

it('een update van versie 1 naar nu, en naar een volgende versie, bewaart alles', async () => {
  const w = workout('2026-11-01', 'chest-press', [set(82.5, 8)])
  const v1 = await openDb('update', MIGRATIONS.slice(0, 1))
  await write(v1, [{ store: 'workouts', put: w }, { store: 'meta', put: { key: 'settings', value: { beginner: true } } }])
  v1.close()
  const now = await openDb('update')
  expect(now.version).toBe(MIGRATIONS.length)
  expect(await readAll(now)).toMatchObject({ workouts: [w], bodyweights: [], meta: [{ key: 'settings', value: { beginner: true } }] })
  now.close()
  const next = await openDb('update', [...MIGRATIONS, (db) => { db.createObjectStore('nieuw') }])
  expect(await read(next, 'workouts')).toEqual([w])
  next.close()
})

it('een mislukte vervanging verandert niets', async () => {
  const db = await openDb('atomair')
  const w = workout('2026-11-01', 'chest-press', [set(80, 8)])
  await write(db, [{ store: 'workouts', put: w }])
  await expect(write(db, [{ store: 'workouts', clear: true }, { store: 'workouts', put: { zonder: 'id' } }])).rejects.toThrow()
  expect(await read(db, 'workouts')).toEqual([w])
})

it('geen enkele databasestap verwijdert gegevens', () => {
  for (const step of MIGRATIONS) expect(String(step)).not.toMatch(/deleteObjectStore|\.clear\(|\.delete\(/)
})
