import { useMemo, useState } from 'react'
import { BookCheck, Pencil, Plus } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Section, Universe } from '@/config/universes'
import { CASITAS } from '@/config/universes'
import { BOOK_STATUSES } from '@/config/collections'
import { ChartFrame, axisProps, tooltipStyle } from '@/components/charts/ChartFrame'
import { SectionLayout } from '@/components/layout/SectionLayout'
import { openEditor } from '@/components/records/editor'
import { CollectionBrowser } from '@/components/records/RecordViews'
import { Button } from '@/components/ui/Button'
import { EmptyState, SectionTitle, Stat } from '@/components/ui/Primitives'
import { PeriodNav, Tabs, monthLabel } from '@/components/ui/Tabs'
import { usePhotoUrl } from '@/data/photos'
import { monthFinance } from '@/data/selectors'
import { store, useData } from '@/data/store'
import type { AnyRecord } from '@/data/types'
import { formatShortDate, todayISO } from '@/lib/dates'
import { formatMoney, plural } from '@/lib/format'
import { toast } from '@/lib/toast'

type PageProps = { universe: Universe; section: Section }
const INK = CASITAS.nor.ink

/* ───────── Biblioteca ───────── */

export function LibraryPage({ universe, section }: PageProps) {
  const data = useData()
  const today = todayISO()
  const [year, setYear] = useState(today.slice(0, 4))
  const [tab, setTab] = useState<string>('todos')
  const books = data.books as AnyRecord[]
  const finished = books.filter((b) => b.status === 'Terminado' && String(b.finishedOn ?? '').startsWith(year))
  const reading = books.filter((b) => b.status === 'Leyendo')
  const rated = finished.filter((b) => Number(b.rating) > 0)
  const perMonth = Array.from({ length: 12 }, (_, i) => {
    const m = `${year}-${String(i + 1).padStart(2, '0')}`
    return { label: monthLabel(m).slice(0, 3), libros: finished.filter((b) => String(b.finishedOn).startsWith(m)).length }
  })
  const genres = useMemo(() => {
    const map = new Map<string, number>()
    for (const b of finished) map.set(String(b.genre || 'Sin género'), (map.get(String(b.genre || 'Sin género')) ?? 0) + 1)
    return [...map.entries()].sort((a, b) => b[1] - a[1])
  }, [finished])
  const count = (s: string) => books.filter((b) => b.status === s).length

  const finish = async (b: AnyRecord) => {
    await store.update('books', b.id, { status: 'Terminado', finishedOn: today } as never)
    toast(`¡Terminaste «${b.title}»! Cuenta en tus estadísticas de lectura.`, 'success', { label: 'Calificarlo', run: () => openEditor({ collection: 'books', id: b.id }) })
  }

  return (
    <SectionLayout universe={universe} section={section} actions={<Button icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'books' })}>Libro</Button>}>
      {books.length > 0 && (
        <>
          {reading.length > 0 && (
            <section className="card mb-6 p-5 sm:p-6">
              <SectionTitle title="Leyendo ahora" className="!mb-2" />
              <ul className="divide-y divide-line">
                {reading.map((b) => (
                  <li key={b.id} className="flex flex-wrap items-center gap-3 py-2.5">
                    <button type="button" className="min-w-0 flex-1 text-left" onClick={() => openEditor({ collection: 'books', id: b.id })}>
                      <span className="block truncate font-serif text-lg">{String(b.title)}</span>
                      <span className="text-xs text-ink-mute">{[b.author, b.startedOn ? `desde el ${formatShortDate(String(b.startedOn))}` : undefined].filter(Boolean).join(' · ')}</span>
                    </button>
                    <Button size="sm" variant="soft" icon={<BookCheck size={14} />} onClick={() => void finish(b)}>Lo terminé</Button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <SectionTitle title="Estadísticas de lectura" className="!mb-0" />
            <PeriodNav value={year} onChange={setYear} />
          </div>
          <div className="mb-8 grid gap-5 lg:grid-cols-[18rem_1fr]">
            <section className="card flex flex-col gap-5 p-6">
              <Stat label={`Libros terminados en ${year}`} value={finished.length} />
              <Stat label="Páginas leídas" value={finished.reduce((s, b) => s + Number(b.pages || 0), 0) || '—'} hint={finished.some((b) => !b.pages) ? 'Solo de los libros con número de páginas' : undefined} />
              <Stat label="Calificación promedio" value={rated.length ? `${(rated.reduce((s, b) => s + Number(b.rating), 0) / rated.length).toFixed(1)} ★` : '—'} />
              {genres.length > 0 && (
                <div>
                  <p className="eyebrow mb-2">Por género</p>
                  <ul className="flex flex-wrap gap-1.5 text-xs">{genres.map(([g, n]) => <li key={g} className="rounded-full bg-nor px-2.5 py-1">{g} · {n}</li>)}</ul>
                </div>
              )}
            </section>
            {finished.length ? (
              <ChartFrame title={`Libros terminados por mes en ${year}`} table={{ headers: ['Mes', 'Libros'], rows: perMonth.map((m) => [m.label, m.libros]) }}>
                <ResponsiveContainer>
                  <BarChart data={perMonth} margin={{ left: -20, right: 4, top: 4 }}>
                    <CartesianGrid vertical={false} stroke="#e9e1d6" strokeDasharray="2 4" />
                    <XAxis dataKey="label" {...axisProps} />
                    <YAxis {...axisProps} allowDecimals={false} />
                    <Tooltip {...tooltipStyle} />
                    <Bar dataKey="libros" name="Libros" fill={INK} radius={[4, 4, 0, 0]} maxBarSize={24} animationDuration={450} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartFrame>
            ) : (
              <div className="card"><EmptyState compact title={`Ningún libro terminado en ${year}`} text="Cuando marques un libro como terminado, aparecerá aquí." /></div>
            )}
          </div>
        </>
      )}
      <Tabs
        className="mb-5"
        label="Estado"
        value={tab}
        onChange={setTab}
        options={[['todos', `Todos (${books.length})`], ...BOOK_STATUSES.map((s) => [s, `${s} (${count(s)})`] as const)]}
      />
      <CollectionBrowser key={tab} collection="books" items={tab === 'todos' ? books : books.filter((b) => b.status === tab)} newInitial={tab === 'todos' ? undefined : { status: tab }} />
    </SectionLayout>
  )
}

/* ───────── Recuerdos ───────── */

function MemoryEntry({ m }: { m: AnyRecord }) {
  const { url } = usePhotoUrl(m.photoId as string | undefined)
  return (
    <li className="grid grid-cols-[4.5rem_1fr] gap-4 py-4 sm:grid-cols-[6rem_1fr]">
      <div className="pt-1 text-right">
        <span className="block font-serif text-2xl leading-none">{String(m.date).slice(8, 10)}</span>
        <span className="text-xs uppercase tracking-wide text-ink-mute">{monthLabel(String(m.date).slice(0, 7)).slice(0, 3)} {String(m.date).slice(0, 4)}</span>
      </div>
      <button type="button" className="flex min-w-0 gap-4 border-l border-line pl-4 text-left" onClick={() => openEditor({ collection: 'memories', id: m.id })}>
        <span className="min-w-0 flex-1">
          <span className="block font-serif text-xl leading-tight">{String(m.title)}</span>
          <span className="text-xs text-ink-mute">{[m.category, m.place, m.people ? `con ${m.people}` : undefined].filter(Boolean).join(' · ')}</span>
          {typeof m.notes === 'string' && m.notes && <span className="mt-1 line-clamp-3 block text-sm text-ink-soft">{m.notes}</span>}
        </span>
        {url && <img src={url} alt="" loading="lazy" className="h-20 w-24 shrink-0 rounded-xl object-cover sm:h-24 sm:w-32" />}
      </button>
    </li>
  )
}

export function MemoriesPage({ universe, section }: PageProps) {
  const [view, setView] = useState<'linea' | 'album'>('linea')
  return (
    <SectionLayout universe={universe} section={section} actions={<Button icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'memories', initial: { date: todayISO() } })}>Recuerdo</Button>}>
      <Tabs className="mb-5" label="Vista" value={view} onChange={setView} options={[['linea', 'Línea de tiempo'], ['album', 'Álbum']] as const} />
      {view === 'linea' ? <CollectionBrowser collection="memories" renderItem={(m) => <MemoryEntry key={m.id} m={m} />} /> : <CollectionBrowser collection="memories" />}
    </SectionLayout>
  )
}

/* ───────── Balance del año ───────── */

function Block({ title, items, empty, more }: { title: string; items: { id: string; label: string; hint?: string; open: () => void }[]; empty: string; more?: string }) {
  return (
    <section className="card p-5 sm:p-6">
      <h3 className="mb-2 font-serif text-[1.3rem]">{title} <span className="text-base text-ink-mute">· {items.length}</span></h3>
      {items.length ? (
        <ul className="flex flex-col gap-1.5 text-sm">
          {items.slice(0, 8).map((i) => (
            <li key={i.id}>
              <button type="button" className="text-left hover:underline" onClick={i.open}>
                {i.label}{i.hint && <span className="text-xs text-ink-mute"> · {i.hint}</span>}
              </button>
            </li>
          ))}
          {items.length > 8 && <li className="text-xs text-ink-mute">y {items.length - 8} más{more ? ` en ${more}` : ''}</li>}
        </ul>
      ) : (
        <p className="text-sm text-ink-mute">{empty}</p>
      )}
    </section>
  )
}

const REFLECTION_FIELDS = [
  ['word', 'La palabra que definió mi año'],
  ['proud', '¿De qué me siento orgullosa/o?'],
  ['learned', '¿Qué aprendí?'],
  ['release', '¿Qué dejo ir?'],
  ['next', '¿Qué quiero sembrar el próximo año?'],
] as const

export function YearBalancePage({ universe, section }: PageProps) {
  const data = useData()
  const [year, setYear] = useState(todayISO().slice(0, 4))
  const inYear = (d?: unknown) => typeof d === 'string' && d.startsWith(year)
  const at = (collection: Parameters<typeof openEditor>[0]['collection'], id: string) => () => openEditor({ collection, id })

  const goals = data.goals.filter((g) => g.status === 'alcanzada' && inYear(g.achievedAt ?? g.updatedAt))
  const projects = data.projects.filter((p) => p.status === 'Terminado' && inYear(p.finishedAt ?? p.updatedAt))
  const books = (data.books as AnyRecord[]).filter((b) => b.status === 'Terminado' && inYear(b.finishedOn))
  const trips = data.trips.filter((t) => t.status !== 'Soñado' && inYear(t.start))
  const experiences = (data.experiences as AnyRecord[]).filter((e) => e.done && inYear(e.doneOn ?? e.updatedAt))
  const memories = (data.memories as AnyRecord[]).filter((m) => inYear(m.date)).sort((a, b) => String(a.date).localeCompare(String(b.date)))
  const wins = data.wins.filter((w) => inYear(w.date))
  const habits = data.habits
    .map((h) => ({ h, n: h.log.filter((d) => d.startsWith(year)).length }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
  const year$ = monthFinance(data, year)
  const moods = data.moods.filter((m) => inYear(m.date))
  const topEmotion = useMemo(() => {
    const map = new Map<string, number>()
    for (const m of moods) map.set(m.emotion, (map.get(m.emotion) ?? 0) + 1)
    return [...map.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
  }, [moods])
  const workoutsMin = data.workouts.filter((w) => inYear(w.date)).reduce((s, w) => s + Number(w.minutes || 0), 0)
  const review = (data.yearReviews as AnyRecord[]).find((r) => String(r.title) === year)
  const hasAnything = goals.length + projects.length + books.length + trips.length + experiences.length + memories.length + wins.length + habits.length + year$.tx.length + moods.length > 0

  return (
    <SectionLayout
      universe={universe}
      section={section}
      actions={<Button icon={<Pencil size={16} />} onClick={() => (review ? openEditor({ collection: 'yearReviews', id: review.id }) : openEditor({ collection: 'yearReviews', initial: { title: year } }))}>{review ? 'Editar mis reflexiones' : 'Escribir mis reflexiones'}</Button>}
    >
      <PeriodNav value={year} onChange={setYear} className="mb-2" />
      <p className="mb-6 text-sm text-ink-soft">Todo lo que ves aquí sale de lo que ya registraste en tus otros módulos: no tienes que escribirlo dos veces.</p>

      {!hasAnything && !review ? (
        <EmptyState variant="bloom" title={`Aún no hay registros de ${year}`} text="A medida que alcances metas, termines libros, viajes y guardes recuerdos, tu balance del año se irá llenando solo." />
      ) : (
        <>
          <section className="card mb-6 grid grid-cols-2 gap-6 p-6 md:grid-cols-4">
            <Stat label="Metas alcanzadas" value={goals.length} />
            <Stat label="Proyectos terminados" value={projects.length} />
            <Stat label="Libros terminados" value={books.length} />
            <Stat label="Viajes" value={trips.length} />
            <Stat label="Hábitos cumplidos" value={plural(habits.reduce((s, x) => s + x.n, 0), 'vez', 'veces')} hint={habits[0] ? `El más constante: ${habits[0].h.title}` : undefined} />
            <Stat label="Pequeñas victorias" value={wins.length} />
            <Stat label="Minutos de movimiento" value={workoutsMin} />
            <Stat label="Emoción más presente" value={topEmotion ?? '—'} hint={moods.length ? plural(moods.length, 'registro', 'registros') : undefined} />
            <Stat label="Ingresos del año" value={formatMoney(year$.income)} />
            <Stat label="Gastos del año" value={formatMoney(year$.expense)} />
            <Stat label="Balance" value={formatMoney(year$.balance)} />
          </section>
          <div className="mb-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            <Block title="Metas alcanzadas" empty="Ninguna meta alcanzada este año." items={goals.map((g) => ({ id: g.id, label: g.title, hint: g.achievedAt ? formatShortDate(g.achievedAt.slice(0, 10)) : undefined, open: at('goals', g.id) }))} />
            <Block title="Proyectos terminados" empty="Ningún proyecto terminado este año." items={projects.map((p) => ({ id: p.id, label: p.title, open: at('projects', p.id) }))} />
            <Block title="Libros terminados" empty="Ningún libro terminado este año." items={books.map((b) => ({ id: b.id, label: String(b.title), hint: b.rating ? '★'.repeat(Number(b.rating)) : undefined, open: at('books', b.id) }))} />
            <Block title="Viajes y experiencias" empty="Sin viajes ni experiencias registrados." items={[...trips.map((t) => ({ id: t.id, label: t.title, hint: t.start ? formatShortDate(t.start) : undefined, open: at('trips', t.id) })), ...experiences.map((e) => ({ id: e.id, label: String(e.title), hint: 'experiencia', open: at('experiences', e.id) }))]} />
            <Block title="Momentos importantes" empty="Guarda recuerdos para verlos aquí." more="Mis recuerdos" items={memories.map((m) => ({ id: m.id, label: String(m.title), hint: formatShortDate(String(m.date)), open: at('memories', m.id) }))} />
            <Block title="Hábitos del año" empty="Sin hábitos registrados este año." items={habits.map(({ h, n }) => ({ id: h.id, label: h.title, hint: plural(n, 'día', 'días'), open: at('habits', h.id) }))} />
          </div>
        </>
      )}

      <section className="card p-5 sm:p-6">
        <SectionTitle title={`Mis reflexiones de ${year}`} className="!mb-3" />
        {review ? (
          <dl className="grid gap-x-8 gap-y-4 md:grid-cols-2">
            {REFLECTION_FIELDS.filter(([k]) => review[k]).map(([k, label]) => (
              <div key={k}>
                <dt className="eyebrow mb-1">{label}</dt>
                <dd className={k === 'word' ? 'font-serif text-2xl italic' : 'whitespace-pre-wrap text-sm text-ink-soft'}>{String(review[k])}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-sm text-ink-mute">Aún no escribes tus reflexiones de {year}. Son solo tuyas y se guardan junto a este balance.</p>
        )}
      </section>
    </SectionLayout>
  )
}
