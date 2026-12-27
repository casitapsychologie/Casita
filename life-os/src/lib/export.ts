import { COLLECTION_KEYS, type AnyRecord, type DataState } from '@/data/types'
import { emptyState } from '@/data/store'
import { todayISO } from './dates'
import { newId } from './id'

export function downloadFile(filename: string, content: string, type: string) {
  downloadBlob(filename, new Blob([content], { type }))
}

export function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

export type BackupInfo = { backupId?: string; exportedAt?: string; version: number; total: number; skipped: number }

/** Registros de una copia completa, en una sola línea de JSON (las fotos las agrega `buildBackup`). */
export function backupHead(data: DataState, extra: Record<string, unknown>): { head: string; exportedAt: string } {
  const exportedAt = new Date().toISOString()
  const counts = Object.fromEntries(COLLECTION_KEYS.map((k) => [k, data[k].length]))
  return { head: JSON.stringify({ app: 'casita-life-os', version: 2, backupId: newId(), exportedAt, counts, ...extra, data }), exportedAt }
}

function csvCell(v: unknown): string {
  if (v === undefined || v === null) return ''
  const s = Array.isArray(v) ? v.join(' | ') : typeof v === 'object' ? JSON.stringify(v) : String(v)
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function exportCsv(name: string, rows: AnyRecord[]) {
  const keys = Array.from(new Set(rows.flatMap((r) => Object.keys(r))))
  const lines = [keys.join(','), ...rows.map((r) => keys.map((k) => csvCell(r[k])).join(','))]
  // BOM para que Excel reconozca tildes y eñes
  downloadFile(`${name}-${todayISO()}.csv`, '\uFEFF' + lines.join('\n'), 'text/csv;charset=utf-8')
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Valida y normaliza una copia de seguridad. Lanza un error legible si no es válida. */
export function parseBackup(text: string): { state: DataState; info: BackupInfo; coverPhotoId?: string; photos?: Record<string, unknown> } {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('El archivo no es un JSON válido.')
  }
  if (!isObj(parsed) || parsed.app !== 'casita-life-os' || !isObj(parsed.data)) {
    throw new Error('Este archivo no parece una copia de Casita Life OS.')
  }
  const version = typeof parsed.version === 'number' ? parsed.version : 1
  if (version > 2) throw new Error('Esta copia se hizo con una versión más nueva de Casita. Actualiza la app e inténtalo de nuevo.')
  const state = emptyState()
  let total = 0
  let skipped = 0
  const known = new Set<string>(COLLECTION_KEYS)
  const unknown = Object.keys(parsed.data).filter((k) => !known.has(k))
  if (unknown.length && unknown.length === Object.keys(parsed.data).length) throw new Error('La copia no contiene ninguna sección reconocible.')
  for (const k of COLLECTION_KEYS) {
    const arr = parsed.data[k]
    if (arr === undefined) continue
    if (!Array.isArray(arr)) throw new Error(`La sección «${k}» no tiene un formato válido.`)
    const valid = arr.filter((r): r is AnyRecord => isObj(r) && typeof r.id === 'string' && r.id.length > 0)
    skipped += arr.length - valid.length
    total += valid.length
    const now = new Date().toISOString()
    ;(state as Record<string, AnyRecord[]>)[k] = valid.map((r) => ({
      ...r,
      createdAt: typeof r.createdAt === 'string' ? r.createdAt : now,
      updatedAt: typeof r.updatedAt === 'string' ? r.updatedAt : typeof r.createdAt === 'string' ? r.createdAt : '1970-01-01T00:00:00.000Z',
    }))
  }
  return {
    state,
    coverPhotoId: typeof parsed.coverPhotoId === 'string' ? parsed.coverPhotoId : undefined,
    photos: isObj(parsed.photos) ? parsed.photos : undefined,
    info: {
      backupId: typeof parsed.backupId === 'string' ? parsed.backupId : undefined,
      exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : undefined,
      version,
      total,
      skipped,
    },
  }
}
