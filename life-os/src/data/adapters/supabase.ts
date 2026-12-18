import type { SupabaseClient } from '@supabase/supabase-js'
import type { AnyRecord, CollectionKey, DataState } from '../types'
import { COLLECTION_KEYS } from '../types'
import type { DataAdapter } from './types'

type Row = { id: string; collection: CollectionKey; data: AnyRecord }

const PAGE = 1000

/**
 * Persistencia en Supabase: tabla `entries` (una fila por registro) protegida
 * con Row Level Security. Ver supabase/migrations/0001_init.sql.
 */
export class SupabaseAdapter implements DataAdapter {
  readonly mode = 'cloud' as const
  constructor(private client: SupabaseClient, private userId: string) {}

  async loadAll(): Promise<Partial<DataState>> {
    const out: Record<string, AnyRecord[]> = {}
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await this.client
        .from('entries')
        .select('id, collection, data')
        .order('created_at', { ascending: true })
        .range(from, from + PAGE - 1)
      if (error) throw new Error(`No se pudieron cargar tus datos: ${error.message}`)
      for (const row of (data ?? []) as Row[]) {
        if (!(COLLECTION_KEYS as readonly string[]).includes(row.collection)) continue
        ;(out[row.collection] ??= []).push({ ...row.data, id: row.id })
      }
      if (!data || data.length < PAGE) break
    }
    return out as Partial<DataState>
  }

  async upsert(collection: CollectionKey, record: AnyRecord): Promise<void> {
    const { error } = await this.client.from('entries').upsert({
      id: record.id,
      user_id: this.userId,
      collection,
      data: record,
      updated_at: record.updatedAt,
    })
    if (error) throw new Error(`No se pudo guardar: ${error.message}`)
  }

  async remove(_collection: CollectionKey, id: string): Promise<void> {
    const { error } = await this.client.from('entries').delete().eq('id', id)
    if (error) throw new Error(`No se pudo eliminar: ${error.message}`)
  }

  async replaceAll(state: DataState): Promise<void> {
    const { error: delError } = await this.client.from('entries').delete().eq('user_id', this.userId)
    if (delError) throw new Error(`No se pudo reemplazar la información: ${delError.message}`)
    const rows = COLLECTION_KEYS.flatMap((c) =>
      (state[c] as AnyRecord[]).map((r) => ({ id: r.id, user_id: this.userId, collection: c, data: r, updated_at: r.updatedAt })),
    )
    for (let i = 0; i < rows.length; i += 500) {
      const { error } = await this.client.from('entries').insert(rows.slice(i, i + 500))
      if (error) throw new Error(`No se pudo importar: ${error.message}`)
    }
  }
}
