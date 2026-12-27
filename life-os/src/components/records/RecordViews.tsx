import { useMemo, useState, type ReactNode } from 'react'
import { Download, Plus, Search, Star } from 'lucide-react'
import { COLLECTIONS, newLabel } from '@/config/collections'
import { usePhotoUrl } from '@/data/photos'
import { store, useData } from '@/data/store'
import type { AnyRecord, CollectionDef, CollectionKey, DataState } from '@/data/types'
import { cn } from '@/lib/cn'
import { exportCsv } from '@/lib/export'
import { formatDayMonth, formatWeekday, parseISODate } from '@/lib/dates'
import { excerpt, matches } from '@/lib/text'
import { searchText } from '@/data/selectors'
import { Button, IconButton } from '../ui/Button'
import { optionLabel } from '../ui/Fields'
import { CheckCircle, EmptyState, Tag } from '../ui/Primitives'
import { openEditor } from './editor'
import { usedOptions } from './RecordForm'
import { formatMeta, recordTitle } from './meta'

/* ───────── Ordenar y filtrar ───────── */

function sortRecords(def: CollectionDef, items: AnyRecord[]): AnyRecord[] {
  const { field, dir } = def.sort ?? { field: 'createdAt', dir: 'desc' as const }
  const factor = dir === 'asc' ? 1 : -1
  return [...items].sort((a, b) => {
    const av = a[field]
    const bv = b[field]
    // Los vacíos siempre al final
    if (av === undefined || av === '') return bv === undefined || bv === '' ? 0 : 1
    if (bv === undefined || bv === '') return -1
    return String(av).localeCompare(String(bv), 'es', { numeric: true }) * factor
  })
}

/* ───────── Fila de lista ───────── */

export function RecordRow({ collection, record, data, trailing }: { collection: CollectionKey; record: AnyRecord; data: DataState; trailing?: ReactNode }) {
  const def = COLLECTIONS[collection]
  const done = def.doneField ? Boolean(record[def.doneField]) : false
  const metas = (def.meta ?? []).map((k) => formatMeta(def, k, record, data)).filter(Boolean) as string[]
  const body = def.bodyField ? record[def.bodyField] : record.notes ?? record.description ?? record.why
  return (
    <li className="group flex items-start gap-3 py-3.5">
      {def.doneField ? (
        <CheckCircle
          checked={done}
          label={done ? 'Marcar como no completado' : 'Marcar como completado'}
          onChange={() => void store.update(collection, record.id, { [def.doneField!]: !done, ...(collection === 'tasks' ? { doneAt: !done ? new Date().toISOString() : undefined } : {}) } as never)}
          className="mt-0.5"
        />
      ) : (
        <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--u-ink)]" aria-hidden />
      )}
      <button type="button" onClick={() => openEditor({ collection, id: record.id })} className="min-w-0 flex-1 text-left">
        <span className={cn('block text-[0.97rem] leading-snug', done && 'text-ink-mute line-through decoration-ink-mute/50')}>{recordTitle(def, record)}</span>
        {(metas.length > 0 || (record.tags?.length ?? 0) > 0) && (
          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-mute">
            {metas.map((m) => <span key={m}>{m}</span>)}
            {record.tags?.map((t) => <Tag key={t}>{t}</Tag>)}
          </span>
        )}
        {typeof body === 'string' && body && <span className="mt-1 block text-sm text-ink-soft">{excerpt(body, 120)}</span>}
      </button>
      {trailing}
      <FavoriteButton collection={collection} record={record} />
    </li>
  )
}

export function FavoriteButton({ collection, record }: { collection: CollectionKey; record: AnyRecord }) {
  return (
    <IconButton
      label={record.favorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}
      onClick={() => void store.toggleFavorite(collection, record.id)}
      className={cn('h-8 w-8', record.favorite ? 'text-[var(--u-ink)]' : 'opacity-40 group-hover:opacity-100 focus:opacity-100 max-lg:opacity-60')}
    >
      <Star size={15} fill={record.favorite ? 'currentColor' : 'none'} />
    </IconButton>
  )
}

/* ───────── Tarjeta de galería ───────── */

export function RecordCard({ collection, record, data }: { collection: CollectionKey; record: AnyRecord; data: DataState }) {
  const def = COLLECTIONS[collection]
  const { url } = usePhotoUrl(record.photoId)
  const metas = (def.meta ?? []).map((k) => formatMeta(def, k, record, data)).filter(Boolean) as string[]
  const body = def.bodyField ? record[def.bodyField] : record.notes
  return (
    <article className="group card relative flex flex-col overflow-hidden transition hover:shadow-[var(--shadow-lift)]">
      <button type="button" onClick={() => openEditor({ collection, id: record.id })} className="flex flex-1 flex-col text-left">
        {url ? (
          <img src={url} alt="" className="aspect-[4/3] w-full object-cover" loading="lazy" />
        ) : (
          <div className="flex aspect-[4/3] w-full items-end bg-[var(--u-bg)] p-4">
            <span className="font-serif text-3xl italic leading-none text-[var(--u-ink)] opacity-70">{recordTitle(def, record).slice(0, 1)}</span>
          </div>
        )}
        <div className="flex flex-1 flex-col p-4">
          <h3 className={cn('font-serif text-[1.3rem] leading-tight', def.doneField && record[def.doneField] ? 'text-ink-mute' : '')}>{recordTitle(def, record)}</h3>
          {metas.length > 0 && <p className="mt-1.5 text-xs text-ink-mute">{metas.join(' · ')}</p>}
          {typeof body === 'string' && body && <p className="mt-2 text-sm text-ink-soft">{excerpt(body, 90)}</p>}
        </div>
      </button>
      <div className="absolute right-2 top-2 rounded-full bg-paper/85 backdrop-blur">
        <FavoriteButton collection={collection} record={record} />
      </div>
    </article>
  )
}

/* ───────── Entrada tipo diario ───────── */

export function JournalItem({ collection, record }: { collection: CollectionKey; record: AnyRecord }) {
  const def = COLLECTIONS[collection]
  const date = def.dateField ? (record[def.dateField] as string | undefined) : undefined
  const body = def.bodyField ? record[def.bodyField] : undefined
  const text = Array.isArray(body) ? body.join(' · ') : String(body ?? '')
  return (
    <li className="group grid grid-cols-[4.5rem_1fr_auto] gap-4 py-5 sm:grid-cols-[6rem_1fr_auto]">
      <div className="pt-1">
        {date && /^\d{4}-\d{2}-\d{2}/.test(date) ? (
          <>
            <p className="font-serif text-3xl leading-none">{parseISODate(date).getDate()}</p>
            <p className="mt-1 text-[0.7rem] uppercase tracking-[0.14em] text-ink-mute">{formatDayMonth(date).replace(/^\d+\s*/, '')} · {formatWeekday(date, 'short')}</p>
          </>
        ) : (
          <span className="mt-2 block h-1.5 w-1.5 rounded-full bg-[var(--u-ink)]" />
        )}
      </div>
      <button type="button" onClick={() => openEditor({ collection, id: record.id })} className="min-w-0 text-left">
        <h3 className="font-serif text-[1.4rem] leading-tight">{collection === 'journal' || collection === 'notes' || collection === 'gratitude' || collection === 'yearReviews' ? String(record.title ?? '') : recordTitle(def, record)}</h3>
        {text && <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{excerpt(text, 220)}</p>}
        {record.tags && record.tags.length > 0 && (
          <span className="mt-2 flex flex-wrap gap-1.5">{record.tags.map((t) => <Tag key={t}>{t}</Tag>)}</span>
        )}
      </button>
      <FavoriteButton collection={collection} record={record} />
    </li>
  )
}

/* ───────── Explorador de colección ───────── */

type BrowserProps = {
  collection: CollectionKey
  /** Sustituye los registros mostrados (por ejemplo, ya filtrados). */
  items?: AnyRecord[]
  renderItem?: (r: AnyRecord) => ReactNode
  newInitial?: Record<string, unknown>
  emptyAction?: ReactNode
  toolbarExtra?: ReactNode
  hideNew?: boolean
}

export function CollectionBrowser({ collection, items, renderItem, newInitial, toolbarExtra, hideNew }: BrowserProps) {
  const data = useData()
  const def = COLLECTIONS[collection]
  const all = (items ?? (data[collection] as AnyRecord[])) as AnyRecord[]
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  const [tag, setTag] = useState('')
  const [onlyFav, setOnlyFav] = useState(false)
  const [hideDone, setHideDone] = useState(false)
  const [showArchived, setShowArchived] = useState(false)

  const filterBase = def.filterField ? def.fields.find((f) => f.key === def.filterField) : undefined
  const filterField = useMemo(() => (filterBase?.allowCustom && filterBase.options ? { ...filterBase, options: usedOptions(filterBase, filterBase.options, all) } : filterBase), [filterBase, all])
  const allTags = useMemo(() => Array.from(new Set(all.flatMap((r) => r.tags ?? []))).sort(), [all])

  const visible = useMemo(() => {
    const out = all.filter((r) => {
      if (def.archivedStatus && (r.status === def.archivedStatus) !== showArchived) return false
      if (onlyFav && !r.favorite) return false
      if (hideDone && def.doneField && r[def.doneField]) return false
      if (filter && r[def.filterField!] !== filter) return false
      if (tag && !(r.tags ?? []).includes(tag)) return false
      if (query && !matches(searchText(r), query)) return false
      return true
    })
    return sortRecords(def, out)
  }, [all, onlyFav, hideDone, showArchived, filter, tag, query, def])

  const create = () => openEditor({ collection, initial: newInitial })
  const isFiltered = Boolean(query || filter || tag || onlyFav || hideDone || showArchived)

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        <label className="relative min-w-[12rem] flex-1">
          <span className="sr-only">Buscar en {def.singular}s</span>
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-mute" />
          <input className="input h-10 rounded-full py-0 pl-10" placeholder="Buscar…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        {filterField?.options && (
          <select aria-label={`Filtrar por ${filterField.label.toLowerCase()}`} className="input h-10 w-auto rounded-full py-0 pr-8" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">{filterField.label}: todas</option>
            {filterField.options.map((o) => <option key={o} value={o}>{optionLabel(o)}</option>)}
          </select>
        )}
        {allTags.length > 0 && (
          <select aria-label="Filtrar por etiqueta" className="input h-10 w-auto rounded-full py-0 pr-8" value={tag} onChange={(e) => setTag(e.target.value)}>
            <option value="">Etiquetas: todas</option>
            {allTags.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        )}
        <Button variant={onlyFav ? 'soft' : 'secondary'} size="sm" className="h-10" onClick={() => setOnlyFav((v) => !v)} aria-pressed={onlyFav} icon={<Star size={14} fill={onlyFav ? 'currentColor' : 'none'} />}>
          Favoritos
        </Button>
        {def.doneField && (
          <Button variant={hideDone ? 'soft' : 'secondary'} size="sm" className="h-10" onClick={() => setHideDone((v) => !v)} aria-pressed={hideDone}>
            Ocultar completados
          </Button>
        )}
        {def.archivedStatus && (
          <Button variant={showArchived ? 'soft' : 'secondary'} size="sm" className="h-10" onClick={() => setShowArchived((v) => !v)} aria-pressed={showArchived}>
            {showArchived ? 'Ver activas' : 'Ver archivadas'}
          </Button>
        )}
        {toolbarExtra}
        <IconButton label="Exportar a CSV" onClick={() => exportCsv(collection, visible)} disabled={!visible.length} className="disabled:opacity-30">
          <Download size={17} />
        </IconButton>
        {!hideNew && (
          <Button onClick={create} icon={<Plus size={16} />} className="max-sm:hidden">
            {newLabel(def)}
          </Button>
        )}
      </div>

      {visible.length === 0 ? (
        isFiltered ? (
          <EmptyState compact title="Nada coincide" text="Prueba con otra búsqueda o quita los filtros." />
        ) : (
          <EmptyState title={def.empty.title} text={def.empty.text} action={!hideNew && <Button onClick={create} icon={<Plus size={16} />}>{newLabel(def)}</Button>} />
        )
      ) : def.view === 'gallery' && !renderItem ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
          {visible.map((r) => <RecordCard key={r.id} collection={collection} record={r} data={data} />)}
        </div>
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {visible.map((r) =>
            renderItem ? renderItem(r) : def.view === 'journal' ? <JournalItem key={r.id} collection={collection} record={r} /> : <RecordRow key={r.id} collection={collection} record={r} data={data} />,
          )}
        </ul>
      )}
      {visible.length > 0 && <p className="mt-4 text-xs text-ink-mute">{visible.length} de {all.length}</p>}
      {!hideNew && (
        <Button onClick={create} icon={<Plus size={16} />} className="mt-6 w-full sm:hidden" size="lg">
          {newLabel(def)}
        </Button>
      )}
    </div>
  )
}
