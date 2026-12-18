import type { AnyRecord, CollectionKey, DataState } from '../types'
import type { DataAdapter } from './types'

const STORAGE_KEY = 'casita-life-os:data:v1'

/**
 * Persistencia real en el navegador (localStorage). Los datos permanecen
 * entre sesiones en este dispositivo y navegador.
 *
 * Cada escritura vuelve a leer lo guardado y cambia solo el registro afectado,
 * así dos pestañas abiertas no se pisan entre sí.
 */
export class LocalAdapter implements DataAdapter {
  readonly mode = 'local' as const

  private read(): Record<string, AnyRecord[]> {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      return raw ? (JSON.parse(raw) as Record<string, AnyRecord[]>) : {}
    } catch {
      throw new Error('La información guardada en este navegador está dañada. Restaura una copia desde Configuración.')
    }
  }

  private write(data: Record<string, AnyRecord[]>) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch (err) {
      if (err instanceof DOMException && err.name === 'QuotaExceededError') {
        throw new Error('El almacenamiento del navegador está lleno. Exporta una copia y libera espacio.')
      }
      throw err
    }
  }

  async loadAll(): Promise<Partial<DataState>> {
    return this.read() as Partial<DataState>
  }

  async upsert(collection: CollectionKey, record: AnyRecord): Promise<void> {
    const data = this.read()
    const list = (data[collection] ?? []).slice()
    const i = list.findIndex((r) => r.id === record.id)
    if (i >= 0) list[i] = record
    else list.push(record)
    data[collection] = list
    this.write(data)
  }

  async remove(collection: CollectionKey, id: string): Promise<void> {
    const data = this.read()
    data[collection] = (data[collection] ?? []).filter((r) => r.id !== id)
    this.write(data)
  }

  async replaceAll(state: DataState): Promise<void> {
    this.write(state as unknown as Record<string, AnyRecord[]>)
  }

  /** Avisa cuando otra pestaña cambia la información. */
  subscribeExternal(onChange: () => void): () => void {
    const handler = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) onChange()
    }
    window.addEventListener('storage', handler)
    return () => window.removeEventListener('storage', handler)
  }
}
