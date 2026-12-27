import { COLLECTIONS } from '@/config/collections'
import { nextOccurrence, isRecurring } from '@/lib/recurrence'
import type { AnyRecord, CollectionKey, Item } from './types'
import { asUuid, isUuid } from '@/lib/uuid'

/**
 * Normalización de registros. Es idempotente: se aplica al cargar (datos de
 * versiones anteriores) y en cada alta o edición, de modo que los componentes
 * siempre reciben la forma actual del modelo. Las conversiones usan IDs
 * deterministas para que no cambien entre recargas.
 */

const GOAL_STATUS: Record<string, string> = { 'En curso': 'en curso', 'En pausa': 'pausada', Lograda: 'alcanzada' }
const IDEA_STAGE: Record<string, string> = {
  Semilla: 'nueva',
  Explorando: 'en desarrollo',
  'Lista para empezar': 'en desarrollo',
  'Hecha realidad': 'realizada',
}

function toItems(value: unknown, ownerId: string, checked: string[] = []): Item[] {
  if (!Array.isArray(value)) return []
  return value
    .map((v, i): Item | null => {
      if (typeof v === 'string') return v.trim() ? { id: `${ownerId}-${i}`, text: v.trim(), done: checked.includes(v) } : null
      if (v && typeof v === 'object' && 'text' in v) {
        const o = v as Item
        return { ...o, id: o.id || `${ownerId}-${i}`, text: String(o.text ?? '') }
      }
      return null
    })
    .filter((x): x is Item => x !== null)
}

export function normalizeRecord(key: CollectionKey, input: AnyRecord, patch?: Partial<AnyRecord>): AnyRecord {
  const r: AnyRecord = { ...input }
  const def = COLLECTIONS[key]

  switch (key) {
    case 'tasks': {
      // status y done se mantienen sincronizados; el cambio explícito manda
      if (patch && 'status' in patch) r.done = r.status === 'completada'
      else if (patch && 'done' in patch) r.status = r.done ? 'completada' : r.status === 'completada' || !r.status ? 'pendiente' : r.status
      else if (!r.status) r.status = r.done ? 'completada' : 'pendiente'
      else r.done = r.status === 'completada'
      if (!r.repeat) r.repeat = 'ninguna'
      // Al completar una tarea recurrente se registra la ocurrencia y avanza a la siguiente fecha
      if (patch && r.done && !input.__new && isRecurring(String(r.repeat)) && typeof r.date === 'string' && r.date) {
        const history = Array.isArray(r.history) ? (r.history as string[]) : []
        r.history = [...history, r.date]
        r.date = nextOccurrence(r.date, r.repeat as never)
        r.done = false
        r.status = 'pendiente'
        r.lastDoneAt = new Date().toISOString()
      } else if (r.done && !r.doneAt) r.doneAt = new Date().toISOString()
      else if (!r.done && r.doneAt) delete r.doneAt
      break
    }
    case 'goals':
      if (typeof r.status === 'string' && GOAL_STATUS[r.status]) r.status = GOAL_STATUS[r.status]
      r.milestones = toItems(r.milestones, r.id)
      if (!r.horizon) r.horizon = 'anual'
      // Los hitos alcanzados actualizan el estado de la meta
      if (patch && 'milestones' in patch && !('status' in patch && patch.status !== input.status)) {
        const ms = r.milestones as Item[]
        if (ms.length && ms.every((m) => m.done)) r.status = 'alcanzada'
        else if (r.status === 'alcanzada' && ms.length) r.status = 'en curso'
        else if (r.status === 'pendiente' && ms.some((m) => m.done)) r.status = 'en curso'
      }
      // Fecha en que se alcanzó (alimenta los balances mensual y anual)
      if (r.status === 'alcanzada' && !r.achievedAt) r.achievedAt = typeof r.updatedAt === 'string' && !patch ? r.updatedAt : new Date().toISOString()
      if (r.status !== 'alcanzada') delete r.achievedAt
      break
    case 'ideas':
      if (!r.status && typeof r.stage === 'string') r.status = IDEA_STAGE[r.stage] ?? 'nueva'
      delete r.stage
      break
    case 'lists': {
      const checked = Array.isArray(r.checked) ? (r.checked as string[]) : []
      r.items = toItems(r.items, r.id, checked)
      delete r.checked
      break
    }
    case 'routines':
      r.steps = toItems(r.steps, r.id)
      if (!r.completions || typeof r.completions !== 'object') r.completions = {}
      break
    case 'habits':
      if (r.frequency !== 'dias') r.frequency = 'diario'
      if (r.frequency === 'dias' && (!Array.isArray(r.days) || !(r.days as number[]).length)) r.frequency = 'diario'
      delete r.target
      if (!Array.isArray(r.log)) r.log = []
      break
    case 'moods':
      // La intensidad pasó de 1–5 a 1–10
      if (r.scale !== 10) {
        if (!input.__new && typeof r.intensity === 'number') r.intensity = Math.min(10, Math.max(1, Math.round(r.intensity * 2)))
        r.scale = 10
      }
      if (typeof r.intensity !== 'number' || !Number.isFinite(r.intensity)) r.intensity = 5
      if (!Array.isArray(r.emotions)) r.emotions = []
      break
    case 'meals':
      if (r.meal === 'Comida') r.meal = 'Cena'
      if (r.meal === 'Onces') r.meal = 'Merienda'
      break
    case 'books':
      if (r.status === 'Leído') r.status = 'Terminado'
      if (r.status === 'Terminado' && !r.finishedOn) r.finishedOn = (typeof r.updatedAt === 'string' ? r.updatedAt : new Date().toISOString()).slice(0, 10)
      if (r.status === 'Leyendo' && !r.startedOn) r.startedOn = (typeof r.updatedAt === 'string' ? r.updatedAt : new Date().toISOString()).slice(0, 10)
      break
    case 'wishlist':
      if (!r.status) r.status = 'pendiente'
      if (r.status === 'comprado' && !r.purchasedOn) r.purchasedOn = new Date().toISOString().slice(0, 10)
      if (r.status !== 'comprado') delete r.purchasedOn
      break
    case 'gratitude':
      if (!r.kind) r.kind = 'Gratitud'
      break
    case 'futureLetters':
      if (!r.kind) r.kind = 'Carta'
      break
    case 'dreams':
      if (!r.kind) r.kind = r.photoId ? 'Imagen' : 'Frase'
      break
    case 'home':
      if (!Array.isArray(r.doneDates)) r.doneDates = []
      break
    case 'trips':
      // El campo «Itinerario e ideas» pasó a ser la descripción del viaje
      if (!r.description && typeof r.notes === 'string' && r.notes) r.description = r.notes
      delete r.notes
      for (const k of ['itinerary', 'places', 'packing', 'documents']) r[k] = toItems(r[k], r.id)
      break
    case 'projects':
      if (r.status === 'Terminado' && !r.finishedAt) r.finishedAt = typeof r.updatedAt === 'string' ? r.updatedAt : new Date().toISOString()
      if (r.status !== 'Terminado') delete r.finishedAt
      break
    case 'learning':
      if (!r.category && typeof r.kind === 'string') r.category = r.kind === 'Lectura' ? 'Libro de formación' : r.kind
      delete r.kind
      break
  }

  // Identificadores: todo debe ser UUID (lo exige la base de datos en la nube).
  // Los IDs antiguos se convierten de forma determinista, así sus relaciones siguen coincidiendo.
  if (!isUuid(r.id)) r.id = asUuid(String(r.id))
  for (const f of def.fields) {
    const v = r[f.key]
    if (f.type === 'relation' && typeof v === 'string' && v && !isUuid(v)) r[f.key] = asUuid(v)
    if (f.type === 'items' && Array.isArray(v)) r[f.key] = (v as Item[]).map((it) => (isUuid(it.id) ? it : { ...it, id: asUuid(it.id) }))
  }
  if (key === 'routines' && r.completions && typeof r.completions === 'object') {
    const c = r.completions as Record<string, string[]>
    if (Object.values(c).some((ids) => ids.some((x) => !isUuid(x)))) {
      r.completions = Object.fromEntries(Object.entries(c).map(([d, ids]) => [d, ids.map((x) => asUuid(x))]))
    }
  }

  // Todos los registros tienen estado
  if (!r.status) {
    const hasStatusField = def.fields.some((f) => f.key === 'status')
    if (def.defaultStatus) r.status = def.defaultStatus
    else if (!hasStatusField) r.status = 'activo'
  }
  delete r.__new
  return r
}
