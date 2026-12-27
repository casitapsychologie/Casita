import type { AnyRecord, CollectionKey, DataState } from '../types'

export type PersistenceMode = 'local' | 'cloud'

/** Contrato de persistencia. Cualquier backend nuevo debe implementarlo. */
export interface DataAdapter {
  readonly mode: PersistenceMode
  loadAll(): Promise<Partial<DataState>>
  upsert(collection: CollectionKey, record: AnyRecord): Promise<void>
  remove(collection: CollectionKey, id: string): Promise<void>
  replaceAll(state: DataState): Promise<void>
  /** Opcional: notifica cambios hechos fuera de esta pestaña. Devuelve la función para dejar de escuchar. */
  subscribeExternal?(onChange: () => void): () => void
}
