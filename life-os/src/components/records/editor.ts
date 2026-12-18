import { useSyncExternalStore } from 'react'
import { store } from '@/data/store'
import type { CollectionKey } from '@/data/types'
import { formatLongDate, todayISO } from '@/lib/dates'
import { toast } from '@/lib/toast'

/** Controlador global del formulario de registros (usado por «+ Añadir», listas y búsquedas). */
export type EditorRequest = { collection: CollectionKey; id?: string; initial?: Record<string, unknown> }

let current: EditorRequest | null = null
const listeners = new Set<() => void>()

/** Una carta a mi futuro yo sigue sellada hasta su fecha: nadie la abre antes. */
export function isSealedLetter(collection: CollectionKey, id?: string): boolean {
  if (collection !== 'futureLetters' || !id) return false
  const letter = store.get('futureLetters', id)
  return Boolean(letter && letter.kind !== 'Reflexión' && letter.openOn && letter.openOn > todayISO())
}

export function openEditor(req: EditorRequest) {
  if (isSealedLetter(req.collection, req.id)) {
    const letter = store.get('futureLetters', req.id!)!
    toast(`Esta carta sigue sellada hasta el ${formatLongDate(letter.openOn!).toLowerCase()}.`)
    return
  }
  current = req
  listeners.forEach((l) => l())
}

export function closeEditor() {
  current = null
  listeners.forEach((l) => l())
}

export function useEditorRequest() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => current,
  )
}
