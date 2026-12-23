import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Pencil, Plus, RotateCcw } from 'lucide-react'
import type { Section, Universe } from '@/config/universes'
import { ROUTINE_MOMENTS } from '@/config/collections'
import { SectionLayout } from '@/components/layout/SectionLayout'
import { openEditor } from '@/components/records/editor'
import { Button, IconButton } from '@/components/ui/Button'
import { CheckCircle, EmptyState, Progress } from '@/components/ui/Primitives'
import { store, useCollection } from '@/data/store'
import type { Routine } from '@/data/types'
import { cn } from '@/lib/cn'
import { toast } from '@/lib/toast'
import { addDays, formatLongDate, formatWeekday, relativeDay, todayISO } from '@/lib/dates'

/* ───────── Lógica de seguimiento ───────── */

export function routineDoneSteps(r: Routine, date: string): string[] {
  const ids = new Set(r.steps.map((s) => s.id))
  return (r.completions?.[date] ?? []).filter((id) => ids.has(id))
}

export function routineProgress(r: Routine, date: string) {
  const done = routineDoneSteps(r, date).length
  const total = r.steps.length
  return { done, total, pct: total ? Math.round((done / total) * 100) : 0, complete: total > 0 && done === total }
}

/** Días completos (todos los pasos) en los últimos n días. */
export function routineCompletedDays(r: Routine, n = 7, today = todayISO()): number {
  let c = 0
  for (let i = 0; i < n; i++) if (routineProgress(r, addDays(today, -i)).complete) c++
  return c
}

export function toggleRoutineStep(r: Routine, stepId: string, date: string) {
  const current = r.completions?.[date] ?? []
  const next = current.includes(stepId) ? current.filter((x) => x !== stepId) : [...current, stepId]
  const completions = { ...(r.completions ?? {}), [date]: next }
  if (!next.length) delete completions[date]
  const wasComplete = routineProgress(r, date).complete
  return store.update('routines', r.id, { completions }).then(() => {
    const after = store.get('routines', r.id)
    if (after && !wasComplete && routineProgress(after, date).complete) {
      toast(`¡Rutina «${r.title}» completa!`, 'success')
    }
  })
}

function resetDay(r: Routine, date: string) {
  const completions = { ...(r.completions ?? {}) }
  delete completions[date]
  return store.update('routines', r.id, { completions })
}

/* ───────── Tarjeta de rutina ───────── */

function RoutineCard({ routine, date }: { routine: Routine; date: string }) {
  const done = new Set(routineDoneSteps(routine, date))
  const prog = routineProgress(routine, date)
  return (
    <article className="card flex flex-col p-5 sm:p-6" data-routine={routine.id}>
      <header className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="eyebrow">{[routine.moment, routine.duration ? `${routine.duration} min` : null].filter(Boolean).join(' · ') || 'Rutina'}</p>
          <h2 className="font-serif text-[1.45rem] leading-tight">
            <button type="button" className="text-left hover:underline hover:decoration-line-strong hover:underline-offset-4" onClick={() => openEditor({ collection: 'routines', id: routine.id })}>{routine.title}</button>
          </h2>
        </div>
        <div className="flex shrink-0 gap-0.5">
          {prog.done > 0 && (
            <IconButton label="Reiniciar los pasos de este día" onClick={() => void resetDay(routine, date)}><RotateCcw size={15} /></IconButton>
          )}
          <IconButton label={`Editar ${routine.title}`} onClick={() => openEditor({ collection: 'routines', id: routine.id })}><Pencil size={15} /></IconButton>
        </div>
      </header>
      {routine.steps.length === 0 ? (
        <p className="text-sm text-ink-mute">
          Esta rutina aún no tiene pasos.{' '}
          <button type="button" className="underline underline-offset-4" onClick={() => openEditor({ collection: 'routines', id: routine.id })}>Añadir pasos</button>
        </p>
      ) : (
        <ol className="flex flex-col">
          {routine.steps.map((s, i) => (
            <li key={s.id} className="flex items-center gap-3 border-b border-line py-2 last:border-0">
              <span className="w-5 text-center font-serif text-sm italic text-ink-mute">{i + 1}</span>
              <span className={cn('min-w-0 flex-1 text-[0.95rem]', done.has(s.id) && 'text-ink-mute line-through')}>{s.text}</span>
              <CheckCircle checked={done.has(s.id)} label={`Paso «${s.text}»: ${done.has(s.id) ? 'desmarcar' : 'marcar como hecho'}`} onChange={() => void toggleRoutineStep(routine, s.id, date)} />
            </li>
          ))}
        </ol>
      )}
      <footer className="mt-auto pt-4">
        <div className="mb-1.5 flex items-baseline justify-between text-xs text-ink-mute">
          <span>{prog.complete ? 'Completa' : `${prog.done} de ${prog.total} pasos`}</span>
          <span>{routineCompletedDays(routine, 7)} de los últimos 7 días completa</span>
        </div>
        <Progress value={prog.pct} label={`Avance de ${routine.title}`} />
        <div className="mt-3 flex gap-1" aria-label="Últimos 7 días">
          {Array.from({ length: 7 }, (_, i) => addDays(todayISO(), i - 6)).map((d) => {
            const p = routineProgress(routine, d)
            return (
              <span
                key={d}
                title={`${formatWeekday(d)}: ${p.done}/${p.total}`}
                className={cn('h-1.5 flex-1 rounded-full', p.complete ? 'bg-[var(--u-ink)]' : p.done ? 'bg-[var(--u-ink)]/40' : 'bg-line')}
              />
            )
          })}
        </div>
      </footer>
    </article>
  )
}

/* ───────── Página ───────── */

export function RoutinesPage({ universe, section }: { universe: Universe; section: Section }) {
  const routines = useCollection('routines')
  const [moment, setMoment] = useState('')
  const today = todayISO()
  const [date, setDate] = useState(today)
  const moments = ROUTINE_MOMENTS.filter((m) => routines.some((r) => r.moment === m))
  const visible = routines.filter((r) => !moment || r.moment === moment)
  const create = () => openEditor({ collection: 'routines', initial: moment ? { moment } : undefined })

  return (
    <SectionLayout universe={universe} section={section} actions={<Button icon={<Plus size={16} />} onClick={create}>Nueva rutina</Button>}>
      {routines.length === 0 ? (
        <EmptyState
          title="Diseña tus rituales"
          text="Crea tu rutina de mañana, de noche, de trabajo o de fin de semana, con sus pasos en orden."
          action={<Button icon={<Plus size={16} />} onClick={create}>Nueva rutina</Button>}
        />
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por momento">
              {['', ...moments].map((m) => (
                <button
                  key={m || 'todas'}
                  type="button"
                  aria-pressed={moment === m}
                  onClick={() => setMoment(m)}
                  className={cn('rounded-full border px-3.5 py-1.5 text-sm transition', moment === m ? 'border-[var(--u-ink)] bg-[var(--u-bg)] text-[var(--u-ink)]' : 'border-line text-ink-soft hover:bg-ink/5')}
                >
                  {m || 'Todas'}
                </button>
              ))}
            </div>
            <label className="ml-auto flex items-center gap-2 text-sm text-ink-soft">
              Seguimiento del día
              <input type="date" className="input h-9 w-auto py-0 text-sm" value={date} max={today} onChange={(e) => e.target.value && setDate(e.target.value)} />
            </label>
          </div>
          {date !== today && <p className="mb-4 text-sm text-ink-soft">Estás marcando el {formatLongDate(date)} ({relativeDay(date)}).</p>}
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {visible.map((r) => <RoutineCard key={r.id} routine={r} date={date} />)}
          </div>
          <p className="mt-4 text-xs text-ink-mute">Para cambiar el orden de los pasos, edita la rutina y usa las flechas.</p>
        </>
      )}
    </SectionLayout>
  )
}

/* ───────── Widget para Mi día ───────── */

export function RoutinesToday({ date = todayISO() }: { date?: string }) {
  const routines = useCollection('routines')
  if (!routines.length) {
    return (
      <p className="py-3 text-sm text-ink-mute">
        Sin rutinas todavía. <Link className="underline underline-offset-4" to="/dia-a-dia/rutinas">Crear una</Link>
      </p>
    )
  }
  return (
    <ul className="flex flex-col">
      {routines.map((r) => {
        const p = routineProgress(r, date)
        return (
          <li key={r.id} className="border-b border-line py-2.5 last:border-0">
            <Link to="/dia-a-dia/rutinas" className="block">
              <span className="mb-1.5 flex items-baseline justify-between gap-3">
                <span className="truncate text-[0.95rem]">{r.title}</span>
                <span className="text-xs text-ink-mute">{p.complete ? 'Completa' : `${p.done}/${p.total}`}</span>
              </span>
              <Progress value={p.pct} label={`Avance de ${r.title}`} />
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
