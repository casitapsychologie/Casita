import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Repeat2, Trophy, X } from 'lucide-react'
import { CASITAS, pathForCollection, universeForCollection } from '@/config/universes'
import { openEditor } from '@/components/records/editor'
import { CheckCircle, EmptyState, Progress } from '@/components/ui/Primitives'
import { activeGoals, goalProgress, habitDone, habitScheduled, habitsForDay, habitStreak, habitWeekCount, habitWeekTarget, projectProgress, winsForDay, type AgendaItem } from '@/data/selectors'
import { store, useData } from '@/data/store'
import { toast } from '@/lib/toast'
import { isRecurring, REPEAT_LABELS } from '@/lib/recurrence'
import type { Habit, Task } from '@/data/types'
import { cn } from '@/lib/cn'
import { eventColor } from '@/config/eventColors'
import { Sticker } from '@/components/stickers/Sticker'
import { formatDayMonth, formatTime, formatWeekday, relativeDay, todayISO, weekDays, WEEKDAY_INITIALS } from '@/lib/dates'
import { prioritiesOf, saveDaily, useDailyPage } from './daily'

/* ───────── Tres prioridades ───────── */

export function PrioritiesEditor({ date }: { date: string }) {
  const page = useDailyPage(date)
  const saved = prioritiesOf(page)
  const [drafts, setDrafts] = useState(saved.map((p) => p.text))
  useEffect(() => setDrafts(prioritiesOf(page).map((p) => p.text)), [page])

  const commit = (i: number, patch: { text?: string; done?: boolean }) => {
    const next = saved.map((p, idx) => (idx === i ? { ...p, ...patch } : p))
    if (JSON.stringify(next) !== JSON.stringify(saved)) void saveDaily(date, { priorities: next })
  }

  return (
    <ol className="flex flex-col">
      {saved.map((p, i) => (
        <li key={i} className="flex items-center gap-3 border-b border-line py-2.5 last:border-0">
          <span className="w-5 font-serif text-xl italic text-[var(--u-ink)]">{i + 1}</span>
          <input
            aria-label={`Prioridad ${i + 1}`}
            className={cn('min-w-0 flex-1 bg-transparent py-1 text-[0.97rem] outline-none placeholder:text-ink-mute/60', p.done && 'text-ink-mute line-through')}
            placeholder={['Lo más importante de hoy', 'Lo segundo', 'Y si queda tiempo…'][i]}
            value={drafts[i] ?? ''}
            onChange={(e) => setDrafts((d) => d.map((t, idx) => (idx === i ? e.target.value : t)))}
            onBlur={() => commit(i, { text: drafts[i].trim() })}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          />
          <CheckCircle checked={p.done} disabled={!p.text} label={`Marcar prioridad ${i + 1} como ${p.done ? 'pendiente' : 'hecha'}`} onChange={() => p.text && commit(i, { done: !p.done })} />
        </li>
      ))}
    </ol>
  )
}

/* ───────── Intención del día ───────── */

export function IntentionEditor({ date, large }: { date: string; large?: boolean }) {
  const page = useDailyPage(date)
  const [draft, setDraft] = useState(page?.intention ?? '')
  useEffect(() => setDraft(page?.intention ?? ''), [page?.intention])
  return (
    <input
      aria-label="Intención del día"
      className={cn('w-full bg-transparent font-serif italic outline-none placeholder:text-ink-mute/60', large ? 'text-[1.7rem] leading-snug' : 'text-xl')}
      placeholder="Hoy elijo…"
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => draft.trim() !== (page?.intention ?? '') && void saveDaily(date, { intention: draft.trim() })}
      onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
    />
  )
}

/* ───────── Agenda ───────── */

const KIND_LABEL: Record<AgendaItem['kind'], string> = {
  evento: 'Evento', pendiente: 'Pendiente', 'fecha especial': 'Fecha especial', cumpleaños: 'Cumpleaños', viaje: 'Viaje',
  hogar: 'Hogar', meta: 'Meta', proyecto: 'Proyecto', carta: 'Futuro yo', vencimiento: 'Archivo',
  salud: 'Salud', familia: 'Familia', reserva: 'Reserva',
}

export function AgendaList({ items, showDate = true, emptyText }: { items: AgendaItem[]; showDate?: boolean; emptyText?: string }) {
  if (!items.length) {
    return <p className="py-3 text-sm text-ink-mute">{emptyText ?? 'Nada agendado.'}</p>
  }
  return (
    <ul className="flex flex-col">
      {items.map((it) => {
        const u = universeForCollection(it.collection)
        return (
          <li key={it.key} className="border-b border-line last:border-0">
            <button
              type="button"
              onClick={() => openEditor({ collection: it.collection, id: it.id })}
              className="flex w-full items-start gap-3 py-2.5 text-left"
            >
              {showDate && (
                <span className="w-14 shrink-0 pt-0.5 text-xs leading-tight text-ink-mute">
                  <span className="block font-medium text-ink-soft">{relativeDay(it.date)}</span>
                  {formatDayMonth(it.date)}
                </span>
              )}
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: eventColor(it.color)?.ink ?? (u ? CASITAS[u.casita].ink : '#8f867d') }} />
              <span className="min-w-0 flex-1">
                <span className={cn('flex items-center gap-1.5 text-[0.95rem]', it.done && 'text-ink-mute line-through')}>
                  <span className="truncate">{it.title}</span>
                  {it.sticker && <Sticker id={it.sticker} size={20} />}
                </span>
                <span className="text-xs text-ink-mute">
                  {KIND_LABEL[it.kind]}
                  {it.span ? ` · día ${it.span.day} de ${it.span.days} (hasta el ${formatDayMonth(it.span.end)})` : ''}
                  {it.time ? ` · ${formatTime(it.time)}` : ''}
                  {it.recurring && <Repeat2 size={11} className="ml-1.5 inline align-[-1px]" aria-label="Se repite" />}
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/* ───────── Pendientes ───────── */

export function TaskLine({ task, showDate }: { task: Task; showDate?: boolean }) {
  const data = useData()
  const project = task.projectId ? data.projects.find((p) => p.id === task.projectId) : undefined
  const overdue = !task.done && task.date && task.date < todayISO()
  return (
    <li className="flex items-start gap-3 border-b border-line py-2.5 last:border-0">
      <CheckCircle
        checked={Boolean(task.done)}
        label={task.done ? 'Marcar como pendiente' : 'Marcar como hecho'}
        onChange={() => void store.update('tasks', task.id, { done: !task.done })}
        className="mt-0.5"
      />
      <button type="button" onClick={() => openEditor({ collection: 'tasks', id: task.id })} className="min-w-0 flex-1 text-left">
        <span className={cn('block text-[0.95rem] leading-snug', task.done && 'text-ink-mute line-through')}>{task.title}</span>
        <span className="flex flex-wrap gap-x-2.5 text-xs text-ink-mute">
          {overdue && <span className="rounded-full bg-danger/10 px-1.5 font-medium text-danger">Atrasado</span>}
          {task.priority === 'alta' && <span className="text-[var(--u-ink)]">Prioridad alta</span>}
          {task.status === 'en curso' && <span>En curso</span>}
          {showDate && task.date && <span className={cn(overdue && 'text-danger')}>{relativeDay(task.date)}</span>}
          {isRecurring(task.repeat) && (
            <span className="inline-flex items-center gap-0.5"><Repeat2 size={11} aria-hidden /> {REPEAT_LABELS[task.repeat!]}</span>
          )}
          {task.category && <span>{task.category}</span>}
          {project && <span>{project.title}</span>}
        </span>
      </button>
    </li>
  )
}

export function QuickTaskInput({ date, projectId, placeholder = 'Añadir un pendiente y presionar Enter' }: { date?: string; projectId?: string; placeholder?: string }) {
  const [title, setTitle] = useState('')
  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const t = title.trim()
    if (!t) return
    setTitle('')
    try {
      await store.create('tasks', { title: t, date, projectId, priority: 'media', status: 'pendiente', done: false })
    } catch {
      setTitle(t)
    }
  }
  return (
    <form onSubmit={submit} className="flex items-center gap-3 py-2.5">
      <Plus size={18} className="text-ink-mute" />
      <input aria-label="Nuevo pendiente" className="min-w-0 flex-1 bg-transparent text-[0.95rem] outline-none placeholder:text-ink-mute/70" placeholder={placeholder} value={title} onChange={(e) => setTitle(e.target.value)} />
    </form>
  )
}

/* ───────── Hábitos ───────── */

export function toggleHabit(h: Habit, date: string) {
  const log = h.log ?? []
  void store.update('habits', h.id, { log: log.includes(date) ? log.filter((d) => d !== date) : [...log, date] })
}

export function HabitCheckins({ date = todayISO(), compact }: { date?: string; compact?: boolean }) {
  const data = useData()
  const habits = habitsForDay(data, date)
  const days = weekDays(date)
  if (!habits.length) {
    if (data.habits.some((h) => !h.archived)) {
      return <p className="py-3 text-sm text-ink-mute">Hoy no tienes hábitos programados. Día libre.</p>
    }
    return (
      <EmptyState
        compact
        title="Sin hábitos todavía"
        text="Crea tu primer hábito y márcalo aquí cada día."
        action={<button className="text-sm underline underline-offset-4" onClick={() => openEditor({ collection: 'habits' })}>Crear un hábito</button>}
      />
    )
  }
  return (
    <ul className="flex flex-col">
      {habits.map((h) => (
        <li key={h.id} className="flex items-center gap-3 border-b border-line py-2.5 last:border-0">
          <CheckCircle checked={habitDone(h, date)} label={`${h.title}: ${habitDone(h, date) ? 'desmarcar' : 'marcar como hecho'} hoy`} onChange={() => toggleHabit(h, date)} />
          <span className="min-w-0 flex-1 truncate text-[0.95rem]">{h.title}</span>
          {!compact && (
            <span className="hidden gap-1 sm:flex" aria-hidden>
              {days.map((d, i) => (
                <span key={d} title={formatWeekday(d)} className={cn('flex h-5 w-5 items-center justify-center rounded-full text-[0.6rem]', habitDone(h, d) ? 'bg-[var(--u-ink)] text-paper' : habitScheduled(h, d) ? 'bg-line/70 text-ink-mute' : 'border border-dashed border-line text-ink-mute/50')}>
                  {WEEKDAY_INITIALS[i]}
                </span>
              ))}
            </span>
          )}
          <span className="text-right text-xs leading-tight text-ink-mute" title={`Racha: ${habitStreak(h, date)} días seguidos`}>
            {habitWeekCount(h, date)}/{habitWeekTarget(h)}
            <span className="block text-[0.65rem]">esta semana</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

/* ───────── Metas en progreso ───────── */

export function GoalsInProgress({ limit = 4 }: { limit?: number }) {
  const data = useData()
  const goals = activeGoals(data).slice(0, limit)
  const projects = data.projects.filter((p) => p.status === 'En curso').slice(0, Math.max(0, limit - goals.length))
  if (!goals.length && !projects.length) {
    return (
      <EmptyState
        compact
        title="Ningún objetivo en curso"
        text="Define una meta y verás aquí su avance."
        action={<Link className="text-sm underline underline-offset-4" to={pathForCollection('goals')!}>Ir a Mis metas</Link>}
      />
    )
  }
  return (
    <ul className="flex flex-col gap-4">
      {goals.map((g) => (
        <li key={g.id}>
          <button type="button" className="w-full text-left" onClick={() => openEditor({ collection: 'goals', id: g.id })}>
            <span className="mb-1.5 flex items-baseline justify-between gap-3">
              <span className="truncate text-[0.95rem]">{g.title}</span>
              <span className="font-serif text-lg">{goalProgress(g).pct}%</span>
            </span>
            <Progress value={goalProgress(g).pct} label={`Avance de ${g.title}`} />
            <span className="mt-1 block text-xs text-ink-mute">
              {[g.horizon && `Meta ${g.horizon}`, g.area, goalProgress(g).byMilestones && `${goalProgress(g).done}/${goalProgress(g).total} hitos`].filter(Boolean).join(' · ')}
            </span>
          </button>
        </li>
      ))}
      {projects.map((p) => {
        const prog = projectProgress(data, p.id)
        return (
          <li key={p.id}>
            <Link to={pathForCollection('projects')!} className="block">
              <span className="mb-1.5 flex items-baseline justify-between gap-3">
                <span className="truncate text-[0.95rem]">{p.title}</span>
                <span className="font-serif text-lg">{prog.pct}%</span>
              </span>
              <Progress value={prog.pct} label={`Avance de ${p.title}`} />
              <span className="mt-1 block text-xs text-ink-mute">Proyecto · {prog.done}/{prog.total} pendientes</span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

/* ───────── Pequeñas victorias ───────── */

export function WinsWidget({ date = todayISO(), readOnly }: { date?: string; readOnly?: boolean }) {
  const data = useData()
  const wins = winsForDay(data, date)
  const [text, setText] = useState('')
  const add = async (e: FormEvent) => {
    e.preventDefault()
    const t = text.trim()
    if (!t) return
    setText('')
    try {
      await store.create('wins', { title: t, date })
      toast('¡Bien! Victoria guardada.', 'success')
    } catch {
      setText(t)
    }
  }
  return (
    <div>
      {wins.length === 0 && readOnly && <p className="py-3 text-sm text-ink-mute">Aún no has anotado victorias hoy.</p>}
      {wins.length > 0 && (
        <ul className="flex flex-col">
          {wins.map((w) => (
            <li key={w.id} className="group flex items-center gap-3 border-b border-line py-2.5">
              <Trophy size={16} strokeWidth={1.5} className="shrink-0 text-[var(--u-ink)]" />
              <button type="button" className="min-w-0 flex-1 truncate text-left text-[0.95rem]" onClick={() => openEditor({ collection: 'wins', id: w.id })}>{w.title}</button>
              {!readOnly && (
                <button
                  type="button"
                  aria-label={`Quitar «${w.title}»`}
                  className="rounded-full p-1 text-ink-mute opacity-60 hover:bg-danger/10 hover:text-danger group-hover:opacity-100"
                  onClick={() => void store.remove('wins', w.id).then(() => toast('Victoria quitada.'))}
                >
                  <X size={14} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {!readOnly && (
        <form onSubmit={add} className="flex items-center gap-3 py-2.5">
          <Plus size={18} className="text-ink-mute" />
          <input aria-label="Nueva pequeña victoria" className="min-w-0 flex-1 bg-transparent text-[0.95rem] outline-none placeholder:text-ink-mute/70" placeholder="Hoy logré… (Enter para guardar)" value={text} onChange={(e) => setText(e.target.value)} />
        </form>
      )}
    </div>
  )
}
