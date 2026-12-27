import { useMemo, useState } from 'react'
import { CalendarCheck, Check, Plus, ShoppingBasket, X } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Section, Universe } from '@/config/universes'
import { CASITAS } from '@/config/universes'
import { EMOTIONS, HEALTH_APPOINTMENTS, MEAL_SLOTS } from '@/config/collections'
import { ChartFrame, axisProps, tooltipStyle } from '@/components/charts/ChartFrame'
import { SectionLayout } from '@/components/layout/SectionLayout'
import { openEditor } from '@/components/records/editor'
import { CollectionBrowser } from '@/components/records/RecordViews'
import { Button, IconButton } from '@/components/ui/Button'
import { confirmAction } from '@/components/ui/Confirm'
import { EmptyState, SectionTitle, Stat } from '@/components/ui/Primitives'
import { PeriodNav, Tabs, monthLabel, shiftMonth } from '@/components/ui/Tabs'
import { generateShoppingList, plannedIngredients } from '@/data/actions'
import { store, useData } from '@/data/store'
import type { AnyRecord, DataState } from '@/data/types'
import { cn } from '@/lib/cn'
import { WEEKDAY_INITIALS, addDays, formatDayMonth, formatShortDate, formatTime, formatWeekday, monthGrid, monthKey, relativeDay, startOfWeek, todayISO } from '@/lib/dates'
import { plural } from '@/lib/format'
import { toast } from '@/lib/toast'

type PageProps = { universe: Universe; section: Section }
const INK = CASITAS.valo.ink

/* ───────── Emociones ───────── */

/** Un color por emoción (sin juicio: no hay emociones «buenas» o «malas»). */
const EMOTION_COLORS: Record<string, string> = {
  Alegría: '#D9A441', Calma: '#5F9A86', Gratitud: '#B0708B', Ilusión: '#C98A5B', Cansancio: '#9A8F84',
  Ansiedad: '#8C6FB0', Tristeza: '#5A79B5', Enojo: '#B85C4E', Miedo: '#6B6E8F', Confusión: '#A59A5A',
}
const emotionColor = (e?: string) => (e && EMOTION_COLORS[e]) || '#8f867d'

export function MoodsPage({ universe, section }: PageProps) {
  const data = useData()
  const today = todayISO()
  const [month, setMonth] = useState(monthKey(today))
  const inMonth = useMemo(() => data.moods.filter((m) => m.date?.startsWith(month)).sort((a, b) => a.date.localeCompare(b.date)), [data.moods, month])
  const byDay = useMemo(() => {
    const map = new Map<string, typeof inMonth>()
    for (const m of inMonth) map.set(m.date, [...(map.get(m.date) ?? []), m])
    return map
  }, [inMonth])
  const byEmotion = useMemo(() => {
    const map = new Map<string, number>()
    for (const m of inMonth) for (const e of new Set([m.emotion, ...(m.emotions ?? [])])) map.set(e, (map.get(e) ?? 0) + 1)
    return [...map.entries()].map(([emotion, veces]) => ({ emotion, veces })).sort((a, b) => b.veces - a.veces)
  }, [inMonth])
  const evolution = useMemo(
    () => [...byDay.entries()].map(([date, ms]) => ({ date, label: formatDayMonth(date), intensidad: Math.round((ms.reduce((s, m) => s + Number(m.intensity || 0), 0) / ms.length) * 10) / 10, emocion: ms[ms.length - 1].emotion })),
    [byDay],
  )
  const avg = inMonth.length ? (inMonth.reduce((s, m) => s + Number(m.intensity || 0), 0) / inMonth.length).toFixed(1) : '—'
  const weeks = monthGrid(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1)

  return (
    <SectionLayout
      universe={universe}
      section={section}
      actions={<Button icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'moods', initial: { date: today } })}>Registrar cómo me siento</Button>}
    >
      {data.moods.length > 0 && (
        <>
          <PeriodNav value={month} onChange={setMonth} className="mb-5" />
          <div className="mb-6 grid gap-5 lg:grid-cols-[1fr_18rem]">
            <section className="card p-4 sm:p-6" aria-label="Calendario emocional">
              <h3 className="mb-3 font-serif text-[1.35rem]">Calendario emocional</h3>
              <div className="grid grid-cols-7 gap-1 text-center text-[0.7rem] uppercase tracking-wide text-ink-mute">
                {WEEKDAY_INITIALS.map((d, i) => <span key={i} aria-hidden>{d}</span>)}
              </div>
              <div className="mt-1 grid grid-cols-7 gap-1">
                {weeks.flat().map((d) => {
                  const ms = byDay.get(d) ?? []
                  const main = ms[ms.length - 1]
                  const outside = !d.startsWith(month)
                  return (
                    <button
                      key={d}
                      type="button"
                      disabled={outside || d > today}
                      onClick={() => (main ? openEditor({ collection: 'moods', id: main.id }) : openEditor({ collection: 'moods', initial: { date: d } }))}
                      aria-label={`${formatShortDate(d)}: ${main ? `${main.emotion}, intensidad ${main.intensity} de 10` : 'sin registro'}`}
                      className={cn(
                        'relative flex aspect-square flex-col items-center justify-center rounded-xl border text-xs transition',
                        outside ? 'invisible' : 'border-line hover:border-line-strong disabled:opacity-40',
                        d === today && 'ring-1 ring-ink/40',
                      )}
                      style={main ? { background: `${emotionColor(main.emotion)}${Math.round(25 + (Number(main.intensity) / 10) * 60).toString(16).padStart(2, '0')}`, borderColor: 'transparent' } : undefined}
                    >
                      <span className={cn(main && 'font-medium')}>{Number(d.slice(8))}</span>
                      {main && <span className="hidden text-[0.6rem] leading-tight sm:block">{main.emotion}</span>}
                      {ms.length > 1 && <span className="absolute right-1 top-0.5 text-[0.55rem]">×{ms.length}</span>}
                    </button>
                  )
                })}
              </div>
              <ul className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink-soft" aria-label="Colores por emoción">
                {EMOTIONS.map((e) => (
                  <li key={e} className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: emotionColor(e) }} />{e}</li>
                ))}
              </ul>
              <p className="mt-2 text-xs text-ink-mute">El color más intenso indica mayor intensidad. Toca un día para ver o crear su registro.</p>
            </section>
            <section className="card flex flex-col gap-6 p-6">
              <Stat label="Registros del mes" value={inMonth.length} />
              <Stat label="Días registrados" value={byDay.size} />
              <Stat label="Emoción más presente" value={byEmotion[0]?.emotion ?? '—'} />
              <Stat label="Intensidad promedio" value={avg} hint="En una escala de 1 a 10" />
            </section>
          </div>
          {inMonth.length > 0 ? (
            <div className="mb-8 grid gap-5 lg:grid-cols-2">
              <ChartFrame title="Evolución de la intensidad" table={{ headers: ['Día', 'Intensidad (1-10)', 'Emoción'], rows: evolution.map((e) => [e.label, e.intensidad, e.emocion]) }}>
                <ResponsiveContainer>
                  <LineChart data={evolution} margin={{ left: -20, right: 8, top: 8 }}>
                    <CartesianGrid vertical={false} stroke="#e9e1d6" strokeDasharray="2 4" />
                    <XAxis dataKey="label" {...axisProps} />
                    <YAxis {...axisProps} domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} />
                    <Tooltip {...tooltipStyle} formatter={(v, _n, p) => [`${v}/10 · ${(p.payload as { emocion: string }).emocion}`, 'Intensidad']} />
                    <Line type="monotone" dataKey="intensidad" stroke={INK} strokeWidth={2} dot={{ r: 3 }} animationDuration={450} />
                  </LineChart>
                </ResponsiveContainer>
              </ChartFrame>
              <ChartFrame title="Emociones del mes" table={{ headers: ['Emoción', 'Veces'], rows: byEmotion.map((e) => [e.emotion, e.veces]) }}>
                <ResponsiveContainer>
                  <BarChart data={byEmotion} margin={{ left: -20, right: 4, top: 4 }}>
                    <CartesianGrid vertical={false} stroke="#e9e1d6" strokeDasharray="2 4" />
                    <XAxis dataKey="emotion" {...axisProps} interval={0} angle={-25} textAnchor="end" height={44} />
                    <YAxis {...axisProps} allowDecimals={false} />
                    <Tooltip {...tooltipStyle} />
                    <Bar dataKey="veces" name="Veces" fill={INK} radius={[4, 4, 0, 0]} maxBarSize={28} animationDuration={450} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartFrame>
            </div>
          ) : (
            <div className="card mb-8"><EmptyState compact title={`Sin registros en ${monthLabel(month)}`} text="Toca un día del calendario para registrar cómo te sentiste." /></div>
          )}
          <SectionTitle title="Historial" />
        </>
      )}
      <CollectionBrowser collection="moods" newInitial={{ date: today }} />
    </SectionLayout>
  )
}

/* ───────── Salud ───────── */

const isAppointment = (h: AnyRecord) => HEALTH_APPOINTMENTS.includes(String(h.kind))

export function HealthPage({ universe, section }: PageProps) {
  const data = useData()
  const today = todayISO()
  const health = data.health as AnyRecord[]
  const upcoming = useMemo(() => {
    const out: { r: AnyRecord; date: string; label: string; followUp: boolean }[] = []
    for (const h of health) {
      if (isAppointment(h) && h.status === 'Programada' && String(h.date) >= today) out.push({ r: h, date: String(h.date), label: String(h.title), followUp: false })
      if (h.nextDate && String(h.nextDate) >= today) out.push({ r: h, date: String(h.nextDate), label: `Próximo control: ${h.title}`, followUp: true })
    }
    return out.sort((a, b) => a.date.localeCompare(b.date))
  }, [health, today])
  const toConfirm = health.filter((h) => isAppointment(h) && h.status === 'Programada' && String(h.date) < today).sort((a, b) => String(b.date).localeCompare(String(a.date)))
  const [tab, setTab] = useState<'todo' | 'citas' | 'personal'>('todo')
  const items = tab === 'todo' ? health : tab === 'citas' ? health.filter(isAppointment) : health.filter((h) => !isAppointment(h))

  const setStatus = async (h: AnyRecord, status: string) => {
    if (status === 'Cancelada' && !(await confirmAction({ title: '¿Cancelar la cita?', message: `«${h.title}» quedará como cancelada y saldrá de tus recordatorios.`, confirmLabel: 'Sí, cancelar' }))) return
    await store.update('health', h.id, { status } as never)
    toast(status === 'Realizada' ? 'Cita marcada como realizada.' : 'Cita cancelada.', 'success')
  }

  return (
    <SectionLayout
      universe={universe}
      section={section}
      actions={<Button icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'health', initial: { kind: 'Cita médica', status: 'Programada' } })}>Cita o control</Button>}
    >
      <p className="mb-6 rounded-2xl border border-line px-4 py-3 text-sm text-ink-soft">
        Este espacio organiza tu información de salud. Casita no hace diagnósticos ni da recomendaciones médicas: ante cualquier duda, consulta a tu profesional de salud.
      </p>
      {(upcoming.length > 0 || toConfirm.length > 0) && (
        <div className="mb-8 grid gap-5 lg:grid-cols-2">
          <section className="card p-5 sm:p-6">
            <SectionTitle title="Próximas citas y controles" className="!mb-3" />
            {upcoming.length ? (
              <ul className="divide-y divide-line">
                {upcoming.slice(0, 8).map(({ r, date, label, followUp }) => (
                  <li key={`${r.id}-${followUp}`} className="flex items-center gap-3 py-2.5">
                    <button type="button" className="min-w-0 flex-1 text-left" onClick={() => openEditor({ collection: 'health', id: r.id })}>
                      <span className="block truncate">{label}</span>
                      <span className="text-xs text-ink-mute">
                        {relativeDay(date, today)} · {formatShortDate(date)}{!followUp && r.time ? ` · ${formatTime(String(r.time))}` : ''}{r.professional ? ` · ${r.professional}` : ''}
                      </span>
                    </button>
                    {!followUp && (
                      <IconButton label={`Cancelar ${r.title}`} onClick={() => void setStatus(r, 'Cancelada')}><X size={16} /></IconButton>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-mute">No tienes citas programadas.</p>
            )}
            <p className="mt-3 text-xs text-ink-mute">Las citas y controles también aparecen en tu calendario y en Mi día.</p>
          </section>
          {toConfirm.length > 0 && (
            <section className="card p-5 sm:p-6">
              <SectionTitle title="¿Ya fuiste?" className="!mb-1" />
              <p className="mb-3 text-sm text-ink-soft">Estas citas ya pasaron y siguen como programadas.</p>
              <ul className="divide-y divide-line">
                {toConfirm.map((h) => (
                  <li key={h.id} className="flex flex-wrap items-center gap-2 py-2.5">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{String(h.title)}</span>
                      <span className="text-xs text-ink-mute">{formatShortDate(String(h.date))}</span>
                    </span>
                    <Button size="sm" variant="soft" icon={<Check size={14} />} onClick={() => void setStatus(h, 'Realizada')}>Realizada</Button>
                    <Button size="sm" variant="ghost" onClick={() => void setStatus(h, 'Cancelada')}>No fui</Button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
      <Tabs
        className="mb-5"
        label="Tipo de registro"
        value={tab}
        onChange={setTab}
        options={[['todo', 'Todo'], ['citas', 'Citas y controles'], ['personal', 'Información personal']] as const}
      />
      <CollectionBrowser key={tab} collection="health" items={items} newInitial={tab === 'personal' ? { kind: 'Información personal' } : { kind: 'Cita médica', status: 'Programada' }} />
    </SectionLayout>
  )
}

/* ───────── Movimiento ───────── */

export function MovementPage({ universe, section }: PageProps) {
  const data = useData()
  const today = todayISO()
  const [view, setView] = useState<'semana' | 'mes'>('semana')
  const sum = (from: string, to: string) => {
    const s = data.workouts.filter((w) => w.date >= from && w.date <= to)
    return { minutos: s.reduce((x, w) => x + Number(w.minutes || 0), 0), sesiones: s.length }
  }
  const weeks = useMemo(() => {
    const current = startOfWeek(today)
    return Array.from({ length: 8 }, (_, i) => {
      const start = addDays(current, -7 * (7 - i))
      return { label: formatDayMonth(start), ...sum(start, addDays(start, 6)) }
    })
  }, [data.workouts, today])
  const months = useMemo(() => {
    const current = monthKey(today)
    return Array.from({ length: 6 }, (_, i) => {
      const m = shiftMonth(current, i - 5)
      return { label: monthLabel(m).slice(0, 3), month: m, ...sum(`${m}-01`, `${m}-31`) }
    })
  }, [data.workouts, today])
  const thisWeek = weeks[weeks.length - 1]
  const thisMonth = months[months.length - 1]
  const byType = useMemo(() => {
    const map = new Map<string, number>()
    for (const w of data.workouts) if (w.date.startsWith(monthKey(today))) map.set(w.type || 'Otra', (map.get(w.type || 'Otra') ?? 0) + Number(w.minutes || 0))
    return [...map.entries()].sort((a, b) => b[1] - a[1])
  }, [data.workouts, today])
  const rows = view === 'semana' ? weeks : months
  const linked = data.workouts.filter((w) => w.habitId).length

  return (
    <SectionLayout
      universe={universe}
      section={section}
      actions={<Button icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'workouts', initial: { date: today } })}>Registrar actividad</Button>}
    >
      {data.workouts.length > 0 && (
        <>
          <section className="card mb-6 grid grid-cols-2 gap-6 p-6 sm:grid-cols-4">
            <Stat label="Minutos esta semana" value={thisWeek.minutos} hint="La OMS sugiere al menos 150 minutos semanales de actividad moderada." />
            <Stat label="Sesiones esta semana" value={thisWeek.sesiones} />
            <Stat label="Minutos este mes" value={thisMonth.minutos} />
            <Stat label="Sesiones este mes" value={thisMonth.sesiones} hint={linked ? `${plural(linked, 'sesión cuenta', 'sesiones cuentan')} para tus hábitos` : 'Vincula una actividad a un hábito para marcarlo solo.'} />
          </section>
          <div className="mb-8 grid gap-5 lg:grid-cols-[1fr_18rem]">
            <div>
              <Tabs className="mb-3" label="Periodo" value={view} onChange={setView} options={[['semana', 'Por semana'], ['mes', 'Por mes']] as const} />
              <ChartFrame title={view === 'semana' ? 'Minutos activos por semana' : 'Minutos activos por mes'} table={{ headers: [view === 'semana' ? 'Semana del' : 'Mes', 'Minutos', 'Sesiones'], rows: rows.map((w) => [w.label, w.minutos, w.sesiones]) }}>
                <ResponsiveContainer>
                  <BarChart data={rows} margin={{ left: -20, right: 4, top: 4 }}>
                    <CartesianGrid vertical={false} stroke="#e9e1d6" strokeDasharray="2 4" />
                    <XAxis dataKey="label" {...axisProps} />
                    <YAxis {...axisProps} allowDecimals={false} />
                    <Tooltip {...tooltipStyle} formatter={(v) => `${v} min`} />
                    <Bar dataKey="minutos" name="Minutos" fill={INK} radius={[4, 4, 0, 0]} maxBarSize={28} animationDuration={450} />
                  </BarChart>
                </ResponsiveContainer>
              </ChartFrame>
            </div>
            <section className="card p-5 sm:p-6">
              <p className="eyebrow mb-3">Este mes por actividad</p>
              {byType.length ? (
                <ul className="flex flex-col gap-2 text-sm">
                  {byType.map(([type, min]) => (
                    <li key={type} className="flex items-center gap-3">
                      <span className="w-24 truncate text-ink-soft">{type}</span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-line"><span className="block h-full rounded-full" style={{ width: `${(min / byType[0][1]) * 100}%`, background: INK }} /></span>
                      <span className="w-14 text-right text-xs">{min} min</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ink-mute">Aún no hay actividad este mes.</p>
              )}
            </section>
          </div>
        </>
      )}
      <CollectionBrowser collection="workouts" newInitial={{ date: today }} />
    </SectionLayout>
  )
}

/* ───────── Alimentación ───────── */

function mealName(m: AnyRecord, data: DataState) {
  if (m.title) return String(m.title)
  const r = (data.recipes as AnyRecord[]).find((x) => x.id === m.recipeId)
  return r ? String(r.title) : String(m.meal)
}

export function MealsPage({ universe, section }: PageProps) {
  const data = useData()
  const today = todayISO()
  const [tab, setTab] = useState<'plan' | 'recetas' | 'historial'>('plan')
  const [week, setWeek] = useState(startOfWeek(today))
  const days = Array.from({ length: 7 }, (_, i) => addDays(week, i))
  const meals = data.meals as AnyRecord[]
  const cell = (d: string, slot: string) => meals.filter((m) => m.date === d && m.meal === slot)
  const ingredients = plannedIngredients(week, addDays(week, 6))
  const weekCount = meals.filter((m) => String(m.date) >= week && String(m.date) <= addDays(week, 6)).length

  const generate = async () => {
    if (!ingredients.length) return
    const ok = await confirmAction({
      title: 'Generar lista de mercado',
      message: `Se agregarán a tu lista los ingredientes de ${plural(weekCount, 'comida planeada', 'comidas planeadas')} de esta semana. Los que ya estén pendientes en la lista no se repiten.`,
      confirmLabel: 'Generar lista',
    })
    if (!ok) return
    const { added, skipped } = await generateShoppingList(week)
    toast(added ? `${plural(added, 'artículo agregado', 'artículos agregados')} a la lista de mercado${skipped ? ` (${skipped} ya estaban)` : ''}.` : 'Todo ya estaba en tu lista de mercado.', 'success', { label: 'Ver lista', run: () => { window.location.hash = '#/mi-vida/compras' } })
  }

  return (
    <SectionLayout
      universe={universe}
      section={section}
      actions={
        <>
          <Button variant="secondary" icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'recipes' })}>Receta</Button>
          <Button icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'meals', initial: { date: today, meal: 'Almuerzo' } })}>Planear comida</Button>
        </>
      }
    >
      <Tabs className="mb-6" label="Vista" value={tab} onChange={setTab} options={[['plan', 'Plan semanal'], ['recetas', `Recetario (${data.recipes.length})`], ['historial', 'Todas las comidas']] as const} />

      {tab === 'plan' && (
        <>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1">
              <IconButton label="Semana anterior" onClick={() => setWeek(addDays(week, -7))}>‹</IconButton>
              <h2 className="min-w-52 text-center font-serif text-[1.4rem]">Semana del {formatDayMonth(week)}</h2>
              <IconButton label="Semana siguiente" onClick={() => setWeek(addDays(week, 7))}>›</IconButton>
              {week !== startOfWeek(today) && <Button size="sm" variant="ghost" onClick={() => setWeek(startOfWeek(today))}>Esta semana</Button>}
            </div>
            <Button variant="soft" icon={<ShoppingBasket size={16} />} disabled={!ingredients.length} onClick={() => void generate()} title={ingredients.length ? undefined : 'Planea comidas con receta o ingredientes para generar la lista.'}>
              Generar lista de mercado
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[44rem] table-fixed border-separate border-spacing-1 text-sm max-md:hidden">
              <thead>
                <tr>
                  <th className="w-24" />
                  {MEAL_SLOTS.map((s) => <th key={s} className="eyebrow pb-1 text-left font-normal">{s}</th>)}
                </tr>
              </thead>
              <tbody>
                {days.map((d) => (
                  <tr key={d}>
                    <th scope="row" className={cn('pr-2 text-left align-top font-normal', d === today && 'text-valo-ink')}>
                      <span className="block capitalize">{formatWeekday(d, 'short')}</span>
                      <span className="text-xs text-ink-mute">{formatDayMonth(d)}</span>
                    </th>
                    {MEAL_SLOTS.map((slot) => <MealCell key={slot} date={d} slot={slot} items={cell(d, slot)} data={data} />)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-col gap-3 md:hidden">
            {days.map((d) => (
              <section key={d} className="card p-4">
                <h3 className={cn('mb-2 font-serif text-lg capitalize', d === today && 'text-valo-ink')}>{formatWeekday(d)} {formatDayMonth(d)}</h3>
                <div className="grid grid-cols-2 gap-2">
                  {MEAL_SLOTS.map((slot) => (
                    <div key={slot}>
                      <p className="eyebrow mb-1">{slot}</p>
                      <MealCell date={d} slot={slot} items={cell(d, slot)} data={data} asDiv />
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
          {meals.length === 0 && (
            <p className="mt-4 text-sm text-ink-mute">Toca «＋» en cualquier casilla para planear esa comida. Si eliges una receta, sus ingredientes irán a la lista de mercado.</p>
          )}
        </>
      )}
      {tab === 'recetas' && <CollectionBrowser collection="recipes" />}
      {tab === 'historial' && (
        <CollectionBrowser
          collection="meals"
          newInitial={{ date: today }}
          renderItem={(m) => (
            <li key={m.id} className="py-3">
              <button type="button" className="w-full text-left" onClick={() => openEditor({ collection: 'meals', id: m.id })}>
                <span className="block">{mealName(m, data)}</span>
                <span className="text-xs text-ink-mute">{String(m.meal)} · {formatShortDate(String(m.date))}</span>
              </button>
            </li>
          )}
        />
      )}
    </SectionLayout>
  )
}

function MealCell({ date, slot, items, data, asDiv }: { date: string; slot: string; items: AnyRecord[]; data: DataState; asDiv?: boolean }) {
  const content = (
    <div className="flex min-h-14 flex-col gap-1 rounded-xl border border-line bg-paper/60 p-1.5">
      {items.map((m) => (
        <button key={m.id} type="button" className="rounded-lg bg-valo/70 px-2 py-1 text-left text-xs leading-snug hover:bg-valo" onClick={() => openEditor({ collection: 'meals', id: m.id })}>
          {mealName(m, data)}
        </button>
      ))}
      <button
        type="button"
        aria-label={`Planear ${slot.toLowerCase()} del ${formatShortDate(date)}`}
        className="mt-auto self-start rounded-full px-1.5 text-ink-mute hover:bg-ink/5 hover:text-ink"
        onClick={() => openEditor({ collection: 'meals', initial: { date, meal: slot } })}
      >
        <Plus size={14} />
      </button>
    </div>
  )
  return asDiv ? content : <td className="align-top">{content}</td>
}

/* ───────── Autocuidado y gratitud ───────── */

function lastMonths(n: number, today: string) {
  const current = monthKey(today)
  return Array.from({ length: n }, (_, i) => shiftMonth(current, i - (n - 1)))
}

function streak(dates: Set<string>, today: string) {
  let d = dates.has(today) ? today : addDays(today, -1)
  let n = 0
  while (dates.has(d)) {
    n++
    d = addDays(d, -1)
  }
  return n
}

function MonthlyBars({ title, rows }: { title: string; rows: { label: string; veces: number }[] }) {
  return (
    <ChartFrame title={title} table={{ headers: ['Mes', 'Registros'], rows: rows.map((r) => [r.label, r.veces]) }}>
      <ResponsiveContainer>
        <BarChart data={rows} margin={{ left: -20, right: 4, top: 4 }}>
          <CartesianGrid vertical={false} stroke="#e9e1d6" strokeDasharray="2 4" />
          <XAxis dataKey="label" {...axisProps} />
          <YAxis {...axisProps} allowDecimals={false} />
          <Tooltip {...tooltipStyle} />
          <Bar dataKey="veces" name="Registros" fill={INK} radius={[4, 4, 0, 0]} maxBarSize={28} animationDuration={450} />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  )
}

export function SelfcarePage({ universe, section }: PageProps) {
  const data = useData()
  const today = todayISO()
  const records = data.selfcare as AnyRecord[]
  const month = monthKey(today)
  const inMonth = records.filter((r) => String(r.date ?? r.createdAt).startsWith(month))
  const byKind = useMemo(() => {
    const map = new Map<string, number>()
    for (const r of inMonth) map.set(String(r.kind || 'Sin tipo'), (map.get(String(r.kind || 'Sin tipo')) ?? 0) + 1)
    return [...map.entries()].sort((a, b) => b[1] - a[1])
  }, [inMonth])
  const rows = lastMonths(6, today).map((m) => ({ label: monthLabel(m).slice(0, 3), veces: records.filter((r) => String(r.date ?? '').startsWith(m)).length }))
  const days = new Set(records.map((r) => String(r.date ?? '')))
  return (
    <SectionLayout
      universe={universe}
      section={section}
      actions={<Button icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'selfcare', initial: { date: today } })}>Momento de autocuidado</Button>}
    >
      {records.length > 0 && (
        <div className="mb-8 grid gap-5 lg:grid-cols-[18rem_1fr]">
          <section className="card flex flex-col gap-5 p-6">
            <Stat label="Este mes" value={plural(inMonth.length, 'momento', 'momentos')} />
            <Stat label="Días seguidos cuidándote" value={streak(days, today)} />
            {byKind.length > 0 && (
              <div>
                <p className="eyebrow mb-2">Este mes por tipo</p>
                <ul className="flex flex-wrap gap-1.5 text-xs">
                  {byKind.map(([k, n]) => <li key={k} className="rounded-full bg-valo px-2.5 py-1">{k} · {n}</li>)}
                </ul>
              </div>
            )}
          </section>
          <MonthlyBars title="Momentos de autocuidado por mes" rows={rows} />
        </div>
      )}
      <CollectionBrowser collection="selfcare" newInitial={{ date: today }} />
    </SectionLayout>
  )
}

export function GratitudePage({ universe, section }: PageProps) {
  const data = useData()
  const today = todayISO()
  const records = data.gratitude as AnyRecord[]
  const month = monthKey(today)
  const inMonth = records.filter((r) => String(r.date ?? '').startsWith(month))
  const things = (r: AnyRecord) => 1 + ((r.items as string[] | undefined)?.length ?? 0)
  const rows = lastMonths(6, today).map((m) => ({ label: monthLabel(m).slice(0, 3), veces: records.filter((r) => String(r.date ?? '').startsWith(m)).length }))
  const days = new Set(records.map((r) => String(r.date ?? '')))
  return (
    <SectionLayout
      universe={universe}
      section={section}
      actions={
        <>
          <Button variant="secondary" icon={<CalendarCheck size={16} />} onClick={() => openEditor({ collection: 'gratitude', initial: { date: today, kind: 'Momento positivo' } })}>Momento positivo</Button>
          <Button icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'gratitude', initial: { date: today, kind: 'Gratitud' } })}>Agradecer</Button>
        </>
      }
    >
      {records.length > 0 && (
        <div className="mb-8 grid gap-5 lg:grid-cols-[18rem_1fr]">
          <section className="card flex flex-col gap-5 p-6">
            <Stat label="Motivos de gratitud este mes" value={inMonth.filter((r) => r.kind !== 'Momento positivo').reduce((s, r) => s + things(r), 0)} />
            <Stat label="Momentos positivos este mes" value={inMonth.filter((r) => r.kind === 'Momento positivo').length} />
            <Stat label="Días seguidos escribiendo" value={streak(days, today)} />
          </section>
          <MonthlyBars title="Registros por mes" rows={rows} />
        </div>
      )}
      <CollectionBrowser collection="gratitude" newInitial={{ date: today }} />
    </SectionLayout>
  )
}
