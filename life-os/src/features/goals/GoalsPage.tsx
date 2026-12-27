import { useMemo, useState } from 'react'
import { ChevronDown, Pencil, Plus, Search } from 'lucide-react'
import type { Section, Universe } from '@/config/universes'
import { GOAL_STATUSES } from '@/config/collections'
import { SectionLayout } from '@/components/layout/SectionLayout'
import { openEditor } from '@/components/records/editor'
import { FavoriteButton } from '@/components/records/RecordViews'
import { Button, IconButton } from '@/components/ui/Button'
import { optionLabel } from '@/components/ui/Fields'
import { CheckCircle, EmptyState, Progress } from '@/components/ui/Primitives'
import { goalProgress, projectProgress, searchText } from '@/data/selectors'
import { store, useData } from '@/data/store'
import type { AnyRecord, Goal, Item } from '@/data/types'
import { cn } from '@/lib/cn'
import { formatShortDate, todayISO } from '@/lib/dates'
import { newId } from '@/lib/id'
import { matches } from '@/lib/text'
import { toast } from '@/lib/toast'
import { LinkedRecords } from './GoalsPages'
import { TaskLine } from '../day/widgets'

const HORIZONS = [
  { key: '', label: 'Todas' },
  { key: 'anual', label: 'Anuales' },
  { key: 'trimestral', label: 'Trimestrales' },
  { key: 'mensual', label: 'Mensuales' },
]
const PRIORITY_ORDER: Record<string, number> = { alta: 0, media: 1, baja: 2 }
type SortKey = 'deadline' | 'priority' | 'progress' | 'title'

/** Marca o desmarca un hito; si con eso todos quedan cumplidos, ofrece dar la meta por alcanzada. */
export async function toggleMilestone(goal: Goal, id: string) {
  const milestones = (goal.milestones ?? []).map((m) => (m.id === id ? { ...m, done: !m.done, date: !m.done ? todayISO() : undefined } : m))
  const allDone = milestones.length > 0 && milestones.every((m) => m.done)
  const patch: Partial<Goal> = { milestones }
  if (allDone && goal.status !== 'alcanzada') {
    patch.status = 'alcanzada'
    toast(`¡Meta alcanzada! «${goal.title}» tiene todos sus hitos cumplidos.`, 'success')
  } else if (!allDone && goal.status === 'alcanzada') patch.status = 'en curso'
  else if (goal.status === 'pendiente' && milestones.some((m) => m.done)) patch.status = 'en curso'
  await store.update('goals', goal.id, patch)
}

export function GoalsPage({ universe, section }: { universe: Universe; section: Section }) {
  const data = useData()
  const [horizon, setHorizon] = useState('')
  const [status, setStatus] = useState('')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<SortKey>('deadline')
  const [open, setOpen] = useState<string>()

  const visible = useMemo(() => {
    const list = data.goals.filter(
      (g) => (!horizon || g.horizon === horizon) && (!status || g.status === status) && (!query || matches(searchText(g as AnyRecord), query)),
    )
    return list.sort((a, b) => {
      if (sort === 'priority') return (PRIORITY_ORDER[a.priority ?? 'media'] ?? 1) - (PRIORITY_ORDER[b.priority ?? 'media'] ?? 1)
      if (sort === 'progress') return goalProgress(b).pct - goalProgress(a).pct
      if (sort === 'title') return a.title.localeCompare(b.title, 'es')
      return (a.deadline ?? '9999').localeCompare(b.deadline ?? '9999')
    })
  }, [data.goals, horizon, status, query, sort])

  const create = () => openEditor({ collection: 'goals', initial: horizon ? { horizon } : undefined })

  return (
    <SectionLayout universe={universe} section={section} actions={<Button icon={<Plus size={16} />} onClick={create}>Nueva meta</Button>}>
      {data.goals.length === 0 ? (
        <EmptyState
          title="Tus metas te esperan"
          text="Escribe una meta anual, trimestral o mensual, divídela en hitos y conecta proyectos y pendientes."
          action={<Button icon={<Plus size={16} />} onClick={create}>Nueva meta</Button>}
        />
      ) : (
        <>
          <div className="mb-4 flex flex-wrap gap-1.5" role="tablist" aria-label="Horizonte">
            {HORIZONS.map((h) => (
              <button
                key={h.key || 'todas'}
                role="tab"
                aria-selected={horizon === h.key}
                type="button"
                onClick={() => setHorizon(h.key)}
                className={cn('rounded-full border px-3.5 py-1.5 text-sm transition', horizon === h.key ? 'border-[var(--u-ink)] bg-[var(--u-bg)] text-[var(--u-ink)]' : 'border-line text-ink-soft hover:bg-ink/5')}
              >
                {h.label} <span className="text-xs opacity-70">{data.goals.filter((g) => !h.key || g.horizon === h.key).length}</span>
              </button>
            ))}
          </div>
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <label className="relative min-w-[12rem] flex-1">
              <span className="sr-only">Buscar metas</span>
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-mute" />
              <input className="input h-10 rounded-full py-0 pl-10" placeholder="Buscar…" value={query} onChange={(e) => setQuery(e.target.value)} />
            </label>
            <select aria-label="Filtrar por estado" className="input h-10 w-auto rounded-full py-0 pr-8" value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">Estado: todos</option>
              {GOAL_STATUSES.map((s) => <option key={s} value={s}>{optionLabel(s)}</option>)}
            </select>
            <select aria-label="Ordenar" className="input h-10 w-auto rounded-full py-0 pr-8" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
              <option value="deadline">Ordenar: fecha objetivo</option>
              <option value="priority">Ordenar: prioridad</option>
              <option value="progress">Ordenar: avance</option>
              <option value="title">Ordenar: nombre</option>
            </select>
          </div>

          {visible.length === 0 ? (
            <EmptyState compact title="Nada coincide" text="Prueba con otro horizonte, estado o búsqueda." />
          ) : (
            <ul className="flex flex-col gap-4">
              {visible.map((g) => (
                <GoalCard key={g.id} goal={g} open={open === g.id} onToggle={() => setOpen(open === g.id ? undefined : g.id)} />
              ))}
            </ul>
          )}
          <p className="mt-4 text-xs text-ink-mute">El avance de una meta con hitos se calcula con los hitos alcanzados. Sin hitos, usa el avance manual.</p>
        </>
      )}
    </SectionLayout>
  )
}

function GoalCard({ goal, open, onToggle }: { goal: Goal; open: boolean; onToggle: () => void }) {
  const data = useData()
  const prog = goalProgress(goal)
  const projects = data.projects.filter((p) => p.goalId === goal.id)
  const tasks = data.tasks.filter((t) => t.goalId === goal.id)
  const notes = data.notes.filter((n) => n.goalId === goal.id)
  const ideas = data.ideas.filter((n) => n.goalId === goal.id)
  const milestones = goal.milestones ?? []
  const [draft, setDraft] = useState('')
  const overdue = goal.deadline && goal.deadline < todayISO() && goal.status !== 'alcanzada'

  const addMilestone = async () => {
    const text = draft.trim()
    if (!text) return
    setDraft('')
    const next: Item[] = [...milestones, { id: newId(), text, done: false }]
    await store.update('goals', goal.id, { milestones: next, status: goal.status === 'alcanzada' ? 'en curso' : goal.status })
  }

  return (
    <li className="card p-5 sm:p-6" data-goal={goal.id}>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-start sm:gap-3">
        <button type="button" onClick={onToggle} aria-expanded={open} className="min-w-0 flex-1 text-left">
          <span className="eyebrow block">
            {[goal.horizon && `Meta ${goal.horizon}`, goal.area, goal.priority && `Prioridad ${goal.priority}`].filter(Boolean).join(' · ')}
          </span>
          <span className="flex items-center gap-2">
            <ChevronDown size={16} className={cn('shrink-0 text-ink-mute transition-transform', open && 'rotate-180')} />
            <span className="font-serif text-[1.45rem] leading-tight">{goal.title}</span>
          </span>
          <span className="ml-6 mt-1 flex flex-wrap gap-x-3 text-xs text-ink-mute">
            {goal.start && <span>Desde {formatShortDate(goal.start)}</span>}
            {goal.deadline && <span className={cn(overdue && 'text-danger')}>Objetivo: {formatShortDate(goal.deadline)}</span>}
            {prog.byMilestones && <span>{prog.done}/{prog.total} hitos</span>}
            {projects.length > 0 && <span>{projects.length} {projects.length === 1 ? 'proyecto' : 'proyectos'}</span>}
          </span>
        </button>
        <div className="flex shrink-0 items-center justify-end gap-1">
        <select
          aria-label={`Estado de ${goal.title}`}
          className="input h-8 w-auto rounded-full py-0 pr-7 text-xs"
          value={goal.status ?? 'pendiente'}
          onChange={(e) => void store.update('goals', goal.id, { status: e.target.value as Goal['status'] }).then(() => toast('Estado actualizado.', 'success'))}
        >
          {GOAL_STATUSES.map((s) => <option key={s} value={s}>{optionLabel(s)}</option>)}
        </select>
        <IconButton label="Editar meta" onClick={() => openEditor({ collection: 'goals', id: goal.id })} className="h-8 w-8"><Pencil size={15} /></IconButton>
        <FavoriteButton collection="goals" record={goal as AnyRecord} />
        </div>
      </div>
      <div className="ml-6 mt-3 flex items-center gap-3">
        <div className="flex-1"><Progress value={prog.pct} label={`Avance de ${goal.title}`} /></div>
        <span className="font-serif text-xl" data-goal-pct>{prog.pct}%</span>
      </div>

      {open && (
        <div className="ml-6 mt-4 flex flex-col gap-4">
          {goal.description && <p className="text-sm text-ink-soft">{goal.description}</p>}
          <div>
            <p className="eyebrow mb-1">Hitos</p>
            {milestones.length === 0 && <p className="text-xs text-ink-mute">Sin hitos. Añádelos para que el avance se calcule solo.</p>}
            <ul>
              {milestones.map((m) => (
                <li key={m.id} className="flex items-center gap-3 border-b border-line py-2 last:border-0">
                  <CheckCircle checked={Boolean(m.done)} label={`Hito «${m.text}»: ${m.done ? 'desmarcar' : 'marcar como alcanzado'}`} onChange={() => void toggleMilestone(goal, m.id)} />
                  <span className={cn('flex-1 text-[0.95rem]', m.done && 'text-ink-mute line-through')}>{m.text}</span>
                  {m.done && m.date && <span className="text-xs text-ink-mute">{formatShortDate(m.date)}</span>}
                </li>
              ))}
            </ul>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                void addMilestone()
              }}
              className="flex items-center gap-3 py-2"
            >
              <Plus size={16} className="text-ink-mute" />
              <input aria-label="Nuevo hito" className="flex-1 bg-transparent text-sm outline-none placeholder:text-ink-mute/70" placeholder="Añadir un hito (Enter)" value={draft} onChange={(e) => setDraft(e.target.value)} />
            </form>
          </div>

          <div>
            <p className="eyebrow mb-1">Proyectos vinculados</p>
            {projects.length === 0 ? (
              <p className="text-xs text-ink-mute">
                Ninguno.{' '}
                <button type="button" className="underline underline-offset-4" onClick={() => openEditor({ collection: 'projects', initial: { goalId: goal.id } })}>Crear proyecto para esta meta</button>
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {projects.map((p) => {
                  const pp = projectProgress(data, p.id)
                  return (
                    <li key={p.id}>
                      <button type="button" className="w-full text-left" onClick={() => openEditor({ collection: 'projects', id: p.id })}>
                        <span className="mb-1 flex justify-between text-sm"><span>{p.title}</span><span className="text-ink-mute">{pp.pct}%</span></span>
                        <Progress value={pp.pct} label={`Avance de ${p.title}`} />
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          {tasks.length > 0 && (
            <div>
              <p className="eyebrow mb-1">Pendientes de esta meta</p>
              <ul>{tasks.map((t) => <TaskLine key={t.id} task={t} showDate />)}</ul>
            </div>
          )}

          <LinkedRecords notes={notes as AnyRecord[]} ideas={ideas as AnyRecord[]} initial={{ goalId: goal.id }} />
          {goal.why && <p className="font-serif text-lg italic text-ink-soft">«{goal.why}»</p>}
        </div>
      )}
    </li>
  )
}
