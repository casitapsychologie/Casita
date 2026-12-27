import { useEffect, useState } from 'react'
import { createStore, del, get, set } from 'idb-keyval'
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

/** Reduce la imagen para ahorrar espacio, conservando buena calidad. */
async function compress(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) throw new Error('El archivo debe ser una imagen.')
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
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
  const u = urlCache.get(id)
  if (u?.startsWith('blob:')) URL.revokeObjectURL(u)
  urlCache.delete(id)
  if (idb) await del(id, idb)
  if (cloud) await cloud.client.storage.from('photos').remove([`${cloud.userId}/${id}.jpg`]).catch(() => undefined)
}

async function resolveUrl(id: string): Promise<string | undefined> {
  const cached = urlCache.get(id)
  if (cached) return cached
  let blob = await getLocalPhoto(id)
  if (!blob && cloud && navigator.onLine) {
    const { data } = await cloud.client.storage.from('photos').download(`${cloud.userId}/${id}.jpg`)
    if (data) {
      blob = data
      await putLocalPhoto(id, data).catch(() => undefined)
    }
  }
  if (!blob) return undefined
  const url = URL.createObjectURL(blob)
  urlCache.set(id, url)
  return url
}

export function usePhotoUrl(id?: string): { url?: string; loading: boolean } {
  const [state, setState] = useState<{ id?: string; url?: string; loading: boolean }>({ loading: Boolean(id) })
  useEffect(() => {
    let alive = true
    if (!id) {
      setState({ loading: false })
      return
    }
    setState({ id, loading: true, url: urlCache.get(id) })
    resolveUrl(id)
      .then((url) => alive && setState({ id, url, loading: false }))
      .catch(() => alive && setState({ id, loading: false }))
    return () => {
      alive = false
    }
  }, [id])
  return { url: state.id === id ? state.url : undefined, loading: state.loading }
}
