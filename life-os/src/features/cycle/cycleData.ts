import { useMemo, useSyncExternalStore } from 'react'
import { store, useData } from '@/data/store'
import type { CycleDay, Period } from '@/data/types'
import { todayISO } from '@/lib/dates'
import { toast } from '@/lib/toast'
import { addDaysISO, cycleNow, dayDiff, sortPeriods, validatePeriod, type CycleNow } from './cycleMath'

/* ───────── Preferencias (solo de este dispositivo, nunca se sincronizan) ───────── */

export type CyclePrefs = {
  /** Mostrar la fase en Mi día */
  inDay: boolean
  /** Mostrar menstruaciones y predicciones en el Calendario */
  inCalendar: boolean
  /** Mostrar predicciones (próximas menstruaciones y ovulación estimada) */
  predictions: boolean
  /** Resumen de bienestar y ciclo en Mi reinicio semanal */
  inWeekly: boolean
}

const PREFS_KEY = 'casita-life-os:cycle-prefs'
const DEFAULT_PREFS: CyclePrefs = { inDay: true, inCalendar: true, predictions: true, inWeekly: true }
let prefs: CyclePrefs = load()
const prefListeners = new Set<() => void>()

function load(): CyclePrefs {
  try {
    return { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') }
  } catch {
    return DEFAULT_PREFS
  }
}

export function setCyclePrefs(patch: Partial<CyclePrefs>) {
  prefs = { ...prefs, ...patch }
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs))
  prefListeners.forEach((l) => l())
}

export function useCyclePrefs(): CyclePrefs {
  return useSyncExternalStore(
    (l) => (prefListeners.add(l), () => prefListeners.delete(l)),
    () => {
      // Si se borró localStorage (p. ej. al borrar los datos), vuelve a los valores por defecto
      if (!localStorage.getItem(PREFS_KEY) && prefs !== DEFAULT_PREFS) prefs = DEFAULT_PREFS
      return prefs
    },
  )
}

/* ───────── Lectura ───────── */

export function useCycleNow(today = todayISO()): CycleNow | null {
  const data = useData()
  return useMemo(() => cycleNow(data.periods, data.cycleDays, today), [data.periods, data.cycleDays, today])
}

export const dayLog = (days: CycleDay[], date: string) => days.find((d) => d.date === date)

/** Menstruación abierta (sin último día) más reciente, si la hay. */
export function openPeriod(periods: Period[], today = todayISO()): Period | undefined {
  const last = sortPeriods(periods).filter((p) => p.start <= today).pop()
  return last && !last.end && dayDiff(last.start, today) < 15 ? last : undefined
}

/** Menstruación que incluye una fecha (o abierta y reciente). */
export function periodCovering(periods: Period[], date: string): Period | undefined {
  return periods.find((p) => p.start <= date && (p.end ? p.end >= date : dayDiff(p.start, date) < 10))
}

/* ───────── Escritura ───────── */

export async function savePeriod(input: { id?: string; start: string; end?: string; notes?: string }): Promise<string | null> {
  const error = validatePeriod(store.getSnapshot().data.periods, input, todayISO())
  if (error) return error
  const clean = { start: input.start, end: input.end || undefined, notes: input.notes?.trim() || undefined }
  if (input.id) await store.update('periods', input.id, clean)
  else await store.create('periods', clean)
  return null
}

/** «Me llegó hoy»: registra el primer día (sin duplicar si ya hay una abierta). */
export async function startPeriodOn(date: string) {
  const err = await savePeriod({ start: date })
  if (err) toast(err, 'error')
  else toast('Primer día registrado. Cuando termine, marca el último día.', 'success')
}

/** «Terminó hoy»: pone el último día a la menstruación abierta. */
export async function endPeriodOn(p: Period, date: string) {
  const err = await savePeriod({ ...p, end: date < p.start ? p.start : date })
  if (err) toast(err, 'error')
  else toast('Último día registrado.', 'success')
}

/** Guarda el registro de un día: uno solo por fecha (nunca duplica). */
export async function saveCycleDay(date: string, values: Partial<CycleDay>) {
  const days = store.getSnapshot().data.cycleDays
  const existing = dayLog(days, date)
  const clean = Object.fromEntries(Object.entries(values).filter(([, v]) => v !== undefined && v !== '' && !(Array.isArray(v) && !v.length)))
  if (existing) {
    // Los campos vaciados se borran de verdad
    const cleared = Object.fromEntries(Object.keys(existing).filter((k) => !['id', 'date', 'createdAt', 'updatedAt'].includes(k) && !(k in clean)).map((k) => [k, undefined]))
    await store.update('cycleDays', existing.id, { ...cleared, ...clean, date } as Partial<CycleDay>)
  } else {
    await store.create('cycleDays', { ...clean, date } as Omit<CycleDay, 'id' | 'createdAt' | 'updatedAt'>)
  }
  suggestFromFlow(date, values.flow)
}

const BLEEDING = ['Ligero', 'Moderado', 'Abundante']

/**
 * Si se registra sangrado un día que no está dentro de ninguna menstruación,
 * ofrece (sin hacerlo solo) registrar el inicio o ampliar la menstruación anterior.
 */
function suggestFromFlow(date: string, flow?: string) {
  if (!flow || !BLEEDING.includes(flow) || date > todayISO()) return
  const periods = store.getSnapshot().data.periods
  if (periodCovering(periods, date)) return
  const prev = sortPeriods(periods).filter((p) => p.end && p.end < date).pop()
  if (prev && dayDiff(prev.end!, date) <= 2) {
    toast(`Registraste sangrado justo después de tu menstruación del ${prev.start.split('-').reverse().join('/')}.`, 'info', {
      label: 'Ampliarla hasta este día',
      run: () => void endPeriodOn(prev, date),
    })
    return
  }
  toast('Registraste sangrado en un día sin menstruación registrada.', 'info', {
    label: 'Marcar como primer día',
    run: () => void startPeriodOn(date),
  })
}

export const yesterday = () => addDaysISO(todayISO(), -1)
