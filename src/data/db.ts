/** Kleine laag om IndexedDB. */
export type Migration = (db: IDBDatabase, tx: IDBTransaction) => void

/**
 * Eén stap per databaseversie. Stappen voegen alleen toe: nooit een opslag verwijderen of legen.
 * Wijzig een bestaande stap niet, maar zet er een nieuwe achter.
 */
export const MIGRATIONS: Migration[] = [
  (db) => {
    for (const name of ['exercises', 'programs', 'workouts']) db.createObjectStore(name, { keyPath: 'id' })
    db.createObjectStore('meta', { keyPath: 'key' })
  },
  (db) => { db.createObjectStore('bodyweights', { keyPath: 'id' }) },
]

export type StoreName = 'exercises' | 'programs' | 'workouts' | 'bodyweights' | 'meta'
export const STORES: StoreName[] = ['exercises', 'programs', 'workouts', 'bodyweights', 'meta']

const wrap = <T>(req: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })

export function openDb(name = 'setboek', migrations = MIGRATIONS): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(name, migrations.length)
    req.onupgradeneeded = (e) => {
      for (const step of migrations.slice(e.oldVersion)) step(req.result, req.transaction!)
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
    req.onblocked = () => reject(new Error('De app staat nog open in een ander venster. Sluit dat venster en probeer het opnieuw.'))
  })
}

export async function readAll(db: IDBDatabase): Promise<Record<StoreName, unknown[]>> {
  const tx = db.transaction(STORES)
  const lists = await Promise.all(STORES.map((s) => wrap(tx.objectStore(s).getAll())))
  return Object.fromEntries(STORES.map((s, i) => [s, lists[i]])) as Record<StoreName, unknown[]>
}

export type Op =
  | { store: StoreName; put: object }
  | { store: StoreName; delete: string }
  | { store: StoreName; clear: true }

/** Alles of niets: mislukt één bewerking, dan verandert er niets. */
export function write(db: IDBDatabase, ops: Op[]): Promise<void> {
  return new Promise((resolve, reject) => {
    // strict: pas klaar als het echt op de telefoon staat, ook als die daarna uitvalt
    const tx = db.transaction([...new Set(ops.map((o) => o.store))], 'readwrite', { durability: 'strict' })
    tx.oncomplete = () => resolve()
    tx.onabort = () => reject(tx.error ?? new Error('Opslaan afgebroken'))
    try {
      for (const op of ops) {
        const store = tx.objectStore(op.store)
        if ('put' in op) store.put(op.put)
        else if ('delete' in op) store.delete(op.delete)
        else store.clear()
      }
    } catch (error) {
      tx.abort()
      reject(error)
    }
  })
}
