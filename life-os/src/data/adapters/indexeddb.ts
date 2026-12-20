import { COLLECTION_KEYS, isLocalOnly, type AnyRecord, type CollectionKey, type DataState } from '../types'
import { normalizeRecord } from '../migrations'
import { announceWrite, db, getMeta, getWorkspace, onExternalChange, patchMeta, type MigrationMeta, type OutboxRow, type SyncLink } from '../local/db'
import type { DataAdapter } from './types'

export const LEGACY_KEY = 'casita-life-os:data:v1'
export const LEGACY_BACKUP_KEY = 'casita-life-os:data:v1:respaldo-migracion'

const writeListeners = new Set<() => void>()
/** La sincronización se suscribe para subir los cambios poco después de cada escritura. */
export function onLocalWrite(l: () => void): () => void {
  writeListeners.add(l)
  return () => writeListeners.delete(l)
}
const wrote = () => {
  announceWrite()
  writeListeners.forEach((l) => l())
}

/**
 * Persistencia principal: IndexedDB. Cada registro es una fila independiente,
 * así que guardar uno no reescribe los demás (a diferencia del antiguo bloque
 * único en localStorage). Si el dispositivo está vinculado a una cuenta, cada
 * cambio deja además una entrada en la cola de sincronización (`outbox`) dentro
 * de la misma transacción: ningún cambio se pierde aunque no haya internet.
 */
/** Propietario de los registros nuevos: la cuenta vinculada o, sin cuenta, el espacio local. */
let currentOwner = ''
export function setLocalOwner(id: string) {
  currentOwner = id
}

export class IndexedDBAdapter implements DataAdapter {
  readonly mode = 'local' as const
  readonly engine = 'indexeddb' as const

  private constructor() {}

  private get ownerId() {
    return currentOwner
  }

  static async open(): Promise<IndexedDBAdapter> {
    await db.open()
    const ws = await getWorkspace()
    await migrateLegacyLocalStorage()
    void requestPersistentStorage()
    const link = await getMeta<SyncLink>('sync')
    setLocalOwner(link?.userId ?? ws.id)
    return new IndexedDBAdapter()
  }

  async loadAll(): Promise<Partial<DataState>> {
    const rows = await db.records.toArray()
    const out: Record<string, AnyRecord[]> = {}
    for (const r of rows) (out[r.collection] ??= []).push(r.data)
    for (const k of Object.keys(out)) out[k].sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))
    return out as Partial<DataState>
  }

  async upsert(collection: CollectionKey, record: AnyRecord): Promise<void> {
    await db.transaction('rw', db.records, db.outbox, db.meta, async () => {
      const data = { ...record, ownerId: this.ownerId || record.ownerId }
      await db.records.put({ collection, id: record.id, updatedAt: String(record.updatedAt), data })
      await track([{ collection, id: record.id, op: 'upsert' }])
    })
    wrote()
  }

  async remove(collection: CollectionKey, id: string): Promise<void> {
    await db.transaction('rw', db.records, db.outbox, db.meta, async () => {
      await db.records.delete([collection, id])
      await track([{ collection, id, op: 'delete' }])
    })
    wrote()
  }

  async replaceAll(state: DataState): Promise<void> {
    await db.transaction('rw', db.records, db.outbox, db.meta, async () => {
      const before = await db.records.toArray()
      const keep = new Set<string>()
      const rows = COLLECTION_KEYS.flatMap((c) =>
        (state[c] as AnyRecord[]).map((r) => {
          keep.add(`${c}:${r.id}`)
          return { collection: c, id: r.id, updatedAt: String(r.updatedAt), data: { ...r, ownerId: this.ownerId || r.ownerId } }
        }),
      )
      await db.records.clear()
      await db.records.bulkPut(rows)
      await track([
        ...before.filter((r) => !keep.has(`${r.collection}:${r.id}`)).map((r) => ({ collection: r.collection, id: r.id, op: 'delete' as const })),
        ...rows.map((r) => ({ collection: r.collection, id: r.id, op: 'upsert' as const })),
      ])
    })
    wrote()
  }

  subscribeExternal(onChange: () => void): () => void {
    return onExternalChange(onChange)
  }
}

/** Si el dispositivo está vinculado a una cuenta, registra los cambios pendientes de subir. */
async function track(all: Omit<OutboxRow, 'seq' | 'at'>[]) {
  // Mi ciclo nunca entra en la cola de sincronización
  const changes = all.filter((c) => !isLocalOnly(c.collection))
  if (!changes.length) return
  const link = await getMeta<SyncLink>('sync')
  if (!link) return
  const at = new Date().toISOString()
  await db.outbox.bulkAdd(changes.map((c) => ({ ...c, at })))
}

/**
 * Migración desde la versión anterior (todo en un bloque de localStorage).
 * - Se ejecuta dentro de una transacción: o se copian todos los registros o ninguno.
 * - Si un registro ya existe en IndexedDB, se conserva la versión editada más recientemente.
 * - El bloque original se guarda como copia de respaldo antes de retirarlo.
 */
export async function migrateLegacyLocalStorage(): Promise<number> {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(LEGACY_KEY)
  } catch {
    return 0
  }
  if (!raw) return 0
  let parsed: Record<string, AnyRecord[]>
  try {
    parsed = JSON.parse(raw)
  } catch {
    // No se toca el bloque dañado: queda disponible para recuperarlo manualmente
    return 0
  }
  let count = 0
  await db.transaction('rw', db.records, db.outbox, db.meta, async () => {
    const puts = []
    for (const k of COLLECTION_KEYS) {
      const arr = parsed[k]
      if (!Array.isArray(arr)) continue
      for (const r of arr) {
        if (!r || typeof r !== 'object' || typeof r.id !== 'string') continue
        const rec = normalizeRecord(k, r)
        const existing = await db.records.get([k, rec.id])
        if (existing && String(existing.updatedAt) >= String(rec.updatedAt)) continue
        puts.push({ collection: k, id: rec.id, updatedAt: String(rec.updatedAt), data: rec })
      }
    }
    await db.records.bulkPut(puts)
    await track(puts.map((p) => ({ collection: p.collection, id: p.id, op: 'upsert' as const })))
    count = puts.length
    const prev = await getMeta<MigrationMeta>('migration')
    await patchMeta<MigrationMeta>('migration', {
      fromLocalStorageAt: new Date().toISOString(),
      migratedCount: (prev?.migratedCount ?? 0) + count,
      legacyBackupKey: LEGACY_BACKUP_KEY,
    })
  })
  try {
    localStorage.setItem(LEGACY_BACKUP_KEY, raw)
    localStorage.removeItem(LEGACY_KEY)
  } catch {
    /* si no cabe la copia, el bloque original se queda donde estaba */
  }
  return count
}

/** Pide al navegador que no borre estos datos por falta de espacio. */
export async function requestPersistentStorage(): Promise<boolean | undefined> {
  try {
    if (!navigator.storage?.persist) return undefined
    if (await navigator.storage.persisted()) return true
    return await navigator.storage.persist()
  } catch {
    return undefined
  }
}
