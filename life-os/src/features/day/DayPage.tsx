import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight, HeartPulse, Flower2, Plus } from 'lucide-react'
import type { Section, Universe } from '@/config/universes'
import { SectionLayout } from '@/components/layout/SectionLayout'
import { openEditor } from '@/components/records/editor'
import { Button, IconButton } from '@/components/ui/Button'
import { agenda, homeDue, overdueTasks, tasksForDay, upcomingCelebrations } from '@/data/selectors'
import { useData } from '@/data/store'
import { addDays, formatLongDate, relativeDay, todayISO } from '@/lib/dates'
import { saveDaily, useDailyPage } from './daily'
import { AgendaList, HabitCheckins, IntentionEditor, PrioritiesEditor, QuickTaskInput, TaskLine, WinsWidget } from './widgets'
import { RoutinesToday } from './RoutinesPage'
import { HomeDueList } from '../life/HomeFamilyPages'
import { formatShortDate } from '@/lib/dates'
import { CycleDayCard } from '../cycle/CycleWidgets'
import { DayStickers } from './DayStickers'
import { StickerSheet } from './StickerLayer'
import { MonthGarland } from '@/components/decor/MonthGarland'
import { plural } from '@/lib/format'

/** `card` identifica la tarjeta para poder pegarle stickers encima. */
function Block({ title, card, children, action }: { title: string; card: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <section data-card={card} className="card p-5 sm:p-6">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="font-serif text-[1.45rem]">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

export function DayPage({ universe, section }: { universe: Universe; section: Section }) {
  const [date, setDate] = useState(todayISO())
  const [decorating, setDecorating] = useState(false)
  const data = useData()
  const today = todayISO()
  const isToday = date === today
  const dayTasks = tasksForDay(data, date)
  const overdue = isToday ? overdueTasks(data, today) : []
  const fullDay = agenda(data, date, date)
  const dayAgenda = fullDay.filter((i) => i.kind !== 'pendiente')
  // Ocurrencias de pendientes que se repiten (calculadas, no son registros aparte)
  const repeats = fullDay.filter((i) => i.kind === 'pendiente' && i.recurring && !dayTasks.some((t) => t.id === i.id))
  const moodToday = data.moods.find((m) => m.date === date)
  const gratitudeToday = data.gratitude.find((g) => g.date === date)
  // Tareas del hogar: hoy incluye las atrasadas; otro día, solo las de ese día
  const homeTasks = isToday ? homeDue(data, today) : data.home.filter((h) => h.next === date)
  const reminders = isToday ? upcomingCelebrations(data, today).filter((r) => r.inDays > 0) : []

  return (
    <SectionLayout universe={universe} section={section}>
      <MonthGarland month={Number(date.slice(5, 7))} className="-mt-4 mb-4" />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1">
          <IconButton label="Día anterior" onClick={() => setDate((d) => addDays(d, -1))}><ChevronLeft size={18} /></IconButton>
          <div className="px-2 text-center">
            <p className="font-serif text-[1.6rem] leading-tight">{formatLongDate(date)}</p>
            {!isToday && <p className="text-xs text-ink-mute">{relativeDay(date)}</p>}
          </div>
          <IconButton label="Día siguiente" onClick={() => setDate((d) => addDays(d, 1))}><ChevronRight size={18} /></IconButton>
        </div>
        <div className="flex items-center gap-2">
          {!isToday && <Button variant="secondary" size="sm" onClick={() => setDate(today)}>Volver a hoy</Button>}
          <input type="date" aria-label="Elegir fecha" className="input h-9 w-auto py-0 text-sm" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
        </div>
      </div>

      <StickerSheet date={date} decorating={decorating} onDone={() => setDecorating(false)}>
      <div data-card="intencion" className="mb-5 grid gap-5 rounded-[var(--radius-card)] border border-line bg-paper px-6 py-5 md:grid-cols-[1fr_auto] md:items-start">
        <div>
          <p className="eyebrow mb-1.5">Intención</p>
          <IntentionEditor date={date} large />
        </div>
        <section aria-label="Stickers del día" className="md:max-w-[22rem] md:border-l md:border-line md:pl-5">
          <p className="eyebrow mb-2">Stickers del día</p>
          <DayStickers date={date} size={60} decorating={decorating} onDecorate={() => setDecorating(true)} />
        </section>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Block card="prioridades" title="Tres prioridades">
          <PrioritiesEditor date={date} />
        </Block>

        <Block card="agenda" title="Agenda" action={<Button size="sm" variant="ghost" icon={<Plus size={14} />} onClick={() => openEditor({ collection: 'events', initial: { date } })}>Agendar</Button>}>
          <AgendaList items={dayAgenda} showDate={false} emptyText="Sin citas ni fechas especiales este día." />
        </Block>

        <Block card="pendientes" title="Pendientes" action={<Link to="/dia-a-dia/pendientes" className="text-xs text-ink-soft hover:text-ink">Ver todos</Link>}>
          {overdue.length > 0 && (
            <div className="mb-2">
              <p className="eyebrow mt-1 !text-danger">Atrasados</p>
              <ul>{overdue.map((t) => <TaskLine key={t.id} task={t} showDate />)}</ul>
            </div>
          )}
          <ul>{dayTasks.map((t) => <TaskLine key={t.id} task={t} />)}</ul>
          {repeats.length > 0 && (
            <div className="mt-1">
              <p className="eyebrow mt-1">Se repiten este día</p>
              <AgendaList items={repeats} showDate={false} />
            </div>
          )}
          <QuickTaskInput date={date} />
          {!dayTasks.length && !overdue.length && !repeats.length && <p className="text-xs text-ink-mute">Nada pendiente para este día.</p>}
          {homeTasks.length > 0 && (
            <div className="mt-3">
              <p className="eyebrow">Del hogar</p>
              <HomeDueList tasks={homeTasks} />
            </div>
          )}
        </Block>

        {reminders.length > 0 && (
          <Block card="acercan" title="Se acercan" action={<Link to="/mi-vida/fechas-especiales" className="text-xs text-ink-soft hover:text-ink">Fechas especiales</Link>}>
            <ul className="flex flex-col gap-1.5 text-sm">
              {reminders.map((r) => (
                <li key={r.collection + r.id}>
                  <button type="button" className="text-left" onClick={() => openEditor({ collection: r.collection, id: r.id })}>
                    {r.title} <span className="text-xs text-ink-mute">· en {plural(r.inDays, 'día', 'días')} ({formatShortDate(r.date)})</span>
                  </button>
                </li>
              ))}
            </ul>
          </Block>
        )}

        <Block card="habitos" title="Hábitos" action={<Link to="/dia-a-dia/habitos" className="text-xs text-ink-soft hover:text-ink">Ver estadísticas</Link>}>
          <HabitCheckins date={date} />
        </Block>

        <Block card="victorias" title="Pequeñas victorias">
          <WinsWidget date={date} />
        </Block>

        <Block card="rutinas" title="Rutinas" action={<Link to="/dia-a-dia/rutinas" className="text-xs text-ink-soft hover:text-ink">Ver todas</Link>}>
          <RoutinesToday date={date} />
        </Block>

        <Block card="siento" title="¿Cómo me siento?">
          {moodToday ? (
            <button type="button" className="text-left" onClick={() => openEditor({ collection: 'moods', id: moodToday.id })}>
              <p className="font-serif text-2xl italic">{moodToday.emotion}</p>
              <p className="text-sm text-ink-soft">Intensidad {moodToday.intensity}/10{moodToday.note ? ` · ${moodToday.note}` : ''}</p>
            </button>
          ) : (
            <Button variant="secondary" size="sm" icon={<HeartPulse size={14} />} onClick={() => openEditor({ collection: 'moods', initial: { date } })}>
              Registrar emoción
            </Button>
          )}
          <div className="rule my-4" />
          <h3 className="mb-2 font-serif text-lg">Gratitud</h3>
          {gratitudeToday ? (
            <button type="button" className="text-left text-sm text-ink-soft" onClick={() => openEditor({ collection: 'gratitude', id: gratitudeToday.id })}>
              {String(gratitudeToday.title)}
            </button>
          ) : (
            <Button variant="secondary" size="sm" icon={<Flower2 size={14} />} onClick={() => openEditor({ collection: 'gratitude', initial: { date } })}>
              Hoy agradezco…
            </Button>
          )}
        </Block>

        <CycleDayCard date={date} />

        <DayNotes date={date} />
      </div>
      </StickerSheet>
    </SectionLayout>
  )
}

function DayNotes({ date }: { date: string }) {
  const page = useDailyPage(date)
  const [draft, setDraft] = useState(page?.notes ?? '')
  useEffect(() => setDraft(page?.notes ?? ''), [page?.notes, date])
  return (
    <Block card="notas" title="Notas del día">
      <textarea
        aria-label="Notas del día"
        className="min-h-36 w-full resize-y bg-transparent text-[0.95rem] leading-relaxed outline-none placeholder:text-ink-mute/60"
        style={{ backgroundImage: 'repeating-linear-gradient(transparent, transparent 1.7rem, var(--color-line) 1.7rem, var(--color-line) calc(1.7rem + 1px))', lineHeight: '1.7rem' }}
        placeholder="Ideas sueltas, recordatorios, lo que pasó hoy…"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => draft !== (page?.notes ?? '') && void saveDaily(date, { notes: draft })}
      />
      <p className="mt-1 text-xs text-ink-mute">Se guarda al salir del campo.</p>
    </Block>
  )
}
