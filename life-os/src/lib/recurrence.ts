import type { Repeat } from '@/data/types'
import { addDays, addMonths, diffDays } from './dates'

export const REPEAT_LABELS: Record<Repeat, string> = {
  ninguna: 'No se repite',
  diaria: 'Cada día',
  semanal: 'Cada semana',
  mensual: 'Cada mes',
  anual: 'Cada año',
}

export function isRecurring(r?: string): r is Exclude<Repeat, 'ninguna'> {
  return r === 'diaria' || r === 'semanal' || r === 'mensual' || r === 'anual'
}

/** Siguiente fecha de una serie a partir de una ocurrencia. */
export function nextOccurrence(date: string, repeat: Repeat): string {
  switch (repeat) {
    case 'diaria': return addDays(date, 1)
    case 'semanal': return addDays(date, 7)
    case 'mensual': return addMonths(date, 1)
    case 'anual': return addMonths(date, 12)
    default: return date
  }
}

/**
 * Ocurrencias de una serie dentro de [from, to]. La serie empieza en `start`
 * y termina en `until` (inclusive) si existe. Se calculan al vuelo: no se
 * guardan copias del registro.
 */
export function occurrencesBetween(start: string, repeat: Repeat | undefined, from: string, to: string, until?: string): string[] {
  const end = until && until < to ? until : to
  if (!isRecurring(repeat)) return start >= from && start <= end ? [start] : []
  if (start > end) return []
  const out: string[] = []
  let d = start
  // Saltos grandes para no iterar desde una fecha muy antigua
  if (d < from) {
    if (repeat === 'diaria') d = from
    else if (repeat === 'semanal') d = addDays(start, Math.floor(diffDays(start, from) / 7) * 7)
    else {
      const step = repeat === 'mensual' ? 1 : 12
      const months = (Number(from.slice(0, 4)) - Number(start.slice(0, 4))) * 12 + Number(from.slice(5, 7)) - Number(start.slice(5, 7))
      const k = Math.max(0, Math.floor(months / step) - 1)
      d = addMonths(start, k * step)
    }
  }
  let guard = 0
  while (d <= end && guard++ < 1000) {
    if (d >= from) out.push(d)
    d = nextOccurrenceFrom(start, d, repeat)
  }
  return out
}

/** Para mensual/anual recalcula desde el inicio para no perder el día 31. */
function nextOccurrenceFrom(start: string, current: string, repeat: Repeat): string {
  if (repeat === 'mensual' || repeat === 'anual') {
    const step = repeat === 'mensual' ? 1 : 12
    const months = (Number(current.slice(0, 4)) - Number(start.slice(0, 4))) * 12 + Number(current.slice(5, 7)) - Number(start.slice(5, 7))
    return addMonths(start, months + step)
  }
  return nextOccurrence(current, repeat)
}
