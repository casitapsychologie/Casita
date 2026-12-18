import { useSyncExternalStore } from 'react'
import { useNavigate } from 'react-router-dom'
import { CalendarPlus, HeartPulse, Lightbulb, ListPlus, NotebookPen, Receipt, StickyNote, Trophy } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { COLLECTIONS } from '@/config/collections'
import { CASITAS, UNIVERSES, pathForCollection } from '@/config/universes'
import type { CollectionKey } from '@/data/types'
import { Dialog } from '../ui/Dialog'
import { openEditor } from '../records/editor'

let isOpen = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
export function openQuickAdd() {
  isOpen = true
  emit()
}
function close() {
  isOpen = false
  emit()
}

const SHORTCUTS: { label: string; collection: CollectionKey; icon: LucideIcon; initial?: Record<string, unknown> }[] = [
  { label: 'Pendiente', collection: 'tasks', icon: ListPlus },
  { label: 'Cita o evento', collection: 'events', icon: CalendarPlus },
  { label: 'Gasto', collection: 'transactions', icon: Receipt, initial: { kind: 'gasto' } },
  { label: 'Emoción', collection: 'moods', icon: HeartPulse },
  { label: 'Diario', collection: 'journal', icon: NotebookPen },
  { label: 'Nota', collection: 'notes', icon: StickyNote },
  { label: 'Idea', collection: 'ideas', icon: Lightbulb },
  { label: 'Pequeña victoria', collection: 'wins', icon: Trophy },
]

/** Botón universal «+ Añadir»: crea cualquier tipo de registro desde cualquier lugar. */
export function QuickAddHost() {
  const open = useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => isOpen,
  )
  const navigate = useNavigate()
  const pick = (collection: CollectionKey, initial?: Record<string, unknown>) => {
    close()
    // La rueda de la vida tiene su propio formulario de puntajes
    if (collection === 'lifeWheel') return navigate(`${pathForCollection('lifeWheel')}?nueva=1`)
    openEditor({ collection, initial })
  }
  return (
    <Dialog open={open} onClose={close} title="¿Qué quieres añadir?" eyebrow="Añadir" size="lg">
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {SHORTCUTS.map((s) => (
          <button
            key={s.label}
            type="button"
            onClick={() => pick(s.collection, s.initial)}
            className="flex flex-col items-center gap-2 rounded-2xl border border-line px-2 py-4 text-center text-[0.8rem] transition hover:border-ink-soft hover:bg-cream"
            data-autofocus={s.collection === 'tasks' ? true : undefined}
          >
            <s.icon size={20} strokeWidth={1.5} />
            {s.label}
          </button>
        ))}
      </div>
      <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {UNIVERSES.map((u) => {
          const c = CASITAS[u.casita]
          const options = u.sections.filter((s) => s.collection)
          return (
            <div key={u.slug}>
              <p className="eyebrow mb-2" style={{ color: c.ink }}>{u.number} · {u.short}</p>
              <ul className="flex flex-col">
                {options.map((s) => (
                  <li key={s.slug}>
                    <button type="button" onClick={() => pick(s.collection!)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm text-ink-soft hover:bg-ink/[0.04] hover:text-ink">
                      <span className="h-2 w-2 rounded-full" style={{ background: c.ink }} />
                      {COLLECTIONS[s.collection!].singular.replace(/^./, (x) => x.toUpperCase())}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
    </Dialog>
  )
}
