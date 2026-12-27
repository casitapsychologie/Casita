import { useSyncExternalStore } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { announceExternalChange, db, getMeta, patchMeta, setMeta, type OutboxRow, type SyncLink } from '../local/db'
import { onLocalWrite, setLocalOwner } from '../adapters/indexeddb'
import { normalizeRecord } from '../migrations'
import { COLLECTION_KEYS as ALL_KEYS, isLocalOnly, type AnyRecord, type CollectionKey } from '../types'

/** Solo estas colecciones se sincronizan: Mi ciclo (LOCAL_ONLY_COLLECTIONS) nunca sale del dispositivo. */
const COLLECTION_KEYS = ALL_KEYS.filter((c) => !isLocalOnly(c))
import { getLocalPhoto, putLocalPhoto } from '../photos'
import { getSettings, onSettingsChange, replaceSyncedSettings, syncedSettings } from '../settings'
import { MAIN_TABLES, PUSH_ORDER, mapperFor, type ChildRows, type Row } from './mappers'
import { OfflineError, RemoteDataError, SupabaseRemote } from './remote'

/**
 * Sincronización incremental bidireccional entre IndexedDB y Supabase.
 *
 * 1. Subida: la cola `outbox` guarda cada cambio local (creación, edición,
 *    borrado) en la misma transacción que el cambio. Se suben en orden; si
 *    falla la red, la cola queda intacta para el siguiente intento.
 * 2. Bajada: por cada tabla se piden las filas con `updated_at` posterior al
 *    último cursor (con un margen de 2 minutos), incluidas las borradas.
 * 3. Conflictos: gana la edición más reciente (hora del dispositivo). El
 *    servidor ignora versiones más antiguas; si la versión local pierde, se
 *    guarda una copia en `conflicts` para poder recuperarla.
 */

export type SyncState = 'disabled' | 'idle' | 'syncing' | 'offline' | 'error'
export type SyncStatus = {
  state: SyncState
  pending: number
  lastSyncAt?: string
  lastError?: string
  failed: number
  conflicts: number
  online: boolean
}

let status: SyncStatus = { state: 'disabled', pending: 0, failed: 0, conflicts: 0, online: typeof navigator === 'undefined' ? true : navigator.onLine }
const listeners = new Set<() => void>()
function setStatus(patch: Partial<SyncStatus>) {
  status = { ...status, ...patch }
  listeners.forEach((l) => l())
}
export function useSyncStatus(): SyncStatus {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => status,
  )
}
export const getSyncStatus = () => status

const OVERLAP_MS = 2 * 60 * 1000
const EPOCH = '1970-01-01T00:00:00.000Z'

type Running = { remote: SupabaseRemote; userId: string; stop: () => void }
let running: Running | null = null
let timer: ReturnType<typeof setTimeout> | undefined
let inFlight: Promise<void> | null = null
let again = false

/* ───────── Utilidades ───────── */

const key = (c: string, id: string) => `${c}:${id}`
const isoOf = (v: unknown) => (v ? new Date(String(v)).toISOString() : EPOCH)

async function refreshCounts() {
  const pending = new Set((await db.outbox.toArray()).map((o) => key(o.collection, o.id))).size
  const conflicts = await db.conflicts.count()
  setStatus({ pending, conflicts })
}

/** Colecciones agrupadas por tabla remota (module_records agrupa varias). */
function collectionsByTable(): Map<string, CollectionKey[]> {
  const m = new Map<string, CollectionKey[]>()
  for (const c of COLLECTION_KEYS) {
    const t = mapperFor(c).table
    m.set(t, [...(m.get(t) ?? []), c])
  }
  return m
}

/* ───────── Subida ───────── */

async function push(remote: SupabaseRemote): Promise<{ failed: number; lastError?: string }> {
  const queued = await db.outbox.orderBy('seq').toArray()
  // Por seguridad: si algo de Mi ciclo llegara a la cola, se descarta sin subirlo
  const stray = queued.filter((e) => isLocalOnly(e.collection))
  if (stray.length) await db.outbox.bulkDelete(stray.map((e) => e.seq!))
  const entries = queued.filter((e) => !isLocalOnly(e.collection))
  if (!entries.length) return { failed: 0 }
  // Último cambio por registro
  const latest = new Map<string, OutboxRow>()
  for (const e of entries) latest.set(key(e.collection, e.id), e)
  const maxSeq = entries[entries.length - 1].seq!

  const upserts = new Map<CollectionKey, AnyRecord[]>()
  const deletes = new Map<CollectionKey, string[]>()
  for (const e of latest.values()) {
    const rec = e.op === 'upsert' ? await db.records.get([e.collection, e.id]) : undefined
    if (rec) upserts.set(e.collection, [...(upserts.get(e.collection) ?? []), rec.data])
    else deletes.set(e.collection, [...(deletes.get(e.collection) ?? []), e.id])
  }

  const done = new Set<string>()
  let failed = 0
  let lastError: string | undefined
  const order = [...PUSH_ORDER, ...COLLECTION_KEYS.filter((c) => !PUSH_ORDER.includes(c))]

  for (const c of order) {
    const docs = upserts.get(c)
    if (!docs?.length) continue
    const m = mapperFor(c)
    const mapped = docs.map((d) => ({ doc: d, ...m.toRow(d) }))
    const pushBatch = async (batch: typeof mapped) => {
      const written = await remote.upsertMain(m.table, batch.map((b) => b.row))
      const ok = batch.filter((b) => written.has(b.doc.id))
      for (const child of m.children) {
        await remote.replaceChildren(child.table, child.fk, ok.map((b) => b.doc.id), ok.flatMap((b) => b.children[child.table] ?? []))
      }
      // Lo que el servidor ignoró era más antiguo que su versión: gana la nube
      const rejected = batch.filter((b) => !written.has(b.doc.id)).map((b) => b.doc.id)
      if (rejected.length) await adoptRemote(remote, c, rejected, 'Había una versión más reciente en otro dispositivo.')
      for (const b of batch) done.add(key(c, b.doc.id))
    }
    try {
      await pushBatch(mapped)
    } catch (err) {
      if (err instanceof OfflineError) throw err
      // Un registro con datos no válidos no debe bloquear a los demás
      for (const one of mapped) {
        try {
          await pushBatch([one])
        } catch (e) {
          if (e instanceof OfflineError) throw e
          failed++
          lastError = e instanceof Error ? e.message : String(e)
        }
      }
    }
  }

  for (const [c, ids] of deletes) {
    const m = mapperFor(c)
    await remote.softDelete(m.table, ids, new Date().toISOString())
    for (const id of ids) done.add(key(c, id))
  }

  // Quita de la cola lo subido (solo hasta la última entrada leída: lo nuevo queda para la próxima vuelta)
  await db.transaction('rw', db.outbox, async () => {
    const all = await db.outbox.where('seq').belowOrEqual(maxSeq).toArray()
    await db.outbox.bulkDelete(all.filter((o) => done.has(key(o.collection, o.id))).map((o) => o.seq!))
  })

  const tags = new Set<string>()
  for (const docs of upserts.values()) for (const d of docs) for (const t of (d.tags as string[] | undefined) ?? []) tags.add(t)
  await remote.upsertTags([...tags]).catch((e) => {
    if (e instanceof OfflineError) throw e
  })
  return { failed, lastError }
}

/** Trae la versión remota de unos registros y la aplica (guardando copia de la local). */
async function adoptRemote(remote: SupabaseRemote, c: CollectionKey, ids: string[], reason: string) {
  const m = mapperFor(c)
  const rows = await remote.fetchByIds(m.table, ids)
  const docs = await rowsToDocs(remote, c, rows)
  await applyRemote(docs, { conflictReason: reason, force: true })
}

/* ───────── Bajada ───────── */

type RemoteDoc = { collection: CollectionKey; id: string; deleted: boolean; updatedAt: string; doc?: AnyRecord }

async function rowsToDocs(remote: SupabaseRemote, c: CollectionKey, rows: Row[]): Promise<RemoteDoc[]> {
  const m = mapperFor(c)
  const live = rows.filter((r) => !r.deleted_at).map((r) => String(r.id))
  const children: Record<string, Map<string, Row[]>> = {}
  for (const ch of m.children) {
    const map = new Map<string, Row[]>()
    for (const r of live.length ? await remote.fetchChildren(ch.table, ch.fk, live) : []) map.set(String(r[ch.fk]), [...(map.get(String(r[ch.fk])) ?? []), r])
    children[ch.table] = map
  }
  return rows.map((r) => {
    const id = String(r.id)
    if (r.deleted_at) return { collection: c, id, deleted: true, updatedAt: isoOf(r.client_updated_at) }
    const ch: ChildRows = {}
    for (const t of Object.keys(children)) ch[t] = children[t].get(id) ?? []
    const doc = normalizeRecord(c, m.fromRow(r, ch))
    return { collection: c, id, deleted: false, updatedAt: isoOf(r.client_updated_at), doc }
  })
}

/** Aplica cambios remotos a IndexedDB respetando los cambios locales más recientes. */
async function applyRemote(incoming: RemoteDoc[], opts: { conflictReason?: string; force?: boolean } = {}): Promise<number> {
  const docs = incoming.filter((d) => !isLocalOnly(d.collection))
  let changed = 0
  await db.transaction('rw', db.records, db.outbox, db.conflicts, async () => {
    for (const r of docs) {
      const local = await db.records.get([r.collection, r.id])
      const pending = await db.outbox.where('[collection+id]').equals([r.collection, r.id]).toArray()
      const localNewer = local && String(local.updatedAt) > r.updatedAt
      if (pending.length && localNewer && !opts.force) continue // lo local es más reciente: se subirá
      if (pending.length && local) {
        await db.conflicts.add({ collection: r.collection, recordId: r.id, at: new Date().toISOString(), local: local.data, reason: opts.conflictReason ?? 'Se editó en otro dispositivo después.' })
        await db.outbox.bulkDelete(pending.map((p) => p.seq!))
      }
      if (r.deleted) {
        if (local) {
          await db.records.delete([r.collection, r.id])
          changed++
        }
        continue
      }
      if (local && JSON.stringify(local.data) === JSON.stringify({ ...r.doc, ownerId: local.data.ownerId })) continue
      await db.records.put({ collection: r.collection, id: r.id, updatedAt: r.updatedAt, data: { ...r.doc!, ownerId: local?.data.ownerId ?? r.doc!.ownerId } })
      changed++
    }
  })
  return changed
}

async function pull(remote: SupabaseRemote, link: SyncLink): Promise<number> {
  const cursors = { ...link.cursors }
  let changed = 0
  for (const [table, collections] of collectionsByTable()) {
    const since = cursors[table] ? new Date(new Date(cursors[table]).getTime() - OVERLAP_MS).toISOString() : EPOCH
    let max = cursors[table]
    await remote.pullSince(table, since, async (rows) => {
      for (const c of collections) {
        const mine = table === 'module_records' ? rows.filter((r) => r.collection === c) : rows
        if (mine.length) changed += await applyRemote(await rowsToDocs(remote, c, mine))
      }
      const last = String(rows[rows.length - 1].updated_at)
      if (!max || last > max) max = last
    })
    if (max) cursors[table] = max
  }
  await patchMeta<SyncLink>('sync', { cursors })
  if (changed) await mergeDuplicateDailyPages()
  return changed
}

/** Dos dispositivos pueden crear la página del mismo día: se fusionan en una. */
async function mergeDuplicateDailyPages() {
  const pages = await db.records.where('collection').equals('dailyPages').toArray()
  const byDate = new Map<string, typeof pages>()
  for (const p of pages) byDate.set(String(p.data.date), [...(byDate.get(String(p.data.date)) ?? []), p])
  for (const group of byDate.values()) {
    if (group.length < 2) continue
    group.sort((a, b) => String(a.data.createdAt).localeCompare(String(b.data.createdAt)))
    const [keep, ...rest] = group
    const merged = { ...keep.data }
    for (const r of rest) {
      merged.intention = merged.intention || r.data.intention
      merged.notes = [merged.notes, r.data.notes].filter(Boolean).join('\n\n') || undefined
      const stickers = Array.from(new Set([...((merged.stickers as string[]) ?? []), ...((r.data.stickers as string[]) ?? [])]))
      merged.stickers = stickers.length ? stickers : undefined
      const photos = Array.from(new Set([...((merged.photos as string[]) ?? []), ...((r.data.photos as string[]) ?? [])]))
      merged.photos = photos.length ? photos : undefined
      const placed = [...((merged.placed as { k: string }[]) ?? []), ...((r.data.placed as { k: string }[]) ?? [])]
      merged.placed = placed.length ? placed.filter((p, i) => placed.findIndex((q) => q.k === p.k) === i) : undefined
      const a = (merged.priorities as { text: string; done: boolean }[]) ?? []
      const b = (r.data.priorities as { text: string; done: boolean }[]) ?? []
      merged.priorities = [0, 1, 2].map((i) => (a[i]?.text ? a[i] : b[i] ?? a[i] ?? { text: '', done: false }))
    }
    merged.updatedAt = new Date().toISOString()
    await db.transaction('rw', db.records, db.outbox, async () => {
      await db.records.put({ ...keep, updatedAt: merged.updatedAt as string, data: merged })
      await db.outbox.add({ collection: 'dailyPages', id: keep.id, op: 'upsert', at: merged.updatedAt as string })
      for (const r of rest) {
        await db.records.delete(['dailyPages', r.id])
        await db.outbox.add({ collection: 'dailyPages', id: r.id, op: 'delete', at: merged.updatedAt as string })
      }
    })
  }
}

/* ───────── Preferencias y fotos ───────── */

async function syncPreferences(remote: SupabaseRemote) {
  const local = getSettings()
  const row = await remote.getPreferences()
  const remoteAt = row ? isoOf(row.client_updated_at) : EPOCH
  const localAt = local.updatedAt ?? EPOCH
  if (row && remoteAt > localAt && row.data && Object.keys(row.data as object).length) replaceSyncedSettings(row.data as Record<string, unknown>, remoteAt)
  else if (localAt > remoteAt) await remote.savePreferences(syncedSettings(), localAt)
}

async function uploadPhotos(remote: SupabaseRemote, userId: string) {
  const link = await getMeta<SyncLink>('sync')
  const uploaded = new Set(link?.uploadedPhotos ?? [])
  const ids = new Set<string>()
  for (const r of await db.records.toArray()) {
    if (typeof r.data.photoId === 'string') ids.add(r.data.photoId)
    if (r.collection === 'dailyPages') for (const id of (r.data.photos as string[] | undefined) ?? []) ids.add(id)
  }
  const coverPhotoId = getSettings().coverPhotoId
  if (coverPhotoId) ids.add(coverPhotoId)
  let added = false
  for (const id of ids) {
    if (uploaded.has(id)) continue
    const blob = await getLocalPhoto(id)
    if (!blob) continue // está en otro dispositivo: se descarga al verla
    await remote.uploadPhoto(userId, id, blob)
    uploaded.add(id)
    added = true
  }
  if (added) await patchMeta<SyncLink>('sync', { uploadedPhotos: [...uploaded] })
}

/* ───────── Ciclo ───────── */

async function cycle(): Promise<void> {
  const r = running
  if (!r) return
  const link = await getMeta<SyncLink>('sync')
  if (!link || link.userId !== r.userId) return
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    setStatus({ state: 'offline', online: false })
    await refreshCounts()
    return
  }
  setStatus({ state: 'syncing', online: true })
  try {
    const { failed, lastError } = await push(r.remote)
    const fresh = (await getMeta<SyncLink>('sync'))!
    const changed = await pull(r.remote, fresh)
    await syncPreferences(r.remote).catch((e) => {
      if (e instanceof OfflineError) throw e
    })
    await uploadPhotos(r.remote, r.userId).catch((e) => {
      if (e instanceof OfflineError) throw e
    })
    const now = new Date().toISOString()
    await patchMeta<SyncLink>('sync', { lastSyncAt: now, lastError: failed ? lastError : undefined })
    if (changed) announceExternalChange(true)
    setStatus({ state: failed ? 'error' : 'idle', lastSyncAt: now, lastError: failed ? `${failed} cambios no se pudieron subir: ${lastError}` : undefined, failed })
  } catch (err) {
    if (err instanceof OfflineError) setStatus({ state: 'offline', online: navigator.onLine })
    else {
      const msg = err instanceof RemoteDataError || err instanceof Error ? err.message : String(err)
      await patchMeta<SyncLink>('sync', { lastError: msg })
      setStatus({ state: 'error', lastError: msg })
    }
  } finally {
    await refreshCounts()
  }
}

/** Ejecuta un ciclo (nunca dos a la vez; en varias pestañas, solo una sincroniza). */
export function syncNow(): Promise<void> {
  if (inFlight) {
    again = true
    return inFlight
  }
  const run = async () => {
    const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined
    if (locks) await locks.request('casita-life-os-sync', () => cycle())
    else await cycle()
  }
  inFlight = run().finally(() => {
    inFlight = null
    if (again) {
      again = false
      void syncNow()
    }
  })
  return inFlight
}

function schedule(ms = 1500) {
  clearTimeout(timer)
  timer = setTimeout(() => void syncNow(), ms)
}

/** Arranca la sincronización automática para una cuenta vinculada. */
export function startSync(client: SupabaseClient, userId: string) {
  if (running?.userId === userId) return
  stopSync()
  const remote = new SupabaseRemote(client)
  const offWrite = onLocalWrite(() => {
    void refreshCounts()
    schedule()
  })
  const offSettings = onSettingsChange(() => schedule())
  const onOnline = () => {
    setStatus({ online: true })
    schedule(300)
  }
  const onOffline = () => setStatus({ online: false, state: 'offline' })
  const onVisible = () => document.visibilityState === 'visible' && schedule(300)
  window.addEventListener('online', onOnline)
  window.addEventListener('offline', onOffline)
  document.addEventListener('visibilitychange', onVisible)
  const interval = setInterval(() => void syncNow(), 60_000)
  running = {
    remote,
    userId,
    stop: () => {
      offWrite()
      offSettings()
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      document.removeEventListener('visibilitychange', onVisible)
      clearInterval(interval)
    },
  }
  setStatus({ state: 'idle' })
  void getMeta<SyncLink>('sync').then((l) => setStatus({ lastSyncAt: l?.lastSyncAt }))
  void syncNow()
}

export function stopSync() {
  running?.stop()
  running = null
  clearTimeout(timer)
  setStatus({ state: 'disabled' })
}

/* ───────── Activación (importación de los datos locales) ───────── */

export type ImportReport = { collection: CollectionKey; local: number; missing: number }[]

/** Cuántos registros hay en el dispositivo, por colección (para revisarlos antes de importar). */
export async function localInventory(): Promise<{ collection: CollectionKey; count: number }[]> {
  const rows = (await db.records.toArray()).filter((r) => !isLocalOnly(r.collection))
  const counts = new Map<CollectionKey, number>()
  for (const r of rows) counts.set(r.collection, (counts.get(r.collection) ?? 0) + 1)
  return [...counts].map(([collection, count]) => ({ collection, count })).sort((a, b) => b.count - a.count)
}

/**
 * Vincula este dispositivo a la cuenta: encola todos los registros locales,
 * sincroniza y verifica que cada uno exista en la nube. Los datos locales
 * nunca se borran.
 */
export async function linkAndImport(client: SupabaseClient, userId: string, email?: string): Promise<ImportReport> {
  const now = new Date().toISOString()
  await db.transaction('rw', db.records, db.outbox, db.meta, async () => {
    const existing = await getMeta<SyncLink>('sync')
    if (existing && existing.userId !== userId) throw new Error('Este dispositivo ya está vinculado a otra cuenta.')
    await setMeta<SyncLink>('sync', { ...(existing ?? { cursors: {} }), userId, email, linkedAt: existing?.linkedAt ?? now })
    const rows = (await db.records.toArray()).filter((r) => !isLocalOnly(r.collection))
    await db.records.bulkPut(rows.map((r) => ({ ...r, data: { ...r.data, ownerId: userId } })))
    await db.outbox.bulkAdd(rows.map((r) => ({ collection: r.collection, id: r.id, op: 'upsert' as const, at: now })))
  })
  setLocalOwner(userId)
  announceExternalChange(true)
  startSync(client, userId)
  await syncNow()
  if (status.state === 'offline') throw new OfflineError('Sin conexión. Tus datos siguen en el dispositivo y se subirán cuando vuelva internet.')
  return verifyImport(client)
}

/** Comprueba que cada registro local exista en la nube. */
export async function verifyImport(client: SupabaseClient): Promise<ImportReport> {
  const remote = new SupabaseRemote(client)
  const rows = await db.records.toArray()
  const report: ImportReport = []
  const remoteIds = new Map<string, Set<string>>()
  for (const c of COLLECTION_KEYS) {
    const mine = rows.filter((r) => r.collection === c)
    if (!mine.length) continue
    const m = mapperFor(c)
    const k = m.table === 'module_records' ? `${m.table}:${c}` : m.table
    if (!remoteIds.has(k)) remoteIds.set(k, await remote.liveIds(m.table, m.table === 'module_records' ? c : undefined))
    const ids = remoteIds.get(k)!
    report.push({ collection: c, local: mine.length, missing: mine.filter((r) => !ids.has(r.id)).length })
  }
  return report
}

/** Desvincula el dispositivo. Si `wipe`, borra también los datos locales (equipos compartidos). */
export async function unlinkDevice(wipe: boolean) {
  stopSync()
  setLocalOwner((await getMeta<{ id: string }>('workspace'))?.id ?? '')
  await db.transaction('rw', db.records, db.outbox, db.meta, db.conflicts, async () => {
    await db.meta.delete('sync')
    await db.outbox.clear()
    if (wipe) {
      await db.records.clear()
      await db.conflicts.clear()
    }
  })
  await refreshCounts()
  announceExternalChange(true)
}

export async function getLink(): Promise<SyncLink | undefined> {
  return getMeta<SyncLink>('sync')
}

export async function listConflicts() {
  return db.conflicts.orderBy('at').reverse().toArray()
}

export async function clearConflicts() {
  await db.conflicts.clear()
  await refreshCounts()
}

export { putLocalPhoto, MAIN_TABLES }
