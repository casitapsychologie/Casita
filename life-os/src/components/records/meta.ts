import { COLLECTIONS } from '@/config/collections'
import type { AnyRecord, CollectionDef, DataState } from '@/data/types'
import { formatShortDate, formatTime } from '@/lib/dates'
import { formatMoney } from '@/lib/format'
import { optionLabel } from '../ui/Fields'

/** Texto legible de un campo para mostrar en listas y tarjetas. */
export function formatMeta(def: CollectionDef, key: string, record: AnyRecord, data: DataState): string | null {
  const field = def.fields.find((f) => f.key === key)
  const v = record[key]
  if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)) return null
  if (!field) return String(v)
  switch (field.type) {
    case 'date':
      if (key === 'endDate') return `Hasta el ${formatShortDate(String(v))}`
      return `${field.label === 'Fecha' || field.label === 'Fecha límite' ? '' : field.label + ': '}${formatShortDate(String(v))}`
    case 'time':
      return formatTime(String(v))
    case 'money':
      return formatMoney(Number(v))
    case 'number':
      return key === 'minutes' || key === 'duration' ? `${v} min` : key === 'servings' ? `${v} porciones` : key === 'pages' ? `${v} págs.` : `${field.label}: ${v}`
    case 'checkbox':
      return v ? field.label : null
    case 'rating':
      return '★'.repeat(Number(v))
    case 'range':
      return field.unit ? `${field.label} ${v}${field.unit}` : `${v}%`
    case 'multiselect':
      return (v as string[]).map((x) => optionLabel(x)).join(', ')
    case 'select':
      if (key === 'repeat') return v === 'ninguna' ? null : `↻ ${optionLabel(String(v))}`
      if (key === 'horizon') return `Meta ${String(v)}`
      return key === 'priority' ? `Prioridad ${optionLabel(String(v)).toLowerCase()}` : optionLabel(String(v))
    case 'items': {
      const items = v as { done?: boolean }[]
      if (field.checkable) return `${items.filter((i) => i.done).length}/${items.length} ${key === 'milestones' ? 'hitos' : 'marcados'}`
      return `${items.length} ${items.length === 1 ? 'paso' : 'pasos'}`
    }
    case 'weekdays':
    case 'color':
    case 'sticker':
      return null
    case 'relation': {
      const target = (data[field.relation!] as AnyRecord[]).find((r) => r.id === v)
      return target ? `${COLLECTIONS[field.relation!].singular.replace(/^./, (c) => c.toUpperCase())}: ${target.title}` : null
    }
    default:
      return String(v)
  }
}

export function recordTitle(def: CollectionDef, r: AnyRecord): string {
  const v = r[def.titleField] ?? r.title
  if (def.titleField === 'date' && typeof v === 'string') return formatShortDate(v)
  return String(v || r.meal || 'Sin título')
}
