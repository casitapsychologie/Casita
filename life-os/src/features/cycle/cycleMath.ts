/**
 * Cálculos de Mi ciclo. Funciones puras (sin React ni almacenamiento) para
 * poder probarlas con muchos escenarios.
 *
 * Todo lo que se calcula aquí es una ESTIMACIÓN basada en los registros de la
 * usuaria y en valores de referencia generales. Las duraciones de las fases
 * varían de una persona a otra y de un ciclo a otro.
 */

export type PeriodLike = { id?: string; start: string; end?: string }
export type DayLike = { date: string; temperature?: number; ovulation?: string[] }
export type Phase = 'menstrual' | 'folicular' | 'ovulatoria' | 'lutea'

/** Valores de referencia cuando aún no hay ciclos completos registrados. */
export const DEFAULT_CYCLE = 28
export const DEFAULT_PERIOD = 5
/** Duración de referencia de la fase lútea (varía aprox. entre 10 y 16 días). */
export const LUTEAL_REFERENCE = 14
/** Ciclos recientes que se usan para los promedios. */
export const AVERAGE_WINDOW = 6
/** Ciclos fuera de este rango se excluyen del promedio (probable registro faltante o error). */
export const PLAUSIBLE_CYCLE = { min: 10, max: 60 }

export const LH_POSITIVE = 'Prueba de ovulación positiva'

/* ───────── Fechas (ISO AAAA-MM-DD, sin zonas horarias) ───────── */

const toUTC = (iso: string) => Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)))
/** Días desde `a` hasta `b` (b − a). */
export const dayDiff = (a: string, b: string) => Math.round((toUTC(b) - toUTC(a)) / 86_400_000)
export function addDaysISO(iso: string, n: number): string {
  const d = new Date(toUTC(iso) + n * 86_400_000)
  return d.toISOString().slice(0, 10)
}
const isISO = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)

/* ───────── Menstruaciones y ciclos ───────── */

export function sortPeriods<P extends PeriodLike>(periods: P[]): P[] {
  return periods.filter((p) => isISO(p.start)).sort((a, b) => a.start.localeCompare(b.start))
}

/** Duración de una menstruación en días (si tiene último día). */
export const periodLength = (p: PeriodLike) => (p.end && isISO(p.end) && p.end >= p.start ? dayDiff(p.start, p.end) + 1 : undefined)

export type Cycle = {
  start: string
  /** Último día del ciclo (víspera de la siguiente menstruación). */
  end: string
  length: number
  periodLength?: number
  /** Se excluye del promedio por duración poco plausible. */
  excluded: boolean
}

/** Ciclos completos: desde un primer día hasta la víspera del siguiente. */
export function completedCycles(periods: PeriodLike[]): Cycle[] {
  const ps = sortPeriods(periods)
  const out: Cycle[] = []
  for (let i = 0; i < ps.length - 1; i++) {
    const length = dayDiff(ps[i].start, ps[i + 1].start)
    out.push({
      start: ps[i].start,
      end: addDaysISO(ps[i + 1].start, -1),
      length,
      periodLength: periodLength(ps[i]),
      excluded: length < PLAUSIBLE_CYCLE.min || length > PLAUSIBLE_CYCLE.max,
    })
  }
  return out
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : NaN)

export type CycleStats = {
  /** Ciclos completos registrados (incluye excluidos). */
  cycleCount: number
  /** Ciclos usados en el promedio. */
  usedCycles: number
  excludedCycles: number
  avgCycle: number | null
  avgPeriod: number | null
  minCycle: number | null
  maxCycle: number | null
  /** Diferencia entre el ciclo más largo y el más corto de los usados. */
  variation: number | null
  /** Duración que se usa para estimar (promedio o referencia general). */
  cycleForEstimates: number
  periodForEstimates: number
  usingReference: boolean
}

export function cycleStats(periods: PeriodLike[], window = AVERAGE_WINDOW): CycleStats {
  const cycles = completedCycles(periods)
  const valid = cycles.filter((c) => !c.excluded)
  const recent = valid.slice(-window)
  const lens = recent.map((c) => c.length)
  const periodLens = sortPeriods(periods)
    .map(periodLength)
    .filter((n): n is number => n !== undefined)
    .slice(-window)
  const avgCycle = lens.length ? Math.round(mean(lens)) : null
  const avgPeriod = periodLens.length ? Math.round(mean(periodLens)) : null
  return {
    cycleCount: cycles.length,
    usedCycles: recent.length,
    excludedCycles: cycles.length - valid.length,
    avgCycle,
    avgPeriod,
    minCycle: lens.length ? Math.min(...lens) : null,
    maxCycle: lens.length ? Math.max(...lens) : null,
    variation: lens.length ? Math.max(...lens) - Math.min(...lens) : null,
    cycleForEstimates: avgCycle ?? DEFAULT_CYCLE,
    periodForEstimates: Math.min(avgPeriod ?? DEFAULT_PERIOD, (avgCycle ?? DEFAULT_CYCLE) - 1),
    usingReference: avgCycle === null,
  }
}

/* ───────── Ovulación observada ───────── */

export type OvulationSign = { date: string; source: 'lh' | 'temperatura' }

/**
 * Busca señales registradas de ovulación entre dos fechas (incluidas):
 * 1. Prueba de ovulación positiva → la ovulación suele ocurrir 1 día después.
 * 2. Subida de temperatura basal («3 sobre 6»): tres registros seguidos por
 *    encima del más alto de los seis anteriores, el tercero al menos 0,2 °C
 *    por encima → la ovulación suele haber ocurrido el día anterior a la subida.
 * Aun así, es una aproximación: solo una ecografía confirma la ovulación.
 */
export function observedOvulation(days: DayLike[], from: string, to: string): OvulationSign | null {
  const inRange = days.filter((d) => isISO(d.date) && d.date >= from && d.date <= to).sort((a, b) => a.date.localeCompare(b.date))
  const lh = inRange.find((d) => d.ovulation?.includes(LH_POSITIVE))
  if (lh) return { date: addDaysISO(lh.date, 1), source: 'lh' }
  const temps = inRange.filter((d) => typeof d.temperature === 'number' && d.temperature > 34 && d.temperature < 43) as (DayLike & { temperature: number })[]
  for (let i = 6; i + 2 < temps.length; i++) {
    const cover = Math.max(...temps.slice(i - 6, i).map((t) => t.temperature))
    const [a, b, c] = [temps[i], temps[i + 1], temps[i + 2]]
    if (a.temperature > cover && b.temperature > cover && c.temperature >= cover + 0.2 - 1e-9) {
      return { date: addDaysISO(a.date, -1), source: 'temperatura' }
    }
  }
  return null
}

/* ───────── Fases ───────── */

export function phaseForDay(cycleDay: number, periodLen: number, ovulationDay: number): Phase {
  if (cycleDay <= periodLen) return 'menstrual'
  if (cycleDay < ovulationDay - 1) return 'folicular'
  if (cycleDay <= ovulationDay + 1) return 'ovulatoria'
  return 'lutea'
}

/** Día del ciclo estimado para la ovulación según la duración del ciclo. */
export const estimatedOvulationDay = (cycleLen: number, periodLen: number) => Math.max(cycleLen - LUTEAL_REFERENCE, periodLen + 2)

export type DayInfo = {
  date: string
  cycleStart: string
  cycleDay: number
  phase: Phase
  /** Duración del ciclo usada: real si ya terminó, estimada si está en curso. */
  cycleLength: number
  cycleLengthKnown: boolean
  ovulationDate: string
  ovulationSource: 'lh' | 'temperatura' | 'estimada'
  periodLength: number
}

/** Fase y día del ciclo de una fecha cualquiera (null si es anterior al primer registro). */
export function dayInfo(date: string, periods: PeriodLike[], days: DayLike[] = [], stats = cycleStats(periods)): DayInfo | null {
  const ps = sortPeriods(periods)
  let idx = -1
  for (let i = 0; i < ps.length; i++) if (ps[i].start <= date) idx = i
  if (idx < 0) return null
  const p = ps[idx]
  const next = ps[idx + 1]
  const cycleLengthKnown = Boolean(next)
  const cycleLength = next ? dayDiff(p.start, next.start) : stats.cycleForEstimates
  const lastDay = next ? addDaysISO(next.start, -1) : addDaysISO(p.start, Math.max(cycleLength, dayDiff(p.start, date) + 1) - 1)
  const cycleDay = dayDiff(p.start, date) + 1
  // Una menstruación sin último día se considera en curso hasta la duración habitual
  const periodLen = periodLength(p) ?? stats.periodForEstimates
  const obs = observedOvulation(days, p.start, lastDay)
  const ovDay = obs ? dayDiff(p.start, obs.date) + 1 : estimatedOvulationDay(cycleLength, periodLen)
  return {
    date,
    cycleStart: p.start,
    cycleDay,
    phase: phaseForDay(cycleDay, periodLen, ovDay),
    cycleLength,
    cycleLengthKnown,
    ovulationDate: addDaysISO(p.start, ovDay - 1),
    ovulationSource: obs ? obs.source : 'estimada',
    periodLength: periodLen,
  }
}

/* ───────── Estado actual y predicción ───────── */

export type CycleNow = DayInfo & {
  stats: CycleStats
  nextStart: string
  /** Ventana probable de la próxima menstruación (la estimación no es exacta). */
  nextRange: [string, string]
  daysUntilNext: number
  /** Ya pasó la fecha estimada sin registrar una nueva menstruación. */
  late: boolean
  /** La última menstruación no tiene último día registrado y podría seguir. */
  periodOpen: boolean
}

export function cycleNow(periods: PeriodLike[], days: DayLike[], today: string): CycleNow | null {
  const stats = cycleStats(periods)
  const info = dayInfo(today, periods, days, stats)
  if (!info) return null
  const last = sortPeriods(periods).filter((p) => p.start <= today).pop()!
  const nextStart = addDaysISO(last.start, stats.cycleForEstimates)
  const spread = stats.variation === null || stats.usedCycles < 3 ? 3 : Math.max(2, Math.ceil(stats.variation / 2))
  const daysUntilNext = dayDiff(today, nextStart)
  return {
    ...info,
    stats,
    nextStart,
    nextRange: [addDaysISO(nextStart, -spread), addDaysISO(nextStart, spread)],
    daysUntilNext,
    late: daysUntilNext < 0,
    periodOpen: !last.end && info.cycleDay <= 15,
  }
}

export type DayMark = 'period' | 'predicted' | 'ovulation'

/**
 * Marcas de calendario entre dos fechas:
 * - 'period': días de menstruación registrados (una menstruación sin último día
 *   se muestra hasta hoy o hasta su duración habitual).
 * - 'predicted': menstruaciones futuras estimadas.
 * - 'ovulation': ovulación estimada (u observada) de cada ciclo.
 */
export function calendarMarks(periods: PeriodLike[], days: DayLike[], from: string, to: string, today: string, cyclesAhead = 6): Map<string, DayMark> {
  const marks = new Map<string, DayMark>()
  const ps = sortPeriods(periods)
  if (!ps.length) return marks
  const stats = cycleStats(ps)
  const put = (d: string, m: DayMark) => {
    if (d >= from && d <= to && !(marks.get(d) === 'period')) marks.set(d, m)
  }
  // Ovulación de cada ciclo registrado (antes que las reglas, que tienen prioridad)
  for (const p of ps) {
    const info = dayInfo(p.start, ps, days, stats)
    if (info) put(info.ovulationDate, 'ovulation')
  }
  for (const p of ps) {
    const len = periodLength(p)
    const end = len ? p.end! : addDaysISO(p.start, Math.max(0, Math.min(stats.periodForEstimates, dayDiff(p.start, today) + 1) - 1))
    for (let d = p.start; d <= end; d = addDaysISO(d, 1)) if (d >= from && d <= to) marks.set(d, 'period')
  }
  // Predicciones: a partir del ciclo en curso
  const last = ps[ps.length - 1]
  const cycle = stats.cycleForEstimates
  for (let k = 1; k <= cyclesAhead; k++) {
    const start = addDaysISO(last.start, cycle * k)
    if (start > to) break
    // Si ya pasó la fecha estimada sin registro, no se pinta una predicción en el pasado
    if (start < today && k === 1) continue
    for (let i = 0; i < stats.periodForEstimates; i++) put(addDaysISO(start, i), 'predicted')
    put(addDaysISO(start, estimatedOvulationDay(cycle, stats.periodForEstimates) - 1), 'ovulation')
  }
  return marks
}

/* ───────── Validación de registros ───────── */

/** Devuelve un mensaje si la menstruación no es válida (null si está bien). */
export function validatePeriod(periods: PeriodLike[], candidate: PeriodLike, today: string): string | null {
  // Un último día vacío ('') equivale a «sin último día»
  candidate = { ...candidate, end: candidate.end || undefined }
  if (!isISO(candidate.start)) return 'Indica el primer día.'
  if (candidate.start > today) return 'El primer día no puede estar en el futuro.'
  if (candidate.end) {
    if (!isISO(candidate.end)) return 'El último día no es una fecha válida.'
    if (candidate.end < candidate.start) return 'El último día no puede ser anterior al primero.'
    if (candidate.end > today) return 'El último día no puede estar en el futuro.'
  }
  const cEnd = candidate.end ?? candidate.start
  for (const p of periods) {
    if (p.id && p.id === candidate.id) continue
    const pEnd = p.end ?? p.start
    if (candidate.start <= pEnd && cEnd >= p.start) return 'Estas fechas se cruzan con otra menstruación registrada. Corrige esa o elige otras fechas.'
    // Una menstruación sin último día podría seguir: evita registrarla dos veces
    if (!p.end && candidate.start > p.start && dayDiff(p.start, candidate.start) < 10) {
      return `La menstruación que empezó el ${p.start.split('-').reverse().join('/')} aún no tiene último día. Si sigue, no hace falta registrarla de nuevo; si ya terminó, ponle el último día.`
    }
  }
  return null
}
