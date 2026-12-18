import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { CASITAS, universeForCollection, type Section, type Universe } from '@/config/universes'
import { SectionLayout } from '@/components/layout/SectionLayout'
import { openEditor } from '@/components/records/editor'
import { Button, IconButton } from '@/components/ui/Button'
import { agenda, type AgendaItem } from '@/data/selectors'
import { useData } from '@/data/store'
import { cn } from '@/lib/cn'
import { formatLongDate, formatMonthYear, monthGrid, parseISODate, todayISO } from '@/lib/dates'
import { AgendaList } from './widgets'

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

function dotColor(it: AgendaItem) {
  const u = universeForCollection(it.collection)
  return u ? CASITAS[u.casita].ink : '#8f867d'
}

export function CalendarPage({ universe, section }: { universe: Universe; section: Section }) {
  const today = todayISO()
  const [cursor, setCursor] = useState(() => ({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) - 1 }))
  const [selected, setSelected] = useState(today)
  const data = useData()

  const weeks = useMemo(() => monthGrid(cursor.y, cursor.m), [cursor])
  const from = weeks[0][0]
  const to = weeks[weeks.length - 1][6]
  const items = useMemo(() => agenda(data, from, to), [data, from, to])
  const byDay = useMemo(() => {
    const map = new Map<string, AgendaItem[]>()
    for (const it of items) map.set(it.date, [...(map.get(it.date) ?? []), it])
    return map
  }, [items])

  const shift = (n: number) =>
    setCursor(({ y, m }) => {
      const d = new Date(y, m + n, 1)
      return { y: d.getFullYear(), m: d.getMonth() }
    })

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
            <h2 className="font-serif text-[1.4rem] sm:text-[1.8rem]">{formatMonthYear(cursor.y, cursor.m)}</h2>
            <div className="flex items-center gap-1">
              <Button size="sm" variant="ghost" onClick={goToday}>Hoy</Button>
              <IconButton label="Mes anterior" onClick={() => shift(-1)}><ChevronLeft size={18} /></IconButton>
              <IconButton label="Mes siguiente" onClick={() => shift(1)}><ChevronRight size={18} /></IconButton>
            </div>
          </header>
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
                      aria-label={`${formatLongDate(d)}${dayItems.length ? `, ${dayItems.length} elementos` : ''}`}
                      onClick={() => setSelected(d)}
                      onDoubleClick={() => openEditor({ collection: 'events', initial: { date: d } })}
                      className={cn('flex min-h-16 flex-col items-stretch gap-1 border-r border-line p-1.5 text-left transition last:border-r-0 sm:min-h-24 sm:p-2', !inMonth && 'bg-cream/60 text-ink-mute', isSel ? 'bg-[var(--u-bg)]' : 'hover:bg-cream')}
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
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        </section>

        <aside className="card h-fit p-5">
          <p className="eyebrow">Día seleccionado</p>
          <h2 className="mb-3 mt-1 font-serif text-[1.45rem] leading-tight">{formatLongDate(selected)}</h2>
          <AgendaList items={selectedItems} showDate={false} emptyText="Nada en este día." />
          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" icon={<Plus size={14} />} onClick={() => openEditor({ collection: 'events', initial: { date: selected } })}>Evento</Button>
            <Button size="sm" variant="secondary" icon={<Plus size={14} />} onClick={() => openEditor({ collection: 'tasks', initial: { date: selected } })}>Pendiente</Button>
          </div>
          <p className="mt-5 text-xs leading-relaxed text-ink-mute">
            El calendario reúne eventos, pendientes con fecha, fechas especiales, cumpleaños de tu familia, viajes, tareas del hogar, entregas de proyectos y vencimientos de documentos.
          </p>
        </aside>
      </div>
    </SectionLayout>
  )
}
