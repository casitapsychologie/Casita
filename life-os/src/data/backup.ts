import { deletePhoto, getLocalPhoto, getPhoto, listLocalPhotos, putLocalPhoto } from './photos'
import { getSettings, updateSettings } from './settings'
import { store } from './store'
import { COLLECTION_KEYS, type AnyRecord, type DataState } from './types'
import { backupHead, parseBackup, type BackupInfo } from '@/lib/export'
import { todayISO } from '@/lib/dates'

/**
 * Copia de seguridad con fotos. Es un JSON válido con una forma fija: la
 * primera línea lleva los registros y termina en `"photos":{`; después va una
 * foto por línea. Así se puede escribir y leer foto por foto, sin cargar
 * cientos de imágenes a la vez en la memoria del iPad. Las copias anteriores
 * (sin fotos) se siguen leyendo igual.
 */

const PHOTOS_MARK = '"photos":{'
const ID = /^[\w-]{1,80}$/

/** Fotos que usa algún registro, más la portada de inicio. */
export function referencedPhotos(data: DataState, cover?: string): Set<string> {
  const ids = new Set<string>()
  for (const k of COLLECTION_KEYS) for (const r of data[k] as AnyRecord[]) if (typeof r.photoId === 'string' && r.photoId) ids.add(r.photoId)
  for (const p of data.dailyPages) if (Array.isArray(p.photos)) for (const id of p.photos) ids.add(id)
  if (cover) ids.add(cover)
  return ids
}

const toDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result))
    r.onerror = () => reject(r.error)
    r.readAsDataURL(blob)
  })

function fromDataUrl(url: unknown): Blob | undefined {
  const m = typeof url === 'string' ? /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(url) : null
  if (!m) return undefined
  try {
    const raw = atob(m[2])
    const bytes = new Uint8Array(raw.length)
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
    return new Blob([bytes], { type: m[1] })
  } catch {
    return undefined
  }
}

export type BuiltBackup = { file: File; exportedAt: string; photos: number; missing: number }

export async function buildBackup(data: DataState): Promise<BuiltBackup> {
  const coverPhotoId = getSettings().coverPhotoId
  const { head, exportedAt } = backupHead(data, { coverPhotoId })
  const parts: BlobPart[] = [head.slice(0, -1), ',', PHOTOS_MARK, '\n']
  let photos = 0
  let missing = 0
  for (const id of referencedPhotos(data, coverPhotoId)) {
    const blob = ID.test(id) ? await getPhoto(id).catch(() => undefined) : undefined
    if (!blob) {
      missing++
      continue
    }
    // Cada foto pasa a su propio Blob: el navegador puede sacarla de la memoria
    parts.push(new Blob([`${photos ? ',' : ''}"${id}":"${await toDataUrl(blob)}"\n`]))
    photos++
  }
  parts.push('}}')
  return { file: new File(parts, `casita-life-os-${todayISO()}.json`, { type: 'application/json' }), exportedAt, photos, missing }
}

type PhotoSource = { id: string; read: () => Promise<Blob | undefined> }
export type LoadedBackup = { state: DataState; info: BackupInfo; coverPhotoId?: string; photos: PhotoSource[] }

/** Posición de cada salto de línea, leyendo el archivo por pedazos. */
async function lineBreaks(file: Blob): Promise<number[]> {
  const out: number[] = []
  const CHUNK = 4 * 1024 * 1024
  for (let at = 0; at < file.size; at += CHUNK) {
    const bytes = new Uint8Array(await file.slice(at, at + CHUNK).arrayBuffer())
    for (let i = bytes.indexOf(10); i !== -1; i = bytes.indexOf(10, i + 1)) out.push(at + i)
  }
  return out
}

export async function readBackup(file: Blob): Promise<LoadedBackup> {
  const breaks = await lineBreaks(file)
  if (breaks.length && (await file.slice(Math.max(0, breaks[0] - PHOTOS_MARK.length), breaks[0]).text()) === PHOTOS_MARK) {
    if ((await file.slice(breaks[breaks.length - 1] + 1).text()).trim() !== '}}') throw new Error('La copia está incompleta: el archivo no terminó de guardarse.')
    const { state, info, coverPhotoId } = parseBackup((await file.slice(0, breaks[0]).text()) + '}}')
    const photos: PhotoSource[] = []
    for (let i = 1; i < breaks.length; i++) {
      const line = file.slice(breaks[i - 1] + 1, breaks[i])
      const id = /^,?"([\w-]{1,80})":"/.exec(await line.slice(0, 100).text())?.[1]
      if (!id) continue
      photos.push({ id, read: async () => fromDataUrl((JSON.parse(`{${(await line.text()).replace(/^,/, '')}}`) as Record<string, unknown>)[id]) })
    }
    return { state, info, coverPhotoId, photos }
  }
  // Copias anteriores, o guardadas de nuevo por otro programa
  const parsed = parseBackup(await file.text())
  const photos = Object.entries(parsed.photos ?? {}).filter(([id]) => ID.test(id)).map(([id, v]) => ({ id, read: async () => fromDataUrl(v) }))
  return { state: parsed.state, info: parsed.info, coverPhotoId: parsed.coverPhotoId, photos }
}

/** Borra de este dispositivo (y de la cuenta, si hay) las fotos que ya no usa nada. */
export async function deleteUnusedPhotos(): Promise<void> {
  const used = referencedPhotos(store.getSnapshot().data, getSettings().coverPhotoId)
  for (const id of await listLocalPhotos()) if (!used.has(id)) await deletePhoto(id)
}

export type RestoreResult = { merged?: { added: number; updated: number; unchanged: number }; photos: number; damaged: number }

export async function restoreBackup(b: LoadedBackup, how: 'merge' | 'replace'): Promise<RestoreResult> {
  // Primero las fotos: si no caben, se deshace y los registros quedan como estaban
  const written: string[] = []
  let damaged = 0
  let merged: RestoreResult['merged']
  try {
    for (const p of b.photos) {
      if (await getLocalPhoto(p.id)) continue
      const blob = await p.read().catch(() => undefined)
      if (!blob) {
        damaged++
        continue
      }
      written.push(p.id)
      await putLocalPhoto(p.id, blob)
    }
    if (how === 'replace') await store.replaceAll(b.state)
    else merged = await store.mergeAll(b.state)
  } catch (err) {
    const used = referencedPhotos(store.getSnapshot().data, getSettings().coverPhotoId)
    for (const id of written) if (!used.has(id)) await deletePhoto(id).catch(() => undefined)
    throw err
  }
  if (b.coverPhotoId && (how === 'replace' || !getSettings().coverPhotoId) && (await getLocalPhoto(b.coverPhotoId))) updateSettings({ coverPhotoId: b.coverPhotoId })
  const used = referencedPhotos(store.getSnapshot().data, getSettings().coverPhotoId)
  if (how === 'replace') await deleteUnusedPhotos()
  else for (const id of written) if (!used.has(id)) await deletePhoto(id)
  return { merged, photos: written.filter((id) => used.has(id)).length, damaged }
}
