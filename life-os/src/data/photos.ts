import { useEffect, useState } from 'react'
import { createStore, del, get, set } from 'idb-keyval'
import type { SupabaseClient } from '@supabase/supabase-js'
import { newId } from '@/lib/id'

/**
 * Fotografías. En modo local se guardan en IndexedDB de este navegador;
 * en modo nube, en el bucket privado `photos` de Supabase Storage.
 */

type PhotoBackend = { kind: 'local' } | { kind: 'cloud'; client: SupabaseClient; userId: string }

let backend: PhotoBackend = { kind: 'local' }
const idb = typeof indexedDB !== 'undefined' ? createStore('casita-life-os', 'photos') : undefined
const urlCache = new Map<string, string>()

export function configurePhotos(next: PhotoBackend) {
  backend = next
  urlCache.forEach((u) => u.startsWith('blob:') && URL.revokeObjectURL(u))
  urlCache.clear()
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

export async function savePhoto(file: File): Promise<string> {
  const blob = await compress(file)
  const id = newId()
  if (backend.kind === 'local') {
    if (!idb) throw new Error('Este navegador no permite guardar fotos.')
    await set(id, blob, idb)
  } else {
    const { error } = await backend.client.storage
      .from('photos')
      .upload(`${backend.userId}/${id}.jpg`, blob, { contentType: 'image/jpeg', upsert: false })
    if (error) throw new Error(`No se pudo subir la foto: ${error.message}`)
  }
  return id
}

export async function deletePhoto(id: string): Promise<void> {
  urlCache.delete(id)
  if (backend.kind === 'local') {
    if (idb) await del(id, idb)
  } else {
    await backend.client.storage.from('photos').remove([`${backend.userId}/${id}.jpg`])
  }
}

async function resolveUrl(id: string): Promise<string | undefined> {
  const cached = urlCache.get(id)
  if (cached) return cached
  let url: string | undefined
  if (backend.kind === 'local') {
    const blob = idb ? await get<Blob>(id, idb) : undefined
    if (blob) url = URL.createObjectURL(blob)
  } else {
    const { data } = await backend.client.storage.from('photos').createSignedUrl(`${backend.userId}/${id}.jpg`, 60 * 60)
    url = data?.signedUrl
  }
  if (url) urlCache.set(id, url)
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
