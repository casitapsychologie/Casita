import { useEffect, useSyncExternalStore } from 'react'
import { supabase } from '../supabase'
import { configureCloudPhotos } from '../photos'
import { getMeta, onExternalChange, type SyncLink } from '../local/db'
import { useSession, useSessionReady } from '@/features/auth/session'
import { startSync, stopSync } from './engine'

/** Vínculo de este dispositivo con una cuenta (o `null` en modo local). */
let link: SyncLink | null | undefined
const listeners = new Set<() => void>()

export async function refreshLink() {
  link = (await getMeta<SyncLink>("sync").catch(() => undefined)) ?? null
  listeners.forEach((l) => l())
}

export function useLink(): SyncLink | null | undefined {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => link,
  )
}

/**
 * Arranca la sincronización solo si este dispositivo está vinculado y la
 * sesión abierta es de esa misma cuenta. En cualquier otro caso, la app
 * sigue en modo local y los cambios quedan guardados para más adelante.
 */
export function useSyncController() {
  const session = useSession()
  const ready = useSessionReady()
  const current = useLink()
  const userId = session?.user.id

  useEffect(() => {
    void refreshLink()
    return onExternalChange(() => void refreshLink())
  }, [])

  useEffect(() => {
    if (!supabase || !ready || current === undefined) return
    if (current && userId === current.userId) {
      configureCloudPhotos({ client: supabase, userId })
      startSync(supabase, userId)
    } else {
      configureCloudPhotos(null)
      stopSync()
    }
  }, [ready, userId, current])
}
