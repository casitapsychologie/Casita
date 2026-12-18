import { useState } from 'react'
import { ChevronLeft, ChevronRight, Pencil, Plus } from 'lucide-react'
import type { Section, Universe } from '@/config/universes'
import { SectionLayout } from '@/components/layout/SectionLayout'
import { openEditor } from '@/components/records/editor'
import { Button, IconButton } from '@/components/ui/Button'
import { EmptyState, Progress } from '@/components/ui/Primitives'
import { habitDone, habitStreak, habitWeekCount } from '@/data/selectors'
import { useCollection } from '@/data/store'
import type { Habit } from '@/data/types'
import { cn } from '@/lib/cn'
import { addDays, formatDayMonth, formatWeekday, parseISODate, startOfWeek, todayISO, weekDays } from '@/lib/dates'
import { toggleHabit } from './widgets'

function last30(h: Habit, today: string) {
  const from = addDays(today, -29)
  return Math.round(((h.log ?? []).filter((d) => d >= from && d <= today).length / 30) * 100)
}

export function HabitsPage({ universe, section }: { universe: Universe; section: Section }) {
  const habits = useCollection('habits')
  const today = todayISO()
  const [week, setWeek] = useState(startOfWeek(today))
  const days = weekDays(week)
  const isCurrent = week === startOfWeek(today)

  return (
    <SectionLayout universe={universe} section={section} actions={<Button icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'habits' })}>Nuevo hábito</Button>}>
      {habits.length === 0 ? (
        <EmptyState
          title="Empieza con un hábito pequeño"
          text="Los cambios que duran nacen de gestos sencillos repetidos con cariño."
          action={<Button icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'habits' })}>Nuevo hábito</Button>}
        />
      ) : (
        <section className="card overflow-hidden">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3 sm:px-6">
            <h2 className="font-serif text-[1.45rem]">Semana del {formatDayMonth(week)}</h2>
            <div className="flex items-center gap-1">
              {!isCurrent && <Button size="sm" variant="ghost" onClick={() => setWeek(startOfWeek(today))}>Esta semana</Button>}
              <IconButton label="Semana anterior" onClick={() => setWeek((w) => addDays(w, -7))}><ChevronLeft size={18} /></IconButton>
              <IconButton label="Semana siguiente" onClick={() => setWeek((w) => addDays(w, 7))} disabled={isCurrent} className="disabled:opacity-30"><ChevronRight size={18} /></IconButton>
            </div>
          </header>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] text-sm">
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
                  const count = habitWeekCount(h, week)
                  const target = h.target ?? 7
                  return (
                    <tr key={h.id} className="border-t border-line">
                      <td className="px-5 py-3 sm:px-6">
                        <span className="block text-[0.95rem]">{h.title}</span>
                        <span className="text-xs text-ink-mute">{last30(h, today)}% en los últimos 30 días</span>
                      </td>
                      {days.map((d) => {
                        const done = habitDone(h, d)
                        const future = d > today
                        return (
                          <td key={d} className="text-center">
                            <button
                              type="button"
                              disabled={future}
                              aria-pressed={done}
                              aria-label={`${h.title}, ${formatWeekday(d)} ${formatDayMonth(d)}: ${done ? 'hecho' : 'sin hacer'}`}
                              onClick={() => toggleHabit(h, d)}
                              className={cn('mx-auto flex h-8 w-8 items-center justify-center rounded-full border transition', done ? 'border-[var(--u-ink)] bg-[var(--u-ink)]' : 'border-line-strong hover:border-ink-soft', future && 'cursor-not-allowed opacity-30')}
                            >
                              {done && <span className="h-2 w-2 rounded-full bg-paper" />}
                            </button>
                          </td>
                        )
                      })}
                      <td className="px-4">
                        <span className="mb-1 block text-xs text-ink-mute">{count}/{target}</span>
                        <Progress value={(count / target) * 100} label={`Meta semanal de ${h.title}`} />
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
        </section>
      )}
      <p className="mt-4 text-xs text-ink-mute">Toca un círculo para marcar o desmarcar un día. La racha cuenta los días seguidos cumplidos hasta hoy.</p>
    </SectionLayout>
  )
}
