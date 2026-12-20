import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { CASITAS, universeForCollection, type Section, type Universe } from '@/config/universes'
import { SectionLayout } from '@/components/layout/SectionLayout'
import { openEditor } from '@/components/records/editor'
import { Button, IconButton } from '@/components/ui/Button'
import { agenda, type AgendaItem } from '@/data/selectors'
import { useData } from '@/data/store'
import { cn } from '@/lib/cn'
import { addDays, formatDayMonth, formatLongDate, formatMonthYear, formatTime, formatWeekday, monthGrid, parseISODate, todayISO, weekDays } from '@/lib/dates'
import { Repeat2 } from 'lucide-react'
import { AgendaList } from './widgets'
import { Link } from 'react-router-dom'
import { calendarMarks, type DayMark } from '@/features/cycle/cycleMath'
import { useCyclePrefs } from '@/features/cycle/cycleData'
import { PHASES } from '@/features/cycle/phases'

const CYCLE_LABEL: Record<DayMark, string> = { period: 'Menstruación', predicted: 'Menstruación estimada', ovulation: 'Ovulación estimada' }

/** Marca discreta de Mi ciclo: una línea, distinta de las citas y eventos. */
function CycleBar({ mark, className }: { mark?: DayMark; className?: string }) {
  if (!mark) return null
  const color = mark === 'ovulation' ? PHASES.ovulatoria.ink : PHASES.menstrual.ink
  return (
    <span
      data-cycle={mark}
      aria-hidden
      title={CYCLE_LABEL[mark]}
      className={cn('block h-1 rounded-full', className)}
      style={mark === 'period' ? { background: color } : { backgroundImage: `repeating-linear-gradient(90deg, ${color} 0 4px, transparent 4px 7px)` }}
    />
  )
}

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

function dotColor(it: AgendaItem) {
  const u = universeForCollection(it.collection)
  return u ? CASITAS[u.casita].ink : '#8f867d'
}

type View = 'mes' | 'semana' | 'dia'
const VIEWS: { key: View; label: string }[] = [
  { key: 'mes', label: 'Mes' },
  { key: 'semana', label: 'Semana' },
  { key: 'dia', label: 'Día' },
]

export function CalendarPage({ universe, section }: { universe: Universe; section: Section }) {
  const today = todayISO()
  const [view, setView] = useState<View>('mes')
  const [cursor, setCursor] = useState(() => ({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) - 1 }))
  const [selected, setSelected] = useState(today)
  const data = useData()

  const weeks = useMemo(() => monthGrid(cursor.y, cursor.m), [cursor])
  const week = useMemo(() => weekDays(selected), [selected])
  const from = view === 'mes' ? weeks[0][0] : view === 'semana' ? week[0] : selected
  const to = view === 'mes' ? weeks[weeks.length - 1][6] : view === 'semana' ? week[6] : selected
  const items = useMemo(() => agenda(data, from, to), [data, from, to])
  const cyclePrefs = useCyclePrefs()
  const cycle = useMemo(() => {
    if (!cyclePrefs.inCalendar) return new Map<string, DayMark>()
    const m = calendarMarks(data.periods, data.cycleDays, from, to, today)
    if (!cyclePrefs.predictions) for (const [d, k] of m) if (k !== 'period') m.delete(d)
    return m
  }, [data.periods, data.cycleDays, from, to, today, cyclePrefs.inCalendar, cyclePrefs.predictions])
  const byDay = useMemo(() => {
    const map = new Map<string, AgendaItem[]>()
    for (const it of items) map.set(it.date, [...(map.get(it.date) ?? []), it])
    return map
  }, [items])

  const select = (d: string) => {
    setSelected(d)
    setCursor({ y: Number(d.slice(0, 4)), m: Number(d.slice(5, 7)) - 1 })
  }
  const shift = (n: number) => {
    if (view === 'semana') return select(addDays(selected, 7 * n))
    if (view === 'dia') return select(addDays(selected, n))
    setCursor(({ y, m }) => {
      const d = new Date(y, m + n, 1)
      return { y: d.getFullYear(), m: d.getMonth() }
    })
  }
  const unit = view === 'mes' ? 'Mes' : view === 'semana' ? 'Semana' : 'Día'
  const heading =
    view === 'mes'
      ? formatMonthYear(cursor.y, cursor.m)
      : view === 'semana'
        ? `${formatDayMonth(week[0])} – ${formatDayMonth(week[6])}`
        : formatLongDate(selected)

  const goToday = () => {
    setCursor({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) - 1 })
    setSelected(today)
  }

  const selectedItems = byDay.get(selected) ?? []

  return (
    <SectionLayout
      universe={universe}
      section={section}
      actions={<Button icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'events', initial: { date: selected } })}>Nuevo evento</Button>}
    >
      <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
        <section className="card overflow-hidden">
          <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-6">
            <h2 className="font-serif text-[1.3rem] sm:text-[1.7rem]">{heading}</h2>
            <div className="flex flex-wrap items-center gap-1">
              <div role="tablist" aria-label="Vista del calendario" className="mr-1 flex rounded-full border border-line p-0.5">
                {VIEWS.map((v) => (
                  <button
                    key={v.key}
                    role="tab"
                    type="button"
                    aria-selected={view === v.key}
                    onClick={() => setView(v.key)}
                    className={cn('rounded-full px-3 py-1 text-sm transition', view === v.key ? 'bg-ink text-paper' : 'text-ink-soft hover:text-ink')}
                  >
                    {v.label}
                  </button>
                ))}
              </div>
              <Button size="sm" variant="ghost" onClick={goToday}>Hoy</Button>
              <IconButton label={`${unit} anterior`} onClick={() => shift(-1)}><ChevronLeft size={18} /></IconButton>
              <IconButton label={`${unit} siguiente`} onClick={() => shift(1)}><ChevronRight size={18} /></IconButton>
            </div>
          </header>
          {view === 'semana' && <WeekView days={week} byDay={byDay} today={today} selected={selected} onSelect={setSelected} cycle={cycle} />}
          {view === 'dia' && <DayView items={byDay.get(selected) ?? []} date={selected} cycle={cycle.get(selected)} />}
          {view === 'mes' && <>
          <div className="grid grid-cols-7 border-b border-line text-center">
            {WEEKDAYS.map((d) => <div key={d} className="py-2 text-[0.68rem] uppercase tracking-[0.14em] text-ink-mute">{d}</div>)}
          </div>
          <div role="grid" aria-label={formatMonthYear(cursor.y, cursor.m)}>
            {weeks.map((week) => (
              <div key={week[0]} role="row" className="grid grid-cols-7 border-b border-line last:border-0">
                {week.map((d) => {
                  const inMonth = parseISODate(d).getMonth() === cursor.m
                  const dayItems = byDay.get(d) ?? []
                  const isSel = d === selected
                  return (
                    <button
                      key={d}
                      role="gridcell"
                      type="button"
                      aria-selected={isSel}
                      aria-label={`${formatLongDate(d)}${dayItems.length ? `, ${dayItems.length} elementos` : ''}${cycle.get(d) ? `, ${CYCLE_LABEL[cycle.get(d)!].toLowerCase()}` : ''}`}
                      onClick={() => setSelected(d)}
                      onDoubleClick={() => openEditor({ collection: 'events', initial: { date: d } })}
                      className={cn('relative flex min-h-16 flex-col items-stretch gap-1 border-r border-line p-1.5 text-left transition last:border-r-0 sm:min-h-24 sm:p-2', !inMonth && 'bg-cream/60 text-ink-mute', isSel ? 'bg-[var(--u-bg)]' : 'hover:bg-cream')}
                    >
                      <span className={cn('flex h-6 w-6 items-center justify-center self-start rounded-full text-xs', d === today && 'bg-ink text-paper')}>
                        {parseISODate(d).getDate()}
                      </span>
                      <span className="flex flex-wrap gap-1 sm:hidden">
                        {dayItems.slice(0, 4).map((it) => <span key={it.key} className="h-1.5 w-1.5 rounded-full" style={{ background: dotColor(it) }} />)}
                      </span>
                      <span className="hidden flex-col gap-0.5 sm:flex">
                        {dayItems.slice(0, 3).map((it) => (
                          <span key={it.key} className={cn('truncate rounded px-1 text-[0.68rem] leading-4', it.done && 'line-through opacity-60')} style={{ background: `${dotColor(it)}1a`, color: dotColor(it) }}>
                            {it.title}
                          </span>
                        ))}
                        {dayItems.length > 3 && <span className="px-1 text-[0.65rem] text-ink-mute">+{dayItems.length - 3} más</span>}
                      </span>
                      <CycleBar mark={cycle.get(d)} className="absolute inset-x-1.5 bottom-1" />
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
          </>}
        </section>

        <aside className="card h-fit p-5">
          <p className="eyebrow">Día seleccionado</p>
          <h2 className="mb-3 mt-1 font-serif text-[1.45rem] leading-tight">{formatLongDate(selected)}</h2>
          {cycle.get(selected) && (
            <p className="mb-3 flex items-center gap-2 text-sm">
              <CycleBar mark={cycle.get(selected)} className="w-6" />
              <Link to="/bienestar/mi-ciclo" className="text-ink-soft hover:text-ink">{CYCLE_LABEL[cycle.get(selected)!]}</Link>
            </p>
          )}
          <AgendaList items={selectedItems} showDate={false} emptyText="Nada en este día." />
          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" icon={<Plus size={14} />} onClick={() => openEditor({ collection: 'events', initial: { date: selected } })}>Evento</Button>
            <Button size="sm" variant="secondary" icon={<Plus size={14} />} onClick={() => openEditor({ collection: 'tasks', initial: { date: selected } })}>Pendiente</Button>
          </div>
          <p className="mt-5 text-xs leading-relaxed text-ink-mute">
            Doble clic en un día del mes para crear un evento. Los elementos con <Repeat2 size={11} className="inline" aria-label="se repite" /> son repeticiones: al abrirlos editas toda la serie. El calendario reúne eventos, pendientes con fecha, fechas especiales, cumpleaños de tu familia, viajes, tareas del hogar, entregas de proyectos y vencimientos de documentos.
          </p>
          {cyclePrefs.inCalendar && (
            <ul className="mt-3 flex flex-col gap-1.5 text-xs text-ink-mute" aria-label="Marcas de Mi ciclo">
              <li className="flex items-center gap-2"><CycleBar mark="period" className="w-6" />Menstruación registrada</li>
              {cyclePrefs.predictions && <li className="flex items-center gap-2"><CycleBar mark="predicted" className="w-6" />Menstruación estimada (no es una certeza)</li>}
              {cyclePrefs.predictions && <li className="flex items-center gap-2"><CycleBar mark="ovulation" className="w-6" />Ovulación estimada</li>}
            </ul>
          )}
        </aside>
      </div>
    </SectionLayout>
  )
}

/* ───────── Vista semanal ───────── */

function WeekView({ days, byDay, today, selected, onSelect, cycle }: { days: string[]; byDay: Map<string, AgendaItem[]>; today: string; selected: string; onSelect: (d: string) => void; cycle: Map<string, DayMark> }) {
  return (
    <div className="grid grid-cols-1 divide-y divide-line sm:grid-cols-7 sm:divide-x sm:divide-y-0" data-view="semana">
      {days.map((d) => {
        const items = byDay.get(d) ?? []
        return (
          <div key={d} className={cn('flex min-h-24 flex-col sm:min-h-[22rem]', d === selected && 'bg-[var(--u-bg)]/60')}>
            <button type="button" onClick={() => onSelect(d)} className="flex items-baseline gap-2 px-3 py-2 text-left sm:flex-col sm:gap-0" aria-label={formatLongDate(d)}>
              <span className="text-[0.68rem] uppercase tracking-[0.14em] text-ink-mute">{formatWeekday(d, 'short').slice(0, 3)}</span>
              <span className={cn('flex h-7 w-7 items-center justify-center rounded-full font-serif text-lg', d === today && 'bg-ink text-paper')}>{parseISODate(d).getDate()}</span>
            </button>
            {cycle.get(d) && (
              <p className="flex items-center gap-1.5 px-3 pb-1 text-[0.68rem] text-ink-mute">
                <CycleBar mark={cycle.get(d)} className="w-4" />{CYCLE_LABEL[cycle.get(d)!]}
              </p>
            )}
            <ul className="flex flex-col gap-1 px-2 pb-2">
              {items.map((it) => (
                <li key={it.key}>
                  <button
                    type="button"
                    onClick={() => openEditor({ collection: it.collection, id: it.id })}
                    className={cn('w-full rounded-md px-2 py-1 text-left text-xs leading-snug', it.done && 'line-through opacity-60')}
                    style={{ background: `${dotColor(it)}1a`, color: dotColor(it) }}
                  >
                    {it.time && <span className="mr-1 font-medium">{formatTime(it.time)}</span>}
                    {it.title}
                    {it.recurring && <Repeat2 size={10} className="ml-1 inline" aria-label="se repite" />}
                  </button>
                </li>
              ))}
              <li>
                <button type="button" onClick={() => openEditor({ collection: 'events', initial: { date: d } })} className="w-full rounded-md px-2 py-1 text-left text-xs text-ink-mute hover:bg-ink/5" aria-label={`Nuevo evento el ${formatLongDate(d)}`}>
                  + Evento
                </button>
              </li>
            </ul>
          </div>
        )
      })}
    </div>
  )
}

/* ───────── Vista diaria ───────── */

function DayView({ items, date, cycle }: { items: AgendaItem[]; date: string; cycle?: DayMark }) {
  const allDay = items.filter((i) => !i.time)
  const timed = items.filter((i) => i.time)
  const hours = Array.from(new Set([7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, ...timed.map((i) => Number(i.time!.slice(0, 2)))])).sort((a, b) => a - b)
  return (
    <div className="p-4 sm:p-6" data-view="dia">
      {cycle && (
        <p className="mb-4 flex items-center gap-2 text-sm text-ink-soft"><CycleBar mark={cycle} className="w-6" />{CYCLE_LABEL[cycle]}</p>
      )}
      <p className="eyebrow mb-2">Todo el día</p>
      {allDay.length ? <AgendaList items={allDay} showDate={false} /> : <p className="mb-2 text-sm text-ink-mute">Nada sin hora.</p>}
      <p className="eyebrow mb-2 mt-5">Por horas</p>
      <ol className="border-t border-line">
        {hours.map((h) => {
          const at = timed.filter((i) => Number(i.time!.slice(0, 2)) === h)
          const hh = `${String(h).padStart(2, '0')}:00`
          return (
            <li key={h} className="flex min-h-11 gap-3 border-b border-line">
              <span className="w-16 shrink-0 pt-2 text-xs text-ink-mute">{formatTime(hh)}</span>
              <div className="flex flex-1 flex-col gap-1 py-1.5">
                {at.map((it) => (
                  <button
                    key={it.key}
                    type="button"
                    onClick={() => openEditor({ collection: it.collection, id: it.id })}
                    className="rounded-md px-2.5 py-1.5 text-left text-sm"
                    style={{ background: `${dotColor(it)}1a`, color: dotColor(it) }}
                  >
                    <span className="font-medium">{formatTime(it.time)}</span> · {it.title}
                    {it.recurring && <Repeat2 size={12} className="ml-1 inline" aria-label="se repite" />}
                  </button>
                ))}
                {!at.length && (
                  <button type="button" className="h-full w-full rounded-md text-left text-xs text-transparent hover:bg-ink/5 hover:text-ink-mute focus:text-ink-mute" onClick={() => openEditor({ collection: 'events', initial: { date, time: hh } })} aria-label={`Nuevo evento a las ${formatTime(hh)}`}>
                    + Evento
                  </button>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
