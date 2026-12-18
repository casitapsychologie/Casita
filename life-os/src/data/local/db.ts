import Dexie, { type Table } from 'dexie'
import type { AnyRecord, CollectionKey } from '../types'
import { newId } from '@/lib/id'

/**
 * Base de datos local (IndexedDB vía Dexie). Es el almacenamiento principal:
 * la app funciona completa sin cuenta y sin conexión.
 *
 * Versionado: cada cambio de esquema añade un `db.version(n)` nuevo con su
 * `upgrade()`. Nunca se modifica una versión ya publicada.
 */

export type RecordRow = { collection: CollectionKey; id: string; updatedAt: string; data: AnyRecord }
export type OutboxRow = { seq?: number; collection: CollectionKey; id: string; op: 'upsert' | 'delete'; at: string }
export type ConflictRow = { seq?: number; collection: CollectionKey; recordId: string; at: string; local: AnyRecord; reason: string }
export type MetaRow = { key: string; value: unknown }

export type Workspace = { id: string; createdAt: string }
export type SyncLink = {
  userId: string
  email?: string
  linkedAt: string
  /** Último `updated_at` del servidor visto por tabla (sincronización incremental). */
  cursors: Record<string, string>
  lastSyncAt?: string
  lastError?: string
  /** Fotos ya subidas al almacenamiento de la cuenta. */
  uploadedPhotos?: string[]
}
export type BackupMeta = { lastExportAt?: string; importedBackupIds?: string[]; reminderSnoozedUntil?: string }
export type MigrationMeta = { fromLocalStorageAt?: string; migratedCount?: number; legacyBackupKey?: string }

class CasitaDB extends Dexie {
  records!: Table<RecordRow, [CollectionKey, string]>
  outbox!: Table<OutboxRow, number>
  meta!: Table<MetaRow, string>
  conflicts!: Table<ConflictRow, number>

  constructor() {
    super('casita-life-os-data')
    this.version(1).stores({
      records: '[collection+id], collection, updatedAt',
      outbox: '++seq, [collection+id]',
      meta: 'key',
      conflicts: '++seq, collection, at',
    })
  }
}

export const db = new CasitaDB()

export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await db.meta.get(key))?.value as T | undefined
}

export async function setMeta<T>(key: string, value: T): Promise<void> {
  await db.meta.put({ key, value })
}

export async function patchMeta<T extends object>(key: string, patch: Partial<T>): Promise<T> {
  return db.transaction('rw', db.meta, async () => {
    const next = { ...((await getMeta<T>(key)) ?? ({} as T)), ...patch } as T
    await setMeta(key, next)
    return next
  })
}

/** Espacio local: identifica los datos de este dispositivo cuando no hay cuenta. */
export async function getWorkspace(): Promise<Workspace> {
  return db.transaction('rw', db.meta, async () => {
    const ws = await getMeta<Workspace>('workspace')
    if (ws) return ws
    const created = { id: newId(), createdAt: new Date().toISOString() }
    await setMeta('workspace', created)
    return created
  })
}

/* ───────── Aviso de cambios entre pestañas y desde la sincronización ───────── */

const channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('casita-life-os-data') : null
const listeners = new Set<() => void>()

channel?.addEventListener('message', () => listeners.forEach((l) => l()))

/** Otra pestaña (o la sincronización) cambió datos: hay que recargar. */
export function announceExternalChange(alsoThisTab = false) {
  channel?.postMessage('changed')
  if (alsoThisTab) listeners.forEach((l) => l())
}

/** Esta pestaña escribió: avisa a las demás. */
export function announceWrite() {
  channel?.postMessage('changed')
}

export function onExternalChange(l: () => void): () => void {
  listeners.add(l)
  return () => listeners.delete(l)
}
