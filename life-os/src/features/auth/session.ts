import { useSyncExternalStore } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/data/supabase'

/**
 * Sesión de la cuenta (opcional). Sin Supabase configurado, o sin iniciar
 * sesión, la app funciona igual en modo local.
 */

let session: Session | null = null
let ready = !supabase
let recovering = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

if (supabase) {
  supabase.auth.getSession().then(({ data }) => {
    session = data.session
    ready = true
    emit()
  })
  supabase.auth.onAuthStateChange((event, s) => {
    session = s
    ready = true
    if (event === 'PASSWORD_RECOVERY') recovering = true
    emit()
  })
}

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => {
    listeners.delete(l)
  }
}

export function useSession(): Session | null {
  return useSyncExternalStore(subscribe, () => session)
}

export function useSessionReady(): boolean {
  return useSyncExternalStore(subscribe, () => ready)
}

/** true cuando se abrió el enlace de recuperación de contraseña. */
export function usePasswordRecovery(): boolean {
  return useSyncExternalStore(subscribe, () => recovering)
}

export function finishPasswordRecovery() {
  recovering = false
  emit()
}

export const getSession = () => session
