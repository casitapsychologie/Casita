import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowLeft, ExternalLink, Pencil, Plus } from 'lucide-react'
import type { Section, Universe } from '@/config/universes'
import { SectionLayout } from '@/components/layout/SectionLayout'
import { openEditor } from '@/components/records/editor'
import { CollectionBrowser, RecordCard } from '@/components/records/RecordViews'
import { Button } from '@/components/ui/Button'
import { CheckCircle, EmptyState, Progress, SectionTitle, Stat, Tag } from '@/components/ui/Primitives'
import { Tabs } from '@/components/ui/Tabs'
import { tripSpending } from '@/data/selectors'
import { store, useData } from '@/data/store'
import type { AnyRecord, DataState, Item } from '@/data/types'
import { cn } from '@/lib/cn'
import { diffDays, formatShortDate, formatTime, formatWeekday, todayISO } from '@/lib/dates'
import { formatMoney, plural } from '@/lib/format'
import { TransactionRow } from '../finance/FinancePage'

type PageProps = { universe: Universe; section: Section }

export function TripsPage({ universe, section }: PageProps) {
  const data = useData()
  const [params, setParams] = useSearchParams()
  const tripId = params.get('viaje')
  const trip = tripId ? (data.trips as AnyRecord[]).find((t) => t.id === tripId) : undefined
  const show = (id?: string) => {
    setParams(id ? { viaje: id } : {})
    window.scrollTo({ top: 0 })
  }

  if (trip) return <TripDetail universe={universe} section={section} trip={trip} data={data} onBack={() => show()} />

  return (
    <SectionLayout universe={universe} section={section} actions={<Button icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'trips' })}>Viaje</Button>}>
      <CollectionBrowser
        collection="trips"
        renderItem={(t) => <TripRow key={t.id} t={t} data={data} onOpen={() => show(t.id)} />}
      />
    </SectionLayout>
  )
}

function TripRow({ t, data, onOpen }: { t: AnyRecord; data: DataState; onOpen: () => void }) {
  const { spent } = tripSpending(data, t.id)
  const budget = Number(t.budget || 0)
  const packing = (t.packing as Item[] | undefined) ?? []
  return (
    <li className="py-4">
      <button type="button" onClick={onOpen} className="w-full text-left" aria-label={`Abrir el viaje ${t.title}`}>
        <span className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="font-serif text-[1.4rem]">{String(t.title)}</span>
          {t.status ? <Tag>{String(t.status)}</Tag> : null}
        </span>
        <span className="mt-0.5 block text-xs text-ink-mute">
          {[t.start ? `${formatShortDate(String(t.start))}${t.end ? ` – ${formatShortDate(String(t.end))}` : ''}` : 'Sin fechas', budget ? `Presupuesto ${formatMoney(budget)}` : undefined, spent ? `Gastado ${formatMoney(spent)}` : undefined, packing.length ? `Maleta ${packing.filter((p) => p.done).length}/${packing.length}` : undefined]
            .filter(Boolean)
            .join(' · ')}
        </span>
        {budget > 0 && <Progress value={(spent / budget) * 100} label={`Presupuesto usado en ${t.title}`} className={cn('mt-2', spent > budget && '[&>div]:!bg-danger')} />}
      </button>
    </li>
  )
}

type TripTab = 'itinerario' | 'reservas' | 'equipaje' | 'gastos' | 'recuerdos'

function TripDetail({ universe, section, trip, data, onBack }: PageProps & { trip: AnyRecord; data: DataState; onBack: () => void }) {
  const [tab, setTab] = useState<TripTab>('itinerario')
  const today = todayISO()
  const { tx, spent } = tripSpending(data, trip.id)
  const budget = Number(trip.budget || 0)
  const bookings = (data.bookings as AnyRecord[]).filter((b) => b.tripId === trip.id).sort((a, b) => String(a.start ?? '').localeCompare(String(b.start ?? '')))
  const memories = (data.memories as AnyRecord[]).filter((m) => m.tripId === trip.id).sort((a, b) => String(a.date).localeCompare(String(b.date)))
  const itinerary = (trip.itinerary as Item[] | undefined) ?? []
  const places = (trip.places as Item[] | undefined) ?? []
  const packing = (trip.packing as Item[] | undefined) ?? []
  const documents = (trip.documents as Item[] | undefined) ?? []
  const days = trip.start && trip.end ? diffDays(String(trip.start), String(trip.end)) + 1 : undefined
  const countdown = trip.start && String(trip.start) > today ? diffDays(today, String(trip.start)) : undefined
  const bookedCost = bookings.reduce((s, b) => s + Number(b.cost || 0), 0)

  const byDay = useMemo(() => {
    const map = new Map<string, Item[]>()
    for (const it of itinerary) map.set(it.day || '', [...(map.get(it.day || '') ?? []), it])
    return [...map.entries()].sort((a, b) => (a[0] || '9').localeCompare(b[0] || '9'))
  }, [itinerary])

  const toggle = (field: 'places' | 'packing', id: string) => {
    const list = ((trip[field] as Item[] | undefined) ?? []).map((it) => (it.id === id ? { ...it, done: !it.done, date: !it.done ? today : undefined } : it))
    void store.update('trips', trip.id, { [field]: list } as never)
  }
  const edit = () => openEditor({ collection: 'trips', id: trip.id })

  return (
    <SectionLayout
      universe={universe}
      section={{ ...section, title: String(trip.title), description: String(trip.description || section.description) }}
      actions={
        <>
          <Button variant="ghost" icon={<ArrowLeft size={16} />} onClick={onBack}>Todos los viajes</Button>
          <Button variant="secondary" icon={<Pencil size={16} />} onClick={edit}>Editar viaje</Button>
        </>
      }
    >
      <section className="card mb-6 grid grid-cols-2 gap-6 p-6 lg:grid-cols-4">
        <Stat label="Fechas" value={trip.start ? formatShortDate(String(trip.start)) : '—'} hint={trip.end ? `hasta el ${formatShortDate(String(trip.end))}${days ? ` · ${plural(days, 'día', 'días')}` : ''}` : 'Agrega las fechas editando el viaje'} />
        <Stat label="Estado" value={String(trip.status ?? '—')} hint={countdown !== undefined ? `Faltan ${plural(countdown, 'día', 'días')}` : undefined} />
        <Stat label="Presupuesto previsto" value={budget ? formatMoney(budget) : '—'} hint={bookedCost ? `Reservas: ${formatMoney(bookedCost)} (informativo)` : undefined} />
        <Stat
          label="Gastado de verdad"
          value={<span className={cn(budget > 0 && spent > budget && 'text-danger')}>{formatMoney(spent)}</span>}
          hint={budget ? (spent <= budget ? `Quedan ${formatMoney(budget - spent)}` : `Te pasaste por ${formatMoney(spent - budget)}`) : 'Los gastos vinculados a este viaje'}
        />
        {budget > 0 && <Progress value={(spent / budget) * 100} label="Presupuesto del viaje usado" className={cn('col-span-full', spent > budget && '[&>div]:!bg-danger')} />}
      </section>

      <Tabs
        className="mb-5"
        label="Secciones del viaje"
        value={tab}
        onChange={setTab}
        options={[
          ['itinerario', 'Itinerario y lugares'],
          ['reservas', `Reservas (${bookings.length})`],
          ['equipaje', 'Equipaje y documentos'],
          ['gastos', `Gastos (${tx.length})`],
          ['recuerdos', `Recuerdos (${memories.length})`],
        ] as const}
      />

      {tab === 'itinerario' && (
        <div className="grid gap-5 lg:grid-cols-[1fr_20rem]">
          <section className="card p-5 sm:p-6">
            <SectionTitle title="Itinerario día a día" className="!mb-3" action={<Button size="sm" variant="ghost" icon={<Pencil size={14} />} onClick={edit}>Editar</Button>} />
            {byDay.length ? (
              <ol className="flex flex-col gap-4">
                {byDay.map(([day, items]) => (
                  <li key={day || 'sin-dia'}>
                    <p className="eyebrow mb-1">{day ? `${formatWeekday(day)} ${formatShortDate(day)}` : 'Sin día asignado'}</p>
                    <ul className="flex flex-col gap-1 border-l border-line pl-4 text-sm">{items.map((it) => <li key={it.id}>{it.text}</li>)}</ul>
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState compact title="Sin itinerario" text="Edita el viaje para agregar actividades por día." action={<Button size="sm" onClick={edit}>Agregar itinerario</Button>} />
            )}
          </section>
          <ChecklistCard title="Lugares y actividades" items={places} onToggle={(id) => toggle('places', id)} onEdit={edit} empty="Anota los lugares que quieres conocer." />
        </div>
      )}

      {tab === 'reservas' && (
        <section>
          <div className="mb-3 flex justify-end">
            <Button icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'bookings', initial: { tripId: trip.id, start: trip.start } })}>Reserva</Button>
          </div>
          {bookings.length ? (
            <ul className="divide-y divide-line border-y border-line">
              {bookings.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center gap-3 py-3">
                  <button type="button" className="min-w-0 flex-1 text-left" onClick={() => openEditor({ collection: 'bookings', id: b.id })}>
                    <span className="block truncate"><span className="text-ink-mute">{String(b.kind)} · </span>{String(b.title)}</span>
                    <span className="text-xs text-ink-mute">
                      {[b.start ? `${formatShortDate(String(b.start))}${b.end ? ` – ${formatShortDate(String(b.end))}` : ''}` : undefined, b.time ? formatTime(String(b.time)) : undefined, b.code ? `Código ${b.code}` : undefined, b.place, b.cost ? formatMoney(Number(b.cost)) : undefined].filter(Boolean).join(' · ')}
                    </span>
                  </button>
                  {typeof b.url === 'string' && b.url && <a className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-ink-soft hover:bg-ink/5" href={b.url} target="_blank" rel="noreferrer noopener"><ExternalLink size={13} /> Confirmación</a>}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState compact title="Sin reservas" text="Guarda alojamiento, vuelos, buses y tours con sus códigos. Aparecen en tu calendario." />
          )}
        </section>
      )}

      {tab === 'equipaje' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <ChecklistCard title="Lista de equipaje" items={packing} onToggle={(id) => toggle('packing', id)} onEdit={edit} empty="Arma tu maleta y marca lo que ya empacaste." />
          <section className="card p-5 sm:p-6">
            <SectionTitle title="Documentos y enlaces" className="!mb-3" action={<Button size="sm" variant="ghost" icon={<Pencil size={14} />} onClick={edit}>Editar</Button>} />
            {documents.length ? (
              <ul className="flex flex-col gap-1.5 text-sm">{documents.map((d) => <li key={d.id}><Linkified text={d.text} /></li>)}</ul>
            ) : (
              <p className="text-sm text-ink-mute">Pasaporte, seguros, enlaces de reservas… edita el viaje para agregarlos.</p>
            )}
          </section>
        </div>
      )}

      {tab === 'gastos' && (
        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-soft">Estos gastos son los mismos movimientos de tus finanzas: aparecen una sola vez en el balance y en el presupuesto.</p>
            <Button icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'transactions', initial: { kind: 'gasto', category: 'Viajes', tripId: trip.id, date: today } })}>Gasto del viaje</Button>
          </div>
          {tx.length ? (
            <ul className="divide-y divide-line border-y border-line">{tx.map((t) => <TransactionRow key={t.id} r={t as AnyRecord} data={data} />)}</ul>
          ) : (
            <EmptyState compact title="Sin gastos registrados" text="Registra los gastos del viaje para compararlos con el presupuesto previsto." />
          )}
        </section>
      )}

      {tab === 'recuerdos' && (
        <section>
          <div className="mb-3 flex justify-end">
            <Button icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'memories', initial: { tripId: trip.id, category: 'Viaje', date: trip.start && String(trip.start) <= today ? String(trip.start) : today, place: trip.title } })}>Recuerdo</Button>
          </div>
          {memories.length ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
              {memories.map((m) => <RecordCard key={m.id} collection="memories" record={m} data={data} />)}
            </div>
          ) : (
            <EmptyState compact title="Aún sin recuerdos" text="Guarda fotos y momentos del viaje; también aparecerán en Mis recuerdos." />
          )}
        </section>
      )}
    </SectionLayout>
  )
}

function ChecklistCard({ title, items, onToggle, onEdit, empty }: { title: string; items: Item[]; onToggle: (id: string) => void; onEdit: () => void; empty: string }) {
  const done = items.filter((i) => i.done).length
  return (
    <section className="card p-5 sm:p-6">
      <SectionTitle title={title} className="!mb-2" action={<Button size="sm" variant="ghost" icon={<Pencil size={14} />} onClick={onEdit}>Editar</Button>} />
      {items.length ? (
        <>
          <Progress value={(done / items.length) * 100} label={`${title}: ${done} de ${items.length}`} className="mb-3" />
          <ul className="flex flex-col gap-1">
            {items.map((it) => (
              <li key={it.id} className="flex items-center gap-2 text-sm">
                <CheckCircle checked={Boolean(it.done)} onChange={() => onToggle(it.id)} label={`Marcar «${it.text}»`} />
                <span className={cn(it.done && 'text-ink-mute line-through')}>{it.text}</span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="text-sm text-ink-mute">{empty}</p>
      )}
    </section>
  )
}

/** Muestra los enlaces de un texto como enlaces reales. */
function Linkified({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/\S+)/g)
  return (
    <>
      {parts.map((p, i) =>
        /^https?:\/\//.test(p) ? (
          <a key={i} href={p} target="_blank" rel="noreferrer noopener" className="break-all text-[var(--u-ink)] underline underline-offset-2">{p}</a>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  )
}
