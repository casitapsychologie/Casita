import { COLLECTIONS, HEALTH_APPOINTMENTS, TOTAL_BUDGET } from '@/config/collections'
import { pathForCollection } from '@/config/universes'
import { addDays, addMonths, diffDays, monthKey, nextYearlyOccurrence, startOfWeek, todayISO, weekdayIndex } from '@/lib/dates'
import { isRecurring, occurrencesBetween } from '@/lib/recurrence'
import { normalize } from '@/lib/text'
import { COLLECTION_KEYS, type AnyRecord, type CollectionKey, type DataState, type Goal, type Habit, type HomeTask, type Item, type Saving, type Task } from './types'

/* ───────── Pendientes ───────── */

export function tasksForDay(data: DataState, date: string): Task[] {
  return data.tasks
    .filter((t) => t.date === date)
    .sort(byPriority)
}

export function overdueTasks(data: DataState, today = todayISO()): Task[] {
  return data.tasks.filter((t) => !t.done && t.date && t.date < today).sort((a, b) => (a.date! < b.date! ? -1 : 1))
}

export function openTasks(data: DataState): Task[] {
  return data.tasks.filter((t) => !t.done)
}

const PRIORITY_ORDER = { alta: 0, media: 1, baja: 2 } as const

export function byPriority(a: Task, b: Task): number {
  if (Boolean(a.done) !== Boolean(b.done)) return a.done ? 1 : -1
  return PRIORITY_ORDER[a.priority ?? 'media'] - PRIORITY_ORDER[b.priority ?? 'media']
}

/** Avance de una meta: % de hitos alcanzados; si no tiene hitos, el avance manual. */
export function goalProgress(g: Goal): { pct: number; done: number; total: number; byMilestones: boolean } {
  const ms = (g.milestones ?? []) as Item[]
  if (ms.length) {
    const done = ms.filter((m) => m.done).length
    return { pct: Math.round((done / ms.length) * 100), done, total: ms.length, byMilestones: true }
  }
  const pct = g.status === 'alcanzada' ? 100 : Math.max(0, Math.min(100, Number(g.progress ?? 0)))
  return { pct, done: 0, total: 0, byMilestones: false }
}

export function activeGoals(data: DataState): Goal[] {
  return data.goals.filter((g) => g.status === 'en curso' || g.status === 'pendiente')
}

export function activeProjects(data: DataState) {
  return data.projects.filter((p) => p.status === 'En curso')
}

export function projectProgress(data: DataState, projectId: string) {
  const tasks = data.tasks.filter((t) => t.projectId === projectId)
  const done = tasks.filter((t) => t.done).length
  return { total: tasks.length, done, pct: tasks.length ? Math.round((done / tasks.length) * 100) : 0 }
}

/* ───────── Agenda unificada ───────── */

export type AgendaKind = 'evento' | 'pendiente' | 'fecha especial' | 'cumpleaños' | 'viaje' | 'hogar' | 'meta' | 'proyecto' | 'carta' | 'vencimiento' | 'salud' | 'familia' | 'reserva'

export type AgendaItem = {
  key: string
  id: string
  collection: CollectionKey
  date: string
  time?: string
  title: string
  kind: AgendaKind
  important?: boolean
  done?: boolean
  /** Ocurrencia calculada de una serie (evento o pendiente que se repite). */
  recurring?: boolean
  category?: string
  path?: string
  /** Color de la franja (clave de EVENT_COLORS). */
  color?: string
  sticker?: string
  /** Planes de varios días: primer y último día, y qué día es este (1 = el primero). */
  span?: { start: string; end: string; day: number; days: number }
}

export type AgendaOptions = {
  /** Repite los planes de varios días en cada día que cubren (calendario). Si no, solo aparecen una vez. */
  eachDay?: boolean
}

/** Reúne todo lo que tiene fecha entre `from` y `to` (inclusive), en todos los módulos. */
export function agenda(data: DataState, from: string, to: string, opts: AgendaOptions = {}): AgendaItem[] {
  const items: AgendaItem[] = []
  const inRange = (d?: string) => Boolean(d && d >= from && d <= to)
  const push = (r: AnyRecord, collection: CollectionKey, date: string, kind: AgendaKind, extra: Partial<AgendaItem> = {}) =>
    items.push({
      key: `${collection}:${r.id}:${date}:${kind}`,
      id: r.id,
      collection,
      date,
      title: String(r.title ?? ''),
      kind,
      path: pathForCollection(collection),
      ...extra,
    })

  // Planes de varios días: un elemento por cada día cubierto (o solo el primero visible)
  const pushSpan = (r: AnyRecord, collection: CollectionKey, start: string, end: string, kind: AgendaKind, extra: Partial<AgendaItem>) => {
    const days = diffDays(start, end) + 1
    const first = start < from ? from : start
    const last = end > to ? to : end
    for (let d = first; d <= last; d = addDays(d, 1)) {
      const day = diffDays(start, d) + 1
      push(r, collection, d, kind, { ...extra, time: day === 1 ? extra.time : undefined, span: { start, end, day, days } })
      if (!opts.eachDay) break
    }
  }

  // Eventos: las repeticiones se calculan, no se duplican registros
  for (const e of data.events) {
    if (!e.date) continue
    const recurring = isRecurring(e.repeat)
    const extra = { time: e.time, important: e.important, recurring, category: e.category, color: e.color, sticker: e.sticker }
    const length = e.endDate && e.endDate > e.date ? diffDays(e.date, e.endDate) : 0
    for (const d of occurrencesBetween(e.date, e.repeat, length ? addDays(from, -length) : from, to, e.repeatUntil || undefined)) {
      if (length) pushSpan(e, 'events', d, addDays(d, length), 'evento', extra)
      else push(e, 'events', d, 'evento', extra)
    }
  }
  // Pendientes: la fecha actual, las ocurrencias ya cumplidas y las próximas de la serie
  for (const t of data.tasks) {
    if (!t.date) continue
    const extra = { important: t.priority === 'alta', category: t.category }
    if (inRange(t.date)) push(t, 'tasks', t.date, 'pendiente', { ...extra, done: t.done, recurring: isRecurring(t.repeat) })
    if (!isRecurring(t.repeat)) continue
    for (const d of t.history ?? []) if (inRange(d) && d !== t.date) push(t, 'tasks', d, 'pendiente', { ...extra, done: true, recurring: true })
    if (!t.done) {
      for (const d of occurrencesBetween(t.date, t.repeat, from, to)) if (d !== t.date) push(t, 'tasks', d, 'pendiente', { ...extra, recurring: true })
    }
  }

  // Fechas anuales: se proyectan al año del rango
  const yearly = (iso: string) => {
    const out: string[] = []
    for (let y = Number(from.slice(0, 4)); y <= Number(to.slice(0, 4)); y++) {
      const d = `${y}${iso.slice(4, 10)}`
      if (inRange(d)) out.push(d)
    }
    return out
  }
  for (const s of data.specialDates) {
    if (!s.date) continue
    const dates = s.yearly ? yearly(s.date) : inRange(s.date) ? [s.date] : []
    for (const d of dates) push(s, 'specialDates', d, 'fecha especial', { important: true })
  }
  for (const p of data.family) {
    const b = p.birthday as string | undefined
    if (b) for (const d of yearly(b)) push(p, 'family', d, 'cumpleaños', { title: `Cumpleaños de ${p.title}`, important: true })
  }
  for (const t of data.trips) {
    if (!t.start) continue
    const extra = { title: `Viaje: ${t.title}`, important: true, color: 'cielo' }
    if (t.end && t.end > t.start) {
      if (t.start <= to && t.end >= from) pushSpan(t, 'trips', t.start, t.end, 'viaje', extra)
    } else if (inRange(t.start)) push(t, 'trips', t.start, 'viaje', extra)
  }
  for (const h of data.home) if (inRange(h.next as string)) push(h, 'home', h.next as string, 'hogar')
  for (const g of data.goals) if (inRange(g.deadline) && g.status !== 'alcanzada') push(g, 'goals', g.deadline!, 'meta', { title: `Meta: ${g.title}` })
  for (const p of data.projects) if (inRange(p.deadline) && p.status !== 'Terminado') push(p, 'projects', p.deadline!, 'proyecto', { title: `Entrega: ${p.title}` })
  for (const l of data.futureLetters) if (inRange(l.openOn)) push(l, 'futureLetters', l.openOn!, 'carta', { title: `Abrir carta: ${l.title}` })
  for (const a of data.archive) if (inRange(a.expires as string) && a.status !== 'archivada') push(a, 'archive', a.expires as string, 'vencimiento', { title: `Vence: ${a.title}` })
  // Salud: citas y controles programados, y el próximo control indicado
  for (const h of data.health) {
    const appt = HEALTH_APPOINTMENTS.includes(String(h.kind)) && h.status !== 'Cancelada'
    if (appt && inRange(h.date as string)) push(h, 'health', h.date as string, 'salud', { time: h.time as string | undefined, done: h.status === 'Realizada', important: true })
    if (inRange(h.nextDate as string)) push(h, 'health', h.nextDate as string, 'salud', { title: `Próximo control: ${h.title}` })
  }
  for (const f of data.familyEvents) if (inRange(f.date as string)) push(f, 'familyEvents', f.date as string, 'familia', { time: f.time as string | undefined, done: f.status === 'Realizado', important: f.kind === 'Celebración' || f.kind === 'Acontecimiento' })
  for (const b of data.bookings) if (inRange(b.start as string)) push(b, 'bookings', b.start as string, 'reserva', { time: b.time as string | undefined, title: `${b.kind}: ${b.title}` })

  return items.sort((a, b) => (a.date + (a.time ?? '99')).localeCompare(b.date + (b.time ?? '99')))
}

export function upcoming(data: DataState, days = 14, from = todayISO()): AgendaItem[] {
  return agenda(data, from, addDays(from, days))
}

/** Próximo evento importante (eventos marcados, fechas especiales, cumpleaños, viajes). */
export function nextImportant(data: DataState, from = todayISO()): AgendaItem | undefined {
  return agenda(data, from, addDays(from, 366)).find((i) => i.important && i.kind !== 'pendiente')
}

export function nextBirthday(iso: string, from = todayISO()) {
  const next = nextYearlyOccurrence(iso, from)
  return { date: next, inDays: diffDays(from, next) }
}

/* ───────── Hábitos ───────── */

export const WEEKDAY_SHORT = ['L', 'M', 'X', 'J', 'V', 'S', 'D']
export const WEEKDAY_NAMES = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']

/** ¿Le toca al hábito ese día? (diario, o solo los días elegidos). */
export function habitScheduled(h: Habit, date: string): boolean {
  if (h.frequency !== 'dias' || !h.days?.length) return true
  return h.days.includes(weekdayIndex(date))
}

export function habitDone(h: Habit, date: string): boolean {
  return (h.log ?? []).includes(date)
}

export function habitsForDay(data: DataState, date: string): Habit[] {
  return data.habits.filter((h) => !h.archived && habitScheduled(h, date))
}

/** Veces programadas y cumplidas entre dos fechas (inclusive). */
export function habitStats(h: Habit, from: string, to: string) {
  const created = h.createdAt ? h.createdAt.slice(0, 10) : from
  let scheduled = 0
  let done = 0
  for (let d = from; d <= to; d = addDays(d, 1)) {
    const isDone = habitDone(h, d)
    // Los días anteriores a su creación no cuentan, salvo que se hayan marcado
    if (!habitScheduled(h, d) || (d < created && !isDone)) continue
    scheduled++
    if (isDone) done++
  }
  return { scheduled, done, pct: scheduled ? Math.round((done / scheduled) * 100) : 0 }
}

export function habitWeekCount(h: Habit, date = todayISO()): number {
  const start = startOfWeek(date)
  const end = addDays(start, 6)
  return (h.log ?? []).filter((d) => d >= start && d <= end).length
}

/** Días programados de la semana. */
export function habitWeekTarget(h: Habit): number {
  return h.frequency === 'dias' && h.days?.length ? h.days.length : 7
}

/** Racha actual: días programados seguidos cumplidos (los días libres no la rompen). */
export function habitStreak(h: Habit, today = todayISO()): number {
  const set = new Set(h.log ?? [])
  let day = today
  // Si hoy toca y aún no está hecho, la racha se cuenta desde ayer
  if (habitScheduled(h, day) && !set.has(day)) day = addDays(day, -1)
  let n = 0
  for (let guard = 0; guard < 3660; guard++) {
    if (habitScheduled(h, day)) {
      if (!set.has(day)) break
      n++
    }
    day = addDays(day, -1)
  }
  return n
}

/** Mejor racha histórica. */
export function habitBestStreak(h: Habit): number {
  const log = [...(h.log ?? [])].sort()
  if (!log.length) return 0
  const set = new Set(log)
  let best = 0
  let run = 0
  for (let d = log[0]; d <= log[log.length - 1]; d = addDays(d, 1)) {
    if (!habitScheduled(h, d)) continue
    run = set.has(d) ? run + 1 : 0
    best = Math.max(best, run)
  }
  return best
}

/* ───────── Rutinas y victorias ───────── */

export function winsForDay(data: DataState, date: string) {
  return data.wins.filter((w) => w.date === date).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

/* ───────── Finanzas ───────── */

/**
 * Balance de un período (mes «AAAA-MM» o año «AAAA»). Todo sale de los
 * movimientos: gastos de viajes, compras y aportes de ahorro son movimientos,
 * así que alimentan el balance y los presupuestos sin duplicarse.
 */
export function monthFinance(data: DataState, month = monthKey(todayISO())) {
  const tx = data.transactions.filter((t) => t.date?.startsWith(month))
  const income = tx.filter((t) => t.kind === 'ingreso').reduce((s, t) => s + Number(t.amount || 0), 0)
  const expense = tx.filter((t) => t.kind === 'gasto').reduce((s, t) => s + Number(t.amount || 0), 0)
  const fixed = tx.filter((t) => t.kind === 'gasto' && t.nature === 'Fijo').reduce((s, t) => s + Number(t.amount || 0), 0)
  const byCategory = new Map<string, number>()
  for (const t of tx) if (t.kind === 'gasto') byCategory.set(t.category || 'Otros', (byCategory.get(t.category || 'Otros') ?? 0) + Number(t.amount || 0))
  // Los presupuestos son mensuales: en vista anual se multiplican por 12
  const factor = month.length === 4 ? 12 : 1
  const status = (spent: number, amount: number) => {
    const pct = amount ? Math.round((spent / amount) * 100) : 0
    return { spent, remaining: amount - spent, pct, level: pct > 100 ? ('over' as const) : pct >= 80 ? ('near' as const) : ('ok' as const) }
  }
  const budgets = data.budgets
    .filter((b) => b.category !== TOTAL_BUDGET)
    .map((b) => ({ ...b, amount: Number(b.amount || 0) * factor, ...status(byCategory.get(b.category) ?? 0, Number(b.amount || 0) * factor) }))
  const totalRecord = data.budgets.find((b) => b.category === TOTAL_BUDGET)
  const global = totalRecord ? { ...totalRecord, amount: Number(totalRecord.amount || 0) * factor, ...status(expense, Number(totalRecord.amount || 0) * factor) } : undefined
  const budgetTotal = global ? global.amount : budgets.reduce((s, b) => s + Number(b.amount || 0), 0)
  const budgetSpent = global ? expense : budgets.reduce((s, b) => s + b.spent, 0)
  return { month, tx, income, expense, fixed, variable: expense - fixed, balance: income - expense, byCategory, budgets, global, budgetTotal, budgetSpent }
}

/** Ahorro de una meta: ahorro inicial + aportes − retiros (los aportes son movimientos con la meta vinculada). */
export function savingProgress(data: DataState, s: Saving) {
  const moves = data.transactions.filter((t) => t.savingId === s.id).sort((a, b) => b.date.localeCompare(a.date))
  const deposits = moves.filter((t) => t.kind === 'gasto').reduce((x, t) => x + Number(t.amount || 0), 0)
  const withdrawals = moves.filter((t) => t.kind === 'ingreso').reduce((x, t) => x + Number(t.amount || 0), 0)
  const saved = Number(s.current || 0) + deposits - withdrawals
  const target = Number(s.target || 0)
  return { moves, deposits, withdrawals, saved, target, pct: target ? Math.min(100, (saved / target) * 100) : 0, missing: Math.max(0, target - saved) }
}

/** Gastos reales de un viaje: los movimientos vinculados a él. */
export function tripSpending(data: DataState, tripId: string) {
  const tx = data.transactions.filter((t) => t.tripId === tripId).sort((a, b) => a.date.localeCompare(b.date))
  const spent = tx.filter((t) => t.kind === 'gasto').reduce((s, t) => s + Number(t.amount || 0), 0)
  return { tx, spent }
}

/* ───────── Hogar ───────── */

const HOME_STEP: Record<string, (iso: string) => string> = {
  Diaria: (d) => addDays(d, 1),
  Semanal: (d) => addDays(d, 7),
  Quincenal: (d) => addDays(d, 14),
  Mensual: (d) => addMonths(d, 1),
  Trimestral: (d) => addMonths(d, 3),
  Anual: (d) => addMonths(d, 12),
}

/** Próxima fecha de una tarea del hogar después de hacerla (undefined si era de una sola vez). */
export function nextHomeDate(h: HomeTask, doneOn: string): string | undefined {
  const step = HOME_STEP[h.frequency ?? '']
  return step ? step(doneOn) : undefined
}

/** Tareas del hogar que tocan hoy o están atrasadas (aparecen también en pendientes y en Mi día). */
export function homeDue(data: DataState, date = todayISO()): HomeTask[] {
  return data.home.filter((h) => h.next && h.next <= date).sort((a, b) => String(a.next).localeCompare(String(b.next)))
}

/* ───────── Fechas especiales ───────── */

/** Fechas especiales y cumpleaños cuyo aviso anticipado ya empezó. */
export function upcomingCelebrations(data: DataState, from = todayISO()) {
  const out: { id: string; collection: CollectionKey; title: string; date: string; inDays: number }[] = []
  for (const s of data.specialDates) {
    if (!s.date) continue
    const date = s.yearly ? nextYearlyOccurrence(s.date, from) : s.date
    const inDays = diffDays(from, date)
    const window = Number((s as AnyRecord).remindDays ?? 7)
    if (inDays >= 0 && inDays <= window) out.push({ id: s.id, collection: 'specialDates', title: s.title, date, inDays })
  }
  for (const p of data.family) {
    const b = p.birthday as string | undefined
    if (!b) continue
    const { date, inDays } = nextBirthday(b, from)
    if (inDays <= 7) out.push({ id: p.id, collection: 'family', title: `Cumpleaños de ${p.title}`, date, inDays })
  }
  return out.sort((a, b) => a.inDays - b.inDays)
}

/** Ingresos y gastos de los últimos n meses (para gráficos). */
export function financeTrend(data: DataState, months = 6, today = todayISO()) {
  const out: { month: string; ingresos: number; gastos: number }[] = []
  const d = new Date(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1, 1)
  for (let i = months - 1; i >= 0; i--) {
    const m = new Date(d.getFullYear(), d.getMonth() - i, 1)
    const key = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}`
    const f = monthFinance(data, key)
    out.push({ month: key, ingresos: f.income, gastos: f.expense })
  }
  return out
}

/* ───────── Búsqueda global ───────── */

export type SearchResult = { collection: CollectionKey; record: AnyRecord; title: string; snippet: string; path?: string }

export function searchAll(data: DataState, query: string, limit = 60): SearchResult[] {
  const q = normalize(query).trim()
  if (q.length < 2) return []
  const results: SearchResult[] = []
  for (const key of COLLECTION_KEYS) {
    if (key === 'customStickers') continue // son imágenes: se buscan en el selector de stickers
    const def = COLLECTIONS[key]
    for (const r of data[key] as AnyRecord[]) {
      const sealed = key === 'futureLetters' && String(r.openOn ?? '') > todayISO()
      const text = sealed ? normalize(r.title) : normalize(searchText(r))
      if (!text.includes(q)) continue
      const title = String(r[def.titleField] ?? r.title ?? r.date ?? 'Sin título')
      const body = sealed ? 'Carta sellada' : def.bodyField ? r[def.bodyField] : r.notes ?? r.body ?? r.description ?? ''
      results.push({
        collection: key,
        record: r,
        title,
        snippet: Array.isArray(body) ? body.map((x) => (typeof x === 'string' ? x : (x as Item)?.text ?? '')).join(' · ') : String(body ?? ''),
        path: key === 'reviews' ? reviewPath(r) : pathForCollection(key),
      })
      if (results.length >= limit) return results
    }
  }
  return results
}

/** Texto buscable de un registro (incluye el texto de pasos, hitos y elementos de lista). */
export function searchText(r: AnyRecord): string {
  const parts: string[] = []
  for (const v of Object.values(r)) {
    if (typeof v === 'string') parts.push(v)
    else if (Array.isArray(v)) for (const x of v) parts.push(typeof x === 'string' ? x : x && typeof x === 'object' && 'text' in x ? String((x as Item).text) : '')
  }
  return parts.join(' ')
}

function reviewPath(r: AnyRecord): string {
  if (r.kind === 'semana') return '/reinicio-semanal'
  if (r.kind === 'mes') return '/balance-mensual'
  return '/cierre-de-ano'
}

export function favorites(data: DataState): SearchResult[] {
  const out: SearchResult[] = []
  for (const key of COLLECTION_KEYS) {
    const def = COLLECTIONS[key]
    for (const r of data[key] as AnyRecord[]) {
      if (!r.favorite) continue
      out.push({ collection: key, record: r, title: String(r[def.titleField] ?? r.title ?? ''), snippet: '', path: pathForCollection(key) })
    }
  }
  return out
}

export function totalRecords(data: DataState): number {
  return COLLECTION_KEYS.reduce((s, k) => s + data[k].length, 0)
}
