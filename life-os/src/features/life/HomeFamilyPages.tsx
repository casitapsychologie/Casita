import { useMemo, useState } from 'react'
import { Cake, Check, Gift, PartyPopper, Plus } from 'lucide-react'
import type { Section, Universe } from '@/config/universes'
import { SectionLayout } from '@/components/layout/SectionLayout'
import { openEditor } from '@/components/records/editor'
import { completeHomeTask } from '@/components/records/flows'
import { openQuickForm } from '@/components/records/QuickForm'
import { CollectionBrowser } from '@/components/records/RecordViews'
import { Button } from '@/components/ui/Button'
import { EmptyState, SectionTitle, Stat, Tag } from '@/components/ui/Primitives'
import { PeriodNav, Tabs } from '@/components/ui/Tabs'
import { homeDue, nextBirthday, nextHomeDate, upcomingCelebrations } from '@/data/selectors'
import { store, useData } from '@/data/store'
import type { AnyRecord, HomeTask, Item } from '@/data/types'
import { cn } from '@/lib/cn'
import { WEEKDAY_INITIALS, diffDays, formatShortDate, monthGrid, monthKey, nextYearlyOccurrence, relativeDay, todayISO } from '@/lib/dates'
import { formatMoney, plural } from '@/lib/format'
import { newId } from '@/lib/id'
import { toast } from '@/lib/toast'

type PageProps = { universe: Universe; section: Section }

/* ───────── Hogar ───────── */

function HomeTaskRow({ h, today }: { h: HomeTask; today: string }) {
  const overdue = h.next && h.next < today
  const last = h.doneDates?.length ? h.doneDates[h.doneDates.length - 1] : undefined
  return (
    <li className="flex items-center gap-3 py-2.5">
      <button type="button" className="min-w-0 flex-1 text-left" onClick={() => openEditor({ collection: 'home', id: h.id })}>
        <span className="block truncate">{h.title}</span>
        <span className={cn('text-xs', overdue ? 'text-danger' : 'text-ink-mute')}>
          {[h.next ? (overdue ? `Atrasada desde el ${formatShortDate(h.next)}` : relativeDay(h.next, today)) : 'Sin próxima fecha', h.frequency, last ? `última vez ${formatShortDate(last)}` : undefined].filter(Boolean).join(' · ')}
        </span>
      </button>
      {h.next && (
        <Button size="sm" variant={h.next <= today ? 'soft' : 'ghost'} icon={<Check size={14} />} onClick={() => void completeHomeTask(h)} aria-label={`Marcar «${h.title}» como hecha`}>
          Hecha
        </Button>
      )}
    </li>
  )
}

/** Tareas del hogar que tocan (para Mis pendientes y Mi día). Son las mismas tareas, no copias. */
export function HomeDueList({ tasks }: { tasks: HomeTask[] }) {
  const today = todayISO()
  return <ul className="divide-y divide-line">{tasks.map((h) => <HomeTaskRow key={h.id} h={h} today={today} />)}</ul>
}

export function HomeTasksPage({ universe, section }: PageProps) {
  const data = useData()
  const today = todayISO()
  const [tab, setTab] = useState<'espacios' | 'calendario' | 'todas'>('espacios')
  const [month, setMonth] = useState(monthKey(today))
  const tasks = data.home
  const due = homeDue(data, today)
  const rooms = useMemo(() => {
    const map = new Map<string, HomeTask[]>()
    for (const h of [...tasks].sort((a, b) => String(a.next ?? '9').localeCompare(String(b.next ?? '9')))) map.set(h.room || 'Sin espacio', [...(map.get(h.room || 'Sin espacio') ?? []), h])
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  }, [tasks])
  const doneThisMonth = tasks.reduce((s, h) => s + (h.doneDates ?? []).filter((d) => d.startsWith(monthKey(today))).length, 0)

  // Calendario: lo hecho (registrado) y lo previsto (calculado a partir de la frecuencia, no guardado)
  const calendar = useMemo(() => {
    const map = new Map<string, { h: HomeTask; done: boolean }[]>()
    const add = (d: string, h: HomeTask, done: boolean) => map.set(d, [...(map.get(d) ?? []), { h, done }])
    const end = `${month}-31`
    for (const h of tasks) {
      for (const d of h.doneDates ?? []) if (d.startsWith(month)) add(d, h, true)
      let d = h.next
      let guard = 0
      while (d && d <= end && guard++ < 40) {
        if (d.startsWith(month)) add(d, h, false)
        d = nextHomeDate(h, d)
      }
    }
    return map
  }, [tasks, month])
  const weeks = monthGrid(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1)

  return (
    <SectionLayout universe={universe} section={section} actions={<Button icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'home', initial: { next: today } })}>Tarea del hogar</Button>}>
      {tasks.length > 0 && (
        <div className="mb-8 grid gap-5 lg:grid-cols-[1fr_18rem]">
          <section className="card p-5 sm:p-6">
            <SectionTitle title="Para hoy y atrasadas" className="!mb-2" />
            {due.length ? (
              <ul className="divide-y divide-line">{due.map((h) => <HomeTaskRow key={h.id} h={h} today={today} />)}</ul>
            ) : (
              <p className="text-sm text-ink-mute">Nada pendiente en casa por hoy.</p>
            )}
            <p className="mt-3 text-xs text-ink-mute">Estas tareas también aparecen en Mis pendientes y en Mi día cuando les toca.</p>
          </section>
          <section className="card flex flex-col gap-5 p-6">
            <Stat label="Para hoy o atrasadas" value={due.length} />
            <Stat label="Hechas este mes" value={doneThisMonth} />
            <Stat label="Tareas recurrentes" value={tasks.filter((h) => h.frequency && h.frequency !== 'Una vez').length} />
          </section>
        </div>
      )}
      <Tabs className="mb-5" label="Vista" value={tab} onChange={setTab} options={[['espacios', 'Por espacio'], ['calendario', 'Calendario'], ['todas', 'Todas']] as const} />

      {tab === 'espacios' &&
        (rooms.length ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {rooms.map(([room, list]) => (
              <section key={room} className="card p-5">
                <div className="mb-1 flex items-baseline justify-between gap-2">
                  <h3 className="font-serif text-[1.3rem]">{room}</h3>
                  <Button size="sm" variant="ghost" icon={<Plus size={14} />} onClick={() => openEditor({ collection: 'home', initial: { room: room === 'Sin espacio' ? undefined : room, next: today } })} aria-label={`Nueva tarea en ${room}`}>Tarea</Button>
                </div>
                <ul className="divide-y divide-line">{list.map((h) => <HomeTaskRow key={h.id} h={h} today={today} />)}</ul>
              </section>
            ))}
          </div>
        ) : (
          <EmptyState title="Un hogar que te abraza" text="Organiza limpiezas, mantenimientos y pequeños proyectos por espacio. Las tareas recurrentes se reprograman solas al marcarlas como hechas." action={<Button icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'home', initial: { next: today } })}>Tarea del hogar</Button>} />
        ))}

      {tab === 'calendario' && (
        <section className="card p-4 sm:p-6">
          <PeriodNav value={month} onChange={setMonth} className="mb-4" />
          <div className="grid grid-cols-7 gap-1 text-center text-[0.7rem] uppercase tracking-wide text-ink-mute">
            {WEEKDAY_INITIALS.map((d, i) => <span key={i} aria-hidden>{d}</span>)}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {weeks.flat().map((d) => {
              const list = calendar.get(d) ?? []
              const outside = !d.startsWith(month)
              return (
                <div key={d} className={cn('min-h-20 rounded-xl border border-line p-1 text-xs', outside && 'opacity-30', d === today && 'ring-1 ring-ink/40')}>
                  <span className="block text-right text-ink-mute">{Number(d.slice(8))}</span>
                  <ul className="flex flex-col gap-0.5">
                    {list.slice(0, 3).map(({ h, done }, i) => (
                      <li key={h.id + i}>
                        <button type="button" onClick={() => openEditor({ collection: 'home', id: h.id })} className={cn('w-full truncate rounded px-1 text-left', done ? 'bg-valo text-valo-ink line-through' : 'bg-fray')}>
                          {done && <span className="sr-only">Hecha: </span>}{h.title}
                        </button>
                      </li>
                    ))}
                    {list.length > 3 && <li className="px-1 text-ink-mute">+{list.length - 3}</li>}
                  </ul>
                </div>
              )
            })}
          </div>
          <p className="mt-3 text-xs text-ink-mute">En verde lo que ya hiciste; en rosa lo previsto según la frecuencia de cada tarea.</p>
        </section>
      )}

      {tab === 'todas' && <CollectionBrowser collection="home" newInitial={{ next: today }} />}
    </SectionLayout>
  )
}

/* ───────── Familia ───────── */

const GIFT_NEXT: Record<string, string> = { Idea: 'Comprado', Comprado: 'Entregado' }

function GiftRow({ g, people, dates }: { g: AnyRecord; people: AnyRecord[]; dates: AnyRecord[] }) {
  const person = people.find((p) => p.id === g.personId)
  const occasion = dates.find((d) => d.id === g.specialDateId)
  const next = GIFT_NEXT[String(g.status ?? 'Idea')]
  return (
    <li className="flex flex-wrap items-center gap-3 py-2.5">
      <button type="button" className="min-w-0 flex-1 text-left" onClick={() => openEditor({ collection: 'gifts', id: g.id })}>
        <span className="block truncate">{String(g.title)}</span>
        <span className="text-xs text-ink-mute">{[person ? `Para ${person.title}` : undefined, occasion ? String(occasion.title) : undefined, g.price ? formatMoney(Number(g.price)) : undefined].filter(Boolean).join(' · ')}</span>
      </button>
      <Tag>{String(g.status ?? 'Idea')}</Tag>
      {next && (
        <Button size="sm" variant="ghost" onClick={() => void store.update('gifts', g.id, { status: next } as never).then(() => toast(`Regalo marcado como ${next.toLowerCase()}.`, 'success'))}>
          Marcar {next.toLowerCase()}
        </Button>
      )}
    </li>
  )
}

export function FamilyPage({ universe, section }: PageProps) {
  const data = useData()
  const today = todayISO()
  const [tab, setTab] = useState<'personas' | 'planes' | 'regalos'>('personas')
  const people = data.family as AnyRecord[]
  const events = data.familyEvents as AnyRecord[]
  const gifts = data.gifts as AnyRecord[]
  const coming = useMemo(() => {
    const out: { key: string; title: string; date: string; icon: 'cake' | 'plan'; open: () => void }[] = []
    for (const p of people) {
      if (!p.birthday) continue
      const { date, inDays } = nextBirthday(String(p.birthday), today)
      if (inDays <= 60) out.push({ key: p.id, title: `Cumpleaños de ${p.title}`, date, icon: 'cake', open: () => openEditor({ collection: 'family', id: p.id }) })
    }
    for (const e of events) if (String(e.date) >= today && diffDays(today, String(e.date)) <= 60 && e.status !== 'Realizado') out.push({ key: e.id, title: String(e.title), date: String(e.date), icon: 'plan', open: () => openEditor({ collection: 'familyEvents', id: e.id }) })
    return out.sort((a, b) => a.date.localeCompare(b.date))
  }, [people, events, today])

  const newAction = tab === 'personas' ? { label: 'Persona', run: () => openEditor({ collection: 'family' }) } : tab === 'planes' ? { label: 'Plan familiar', run: () => openEditor({ collection: 'familyEvents', initial: { date: today } }) } : { label: 'Idea de regalo', run: () => openEditor({ collection: 'gifts' }) }

  return (
    <SectionLayout universe={universe} section={section} actions={<Button icon={<Plus size={16} />} onClick={newAction.run}>{newAction.label}</Button>}>
      {coming.length > 0 && (
        <section className="card mb-6 p-5 sm:p-6">
          <SectionTitle title="Próximos 60 días" className="!mb-2" />
          <ul className="grid gap-x-6 sm:grid-cols-2">
            {coming.slice(0, 8).map((c) => (
              <li key={c.key}>
                <button type="button" onClick={c.open} className="flex w-full items-center gap-3 py-2 text-left">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--u-bg)] text-[var(--u-ink)]">{c.icon === 'cake' ? <Cake size={15} /> : <PartyPopper size={15} />}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{c.title}</span>
                    <span className="text-xs text-ink-mute">{relativeDay(c.date, today)} · {formatShortDate(c.date)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-ink-mute">Los cumpleaños y planes también aparecen en tu calendario.</p>
        </section>
      )}
      <Tabs
        className="mb-5"
        label="Vista"
        value={tab}
        onChange={setTab}
        options={[['personas', `Mi gente (${people.length})`], ['planes', `Planes y eventos (${events.length})`], ['regalos', `Regalos (${gifts.length})`]] as const}
      />
      {tab === 'personas' && <CollectionBrowser collection="family" />}
      {tab === 'planes' && <CollectionBrowser collection="familyEvents" newInitial={{ date: today }} />}
      {tab === 'regalos' && (
        <CollectionBrowser collection="gifts" renderItem={(g) => <GiftRow key={g.id} g={g} people={people} dates={data.specialDates as AnyRecord[]} />} />
      )}
    </SectionLayout>
  )
}

/* ───────── Fechas especiales ───────── */

/** Última vez que ocurrió (para proponer la fecha de la celebración). */
function lastOccurrence(d: AnyRecord, today: string) {
  const date = String(d.date)
  if (!d.yearly) return date <= today ? date : today
  const thisYear = `${today.slice(0, 4)}${date.slice(4)}`
  return thisYear <= today ? thisYear : `${Number(today.slice(0, 4)) - 1}${date.slice(4)}`
}

export function SpecialDatesPage({ universe, section }: PageProps) {
  const data = useData()
  const today = todayISO()
  const reminders = upcomingCelebrations(data, today)
  const giftsFor = (id: string) => (data.gifts as AnyRecord[]).filter((g) => g.specialDateId === id)

  const addCelebration = (d: AnyRecord) =>
    openQuickForm({
      title: 'Registrar celebración',
      eyebrow: String(d.title),
      submitLabel: 'Guardar',
      fields: [
        { key: 'day', label: 'Fecha', type: 'date', required: true, half: true },
        { key: 'text', label: '¿Cómo lo celebraron?', type: 'textarea', required: true },
      ],
      initial: { day: lastOccurrence(d, today) },
      onSubmit: async (v) => {
        const items = [...((d.celebrations as Item[]) ?? []), { id: newId(), text: String(v.text), day: String(v.day) }].sort((a, b) => String(a.day).localeCompare(String(b.day)))
        await store.update('specialDates', d.id, { celebrations: items } as never)
        toast('Celebración guardada en el historial.', 'success')
      },
    })

  return (
    <SectionLayout universe={universe} section={section} actions={<Button icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'specialDates' })}>Fecha especial</Button>}>
      {reminders.length > 0 && (
        <section className="card mb-6 p-5 sm:p-6" role="status">
          <SectionTitle title="Se acercan" className="!mb-2" />
          <ul className="divide-y divide-line">
            {reminders.map((r) => (
              <li key={r.collection + r.id} className="flex items-center gap-3 py-2.5">
                <button type="button" className="min-w-0 flex-1 text-left" onClick={() => openEditor({ collection: r.collection, id: r.id })}>
                  <span className="block truncate">{r.title}</span>
                  <span className="text-xs text-ink-mute">{r.inDays === 0 ? '¡Es hoy!' : `En ${plural(r.inDays, 'día', 'días')}`} · {formatShortDate(r.date)}</span>
                </button>
                {r.collection === 'specialDates' && (
                  <Button size="sm" variant="ghost" icon={<Gift size={14} />} onClick={() => openEditor({ collection: 'gifts', initial: { specialDateId: r.id } })}>Idea de regalo</Button>
                )}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-ink-mute">El aviso empieza los días antes que elijas en cada fecha. También aparece en Mi día.</p>
        </section>
      )}
      <CollectionBrowser
        collection="specialDates"
        renderItem={(d) => {
          const next = d.yearly ? nextYearlyOccurrence(String(d.date), today) : String(d.date)
          const inDays = diffDays(today, next)
          const ideas = giftsFor(d.id)
          const history = (d.celebrations as Item[] | undefined) ?? []
          return (
            <li key={d.id} className="py-3.5">
              <div className="flex flex-wrap items-center gap-3">
                <button type="button" className="min-w-0 flex-1 text-left" onClick={() => openEditor({ collection: 'specialDates', id: d.id })}>
                  <span className="block truncate font-serif text-lg">{String(d.title)}</span>
                  <span className="text-xs text-ink-mute">
                    {[d.kind, formatShortDate(next), inDays >= 0 ? (inDays === 0 ? 'hoy' : `faltan ${plural(inDays, 'día', 'días')}`) : 'ya pasó', d.yearly ? 'cada año' : undefined].filter(Boolean).join(' · ')}
                  </span>
                </button>
                <Button size="sm" variant="ghost" icon={<Gift size={14} />} onClick={() => openEditor({ collection: 'gifts', initial: { specialDateId: d.id } })}>Regalo</Button>
                <Button size="sm" variant="ghost" icon={<PartyPopper size={14} />} onClick={() => addCelebration(d)}>Celebración</Button>
              </div>
              {(ideas.length > 0 || history.length > 0) && (
                <div className="mt-2 grid gap-3 text-sm sm:grid-cols-2">
                  {ideas.length > 0 && (
                    <div>
                      <p className="eyebrow mb-1">Ideas de regalo</p>
                      <ul className="flex flex-wrap gap-1.5">
                        {ideas.map((g) => (
                          <li key={g.id}><button type="button" className="rounded-full bg-[var(--u-bg)] px-2.5 py-0.5 text-xs" onClick={() => openEditor({ collection: 'gifts', id: g.id })}>{String(g.title)} · {String(g.status ?? 'Idea')}</button></li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {history.length > 0 && (
                    <div>
                      <p className="eyebrow mb-1">Historial de celebraciones</p>
                      <ul className="flex flex-col gap-0.5 text-xs text-ink-soft">
                        {[...history].reverse().slice(0, 3).map((c) => <li key={c.id}>{c.day ? `${c.day.slice(0, 4)} · ` : ''}{c.text}</li>)}
                        {history.length > 3 && <li className="text-ink-mute">y {history.length - 3} más (ábrela para verlas)</li>}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </li>
          )
        }}
      />
    </SectionLayout>
  )
}
