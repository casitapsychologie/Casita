import type { AnyRecord, CollectionKey, Item } from '../types'
import { stableUuid } from '@/lib/uuid'

/**
 * Traducción entre los registros del dispositivo (documentos) y las tablas
 * relacionales de Supabase. Las listas anidadas (hitos, pasos, elementos,
 * días cumplidos) se guardan en tablas hijas con su propia clave foránea.
 * Los campos sin columna propia van a `extra` (jsonb), para no perder nada.
 */

export type Row = Record<string, unknown>
export type ChildDef = { table: string; fk: string; order?: string }
export type ChildRows = Record<string, Row[]>

type Field = [docKey: string, column: string, kind?: 'date' | 'time' | 'number' | 'bool' | 'array' | 'json']

export type Mapper = {
  collection: CollectionKey
  table: string
  children: ChildDef[]
  toRow(doc: AnyRecord): { row: Row; children: ChildRows }
  fromRow(row: Row, children: ChildRows): AnyRecord
}

const COMMON_DOC_KEYS = ['id', 'createdAt', 'updatedAt', 'status', 'category', 'tags', 'favorite', 'photoId', 'ownerId']

const iso = (v: unknown) => (v ? new Date(String(v)).toISOString() : undefined)
const clean = (v: unknown) => (v === '' || v === undefined ? null : v)

function commonRow(doc: AnyRecord): Row {
  return {
    id: doc.id,
    created_at: iso(doc.createdAt) ?? new Date().toISOString(),
    client_updated_at: iso(doc.updatedAt) ?? new Date().toISOString(),
    deleted_at: null,
    status: clean(doc.status),
    category: clean(doc.category),
    tags: Array.isArray(doc.tags) ? doc.tags.map(String) : [],
    favorite: Boolean(doc.favorite),
    photo_id: clean(doc.photoId),
  }
}

function commonDoc(row: Row): AnyRecord {
  const doc: AnyRecord = {
    id: String(row.id),
    createdAt: iso(row.created_at)!,
    updatedAt: iso(row.client_updated_at)!,
  }
  if (row.status != null) doc.status = String(row.status)
  if (row.category != null) doc.category = String(row.category)
  if (Array.isArray(row.tags) && row.tags.length) doc.tags = row.tags as string[]
  if (row.favorite) doc.favorite = true
  if (row.photo_id != null) doc.photoId = String(row.photo_id)
  return doc
}

function toColumn(v: unknown, kind?: Field[2]): unknown {
  if (v === undefined || v === null || v === '') return kind === 'array' || kind === 'json' ? [] : kind === 'bool' ? false : null
  switch (kind) {
    case 'number': {
      const n = Number(v)
      return Number.isFinite(n) ? n : null
    }
    case 'bool':
      return Boolean(v)
    case 'array':
      return Array.isArray(v) ? v : []
    case 'time':
      return String(v).slice(0, 5)
    default:
      return v
  }
}

function fromColumn(v: unknown, kind?: Field[2]): unknown {
  if (v === null || v === undefined) return undefined
  switch (kind) {
    case 'time':
      return String(v).slice(0, 5)
    case 'number':
      return Number(v)
    case 'bool':
      return v ? true : undefined
    case 'array':
      return Array.isArray(v) && v.length ? v : undefined
    case 'date':
      return String(v).slice(0, 10)
    default:
      return v
  }
}

/** Crea un mapeador a partir de la lista de campos con columna propia. */
function mapper(
  collection: CollectionKey,
  table: string,
  fields: Field[],
  nested: {
    children?: ChildDef[]
    /** Claves del documento que se guardan en tablas hijas (no van a `extra`). */
    nestedKeys?: string[]
    toChildren?: (doc: AnyRecord) => ChildRows
    fromChildren?: (doc: AnyRecord, children: ChildRows) => void
  } = {},
): Mapper {
  const mapped = new Set([...COMMON_DOC_KEYS, ...fields.map((f) => f[0]), ...(nested.nestedKeys ?? [])])
  return {
    collection,
    table,
    children: nested.children ?? [],
    toRow(doc) {
      const row = commonRow(doc)
      for (const [k, col, kind] of fields) row[col] = toColumn(doc[k], kind)
      const extra: Row = {}
      for (const [k, v] of Object.entries(doc)) if (!mapped.has(k) && v !== undefined) extra[k] = v
      row.extra = extra
      return { row, children: nested.toChildren?.(doc) ?? {} }
    },
    fromRow(row, children) {
      const doc = commonDoc(row)
      for (const [k, col, kind] of fields) {
        const v = fromColumn(row[col], kind)
        if (v !== undefined) doc[k] = v
      }
      if (row.extra && typeof row.extra === 'object') for (const [k, v] of Object.entries(row.extra as Row)) if (!(k in doc)) doc[k] = v
      nested.fromChildren?.(doc, children)
      return doc
    },
  }
}

const byPosition = (a: Row, b: Row) => Number(a.position) - Number(b.position)

export const MAPPERS: Partial<Record<CollectionKey, Mapper>> = {
  goals: mapper(
    'goals',
    'goals',
    [
      ['title', 'title'], ['description', 'description'], ['horizon', 'horizon'], ['area', 'area'],
      ['start', 'start_date', 'date'], ['deadline', 'target_date', 'date'], ['priority', 'priority'],
      ['progress', 'manual_progress', 'number'], ['why', 'why'],
    ],
    {
      children: [{ table: 'goal_milestones', fk: 'goal_id' }],
      nestedKeys: ['milestones'],
      toChildren: (doc) => ({
        goal_milestones: ((doc.milestones as Item[]) ?? []).map((m, i) => ({
          id: m.id, goal_id: doc.id, position: i, text: m.text, done: Boolean(m.done), done_on: m.done && m.date ? m.date : null, deleted_at: null,
        })),
      }),
      fromChildren: (doc, ch) => {
        doc.milestones = (ch.goal_milestones ?? []).sort(byPosition).map((r) => {
          const it: Item = { id: String(r.id), text: String(r.text), done: Boolean(r.done) }
          if (r.done_on) it.date = String(r.done_on)
          return it
        })
      },
    },
  ),
  projects: mapper('projects', 'projects', [
    ['title', 'title'], ['description', 'description'], ['objectives', 'objectives', 'array'],
    ['start', 'start_date', 'date'], ['deadline', 'end_date', 'date'], ['budget', 'budget', 'number'], ['goalId', 'goal_id'],
  ]),
  learning: mapper('learning', 'learning_items', [
    ['title', 'title'], ['source', 'source'], ['deadline', 'target_date', 'date'], ['progress', 'progress', 'number'], ['url', 'url'], ['notes', 'notes'],
  ]),
  tasks: mapper('tasks', 'tasks', [
    ['title', 'title'], ['notes', 'description'], ['date', 'due_date', 'date'], ['priority', 'priority'], ['repeat', 'repeat'],
    ['history', 'repeat_history', 'array'], ['doneAt', 'done_at'], ['projectId', 'project_id'], ['goalId', 'goal_id'],
  ], { nestedKeys: ['done'] }),
  events: mapper('events', 'calendar_events', [
    ['title', 'title'], ['notes', 'description'], ['date', 'start_date', 'date'], ['time', 'start_time', 'time'], ['endTime', 'end_time', 'time'],
    ['place', 'place'], ['important', 'important', 'bool'], ['repeat', 'repeat'], ['repeatUntil', 'repeat_until', 'date'],
  ]),
  habits: mapper(
    'habits',
    'habits',
    [['title', 'title'], ['frequency', 'frequency'], ['days', 'weekdays', 'array'], ['why', 'why'], ['archived', 'archived', 'bool']],
    {
      children: [{ table: 'habit_logs', fk: 'habit_id' }],
      nestedKeys: ['log'],
      toChildren: (doc) => ({
        habit_logs: Array.from(new Set((doc.log as string[]) ?? [])).map((d) => ({ id: stableUuid(`habit-log:${doc.id}:${d}`), habit_id: doc.id, log_date: d, deleted_at: null })),
      }),
      fromChildren: (doc, ch) => {
        doc.log = (ch.habit_logs ?? []).map((r) => String(r.log_date).slice(0, 10)).sort()
      },
    },
  ),
  routines: mapper(
    'routines',
    'routines',
    [['title', 'title'], ['moment', 'moment'], ['duration', 'duration_minutes', 'number']],
    {
      children: [
        { table: 'routine_steps', fk: 'routine_id' },
        { table: 'routine_step_logs', fk: 'routine_id' },
      ],
      nestedKeys: ['steps', 'completions'],
      toChildren: (doc) => {
        const steps = (doc.steps as Item[]) ?? []
        const ids = new Set(steps.map((s) => s.id))
        const completions = (doc.completions as Record<string, string[]>) ?? {}
        return {
          routine_steps: steps.map((s, i) => ({ id: s.id, routine_id: doc.id, position: i, text: s.text, deleted_at: null })),
          routine_step_logs: Object.entries(completions).flatMap(([date, stepIds]) =>
            stepIds.filter((s) => ids.has(s)).map((s) => ({ id: stableUuid(`routine-log:${s}:${date}`), routine_id: doc.id, step_id: s, log_date: date, deleted_at: null })),
          ),
        }
      },
      fromChildren: (doc, ch) => {
        doc.steps = (ch.routine_steps ?? []).sort(byPosition).map((r) => ({ id: String(r.id), text: String(r.text) }))
        const completions: Record<string, string[]> = {}
        for (const r of ch.routine_step_logs ?? []) (completions[String(r.log_date).slice(0, 10)] ??= []).push(String(r.step_id))
        doc.completions = completions
      },
    },
  ),
  dailyPages: mapper('dailyPages', 'daily_pages', [['date', 'day', 'date'], ['intention', 'intention'], ['notes', 'notes'], ['priorities', 'priorities', 'json']]),
  wins: mapper('wins', 'wins', [['title', 'title'], ['date', 'day', 'date']]),
  notes: mapper('notes', 'notes', [['title', 'title'], ['body', 'body'], ['projectId', 'project_id'], ['goalId', 'goal_id']]),
  ideas: mapper('ideas', 'ideas', [['title', 'title'], ['body', 'body'], ['projectId', 'project_id'], ['goalId', 'goal_id']]),
  lists: mapper('lists', 'custom_lists', [['title', 'title'], ['template', 'is_template', 'bool']], {
    children: [{ table: 'custom_list_items', fk: 'list_id' }],
    nestedKeys: ['items'],
    toChildren: (doc) => ({
      custom_list_items: ((doc.items as Item[]) ?? []).map((it, i) => ({ id: it.id, list_id: doc.id, position: i, text: it.text, done: Boolean(it.done), deleted_at: null })),
    }),
    fromChildren: (doc, ch) => {
      doc.items = (ch.custom_list_items ?? []).sort(byPosition).map((r) => ({ id: String(r.id), text: String(r.text), done: Boolean(r.done) }))
    },
  }),
}

/** Colecciones sin tabla propia (fase 5): documento completo en `module_records`. */
export function genericMapper(collection: CollectionKey): Mapper {
  return {
    collection,
    table: 'module_records',
    children: [],
    toRow(doc) {
      const data: Row = {}
      for (const [k, v] of Object.entries(doc)) if (!COMMON_DOC_KEYS.includes(k) && v !== undefined) data[k] = v
      return { row: { ...commonRow(doc), collection, data }, children: {} }
    },
    fromRow(row) {
      return { ...(row.data as Row), ...commonDoc(row) } as AnyRecord
    },
  }
}

export function mapperFor(collection: CollectionKey): Mapper {
  return MAPPERS[collection] ?? genericMapper(collection)
}

/** Orden de subida: primero lo que otros referencian (metas, luego proyectos). */
export const PUSH_ORDER: CollectionKey[] = ['goals', 'projects']

export const MAIN_TABLES = Array.from(new Set([...Object.values(MAPPERS).map((m) => m!.table), 'module_records']))
