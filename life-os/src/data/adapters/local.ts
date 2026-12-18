import type { AnyRecord, CollectionKey, DataState } from '../types'
import type { DataAdapter } from './types'

const STORAGE_KEY = 'casita-life-os:data:v1'

/**
 * Persistencia real en el navegador (localStorage). Los datos permanecen
 * entre sesiones en este dispositivo y navegador.
 */
export class LocalAdapter implements DataAdapter {
  readonly mode = 'local' as const
  private cache: Partial<DataState> = {}

  async loadAll(): Promise<Partial<DataState>> {
    const raw = localStorage.getItem(STORAGE_KEY)
    this.cache = raw ? (JSON.parse(raw) as Partial<DataState>) : {}
    return structuredClone(this.cache)
  }

  private flush() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.cache))
    } catch (err) {
      if (err instanceof DOMException && err.name === 'QuotaExceededError') {
        throw new Error('El almacenamiento del navegador está lleno. Exporta una copia y libera espacio.')
      }
      throw err
    }
  }

  async upsert(collection: CollectionKey, record: AnyRecord): Promise<void> {
    const list = ((this.cache[collection] as AnyRecord[] | undefined) ?? []).slice()
    const i = list.findIndex((r) => r.id === record.id)
    if (i >= 0) list[i] = record
    else list.push(record)
    ;(this.cache as Record<string, AnyRecord[]>)[collection] = list
    this.flush()
  }

  async remove(collection: CollectionKey, id: string): Promise<void> {
    const list = (this.cache[collection] as AnyRecord[] | undefined) ?? []
    ;(this.cache as Record<string, AnyRecord[]>)[collection] = list.filter((r) => r.id !== id)
    this.flush()
  }

  async replaceAll(state: DataState): Promise<void> {
    this.cache = structuredClone(state)
    this.flush()
  }
}
