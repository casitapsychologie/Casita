import { useSyncExternalStore } from 'react'
import { COLLECTIONS } from '@/config/collections'
import { toast } from '@/lib/toast'
import { newId } from '@/lib/id'
import { formatShortDate } from '@/lib/dates'
import type { DataAdapter, PersistenceMode } from './adapters/types'
import { normalizeRecord } from './migrations'
import { COLLECTION_KEYS, type AnyRecord, type CollectionKey, type DataState, type NewRecord, type RecordOf } from './types'

export type StoreStatus = 'idle' | 'loading' | 'ready' | 'error'

type Snapshot = {
  data: DataState
  status: StoreStatus
  error?: string
  mode?: PersistenceMode
}

export function emptyState(): DataState {
  return Object.fromEntries(COLLECTION_KEYS.map((k) => [k, []])) as unknown as DataState
}

let snapshot: Snapshot = { data: emptyState(), status: 'idle' }
let adapter: DataAdapter | null = null
let stopExternal: (() => void) | undefined
const listeners = new Set<() => void>()

function set(next: Partial<Snapshot>) {
  snapshot = { ...snapshot, ...next }
  listeners.forEach((l) => l())
}

function setData(data: DataState) {
  set({ data })
}

function normalizeLoaded(loaded: Partial<DataState>): DataState {
  const data = emptyState()
  for (const k of COLLECTION_KEYS) {
    const arr = loaded[k]
    if (Array.isArray(arr)) (data as Record<string, AnyRecord[]>)[k] = (arr as AnyRecord[]).map((r) => normalizeRecord(k, r))
  }
  return data
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

function list<K extends CollectionKey>(key: K): RecordOf<K>[] {
  return snapshot.data[key] as RecordOf<K>[]
}

async function persist(run: () => Promise<void>, previous: DataState) {
  if (!adapter) return
  try {
    await run()
  } catch (err) {
    setData(previous)
    toast(err instanceof Error ? err.message : 'No se pudo guardar el cambio.', 'error')
    throw err
  }
}

/**
 * Conexiones automáticas entre módulos. Cada dato vive en un solo registro:
 * aquí solo se actualiza el registro relacionado, nunca se copia.
 */
async function linkAfterSave(key: CollectionKey, r: AnyRecord) {
  // Una sesión de ejercicio vinculada a un hábito lo marca como cumplido ese día
  if (key === 'workouts' && typeof r.habitId === 'string' && typeof r.date === 'string') {
    const habit = store.get('habits', r.habitId)
    if (habit && !habit.log.includes(r.date)) await store.update('habits', habit.id, { log: [...habit.log, r.date].sort() })
  }
}

export const store = {
  getSnapshot: () => snapshot,
  subscribe,

  /** Conecta un adaptador y carga los datos. */
  async connect(next: DataAdapter) {
    stopExternal?.()
    adapter = next
    set({ status: 'loading', error: undefined, mode: next.mode })
    try {
      set({ data: normalizeLoaded(await next.loadAll()), status: 'ready' })
      // Si otra pestaña guarda algo, recargamos para no trabajar con datos viejos
      stopExternal = next.subscribeExternal?.(() => {
        if (adapter !== next) return
        next.loadAll().then((loaded) => setData(normalizeLoaded(loaded))).catch(() => undefined)
      })
    } catch (err) {
      set({ status: 'error', error: err instanceof Error ? err.message : 'Error desconocido al cargar los datos.' })
    }
  },

  disconnect() {
    stopExternal?.()
    stopExternal = undefined
    adapter = null
    set({ data: emptyState(), status: 'idle', mode: undefined })
  },

  get<K extends CollectionKey>(key: K, id: string): RecordOf<K> | undefined {
    return list(key).find((r) => r.id === id)
  },

  async create<K extends CollectionKey>(key: K, input: NewRecord<K>): Promise<RecordOf<K>> {
    const now = new Date().toISOString()
    const record = normalizeRecord(key, { ...input, id: input.id ?? newId(), createdAt: now, updatedAt: now, __new: true } as unknown as AnyRecord) as unknown as RecordOf<K>
    const previous = snapshot.data
    setData({ ...previous, [key]: [...list(key), record] })
    await persist(() => adapter!.upsert(key, record as AnyRecord), previous)
    await linkAfterSave(key, record as AnyRecord)
    return record
  },

  async update<K extends CollectionKey>(key: K, id: string, patch: Partial<RecordOf<K>>): Promise<void> {
    const current = this.get(key, id)
    if (!current) return
    const record = normalizeRecord(key, { ...current, ...patch, id, updatedAt: new Date().toISOString() } as AnyRecord, patch as Partial<AnyRecord>) as unknown as RecordOf<K>
    const previous = snapshot.data
    setData({ ...previous, [key]: list(key).map((r) => (r.id === id ? record : r)) })
    await persist(() => adapter!.upsert(key, record as AnyRecord), previous)
    await linkAfterSave(key, record as AnyRecord)
    const before = (current as AnyRecord).history as string[] | undefined
    const after = (record as AnyRecord).history as string[] | undefined
    if (key === 'tasks' && (after?.length ?? 0) > (before?.length ?? 0)) {
      toast(`¡Hecho! Se repite: la próxima es el ${formatShortDate(String((record as AnyRecord).date))}.`, 'success')
    }
  },

  async remove<K extends CollectionKey>(key: K, id: string): Promise<void> {
    const previous = snapshot.data
    setData({ ...previous, [key]: list(key).filter((r) => r.id !== id) })
    await persist(() => adapter!.remove(key, id), previous)
    // Lo que solo existe dentro de otro registro se elimina con él
    const owned: Partial<Record<CollectionKey, [CollectionKey, string]>> = { collections: ['collectionItems', 'collectionId'], trips: ['bookings', 'tripId'] }
    const child = owned[key]
    if (child) for (const r of snapshot.data[child[0]] as AnyRecord[]) if (r[child[1]] === id) await this.remove(child[0], r.id)
    // Una compra eliminada de la lista de deseos deja su gasto intacto, sin vínculo
    if (key === 'wishlist') for (const t of snapshot.data.transactions) if (t.wishlistId === id) await this.update('transactions', t.id, { wishlistId: undefined })
    // Desvincula los registros que apuntaban al eliminado (p. ej. pendientes de un proyecto)
    for (const def of Object.values(COLLECTIONS)) {
      for (const field of def.fields) {
        if (field.type !== 'relation' || field.relation !== key) continue
        for (const r of snapshot.data[def.key] as AnyRecord[]) {
          if (r[field.key] === id) await this.update(def.key, r.id, { [field.key]: undefined } as never)
        }
      }
    }
  },

  async toggleFavorite<K extends CollectionKey>(key: K, id: string): Promise<void> {
    const current = this.get(key, id)
    if (current) await this.update(key, id, { favorite: !current.favorite } as Partial<RecordOf<K>>)
  },

  /**
   * Combina una copia con lo actual sin duplicar: los registros se comparan
   * por su identificador estable; si existen, se conserva la versión más
   * reciente.
   */
  async mergeAll(incoming: DataState): Promise<{ added: number; updated: number; unchanged: number }> {
    const result = { added: 0, updated: 0, unchanged: 0 }
    if (!adapter) return result
    const data = { ...snapshot.data } as Record<string, AnyRecord[]>
    for (const k of COLLECTION_KEYS) {
      const current = new Map(data[k].map((r) => [r.id, r]))
      for (const raw of (incoming[k] as AnyRecord[]) ?? []) {
        const r = normalizeRecord(k, raw)
        const existing = current.get(r.id)
        if (existing && String(existing.updatedAt) >= String(r.updatedAt)) {
          result.unchanged++
          continue
        }
        await adapter.upsert(k, r)
        current.set(r.id, r)
        if (existing) result.updated++
        else result.added++
      }
      data[k] = [...current.values()]
    }
    setData(data as unknown as DataState)
    return result
  },

  /** Reemplaza todo (importación de copia de seguridad). */
  async replaceAll(raw: DataState): Promise<void> {
    const previous = snapshot.data
    const data = normalizeLoaded(raw)
    setData(data)
    await persist(() => adapter!.replaceAll(data), previous)
  },
}

export function useStoreSnapshot(): Snapshot {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
}

export function useData(): DataState {
  return useStoreSnapshot().data
}

export function useCollection<K extends CollectionKey>(key: K): RecordOf<K>[] {
  return useData()[key] as RecordOf<K>[]
}

export function useRecord<K extends CollectionKey>(key: K, id?: string): RecordOf<K> | undefined {
  const items = useCollection(key)
  return id ? items.find((r) => r.id === id) : undefined
}
