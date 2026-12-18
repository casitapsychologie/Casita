/** Utilidades de fechas en español colombiano. Las fechas se guardan como 'AAAA-MM-DD' (hora local). */

const LOCALE = 'es-CO'

export function toISODate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function todayISO(): string {
  return toISODate(new Date())
}

export function parseISODate(s: string): Date {
  const [y, m, d] = s.slice(0, 10).split('-').map(Number)
  return new Date(y, (m ?? 1) - 1, d ?? 1)
}

export function addDays(iso: string, n: number): string {
  const d = parseISODate(iso)
  d.setDate(d.getDate() + n)
  return toISODate(d)
}

export function diffDays(fromISO: string, toISO: string): number {
  const a = parseISODate(fromISO).getTime()
  const b = parseISODate(toISO).getTime()
  return Math.round((b - a) / 86_400_000)
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/** «Jueves, 18 de diciembre de 2026» */
export function formatLongDate(iso: string): string {
  return cap(
    parseISODate(iso).toLocaleDateString(LOCALE, {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    }),
  )
}

/** «18 dic. 2026» */
export function formatShortDate(iso: string): string {
  return parseISODate(iso).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', year: 'numeric' })
}

/** «18 dic.» */
export function formatDayMonth(iso: string): string {
  return parseISODate(iso).toLocaleDateString(LOCALE, { day: 'numeric', month: 'short' })
}

export function formatWeekday(iso: string, style: 'long' | 'short' = 'long'): string {
  return cap(parseISODate(iso).toLocaleDateString(LOCALE, { weekday: style }))
}

export function formatMonthYear(year: number, month: number): string {
  return cap(new Date(year, month, 1).toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' }))
}

export function formatTime(hhmm?: string): string {
  if (!hhmm) return ''
  const [h, m] = hhmm.split(':').map(Number)
  const d = new Date()
  d.setHours(h, m, 0, 0)
  return d.toLocaleTimeString(LOCALE, { hour: 'numeric', minute: '2-digit' })
}

/** Texto relativo: «Hoy», «Mañana», «En 5 días», «Hace 2 días». */
export function relativeDay(iso: string, from = todayISO()): string {
  const n = diffDays(from, iso)
  if (n === 0) return 'Hoy'
  if (n === 1) return 'Mañana'
  if (n === -1) return 'Ayer'
  if (n > 1) return `En ${n} días`
  return `Hace ${-n} días`
}

/** Lunes de la semana de la fecha dada. */
export function startOfWeek(iso: string): string {
  const d = parseISODate(iso)
  const dow = (d.getDay() + 6) % 7
  d.setDate(d.getDate() - dow)
  return toISODate(d)
}

export function weekDays(iso: string): string[] {
  const start = startOfWeek(iso)
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

export function monthKey(iso: string): string {
  return iso.slice(0, 7)
}

/** Matriz de semanas (lunes a domingo) para un mes. */
export function monthGrid(year: number, month: number): string[][] {
  const first = toISODate(new Date(year, month, 1))
  let cursor = startOfWeek(first)
  const weeks: string[][] = []
  for (let w = 0; w < 6; w++) {
    const week = Array.from({ length: 7 }, (_, i) => addDays(cursor, i))
    weeks.push(week)
    cursor = addDays(cursor, 7)
    if (parseISODate(cursor).getMonth() !== month && w >= 3) break
  }
  return weeks
}

/** Próxima ocurrencia anual (para cumpleaños y aniversarios). */
export function nextYearlyOccurrence(iso: string, from = todayISO()): string {
  const [, m, d] = iso.split('-')
  const year = Number(from.slice(0, 4))
  let candidate = `${year}-${m}-${d}`
  if (candidate < from) candidate = `${year + 1}-${m}-${d}`
  return candidate
}

export function greeting(date = new Date()): string {
  const h = date.getHours()
  if (h < 5) return 'Buenas noches'
  if (h < 12) return 'Buenos días'
  if (h < 19) return 'Buenas tardes'
  return 'Buenas noches'
}

export const WEEKDAY_INITIALS = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

/** Día de la semana con lunes = 0 … domingo = 6. */
export function weekdayIndex(iso: string): number {
  return (parseISODate(iso).getDay() + 6) % 7
}

/** Suma meses conservando el día (si no existe, usa el último del mes). */
export function addMonths(iso: string, n: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  const target = new Date(y, m - 1 + n, 1)
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
  target.setDate(Math.min(d, last))
  return toISODate(target)
}
