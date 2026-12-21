import { useId, useRef, useState, type ReactNode } from 'react'
import { ImagePlus, Star, Trash2, X } from 'lucide-react'
import { COLLECTIONS } from '@/config/collections'
import { savePhoto, usePhotoUrl } from '@/data/photos'
import { useCollection } from '@/data/store'
import type { AnyRecord, FieldDef } from '@/data/types'
import { cn } from '@/lib/cn'
import { toast } from '@/lib/toast'
import { Spinner } from './Primitives'
import { ItemsEditor, WeekdaysInput } from './ItemsEditor'
import type { Item } from '@/data/types'
import { EVENT_COLORS, EVENT_COLOR_KEYS } from '@/config/eventColors'
import { Sticker, StickerGrid, stickerLabel } from '@/components/stickers/Sticker'
import { todayISO } from '@/lib/dates'

export function FieldShell({ label, htmlFor, error, help, children, required, className }: {
  label: string; htmlFor?: string; error?: string; help?: string; children: ReactNode; required?: boolean; className?: string
}) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <span className="flex items-baseline gap-1 text-[0.8rem] font-medium text-ink-soft">
        <label htmlFor={htmlFor}>{label}</label>
        {required && <span className="text-[var(--u-ink)]" aria-hidden title="Obligatorio">*</span>}
      </span>
      {children}
      {error ? <p className="text-xs text-danger" role="alert">{error}</p> : help ? <p className="text-xs text-ink-mute">{help}</p> : null}
    </div>
  )
}

const SELECT_LABELS: Record<string, string> = {
  alta: 'Alta', media: 'Media', baja: 'Baja', gasto: 'Gasto', ingreso: 'Ingreso', diario: 'Todos los días', dias: 'Algunos días de la semana', semanal: 'Cada semana',
  ninguna: 'No se repite', diaria: 'Cada día', mensual: 'Cada mes', anual: 'Cada año',
  pendiente: 'Pendiente', 'en curso': 'En curso', completada: 'Completada', pausada: 'Pausada', alcanzada: 'Alcanzada',
  nueva: 'Nueva', 'en desarrollo': 'En desarrollo', realizada: 'Realizada', activa: 'Activa', archivada: 'Archivada',
  trimestral: 'Trimestral',
}
export const optionLabel = (o: string) => SELECT_LABELS[o] ?? o

type InputProps = { field: FieldDef; value: unknown; onChange: (v: unknown) => void; error?: string }

/** Renderiza el control adecuado para cada tipo de campo. */
export function FieldInput({ field, value, onChange, error }: InputProps) {
  const id = useId()
  const shell = (control: ReactNode) => (
    <FieldShell label={field.label} htmlFor={id} error={error} help={field.help} required={field.required} className={field.half ? '' : 'sm:col-span-2'}>
      {control}
    </FieldShell>
  )
  const invalid = { ...(error ? { 'aria-invalid': true } : {}), ...(field.required ? { 'aria-required': true } : {}) }

  switch (field.type) {
    case 'textarea':
      return shell(<textarea id={id} className="input min-h-28 resize-y leading-relaxed" placeholder={field.placeholder} value={String(value ?? '')} onChange={(e) => onChange(e.target.value)} {...invalid} />)
    case 'date':
      return shell(<input id={id} type="date" className="input" value={String(value ?? '')} onChange={(e) => onChange(e.target.value || undefined)} {...invalid} />)
    case 'time':
      return shell(<input id={id} type="time" className="input" value={String(value ?? '')} onChange={(e) => onChange(e.target.value || undefined)} {...invalid} />)
    case 'number':
    case 'money':
      return shell(
        <input
          id={id}
          type="number"
          inputMode={field.type === 'money' ? 'numeric' : 'decimal'}
          min={field.min}
          max={field.max}
          step={field.type === 'money' ? 100 : 'any'}
          className="input"
          placeholder={field.type === 'money' ? '0' : field.placeholder}
          value={value === undefined || value === null ? '' : String(value)}
          onChange={(e) => onChange(e.target.value === '' ? undefined : Number(e.target.value))}
          {...invalid}
        />,
      )
    case 'url':
      return shell(<input id={id} type="url" inputMode="url" className="input" placeholder="https://" value={String(value ?? '')} onChange={(e) => onChange(e.target.value)} {...invalid} />)
    case 'select':
      if (field.allowCustom) return shell(<CustomSelect id={id} options={field.options ?? []} value={value as string | undefined} onChange={onChange} invalid={invalid} />)
      return shell(
        <select id={id} className="input appearance-none" value={String(value ?? '')} onChange={(e) => onChange(e.target.value || undefined)} {...invalid}>
          <option value="">Sin seleccionar</option>
          {field.options?.map((o) => <option key={o} value={o}>{optionLabel(o)}</option>)}
        </select>,
      )
    case 'multiselect': {
      const selected = Array.isArray(value) ? (value as string[]) : []
      return shell(
        <div id={id} role="group" aria-label={field.label} className="flex flex-wrap gap-1.5">
          {field.options?.map((o) => {
            const on = selected.includes(o)
            return (
              <button
                key={o}
                type="button"
                aria-pressed={on}
                onClick={() => onChange(on ? selected.filter((x) => x !== o) : [...selected, o])}
                className={cn('rounded-full border px-3 py-1.5 text-sm transition', on ? 'border-[var(--u-ink)] bg-[var(--u-bg)] text-ink' : 'border-line text-ink-soft hover:border-line-strong')}
              >
                {optionLabel(o)}
              </button>
            )
          })}
        </div>,
      )
    }
    case 'checkbox':
      return (
        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-line px-3.5 py-3 text-sm sm:col-span-2">
          <input type="checkbox" className="h-4 w-4 accent-[var(--u-ink)]" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />
          {field.label}
        </label>
      )
    case 'range':
      return shell(
        <div className="flex items-center gap-3">
          <input id={id} type="range" min={field.min ?? 0} max={field.max ?? 100} step={field.step ?? 5} className="flex-1 accent-[var(--u-ink)]" value={Number(value ?? field.min ?? 0)} onChange={(e) => onChange(Number(e.target.value))} />
          <span className="w-14 text-right font-serif text-xl">{Number(value ?? field.min ?? 0)}{field.unit ?? '%'}</span>
        </div>,
      )
    case 'rating':
      return shell(<RatingInput value={Number(value ?? 0)} max={field.max ?? 5} onChange={onChange} />)
    case 'tags':
      return shell(<TagsInput id={id} value={(value as string[]) ?? []} onChange={onChange} placeholder={field.placeholder} />)
    case 'lines':
      return shell(
        <textarea
          id={id}
          className="input min-h-28 resize-y leading-relaxed"
          value={Array.isArray(value) ? value.join('\n') : String(value ?? '')}
          onChange={(e) => onChange(e.target.value.split('\n'))}
          placeholder={field.placeholder}
        />,
      )
    case 'items':
      return shell(<ItemsEditor id={id} value={(value as Item[]) ?? []} onChange={onChange} checkable={field.checkable} dated={field.dated} placeholder={field.placeholder ?? 'Escribe y pulsa Enter'} />)
    case 'weekdays':
      return shell(<WeekdaysInput value={(value as number[]) ?? []} onChange={onChange} />)
    case 'relation':
      return shell(<RelationSelect id={id} field={field} value={value as string | undefined} onChange={onChange} />)
    case 'photo':
      return shell(<PhotoInput value={value as string | undefined} onChange={onChange} />)
    case 'color':
      return shell(<ColorInput label={field.label} value={value as string | undefined} onChange={onChange} />)
    case 'sticker':
      return shell(<StickerInput value={value as string | undefined} onChange={onChange} />)
    default:
      return shell(<input id={id} type="text" className="input" placeholder={field.placeholder} value={String(value ?? '')} onChange={(e) => onChange(e.target.value)} {...invalid} />)
  }
}

const OTHER = '__otra__'

/** Lista de opciones que también acepta una opción nueva escrita por la persona. */
function CustomSelect({ id, options, value, onChange, invalid }: { id: string; options: string[]; value?: string; onChange: (v: unknown) => void; invalid: Record<string, boolean> }) {
  const known = !value || options.includes(value)
  const [writing, setWriting] = useState(!known)
  if (writing) {
    return (
      <div className="flex gap-2">
        <input id={id} className="input" autoFocus={known} placeholder="Escribe la nueva opción" value={value ?? ''} onChange={(e) => onChange(e.target.value || undefined)} {...invalid} />
        <button type="button" className="shrink-0 rounded-full px-3 text-sm text-ink-soft hover:bg-ink/5" onClick={() => (setWriting(false), onChange(undefined))}>
          Elegir de la lista
        </button>
      </div>
    )
  }
  return (
    <select
      id={id}
      className="input appearance-none"
      value={value ?? ''}
      onChange={(e) => {
        if (e.target.value === OTHER) {
          setWriting(true)
          onChange(undefined)
        } else onChange(e.target.value || undefined)
      }}
      {...invalid}
    >
      <option value="">Sin seleccionar</option>
      {options.map((o) => <option key={o} value={o}>{optionLabel(o)}</option>)}
      <option value={OTHER}>＋ Otra…</option>
    </select>
  )
}

export function RatingInput({ value, max = 5, onChange }: { value: number; max?: number; onChange: (v: number) => void }) {
  return (
    <div className="flex gap-1" role="radiogroup">
      {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} de ${max}`}
          onClick={() => onChange(value === n ? 0 : n)}
          className="rounded-full p-1.5 text-[var(--u-ink)] transition hover:bg-ink/5"
        >
          <Star size={22} strokeWidth={1.4} fill={n <= value ? 'currentColor' : 'none'} />
        </button>
      ))}
    </div>
  )
}

function TagsInput({ id, value, onChange, placeholder }: { id: string; value: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  const [draft, setDraft] = useState('')
  const add = () => {
    const t = draft.trim().replace(/,$/, '')
    if (t && !value.includes(t)) onChange([...value, t])
    setDraft('')
  }
  return (
    <div className="input flex min-h-11 flex-wrap items-center gap-1.5 py-2">
      {value.map((t) => (
        <span key={t} className="inline-flex items-center gap-1 rounded-full bg-[var(--u-bg)] px-2.5 py-0.5 text-xs text-[var(--u-ink)]">
          {t}
          <button type="button" aria-label={`Quitar etiqueta ${t}`} onClick={() => onChange(value.filter((x) => x !== t))}>
            <X size={12} />
          </button>
        </span>
      ))}
      <input
        id={id}
        className="min-w-24 flex-1 bg-transparent text-sm outline-none"
        value={draft}
        placeholder={value.length ? '' : placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault()
            add()
          } else if (e.key === 'Backspace' && !draft && value.length) onChange(value.slice(0, -1))
        }}
        onBlur={add}
      />
    </div>
  )
}

function RelationSelect({ id, field, value, onChange }: { id: string; field: FieldDef; value?: string; onChange: (v?: string) => void }) {
  const items = useCollection(field.relation!) as AnyRecord[]
  const def = COLLECTIONS[field.relation!]
  return (
    <select id={id} className="input appearance-none" value={value ?? ''} onChange={(e) => onChange(e.target.value || undefined)}>
      <option value="">{items.length ? 'Ninguno' : `Aún no tienes ${def.singular === 'meta' ? 'metas' : def.singular + 's'}`}</option>
      {items.map((r) => (
        <option key={r.id} value={r.id}>{String(r[def.titleField] ?? r.title)}</option>
      ))}
    </select>
  )
}

export function PhotoInput({ value, onChange }: { value?: string; onChange: (v?: string) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const { url } = usePhotoUrl(value)

  const pick = async (file?: File) => {
    if (!file) return
    setBusy(true)
    try {
      const id = await savePhoto(file)
      onChange(id)
    } catch (err) {
      toast(err instanceof Error ? err.message : 'No se pudo guardar la foto.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <input ref={input} type="file" accept="image/*" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} tabIndex={-1} />
      {value ? (
        <div className="relative overflow-hidden rounded-xl border border-line">
          {url ? <img src={url} alt="" className="max-h-64 w-full object-cover" /> : <div className="flex h-40 items-center justify-center"><Spinner /></div>}
          <div className="absolute right-2 top-2 flex gap-1.5">
            <button type="button" className="rounded-full bg-paper/90 px-3 py-1.5 text-xs shadow-sm" onClick={() => input.current?.click()}>Cambiar</button>
            <button
              type="button"
              aria-label="Quitar foto"
              className="rounded-full bg-paper/90 p-1.5 shadow-sm"
              onClick={() => onChange(undefined)}
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          className="flex h-28 w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-line-strong text-sm text-ink-mute transition hover:border-ink-soft hover:text-ink-soft"
        >
          {busy ? <Spinner /> : <ImagePlus size={22} strokeWidth={1.4} />}
          {busy ? 'Guardando foto…' : 'Añadir fotografía'}
        </button>
      )}
    </div>
  )
}

/** Muestras de color (paleta suave de las franjas del calendario). */
function ColorInput({ label, value, onChange }: { label: string; value?: string; onChange: (v: unknown) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      <button
        type="button"
        role="radio"
        aria-checked={!value}
        onClick={() => onChange(undefined)}
        className={cn('flex h-9 items-center rounded-full border px-3 text-xs text-ink-soft transition', !value ? 'border-ink ring-1 ring-ink' : 'border-line hover:border-ink-soft')}
      >
        Sin color
      </button>
      {EVENT_COLOR_KEYS.map((k) => {
        const c = EVENT_COLORS[k]
        const on = value === k
        return (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={on}
            data-color={k}
            onClick={() => onChange(k)}
            className={cn('flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition', on ? 'border-ink ring-1 ring-ink' : 'border-transparent hover:border-ink-soft')}
            style={{ background: c.bg, color: c.ink }}
          >
            {c.label}
          </button>
        )
      })}
    </div>
  )
}

/** Un sticker opcional: se elige en una cuadrícula que se despliega aquí mismo. */
function StickerInput({ value, onChange }: { value?: string; onChange: (v: unknown) => void }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {value && <Sticker id={value} size={44} />}
        <button type="button" className="rounded-full border border-line px-3.5 py-2 text-sm hover:border-ink-soft" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {open ? 'Cerrar stickers' : value ? 'Cambiar sticker' : 'Elegir sticker'}
        </button>
        {value && (
          <button type="button" className="rounded-full px-3 py-2 text-sm text-ink-soft hover:bg-ink/5" onClick={() => onChange(undefined)}>
            Quitar «{stickerLabel(value)}»
          </button>
        )}
      </div>
      {open && (
        <div className="max-h-80 overflow-y-auto rounded-2xl border border-line p-3">
          <StickerGrid
            date={todayISO()}
            size={48}
            selected={value ? [value] : []}
            onToggle={(id) => {
              onChange(id === value ? undefined : id)
              setOpen(false)
            }}
          />
        </div>
      )}
    </div>
  )
}
