import { useSyncExternalStore } from 'react'
import type { CollectionKey } from '@/data/types'

/** Controlador global del formulario de registros (usado por «+ Añadir», listas y búsquedas). */
export type EditorRequest = { collection: CollectionKey; id?: string; initial?: Record<string, unknown> }

let current: EditorRequest | null = null
const listeners = new Set<() => void>()

export function openEditor(req: EditorRequest) {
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
