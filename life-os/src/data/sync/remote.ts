import type { SupabaseClient } from '@supabase/supabase-js'
import type { Row } from './mappers'

/** Error de red: la sincronización se pausa y se reintenta después, sin perder nada. */
export class OfflineError extends Error {}
/** Error de datos (restricción, permiso): se informa y se reintenta solo ese registro. */
export class RemoteDataError extends Error {
  constructor(message: string, readonly code?: string) {
    super(message)
  }
}

const PAGE = 500
const IN_CHUNK = 150

function fail(error: { message: string; code?: string } | null): void {
  if (!error) return
  const msg = error.message ?? ''
  if (!error.code || /fetch|network|Failed to fetch|NetworkError|Load failed/i.test(msg)) throw new OfflineError(msg || 'Sin conexión')
  throw new RemoteDataError(msg, error.code)
}

async function guard<T>(run: () => PromiseLike<T>): Promise<T> {
  try {
    return await run()
  } catch (err) {
    if (err instanceof RemoteDataError || err instanceof OfflineError) throw err
    throw new OfflineError(err instanceof Error ? err.message : 'Sin conexión')
  }
}

function chunks<T>(arr: T[], size: number): T[][] {
  const out: T[][] = []
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size))
  return out
}

/**
 * Acceso a las tablas de Supabase. Solo usa la clave pública (anon) y la
 * sesión de la persona: Row Level Security decide qué filas puede tocar.
 */
export class SupabaseRemote {
  constructor(private client: SupabaseClient) {}

  /** Inserta o actualiza. Devuelve los IDs realmente escritos (el servidor ignora versiones más antiguas). */
  async upsertMain(table: string, rows: Row[]): Promise<Set<string>> {
    const written = new Set<string>()
    for (const part of chunks(rows, 200)) {
      const { data, error } = await guard(() => this.client.from(table).upsert(part, { onConflict: 'id' }).select('id'))
      fail(error)
      for (const r of (data ?? []) as Row[]) written.add(String(r.id))
    }
    return written
  }

  /** Reemplaza las filas hijas de unos padres: guarda las actuales y marca como borradas las que ya no están. */
  async replaceChildren(table: string, fk: string, parentIds: string[], rows: Row[]): Promise<void> {
    for (const part of chunks(rows, 500)) {
      const { error } = await guard(() => this.client.from(table).upsert(part, { onConflict: 'id' }))
      fail(error)
    }
    const keep = new Set(rows.map((r) => String(r.id)))
    for (const ids of chunks(parentIds, IN_CHUNK)) {
      const { data, error } = await guard(() => this.client.from(table).select(`id, ${fk}`).in(fk, ids).is('deleted_at', null))
      fail(error)
      const stale = ((data ?? []) as unknown as Row[]).map((r) => String(r.id)).filter((id) => !keep.has(id))
      for (const s of chunks(stale, IN_CHUNK)) {
        const { error: e2 } = await guard(() => this.client.from(table).update({ deleted_at: new Date().toISOString() }).in('id', s))
        fail(e2)
      }
    }
  }

  /** Borrado lógico, para que los demás dispositivos también lo borren. */
  async softDelete(table: string, ids: string[], at: string): Promise<void> {
    for (const part of chunks(ids, IN_CHUNK)) {
      const { error } = await guard(() => this.client.from(table).update({ deleted_at: at, client_updated_at: at }).in('id', part))
      fail(error)
    }
  }

  /** Filas cambiadas después del cursor (incluye las borradas). */
  async pullSince(table: string, since: string, onPage: (rows: Row[]) => Promise<void>): Promise<void> {
    let cursor = since
    for (;;) {
      const { data, error } = await guard(() =>
        this.client.from(table).select('*').gt('updated_at', cursor).order('updated_at', { ascending: true }).limit(PAGE),
      )
      fail(error)
      const rows = (data ?? []) as Row[]
      if (rows.length) await onPage(rows)
      if (rows.length < PAGE) return
      cursor = String(rows[rows.length - 1].updated_at)
    }
  }

  async fetchByIds(table: string, ids: string[]): Promise<Row[]> {
    const out: Row[] = []
    for (const part of chunks(ids, IN_CHUNK)) {
      const { data, error } = await guard(() => this.client.from(table).select('*').in('id', part))
      fail(error)
      out.push(...((data ?? []) as unknown as Row[]))
    }
    return out
  }

  async fetchChildren(table: string, fk: string, parentIds: string[]): Promise<Row[]> {
    const out: Row[] = []
    for (const part of chunks(parentIds, IN_CHUNK)) {
      const { data, error } = await guard(() => this.client.from(table).select('*').in(fk, part).is('deleted_at', null).limit(10000))
      fail(error)
      out.push(...((data ?? []) as unknown as Row[]))
    }
    return out
  }

  /** IDs vigentes (no borrados) de una tabla, para verificar la importación. */
  async liveIds(table: string, collection?: string): Promise<Set<string>> {
    const ids = new Set<string>()
    for (let from = 0; ; from += 1000) {
      const { data, error } = await guard(() => {
        let q = this.client.from(table).select('id').is('deleted_at', null)
        if (collection) q = q.eq('collection', collection)
        return q.order('id').range(from, from + 999)
      })
      fail(error)
      for (const r of (data ?? []) as Row[]) ids.add(String(r.id))
      if (!data || data.length < 1000) return ids
    }
  }

  async getPreferences(): Promise<Row | null> {
    const { data, error } = await guard(() => this.client.from('user_preferences').select('*').maybeSingle())
    fail(error)
    return (data as Row) ?? null
  }

  async savePreferences(data: Row, at: string): Promise<void> {
    const { error } = await guard(() => this.client.from('user_preferences').upsert({ data, client_updated_at: at }, { onConflict: 'owner_id' }))
    fail(error)
  }

  async upsertTags(names: string[]): Promise<void> {
    if (!names.length) return
    const { error } = await guard(() => this.client.from('tags').upsert(names.map((name) => ({ name })), { onConflict: 'owner_id,name', ignoreDuplicates: true }))
    fail(error)
  }

  async uploadPhoto(userId: string, id: string, blob: Blob): Promise<void> {
    const { error } = await guard(() => this.client.storage.from('photos').upload(`${userId}/${id}.jpg`, blob, { contentType: 'image/jpeg', upsert: true }))
    if (error) throw new RemoteDataError(error.message)
  }
}
