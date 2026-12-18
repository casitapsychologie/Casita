import { useState } from 'react'
import { ChevronLeft, ChevronRight, Pencil, Plus } from 'lucide-react'
import type { Section, Universe } from '@/config/universes'
import { SectionLayout } from '@/components/layout/SectionLayout'
import { openEditor } from '@/components/records/editor'
import { Button, IconButton } from '@/components/ui/Button'
import { EmptyState, Progress, Stat } from '@/components/ui/Primitives'
import { habitBestStreak, habitDone, habitScheduled, habitStats, habitStreak, WEEKDAY_NAMES } from '@/data/selectors'
import { useCollection } from '@/data/store'
import type { Habit } from '@/data/types'
import { cn } from '@/lib/cn'
import { addDays, formatDayMonth, formatWeekday, parseISODate, startOfWeek, todayISO, weekDays } from '@/lib/dates'
import { toggleHabit } from './widgets'

function frequencyLabel(h: Habit): string {
  if (h.frequency !== 'dias' || !h.days?.length) return 'Todos los días'
  return h.days.map((d) => WEEKDAY_NAMES[d].slice(0, 3)).join(', ')
}

function monthRange(today: string) {
  return { from: `${today.slice(0, 7)}-01`, to: today }
}

export function HabitsPage({ universe, section }: { universe: Universe; section: Section }) {
  const all = useCollection('habits')
  const [showArchived, setShowArchived] = useState(false)
  const habits = all.filter((h) => Boolean(h.archived) === showArchived)
  const today = todayISO()
  const [week, setWeek] = useState(startOfWeek(today))
  const days = weekDays(week)
  const isCurrent = week === startOfWeek(today)
  const weekEnd = addDays(week, 6) > today ? today : addDays(week, 6)
  const month = monthRange(today)

  // Resumen global (solo hábitos activos)
  const active = all.filter((h) => !h.archived)
  const sum = (from: string, to: string) =>
    active.reduce((acc, h) => {
      const s = habitStats(h, from, to)
      return { scheduled: acc.scheduled + s.scheduled, done: acc.done + s.done }
    }, { scheduled: 0, done: 0 })
  const wk = sum(startOfWeek(today), today)
  const mo = sum(month.from, month.to)
  const pct = (s: { scheduled: number; done: number }) => (s.scheduled ? Math.round((s.done / s.scheduled) * 100) : 0)

  return (
    <SectionLayout universe={universe} section={section} actions={<Button icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'habits' })}>Nuevo hábito</Button>}>
      {all.length === 0 ? (
        <EmptyState
          title="Empieza con un hábito pequeño"
          text="Los cambios que duran nacen de gestos sencillos repetidos con cariño."
          action={<Button icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'habits' })}>Nuevo hábito</Button>}
        />
      ) : (
        <>
          <section className="card mb-6 grid grid-cols-2 gap-6 p-6 md:grid-cols-4" aria-label="Resumen de hábitos">
            <Stat label="Esta semana" value={`${pct(wk)}%`} hint={`${wk.done} de ${wk.scheduled} programados`} />
            <Stat label="Este mes" value={`${pct(mo)}%`} hint={`${mo.done} de ${mo.scheduled} programados`} />
            <Stat label="Hábitos activos" value={active.length} />
            <Stat label="Mejor racha actual" value={active.length ? Math.max(...active.map((h) => habitStreak(h, today))) : 0} hint="días programados seguidos" />
          </section>

          <section className="card overflow-hidden">
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3 sm:px-6">
              <h2 className="font-serif text-[1.45rem]">Semana del {formatDayMonth(week)}</h2>
              <div className="flex items-center gap-1">
                <Button size="sm" variant={showArchived ? 'soft' : 'ghost'} onClick={() => setShowArchived((v) => !v)} aria-pressed={showArchived}>
                  {showArchived ? 'Ver activos' : 'Ver archivados'}
                </Button>
                {!isCurrent && <Button size="sm" variant="ghost" onClick={() => setWeek(startOfWeek(today))}>Esta semana</Button>}
                <IconButton label="Semana anterior" onClick={() => setWeek((w) => addDays(w, -7))}><ChevronLeft size={18} /></IconButton>
                <IconButton label="Semana siguiente" onClick={() => setWeek((w) => addDays(w, 7))} disabled={isCurrent} className="disabled:opacity-30"><ChevronRight size={18} /></IconButton>
              </div>
            </header>
            {habits.length === 0 ? (
              <p className="px-6 py-5 text-sm text-ink-mute">{showArchived ? 'No tienes hábitos archivados.' : 'Todos tus hábitos están archivados.'}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[42rem] text-sm">
                  <thead>
                    <tr className="text-[0.68rem] uppercase tracking-[0.12em] text-ink-mute">
                      <th className="px-5 py-3 text-left font-medium sm:px-6">Hábito</th>
                      {days.map((d) => (
                        <th key={d} className={cn('w-12 py-3 font-medium', d === today && 'text-ink')}>
                          {formatWeekday(d, 'short').slice(0, 3)}
                          <span className="block text-[0.7rem] normal-case tracking-normal">{parseISODate(d).getDate()}</span>
                        </th>
                      ))}
                      <th className="w-36 px-4 py-3 text-left font-medium">Semana</th>
                      <th className="w-16 py-3 font-medium">Racha</th>
                      <th className="w-12" />
                    </tr>
                  </thead>
                  <tbody>
                    {habits.map((h) => {
                      const ws = habitStats(h, week, weekEnd)
                      const weekTarget = days.filter((d) => habitScheduled(h, d)).length
                      return (
                        <tr key={h.id} className="border-t border-line" data-habit={h.id}>
                          <td className="px-5 py-3 sm:px-6">
                            <span className="block text-[0.95rem]">{h.title}</span>
                            <span className="text-xs text-ink-mute">{frequencyLabel(h)}</span>
                          </td>
                          {days.map((d) => {
                            const done = habitDone(h, d)
                            const future = d > today
                            const scheduled = habitScheduled(h, d)
                            return (
                              <td key={d} className="text-center">
                                <button
                                  type="button"
                                  disabled={future}
                                  aria-pressed={done}
                                  aria-label={`${h.title}, ${formatWeekday(d)} ${formatDayMonth(d)}: ${done ? 'hecho' : scheduled ? 'sin hacer' : 'día libre'}`}
                                  title={scheduled ? undefined : 'Día libre (no programado)'}
                                  onClick={() => toggleHabit(h, d)}
                                  className={cn(
                                    'mx-auto flex h-8 w-8 items-center justify-center rounded-full border transition',
                                    done ? 'border-[var(--u-ink)] bg-[var(--u-ink)]' : scheduled ? 'border-line-strong hover:border-ink-soft' : 'border-dashed border-line',
                                    future && 'cursor-not-allowed opacity-30',
                                  )}
                                >
                                  {done && <span className="h-2 w-2 rounded-full bg-paper" />}
                                </button>
                              </td>
                            )
                          })}
                          <td className="px-4">
                            <span className="mb-1 block text-xs text-ink-mute">{ws.done}/{weekTarget}</span>
                            <Progress value={weekTarget ? (ws.done / weekTarget) * 100 : 0} label={`Semana de ${h.title}`} />
                          </td>
                          <td className="text-center font-serif text-lg">{habitStreak(h, today)}</td>
                          <td>
                            <IconButton label={`Editar ${h.title}`} onClick={() => openEditor({ collection: 'habits', id: h.id })}><Pencil size={15} /></IconButton>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          <p className="mt-3 text-xs text-ink-mute">Toca un círculo para marcar o desmarcar un día. Los círculos punteados son días libres: no rompen la racha.</p>

          {habits.length > 0 && (
            <section className="mt-8">
              <h2 className="mb-4 font-serif text-[1.6rem]">Estadísticas e historial</h2>
              <div className="grid gap-5 md:grid-cols-2">
                {habits.map((h) => <HabitHistory key={h.id} habit={h} today={today} />)}
              </div>
            </section>
          )}
        </>
      )}
    </SectionLayout>
  )
}

/** Tarjeta de estadísticas: semana, mes, rachas e historial de 12 semanas. */
function HabitHistory({ habit, today }: { habit: Habit; today: string }) {
  const week = habitStats(habit, startOfWeek(today), today)
  const { from, to } = monthRange(today)
  const month = habitStats(habit, from, to)
  const last30 = habitStats(habit, addDays(today, -29), today)
  const start = addDays(startOfWeek(today), -7 * 11)
  const weeks = Array.from({ length: 12 }, (_, w) => weekDays(addDays(start, w * 7)))
  return (
    <article className="card p-5" data-habit-stats={habit.id}>
      <h3 className="font-serif text-xl">{habit.title}</h3>
      <dl className="mt-3 grid grid-cols-4 gap-3 text-center">
        {[
          ['Semana', `${week.pct}%`],
          ['Mes', `${month.pct}%`],
          ['Racha', String(habitStreak(habit, today))],
          ['Mejor', String(habitBestStreak(habit))],
        ].map(([k, v]) => (
          <div key={k}>
            <dt className="text-[0.68rem] uppercase tracking-[0.12em] text-ink-mute">{k}</dt>
            <dd className="font-serif text-2xl">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-1 text-center text-xs text-ink-mute">Últimos 30 días: {last30.done} de {last30.scheduled} programados</p>
      <div className="mt-4 flex gap-[3px] overflow-x-auto" aria-label="Historial de las últimas 12 semanas">
        {weeks.map((wk) => (
          <div key={wk[0]} className="flex flex-col gap-[3px]">
            {wk.map((d) => {
              const done = habitDone(habit, d)
              const scheduled = habitScheduled(habit, d)
              return (
                <span
                  key={d}
                  title={`${formatWeekday(d)} ${formatDayMonth(d)}: ${done ? 'hecho' : scheduled ? 'sin hacer' : 'día libre'}`}
                  className={cn('h-3.5 w-3.5 rounded-[3px]', d > today ? 'bg-transparent' : done ? 'bg-[var(--u-ink)]' : scheduled ? 'bg-line' : 'bg-line/40')}
                />
              )
            })}
          </div>
        ))}
      </div>
      <p className="mt-2 text-xs text-ink-mute">Cada columna es una semana (de lunes a domingo).</p>
    </article>
  )
}
