import { useState } from 'react'
import { ArrowDown, ArrowUp, Plus, X } from 'lucide-react'
import type { Item } from '@/data/types'
import { newId } from '@/lib/id'
import { cn } from '@/lib/cn'
import { WEEKDAY_NAMES, WEEKDAY_SHORT } from '@/data/selectors'
import { CheckCircle } from './Primitives'

/**
 * Editor de elementos ordenables: pasos de rutina, hitos de una meta,
 * elementos de una lista. Permite añadir, editar, quitar, reordenar y marcar.
 */
export function ItemsEditor({ id, value, onChange, checkable, dated, placeholder = 'Escribe y pulsa Enter', addLabel = 'Añadir' }: {
  id?: string
  value: Item[]
  onChange: (items: Item[]) => void
  checkable?: boolean
  /** Cada elemento lleva un día (itinerario, historial de celebraciones). */
  dated?: boolean
  placeholder?: string
  addLabel?: string
}) {
  const [draft, setDraft] = useState('')
  const items = Array.isArray(value) ? value : []
  const add = () => {
    const text = draft.trim()
    if (!text) return
    onChange([...items, { id: newId(), text, done: false, ...(dated ? { day: items[items.length - 1]?.day ?? '' } : {}) }])
    setDraft('')
  }
  const patch = (i: number, p: Partial<Item>) => onChange(items.map((it, j) => (j === i ? { ...it, ...p } : it)))
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir
    if (j < 0 || j >= items.length) return
    const next = [...items]
    ;[next[i], next[j]] = [next[j], next[i]]
    onChange(next)
  }

  return (
    <div className="flex flex-col gap-1.5">
      {items.length > 0 && (
        <ol className="flex flex-col gap-1" data-items-editor>
          {items.map((it, i) => (
            <li key={it.id} className="flex items-center gap-1.5 rounded-xl border border-line bg-paper px-2 py-1">
              {checkable ? (
                <CheckCircle checked={Boolean(it.done)} onChange={() => patch(i, { done: !it.done, date: !it.done ? new Date().toISOString().slice(0, 10) : undefined })} label={`Marcar «${it.text}»`} />
              ) : (
                <span className="w-6 text-center font-serif text-sm text-ink-mute">{i + 1}</span>
              )}
              {dated && (
                <input type="date" aria-label={`Día de «${it.text}»`} className="w-[8.6rem] shrink-0 rounded-lg bg-ink/[0.04] px-1.5 py-1 text-xs" value={it.day ?? ''} onChange={(e) => patch(i, { day: e.target.value || undefined })} />
              )}
              <input
                className={cn('min-w-0 flex-1 bg-transparent py-1.5 text-sm outline-none', it.done && 'text-ink-mute line-through')}
                value={it.text}
                aria-label={`Elemento ${i + 1}`}
                onChange={(e) => patch(i, { text: e.target.value })}
              />
              <button type="button" className="rounded-full p-1.5 text-ink-mute hover:bg-ink/5 disabled:opacity-30" aria-label="Subir" disabled={i === 0} onClick={() => move(i, -1)}>
                <ArrowUp size={14} />
              </button>
              <button type="button" className="rounded-full p-1.5 text-ink-mute hover:bg-ink/5 disabled:opacity-30" aria-label="Bajar" disabled={i === items.length - 1} onClick={() => move(i, 1)}>
                <ArrowDown size={14} />
              </button>
              <button type="button" className="rounded-full p-1.5 text-ink-mute hover:bg-danger/10 hover:text-danger" aria-label={`Quitar «${it.text}»`} onClick={() => onChange(items.filter((_, j) => j !== i))}>
                <X size={14} />
              </button>
            </li>
          ))}
        </ol>
      )}
      <div className="flex gap-1.5">
        <input
          id={id}
          className="input flex-1"
          value={draft}
          placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              add()
            }
          }}
        />
        <button type="button" onClick={add} className="inline-flex items-center gap-1 rounded-xl border border-line px-3 text-sm text-ink-soft hover:bg-ink/5" aria-label={addLabel}>
          <Plus size={15} /> <span className="hidden sm:inline">{addLabel}</span>
        </button>
      </div>
    </div>
  )
}

/** Selector de días de la semana (lunes = 0). */
export function WeekdaysInput({ value, onChange }: { value: number[]; onChange: (v: number[]) => void }) {
  const days = Array.isArray(value) ? value : []
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Días de la semana">
      {WEEKDAY_SHORT.map((d, i) => {
        const on = days.includes(i)
        return (
          <button
            key={i}
            type="button"
            aria-pressed={on}
            aria-label={WEEKDAY_NAMES[i]}
            title={WEEKDAY_NAMES[i]}
            onClick={() => onChange(on ? days.filter((x) => x !== i) : [...days, i].sort())}
            className={cn('h-10 w-10 rounded-full border text-sm font-medium transition', on ? 'border-[var(--u-ink)] bg-[var(--u-ink)] text-paper' : 'border-line text-ink-soft hover:bg-ink/5')}
          >
            {d}
          </button>
        )
      })}
    </div>
  )
}
