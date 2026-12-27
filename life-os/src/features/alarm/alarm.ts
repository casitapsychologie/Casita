import { useSyncExternalStore } from 'react'
import { HEALTH_APPOINTMENTS } from '@/config/collections'
import type { CollectionKey, Repeat } from '@/data/types'
import { todayISO } from '@/lib/dates'
import { isRecurring } from '@/lib/recurrence'
import type { AlarmTarget } from './ics'

let current: AlarmTarget | null = null
const listeners = new Set<() => void>()
const set = (t: AlarmTarget | null) => {
  current = t
  listeners.forEach((l) => l())
}
export const openAlarm = (t: AlarmTarget) => set(t)
export const closeAlarm = () => set(null)
export function useAlarmRequest() {
  return useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => current)
}

/** Lo que se le puede poner alarma: eventos, pendientes con fecha y citas de salud que no hayan pasado. */
export function alarmTarget(collection: CollectionKey, r: Record<string, unknown>): AlarmTarget | undefined {
  const text = (k: string) => (typeof r[k] === 'string' && (r[k] as string).trim() ? (r[k] as string).trim() : undefined)
  const title = text('title')
  const date = text('date')
  if (!title || !date) return undefined
  if (collection === 'tasks' && (r.done || r.status === 'completada' || r.status === 'cancelada')) return undefined
  if (collection === 'health' && (!HEALTH_APPOINTMENTS.includes(String(r.kind)) || (r.status && r.status !== 'Programada'))) return undefined
  if (collection !== 'events' && collection !== 'tasks' && collection !== 'health') return undefined
  const repeat = collection === 'health' ? undefined : (text('repeat') as Repeat | undefined)
  const repeatUntil = collection === 'events' && isRecurring(repeat) ? text('repeatUntil') : undefined
  const last = isRecurring(repeat) ? (repeatUntil ?? '9999') : date
  if (last < todayISO()) return undefined
  return { id: String(r.id), title, date, time: collection === 'tasks' ? undefined : text('time'), endTime: collection === 'events' ? text('endTime') : undefined, endDate: collection === 'events' ? text('endDate') : undefined, place: collection === 'tasks' ? undefined : text('place'), repeat, repeatUntil }
}
