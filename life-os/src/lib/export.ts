import { COLLECTION_KEYS, type AnyRecord, type DataState } from '@/data/types'
import { emptyState } from '@/data/store'
import { todayISO } from './dates'

export function downloadFile(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function exportBackup(data: DataState) {
  const payload = { app: 'casita-life-os', version: 1, exportedAt: new Date().toISOString(), data }
  downloadFile(`casita-life-os-${todayISO()}.json`, JSON.stringify(payload, null, 2), 'application/json')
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

/** Valida y normaliza una copia de seguridad. Lanza un error legible si no es válida. */
export function parseBackup(text: string): DataState {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('El archivo no es un JSON válido.')
  }
  const obj = parsed as { app?: string; data?: Record<string, unknown> }
  if (obj?.app !== 'casita-life-os' || typeof obj.data !== 'object' || !obj.data) {
    throw new Error('Este archivo no parece una copia de Casita Life OS.')
  }
  const state = emptyState()
  for (const k of COLLECTION_KEYS) {
    const arr = obj.data[k]
    if (arr === undefined) continue
    if (!Array.isArray(arr)) throw new Error(`La colección «${k}» no tiene un formato válido.`)
    const valid = arr.filter((r): r is AnyRecord => typeof r === 'object' && r !== null && typeof (r as AnyRecord).id === 'string')
    ;(state as Record<string, AnyRecord[]>)[k] = valid
  }
  return state
}
