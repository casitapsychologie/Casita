import { useSyncExternalStore } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '@/data/supabase'

let session: Session | null = null
let ready = !supabase
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

if (supabase) {
  supabase.auth.getSession().then(({ data }) => {
    session = data.session
    ready = true
    emit()
  })
  supabase.auth.onAuthStateChange((_event, s) => {
    session = s
    ready = true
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
