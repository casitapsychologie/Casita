import { COLLECTIONS } from '@/config/collections'
import { pathForCollection } from '@/config/universes'
import { addDays, diffDays, monthKey, nextYearlyOccurrence, startOfWeek, todayISO } from '@/lib/dates'
import { normalize } from '@/lib/text'
import { COLLECTION_KEYS, type AnyRecord, type CollectionKey, type DataState, type Habit, type Task } from './types'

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

export function projectProgress(data: DataState, projectId: string) {
  const tasks = data.tasks.filter((t) => t.projectId === projectId)
  const done = tasks.filter((t) => t.done).length
  return { total: tasks.length, done, pct: tasks.length ? Math.round((done / tasks.length) * 100) : 0 }
}

/* ───────── Agenda unificada ───────── */

export type AgendaKind = 'evento' | 'pendiente' | 'fecha especial' | 'cumpleaños' | 'viaje' | 'hogar' | 'meta' | 'proyecto' | 'carta' | 'vencimiento'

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
  path?: string
}

/** Reúne todo lo que tiene fecha entre `from` y `to` (inclusive), en todos los módulos. */
export function agenda(data: DataState, from: string, to: string): AgendaItem[] {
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

  for (const e of data.events) if (inRange(e.date)) push(e, 'events', e.date, 'evento', { time: e.time, important: e.important })
  for (const t of data.tasks) if (inRange(t.date)) push(t, 'tasks', t.date!, 'pendiente', { done: t.done, important: t.priority === 'alta' })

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
    if (inRange(t.start)) push(t, 'trips', t.start!, 'viaje', { title: `Viaje: ${t.title}`, important: true })
  }
  for (const h of data.home) if (inRange(h.next as string)) push(h, 'home', h.next as string, 'hogar')
  for (const g of data.goals) if (inRange(g.deadline) && g.status !== 'Lograda') push(g, 'goals', g.deadline!, 'meta', { title: `Meta: ${g.title}` })
  for (const p of data.projects) if (inRange(p.deadline) && p.status !== 'Terminado') push(p, 'projects', p.deadline!, 'proyecto', { title: `Entrega: ${p.title}` })
  for (const l of data.futureLetters) if (inRange(l.openOn)) push(l, 'futureLetters', l.openOn, 'carta', { title: `Abrir carta: ${l.title}` })
  for (const a of data.archive) if (inRange(a.expires as string)) push(a, 'archive', a.expires as string, 'vencimiento', { title: `Vence: ${a.title}` })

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

export function habitDone(h: Habit, date: string): boolean {
  return (h.log ?? []).includes(date)
}

export function habitWeekCount(h: Habit, date = todayISO()): number {
  const start = startOfWeek(date)
  const end = addDays(start, 6)
  return (h.log ?? []).filter((d) => d >= start && d <= end).length
}

export function habitStreak(h: Habit, today = todayISO()): number {
  const set = new Set(h.log ?? [])
  let day = set.has(today) ? today : addDays(today, -1)
  let n = 0
  while (set.has(day)) {
    n++
    day = addDays(day, -1)
  }
  return n
}

/* ───────── Finanzas ───────── */

export function monthFinance(data: DataState, month = monthKey(todayISO())) {
  const tx = data.transactions.filter((t) => t.date?.startsWith(month))
  const income = tx.filter((t) => t.kind === 'ingreso').reduce((s, t) => s + Number(t.amount || 0), 0)
  const expense = tx.filter((t) => t.kind === 'gasto').reduce((s, t) => s + Number(t.amount || 0), 0)
  const byCategory = new Map<string, number>()
  for (const t of tx) if (t.kind === 'gasto') byCategory.set(t.category || 'Otros', (byCategory.get(t.category || 'Otros') ?? 0) + Number(t.amount || 0))
  const budgets = data.budgets.map((b) => {
    const spent = byCategory.get(b.category) ?? 0
    return { ...b, spent, remaining: Number(b.amount) - spent, pct: b.amount ? Math.round((spent / Number(b.amount)) * 100) : 0 }
  })
  const budgetTotal = data.budgets.reduce((s, b) => s + Number(b.amount || 0), 0)
  return { month, tx, income, expense, balance: income - expense, byCategory, budgets, budgetTotal }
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
    const def = COLLECTIONS[key]
    for (const r of data[key] as AnyRecord[]) {
      const sealed = key === 'futureLetters' && String(r.openOn ?? '') > todayISO()
      const text = sealed ? normalize(r.title) : normalize(Object.values(r).filter((v) => typeof v === 'string' || Array.isArray(v)).flat().join(' '))
      if (!text.includes(q)) continue
      const title = String(r[def.titleField] ?? r.title ?? r.date ?? 'Sin título')
      const body = sealed ? 'Carta sellada' : def.bodyField ? r[def.bodyField] : r.notes ?? r.body ?? r.description ?? ''
      results.push({
        collection: key,
        record: r,
        title,
        snippet: Array.isArray(body) ? body.join(' · ') : String(body ?? ''),
        path: key === 'reviews' ? reviewPath(r) : pathForCollection(key),
      })
      if (results.length >= limit) return results
    }
  }
  return results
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
