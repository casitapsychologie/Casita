import { WeeklyCycleSummary } from '../cycle/CycleWidgets'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { CASITAS, TRANSVERSAL, UNIVERSES, type CasitaKey } from '@/config/universes'
import { PageHeader } from '@/components/layout/PageHeader'
import { UniverseTheme } from '@/components/layout/Theme'
import { Button, ButtonLink, IconButton } from '@/components/ui/Button'
import { Progress, SectionTitle, Stat } from '@/components/ui/Primitives'
import { activeGoals, activeProjects, agenda, financeTrend, habitDone, habitsForDay, habitStats, monthFinance, nextImportant, openTasks, overdueTasks, projectProgress, tasksForDay, upcoming, winsForDay } from '@/data/selectors'
import { store, useData } from '@/data/store'
import type { DataState, Review } from '@/data/types'
import { addDays, formatDayMonth, formatMonthYear, formatShortDate, monthKey, startOfWeek, todayISO } from '@/lib/dates'
import { formatMoney } from '@/lib/format'
import { toast } from '@/lib/toast'
import { AgendaList, GoalsInProgress, HabitCheckins, IntentionEditor, PrioritiesEditor, TaskLine, WinsWidget } from '../day/widgets'

function Shell({ index, casita, children, actions }: { index: number; casita: CasitaKey; children: ReactNode; actions?: ReactNode }) {
  const page = TRANSVERSAL[index]
  return (
    <UniverseTheme casita={casita}>
      <PageHeader crumbs={[{ label: 'Inicio', to: '/' }, { label: page.title }]} eyebrow="Revisión" title={page.title} description={page.description} botanical="sprig" actions={actions} />
      <div className="animate-rise">{children}</div>
    </UniverseTheme>
  )
}

function Panel({ title, children, link }: { title: string; children: ReactNode; link?: { to: string; label: string } }) {
  return (
    <section className="card p-5 sm:p-6">
      <SectionTitle title={title} className="!mb-3" action={link && <Link to={link.to} className="text-xs text-ink-soft hover:text-ink">{link.label}</Link>} />
      {children}
    </section>
  )
}

/* ───────── Centro de control ───────── */

export function ControlCenterPage() {
  const data = useData()
  const today = todayISO()
  const f = monthFinance(data)
  const overdue = overdueTasks(data, today)
  const todays = tasksForDay(data, today).filter((t) => !t.done)
  const next = nextImportant(data, today)
  const habitsToday = habitsForDay(data, today)
  const goals = activeGoals(data)
  const projects = activeProjects(data)
  const wins = winsForDay(data, today)
  const intention = data.dailyPages.find((p) => p.date === today)?.intention

  return (
    <Shell index={0} casita="lie">
      <section className="card mb-6 grid grid-cols-2 gap-6 p-6 md:grid-cols-4">
        <Stat label="Pendientes abiertos" value={openTasks(data).length} hint={overdue.length ? `${overdue.length} atrasados` : 'Ninguno atrasado'} />
        <Stat label="Balance del mes" value={formatMoney(f.balance)} hint={`Gastos: ${formatMoney(f.expense)}`} />
        <Stat label="Hábitos hoy" value={`${habitsToday.filter((h) => habitDone(h, today)).length}/${habitsToday.length}`} hint="programados para hoy" />
        <Stat label="Próxima fecha" value={next ? formatDayMonth(next.date) : '—'} hint={next?.title ?? 'Nada importante a la vista'} />
        <Stat label="Metas activas" value={goals.length} hint={`${data.goals.filter((g) => g.status === 'alcanzada').length} alcanzadas`} />
        <Stat label="Proyectos en curso" value={projects.length} />
        <Stat label="Victorias de hoy" value={wins.length} />
        <Stat label="Atrasados" value={overdue.length} hint={overdue.length ? 'Revísalos en Mis pendientes' : 'Todo al día'} />
      </section>

      <section className="card mb-6 px-6 py-5">
        <p className="eyebrow mb-1.5">Intención de hoy</p>
        {intention ? <p className="font-serif text-[1.5rem] italic">{intention}</p> : <IntentionEditor date={today} />}
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="flex flex-col gap-5 lg:col-span-2">
          <Panel title="Próximos 14 días" link={{ to: '/dia-a-dia/calendario', label: 'Calendario' }}>
            <AgendaList items={upcoming(data, 14).filter((i) => i.kind !== 'pendiente')} emptyText="Nada agendado en las próximas dos semanas." />
          </Panel>
          <Panel title="Pendientes de hoy y atrasados" link={{ to: '/dia-a-dia/pendientes', label: 'Ver todos' }}>
            {overdue.length + todays.length ? <ul>{[...overdue, ...todays].map((t) => <TaskLine key={t.id} task={t} showDate />)}</ul> : <p className="text-sm text-ink-mute">Todo al día.</p>}
          </Panel>
          <Panel title="Proyectos en curso" link={{ to: '/metas/proyectos', label: 'Proyectos' }}>
            {projects.length ? (
              <ul className="flex flex-col gap-3">
                {projects.map((p) => {
                  const prog = projectProgress(data, p.id)
                  return (
                    <li key={p.id}>
                      <span className="mb-1 flex justify-between gap-3 text-[0.95rem]"><span className="truncate">{p.title}</span><span className="text-xs text-ink-mute">{prog.done}/{prog.total} · {prog.pct}%</span></span>
                      <Progress value={prog.pct} label={`Avance de ${p.title}`} />
                    </li>
                  )
                })}
              </ul>
            ) : <p className="text-sm text-ink-mute">Ningún proyecto en curso.</p>}
          </Panel>
        </div>
        <div className="flex flex-col gap-5">
          <Panel title="Prioridades de hoy" link={{ to: '/dia-a-dia/mi-dia', label: 'Mi día' }}><PrioritiesEditor date={today} /></Panel>
          <Panel title="Hábitos"><HabitCheckins compact /></Panel>
          <Panel title="Pequeñas victorias"><WinsWidget date={today} /></Panel>
          <Panel title="Metas activas" link={{ to: '/metas/metas', label: 'Metas' }}><GoalsInProgress limit={4} /></Panel>
        </div>
      </div>

      <SectionTitle title="Tus universos en cifras" className="mt-10" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {UNIVERSES.map((u) => (
          <Link key={u.slug} to={`/${u.slug}`} className="rounded-[var(--radius-card)] p-5 transition hover:shadow-[var(--shadow-soft)]" style={{ background: CASITAS[u.casita].color }}>
            <p className="eyebrow" style={{ color: CASITAS[u.casita].ink }}>{u.number}</p>
            <p className="mt-1 font-serif text-xl">{u.title}</p>
            <ul className="mt-3 flex flex-col gap-0.5 text-xs text-ink-soft">
              {u.sections.filter((s) => s.collection).map((s) => (
                <li key={s.slug} className="flex justify-between gap-2"><span className="truncate">{s.title}</span><span>{data[s.collection!].length}</span></li>
              ))}
            </ul>
          </Link>
        ))}
      </div>
    </Shell>
  )
}

/* ───────── Formulario de reflexión reutilizable ───────── */

function useReview(kind: Review['kind'], period: string) {
  const data = useData()
  return data.reviews.find((r) => r.kind === kind && r.period === period)
}

function ReflectionForm({ kind, period, questions, label }: { kind: Review['kind']; period: string; questions: { key: string; label: string; placeholder?: string }[]; label: string }) {
  const existing = useReview(kind, period)
  const [answers, setAnswers] = useState<Record<string, string>>(existing?.answers ?? {})
  const [saving, setSaving] = useState(false)
  useEffect(() => setAnswers(existing?.answers ?? {}), [existing, period])

  const save = async () => {
    setSaving(true)
    try {
      if (existing) await store.update('reviews', existing.id, { answers })
      else await store.create('reviews', { kind, period, answers, title: label })
      toast('Reflexión guardada.', 'success')
    } catch {
      /* el almacén ya avisó */
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="card p-5 sm:p-7">
      <SectionTitle eyebrow="Reflexión" title={label} />
      <div className="flex flex-col gap-5">
        {questions.map((q) => (
          <label key={q.key} className="flex flex-col gap-2">
            <span className="font-serif text-lg italic">{q.label}</span>
            <textarea className="input min-h-24 leading-relaxed" placeholder={q.placeholder} value={answers[q.key] ?? ''} onChange={(e) => setAnswers((a) => ({ ...a, [q.key]: e.target.value }))} />
          </label>
        ))}
      </div>
      <div className="mt-5 flex items-center justify-between gap-3">
        <span className="text-xs text-ink-mute">{existing ? `Guardada · última edición ${formatShortDate(existing.updatedAt.slice(0, 10))}` : 'Aún sin guardar'}</span>
        <Button onClick={save} disabled={saving}>{saving ? 'Guardando…' : 'Guardar reflexión'}</Button>
      </div>
    </section>
  )
}

function PastReviews({ kind, format }: { kind: Review['kind']; format: (p: string) => string }) {
  const data = useData()
  const past = data.reviews.filter((r) => r.kind === kind).sort((a, b) => b.period.localeCompare(a.period))
  if (!past.length) return null
  return (
    <section className="mt-8">
      <p className="eyebrow mb-2">Revisiones guardadas</p>
      <ul className="flex flex-wrap gap-2">
        {past.map((r) => <li key={r.id}><span className="inline-block rounded-full border border-line bg-paper px-3 py-1 text-xs text-ink-soft">{format(r.period)}</span></li>)}
      </ul>
    </section>
  )
}

/* ───────── Reinicio semanal ───────── */

function weekStats(data: DataState, start: string) {
  const end = addDays(start, 6)
  const inWeek = (d?: string) => Boolean(d && d >= start && d <= end)
  // Incluye las ocurrencias cumplidas de pendientes que se repiten
  const doneTasks = data.tasks.filter((t) => t.done && inWeek(t.doneAt?.slice(0, 10)))
  const doneRepeats = data.tasks.reduce((s, t) => s + (t.history ?? []).filter(inWeek).length, 0)
  const habitTotals = data.habits.filter((h) => !h.archived).map((h) => habitStats(h, start, end))
  const habitChecks = habitTotals.reduce((s, x) => s + x.done, 0)
  const habitTarget = habitTotals.reduce((s, x) => s + x.scheduled, 0)
  const wins = data.wins.filter((w) => inWeek(w.date)).length
  const expense = data.transactions.filter((t) => t.kind === 'gasto' && inWeek(t.date)).reduce((s, t) => s + Number(t.amount || 0), 0)
  const minutes = data.workouts.filter((w) => inWeek(w.date)).reduce((s, w) => s + Number(w.minutes || 0), 0)
  const moods = data.moods.filter((m) => inWeek(m.date)).length
  return { end, doneTasks: doneTasks.length + doneRepeats, habitChecks, habitTarget, expense, minutes, moods, wins }
}

export function WeeklyResetPage() {
  const data = useData()
  const today = todayISO()
  const [week, setWeek] = useState(startOfWeek(today))
  const s = useMemo(() => weekStats(data, week), [data, week])
  const nextWeek = addDays(week, 7)
  const nextItems = agenda(data, nextWeek, addDays(nextWeek, 6)).filter((i) => i.kind !== 'pendiente')

  return (
    <Shell index={1} casita="ango">
      <div className="mb-6 flex items-center gap-1">
        <IconButton label="Semana anterior" onClick={() => setWeek((w) => addDays(w, -7))}><ChevronLeft size={18} /></IconButton>
        <h2 className="text-center font-serif text-[1.6rem]">Semana del {formatDayMonth(week)} al {formatDayMonth(s.end)}</h2>
        <IconButton label="Semana siguiente" onClick={() => setWeek((w) => addDays(w, 7))} disabled={week >= startOfWeek(today)} className="disabled:opacity-30"><ChevronRight size={18} /></IconButton>
      </div>

      <section className="card mb-6 grid grid-cols-2 gap-6 p-6 md:grid-cols-5">
        <Stat label="Pendientes hechos" value={s.doneTasks} />
        <Stat label="Hábitos cumplidos" value={`${s.habitChecks}/${s.habitTarget || 0}`} />
        <Stat label="Gastos" value={formatMoney(s.expense)} />
        <Stat label="Minutos activos" value={s.minutes} />
        <Stat label="Registros emocionales" value={s.moods} />
        <Stat label="Pequeñas victorias" value={s.wins} />
      </section>

      <div className="grid gap-5 lg:grid-cols-[1fr_22rem]">
        <ReflectionForm
          kind="semana"
          period={week}
          label="Cierra la semana"
          questions={[
            { key: 'wins', label: '¿Qué salió bien esta semana?' },
            { key: 'hard', label: '¿Qué fue difícil y qué aprendí?' },
            { key: 'grateful', label: '¿Por qué me siento agradecida/o?' },
            { key: 'focus', label: '¿Cuál es mi enfoque para la próxima semana?' },
            { key: 'care', label: '¿Cómo me voy a cuidar?' },
          ]}
        />
        <aside className="flex flex-col gap-5">
          <WeeklyCycleSummary week={week} />
          <Panel title="La próxima semana" link={{ to: '/dia-a-dia/calendario', label: 'Calendario' }}>
            <AgendaList items={nextItems} emptyText="Nada agendado todavía." />
          </Panel>
          <Panel title="Pendientes sin fecha" link={{ to: '/dia-a-dia/pendientes', label: 'Organizar' }}>
            {data.tasks.filter((t) => !t.done && !t.date).length ? (
              <ul>{data.tasks.filter((t) => !t.done && !t.date).slice(0, 8).map((t) => <TaskLine key={t.id} task={t} />)}</ul>
            ) : (
              <p className="text-sm text-ink-mute">Todos tus pendientes tienen fecha.</p>
            )}
          </Panel>
        </aside>
      </div>
      <PastReviews kind="semana" format={(p) => `Semana del ${formatDayMonth(p)}`} />
    </Shell>
  )
}

/* ───────── Balance mensual ───────── */

const monthName = (key: string) => formatMonthYear(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1)

export function MonthlyBalancePage() {
  const data = useData()
  const [month, setMonth] = useState(monthKey(todayISO()))
  const f = monthFinance(data, month)
  const inMonth = (d?: string) => Boolean(d?.startsWith(month))
  const shift = (n: number) => {
    const d = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1 + n, 1)
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }
  const habitChecks = data.habits.reduce((s, h) => s + (h.log ?? []).filter(inMonth).length, 0)
  const moods = data.moods.filter((m) => inMonth(m.date))
  const topMood = Object.entries(moods.reduce<Record<string, number>>((acc, m) => ({ ...acc, [m.emotion]: (acc[m.emotion] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1])[0]

  return (
    <Shell index={2} casita="fray" actions={<ButtonLink to={`/album-del-mes?mes=${month}`}>Ver mi álbum del mes</ButtonLink>}>
      <div className="mb-6 flex items-center gap-1">
        <IconButton label="Mes anterior" onClick={() => shift(-1)}><ChevronLeft size={18} /></IconButton>
        <h2 className="min-w-48 text-center font-serif text-[1.7rem]">{monthName(month)}</h2>
        <IconButton label="Mes siguiente" onClick={() => shift(1)}><ChevronRight size={18} /></IconButton>
      </div>

      <div className="mb-6 grid gap-5 md:grid-cols-3">
        <Panel title="Dinero" link={{ to: '/mi-vida/finanzas', label: 'Finanzas' }}>
          <div className="flex flex-col gap-4">
            <Stat label="Ingresos" value={formatMoney(f.income)} />
            <Stat label="Gastos" value={formatMoney(f.expense)} />
            <Stat label="Balance" value={formatMoney(f.balance)} hint={f.budgets.filter((b) => b.remaining < 0).length ? `${f.budgets.filter((b) => b.remaining < 0).length} categorías sobre el presupuesto` : f.budgets.length ? 'Dentro del presupuesto' : undefined} />
          </div>
        </Panel>
        <Panel title="Hábitos y logros">
          <div className="flex flex-col gap-4">
            <Stat label="Marcas de hábitos" value={habitChecks} />
            <Stat label="Pendientes completados" value={data.tasks.filter((t) => t.done && inMonth(t.doneAt)).length} />
            <Stat label="Minutos de movimiento" value={data.workouts.filter((w) => inMonth(w.date)).reduce((s, w) => s + Number(w.minutes || 0), 0)} />
          </div>
        </Panel>
        <Panel title="Bienestar">
          <div className="flex flex-col gap-4">
            <Stat label="Emoción más frecuente" value={topMood?.[0] ?? '—'} hint={topMood ? `${topMood[1]} de ${moods.length} registros` : 'Sin registros emocionales'} />
            <Stat label="Entradas de diario" value={data.journal.filter((j) => inMonth(j.date as string)).length} />
            <Stat label="Días con gratitud" value={data.gratitude.filter((g) => inMonth(g.date as string)).length} />
          </div>
        </Panel>
      </div>

      <ReflectionForm
        kind="mes"
        period={month}
        label={`Mi balance de ${monthName(month).toLowerCase()}`}
        questions={[
          { key: 'highlight', label: 'Lo mejor del mes' },
          { key: 'learned', label: 'Lo que aprendí' },
          { key: 'money', label: '¿Cómo me sentí con mi dinero?' },
          { key: 'next', label: 'Para el próximo mes quiero…' },
        ]}
      />
      <PastReviews kind="mes" format={monthName} />
    </Shell>
  )
}

/* ───────── Cierre de año ───────── */

export function YearClosePage() {
  const data = useData()
  const [year, setYear] = useState(Number(todayISO().slice(0, 4)))
  const y = String(year)
  const inYear = (d?: string) => Boolean(d?.startsWith(y))
  const trend = financeTrend(data, 12, `${y}-12-01`)
  const income = trend.reduce((s, t) => s + t.ingresos, 0)
  const expense = trend.reduce((s, t) => s + t.gastos, 0)
  const booksRead = data.books.filter((b) => b.status === 'Terminado' && inYear((b.finishedOn as string) ?? b.updatedAt)).length

  return (
    <Shell index={3} casita="nor">
      <div className="mb-6 flex items-center gap-1">
        <IconButton label="Año anterior" onClick={() => setYear((v) => v - 1)}><ChevronLeft size={18} /></IconButton>
        <h2 className="min-w-24 text-center font-serif text-[2.4rem]">{year}</h2>
        <IconButton label="Año siguiente" onClick={() => setYear((v) => v + 1)}><ChevronRight size={18} /></IconButton>
      </div>

      <section className="card mb-6 grid grid-cols-2 gap-6 p-6 md:grid-cols-4">
        <Stat label="Pendientes completados" value={data.tasks.filter((t) => t.done && inYear(t.doneAt)).length} />
        <Stat label="Metas logradas" value={data.goals.filter((g) => g.status === 'alcanzada' && inYear(g.achievedAt ?? g.updatedAt)).length} />
        <Stat label="Libros leídos" value={booksRead} />
        <Stat label="Viajes vividos" value={data.trips.filter((t) => t.status === 'Vivido' && inYear(t.start)).length} />
        <Stat label="Experiencias vividas" value={data.experiences.filter((e) => e.done && inYear((e.doneOn as string) ?? e.updatedAt)).length} />
        <Stat label="Recuerdos guardados" value={data.memories.filter((m) => inYear((m.date as string) ?? m.createdAt)).length} />
        <Stat label="Ingresos del año" value={formatMoney(income)} />
        <Stat label="Gastos del año" value={formatMoney(expense)} />
      </section>

      <ReflectionForm
        kind="año"
        period={y}
        label={`Cierro mi ${y}`}
        questions={[
          { key: 'word', label: 'La palabra que define mi año' },
          { key: 'proud', label: '¿De qué me siento orgullosa/o?' },
          { key: 'release', label: '¿Qué dejo ir?' },
          { key: 'intention', label: 'Mi intención para el año que viene' },
        ]}
      />
      <p className="mt-6 text-sm text-ink-soft">
        Para una reflexión más profunda, visita <Link to="/mundo-interior/balance-del-ano" className="underline underline-offset-4">Mi balance del año</Link> en tu mundo interior.
      </p>
      <PastReviews kind="año" format={(p) => p} />
    </Shell>
  )
}
