import { useEffect, useState } from 'react'
import { createStore, del, get, keys, set } from 'idb-keyval'
import type { SupabaseClient } from '@supabase/supabase-js'
import { newId } from '@/lib/id'

/**
 * Fotografías. Siempre se guardan primero en este dispositivo (IndexedDB).
 * Si la sincronización está activa, el motor las sube al bucket privado
 * `photos` de la cuenta (carpeta `<id de usuario>/`) y, en otro dispositivo,
 * se descargan la primera vez que se ven y quedan guardadas localmente.
 */

type CloudPhotos = { client: SupabaseClient; userId: string }

let cloud: CloudPhotos | null = null
const idb = typeof indexedDB !== 'undefined' ? createStore('casita-life-os', 'photos') : undefined
const urlCache = new Map<string, string>()

/** Activa (o desactiva con `null`) la descarga de fotos desde la cuenta. */
export function configureCloudPhotos(next: CloudPhotos | null) {
  cloud = next
}

const MAX_SIDE = 1600
/** Miniaturas (calendario): livianas, para no abrir decenas de fotos grandes a la vez. */
const MINI_SIDE = 320
const miniKey = (id: string) => `${id}@mini`

/** Reduce la imagen para ahorrar espacio, conservando buena calidad. */
async function compress(file: Blob, maxSide = MAX_SIDE): Promise<Blob> {
  if (!file.type.startsWith('image/')) throw new Error('El archivo debe ser una imagen.')
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Tu navegador no permite procesar imágenes.')
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo procesar la imagen.'))), 'image/jpeg', 0.84),
  )
}

export async function getLocalPhoto(id: string): Promise<Blob | undefined> {
  return idb ? get<Blob>(id, idb) : undefined
}

export async function putLocalPhoto(id: string, blob: Blob): Promise<void> {
  if (!idb) throw new Error('Este navegador no permite guardar fotos.')
  await set(id, blob, idb)
}

export async function savePhoto(file: File): Promise<string> {
  const blob = await compress(file)
  const id = newId()
  await putLocalPhoto(id, blob)
  return id
}

export async function deletePhoto(id: string): Promise<void> {
  for (const key of [id, miniKey(id)]) {
    const u = urlCache.get(key)
    if (u?.startsWith('blob:')) URL.revokeObjectURL(u)
    urlCache.delete(key)
    if (idb) await del(key, idb)
  }
  if (cloud) await cloud.client.storage.from('photos').remove([`${cloud.userId}/${id}.jpg`]).catch(() => undefined)
}

async function downloadPhoto(id: string): Promise<Blob | undefined> {
  if (!cloud || !navigator.onLine) return undefined
  const { data } = await cloud.client.storage.from('photos').download(`${cloud.userId}/${id}.jpg`)
  if (data) await putLocalPhoto(id, data).catch(() => undefined)
  return data ?? undefined
}

/** La foto original: de este dispositivo o, si no está, de la cuenta. */
export async function getPhoto(id: string): Promise<Blob | undefined> {
  return (await getLocalPhoto(id)) ?? (await downloadPhoto(id))
}

/** Ids de las fotos guardadas aquí (sin las miniaturas). */
export async function listLocalPhotos(): Promise<string[]> {
  return idb ? (await keys<string>(idb)).filter((k) => !k.includes('@')) : []
}

async function resolveUrl(id: string): Promise<string | undefined> {
  const cached = urlCache.get(id)
  if (cached) return cached
  const blob = await getPhoto(id)
  if (!blob) return undefined
  const url = URL.createObjectURL(blob)
  urlCache.set(id, url)
  return url
}

/** La miniatura se hace la primera vez que se ve (también con fotos bajadas de la cuenta) y queda guardada. */
async function resolveMini(id: string): Promise<string | undefined> {
  const key = miniKey(id)
  const cached = urlCache.get(key)
  if (cached) return cached
  let blob = await getLocalPhoto(key)
  if (!blob) {
    const full = await getPhoto(id)
    if (!full) return undefined
    blob = await compress(full, MINI_SIDE)
    await putLocalPhoto(key, blob).catch(() => undefined)
  }
  const again = urlCache.get(key) // otra casilla pudo resolverla mientras tanto
  if (again) return again
  const url = URL.createObjectURL(blob)
  urlCache.set(key, url)
  return url
}

export function usePhotoUrl(id?: string, mini = false): { url?: string; loading: boolean } {
  const [state, setState] = useState<{ id?: string; url?: string; loading: boolean }>({ loading: Boolean(id) })
  useEffect(() => {
    let alive = true
    if (!id) {
      setState({ loading: false })
      return
    }
    setState({ id, loading: true, url: urlCache.get(mini ? miniKey(id) : id) })
    ;(mini ? resolveMini(id) : resolveUrl(id))
      .then((url) => alive && setState({ id, url, loading: false }))
      .catch(() => alive && setState({ id, loading: false }))
    return () => {
      alive = false
    }
  }, [id, mini])
  return { url: state.id === id ? state.url : undefined, loading: state.loading }
}
