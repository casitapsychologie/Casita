import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, HeartPulse, NotebookPen, Pencil, Plus, ShieldCheck, StickyNote } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Section, Universe } from '@/config/universes'
import { CYCLE_GROUPS } from '@/config/collections'
import { ChartFrame, axisProps, tooltipStyle } from '@/components/charts/ChartFrame'
import { SectionLayout } from '@/components/layout/SectionLayout'
import { openEditor } from '@/components/records/editor'
import { Button, IconButton } from '@/components/ui/Button'
import { EmptyState, SectionTitle, Stat } from '@/components/ui/Primitives'
import { Tabs } from '@/components/ui/Tabs'
import { useData } from '@/data/store'
import type { CycleDay, DataState } from '@/data/types'
import { cn } from '@/lib/cn'
import { formatDayMonth, formatLongDate, formatMonthYear, formatShortDate, monthGrid, parseISODate, todayISO } from '@/lib/dates'
import { plural } from '@/lib/format'
import { toast } from '@/lib/toast'
import {
  addDaysISO, calendarMarks, completedCycles, cycleStats, dayDiff, dayInfo, estimatedOvulationDay, periodLength, phaseForDay, sortPeriods, type CycleNow, type Phase,
} from './cycleMath'
import { dayLog, setCyclePrefs, useCycleNow, useCyclePrefs, type CyclePrefs } from './cycleData'
import { openCycleDay, openPeriodForm, writeCycleJournal, writeCycleNote } from './CycleDialogs'
import { PeriodQuickButtons, PhaseChip, PhaseWheel, dayLogSummary, nextPeriodText } from './CycleWidgets'
import { ESTIMATE_NOTE, PHASES, PHASE_ORDER } from './phases'

type View = 'resumen' | 'calendario' | 'historial' | 'fases'
const VIEWS = [['resumen', 'Resumen'], ['calendario', 'Calendario'], ['historial', 'Historial'], ['fases', 'Las fases']] as const

/** Series validadas (contraste y daltonismo) sobre el papel de Casita. */
const SERIES = { energia: '#257DE0', sueno: '#F47230', animo: '#00B894' }

export function CyclePage({ universe, section }: { universe: Universe; section: Section }) {
  const [params, setParams] = useSearchParams()
  const view = (VIEWS.some(([k]) => k === params.get('vista')) ? params.get('vista') : 'resumen') as View
  const setView = (v: View) => setParams(v === 'resumen' ? {} : { vista: v }, { replace: true })
  const data = useData()
  const today = todayISO()

  return (
    <SectionLayout
      universe={universe}
      section={section}
      actions={
        <div className="flex flex-wrap gap-2">
          <PeriodQuickButtons />
          <Button icon={<HeartPulse size={16} />} onClick={() => openCycleDay(today)}>{dayLog(data.cycleDays, today) ? 'Editar mi registro de hoy' : 'Registrar cómo me siento'}</Button>
        </div>
      }
    >
      <Tabs value={view} onChange={setView} options={VIEWS} label="Vistas de Mi ciclo" className="mb-6" />
      {view === 'resumen' && <Overview />}
      {view === 'calendario' && <CycleCalendar />}
      {view === 'historial' && <History />}
      {view === 'fases' && <PhasesGuide />}
      <p className="mt-10 flex items-start gap-2 text-xs leading-relaxed text-ink-mute">
        <ShieldCheck size={14} className="mt-0.5 shrink-0" />
        <span>
          {ESTIMATE_NOTE} Tus registros de Mi ciclo se guardan solo en este dispositivo: no se envían a ningún servidor ni se sincronizan con ninguna cuenta. Viajan únicamente en las copias de seguridad que tú exportas.
        </span>
      </p>
    </SectionLayout>
  )
}

/* ───────── Resumen ───────── */

function Overview() {
  const data = useData()
  const now = useCycleNow()
  const prefs = useCyclePrefs()
  const today = todayISO()

  if (!now) {
    return (
      <>
        <div className="card mb-6">
          <EmptyState
            title="Empecemos a conocer tu ciclo"
            text="Registra el primer día de tu última menstruación. Con cada ciclo, Casita aprende tus promedios y sus estimaciones se ajustan a ti."
            variant="bloom"
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <PeriodQuickButtons />
                <Button variant="secondary" icon={<Plus size={15} />} onClick={() => openPeriodForm()}>Registrar una fecha anterior</Button>
              </div>
            }
          />
        </div>
        <PhaseStrip />
      </>
    )
  }

  const s = now.stats
  const phase = PHASES[now.phase]
  const log = dayLog(data.cycleDays, today)

  return (
    <div className="flex flex-col gap-6">
      <section className="card grid items-center gap-6 p-6 sm:grid-cols-[auto_1fr] sm:p-8" style={{ background: `linear-gradient(135deg, ${phase.bg} 0%, #fffdf9 70%)` }}>
        <div className="mx-auto"><PhaseWheel now={now} /></div>
        <div>
          <p className="eyebrow">Hoy · {formatLongDate(today)}</p>
          <h2 className="mt-1 font-serif text-[2.4rem] leading-tight" style={{ color: phase.ink }}>Fase {phase.name.toLowerCase()}</h2>
          <p className="text-sm text-ink-soft">Día {now.cycleDay} de tu ciclo · fase estimada{now.ovulationSource !== 'estimada' ? ` (ovulación según tu ${now.ovulationSource === 'lh' ? 'prueba de ovulación' : 'temperatura basal'})` : ''}</p>
          <p className="mt-3 max-w-prose text-[0.95rem] leading-relaxed">{phase.what}</p>
          {now.periodOpen && now.phase === 'menstrual' && (
            <p className="mt-3 text-sm text-ink-soft">Tu menstruación está en curso. Cuando termine, toca «Mi menstruación terminó hoy».</p>
          )}
          {prefs.predictions && (
            <div className="mt-4 rounded-xl border border-line bg-paper/80 p-4">
              <p className="eyebrow">Próxima menstruación · estimación</p>
              <p className="mt-1 text-[0.95rem]">{nextPeriodText(now)}</p>
              {s.usingReference && <p className="mt-1 text-xs text-ink-mute">Aún no hay ciclos completos registrados: se usa una duración de referencia general de 28 días.</p>}
            </div>
          )}
        </div>
      </section>

      <section className="card grid grid-cols-2 gap-6 p-6 md:grid-cols-4">
        <Stat label="Duración media del ciclo" value={s.avgCycle ? `${s.avgCycle} días` : '—'} hint={s.usedCycles ? `con ${plural(s.usedCycles, 'ciclo', 'ciclos')}` : 'aún sin ciclos completos'} />
        <Stat label="Duración media de la menstruación" value={s.avgPeriod ? `${s.avgPeriod} días` : '—'} hint={s.avgPeriod ? undefined : 'registra el último día'} />
        <Stat label="Variación entre ciclos" value={s.variation !== null ? `${s.variation} días` : '—'} hint={s.minCycle ? `de ${s.minCycle} a ${s.maxCycle} días` : undefined} />
        <Stat label="Ciclos registrados" value={s.cycleCount} hint={s.excludedCycles ? `${s.excludedCycles} fuera del promedio` : undefined} />
      </section>
      {s.excludedCycles > 0 && (
        <p className="-mt-3 text-xs text-ink-mute">Los ciclos de menos de 10 o más de 60 días no entran en el promedio: suelen indicar una menstruación sin registrar o una fecha equivocada. Revísalos en el Historial.</p>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5 sm:p-6">
          <div className="mb-2 flex items-center justify-between gap-3">
            <h2 className="font-serif text-[1.45rem]">Hoy me siento</h2>
            <Button size="sm" variant="ghost" icon={<HeartPulse size={14} />} onClick={() => openCycleDay(today)}>{log ? 'Editar' : 'Registrar'}</Button>
          </div>
          {log ? <p className="text-sm">{dayLogSummary(log).join(' · ') || 'Registro guardado.'}</p> : <p className="text-sm text-ink-mute">Aún no registras cómo te sientes hoy.</p>}
          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" icon={<NotebookPen size={14} />} onClick={() => writeCycleJournal(today)}>Escribir en mi diario</Button>
            <Button size="sm" variant="secondary" icon={<StickyNote size={14} />} onClick={() => writeCycleNote(today)}>Guardar una observación</Button>
          </div>
        </section>
        <RecentCycles />
      </div>

      <TrendCharts />
      <PrefsCard prefs={prefs} />
    </div>
  )
}

function RecentCycles() {
  const data = useData()
  const cycles = completedCycles(data.periods).slice(-6)
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="mb-2 font-serif text-[1.45rem]">Últimos ciclos</h2>
      {cycles.length ? (
        <ul className="flex flex-col gap-2">
          {cycles.reverse().map((c) => (
            <li key={c.start} className="flex items-center gap-3 text-sm">
              <span className="w-20 shrink-0 text-ink-soft">{formatDayMonth(c.start)}</span>
              <span className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-ink/[0.06]">
                <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${Math.min(100, (c.length / 45) * 100)}%`, background: c.excluded ? '#c9bfb3' : PHASES.lutea.ink, opacity: 0.75 }} />
              </span>
              <span className="w-16 shrink-0 text-right">{c.length} días</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-mute">Verás tus ciclos aquí cuando registres al menos dos menstruaciones.</p>
      )}
    </section>
  )
}

/** Energía, sueño y ánimo de los últimos 60 días. */
function TrendCharts() {
  const data = useData()
  const today = todayISO()
  const from = addDaysISO(today, -59)
  const logs = data.cycleDays.filter((d) => d.date >= from && d.date <= today).sort((a, b) => a.date.localeCompare(b.date))
  const rows = logs.filter((l) => l.energy || l.sleep || l.mood).map((l) => {
    const info = dayInfo(l.date, data.periods, data.cycleDays)
    return { label: formatDayMonth(l.date), energia: l.energy ?? null, sueno: l.sleep ?? null, animo: l.mood ?? null, fase: info ? PHASES[info.phase].name : '—' }
  })
  const symptoms = symptomFrequency(logs)
  if (rows.length < 2 && !symptoms.length) {
    return <p className="text-sm text-ink-mute">Cuando registres varios días, aquí verás la evolución de tu energía, tu sueño, tu ánimo y tus síntomas.</p>
  }
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {rows.length >= 2 && (
        <ChartFrame
          title="Energía, sueño y ánimo (60 días)"
          legend={[{ label: 'Energía', color: SERIES.energia }, { label: 'Sueño', color: SERIES.sueno }, { label: 'Ánimo', color: SERIES.animo }]}
          table={{ headers: ['Día', 'Fase', 'Energía', 'Sueño', 'Ánimo'], rows: rows.map((r) => [r.label, r.fase, r.energia ?? '—', r.sueno ?? '—', r.animo ?? '—']) }}
        >
          <ResponsiveContainer>
            <LineChart data={rows} margin={{ left: -20, right: 8, top: 8 }}>
              <CartesianGrid vertical={false} stroke="#e9e1d6" strokeDasharray="2 4" />
              <XAxis dataKey="label" {...axisProps} minTickGap={24} />
              <YAxis {...axisProps} domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} />
              <Tooltip {...tooltipStyle} formatter={(v, n) => [`${v}/5`, n]} labelFormatter={(l, p) => `${l} · fase ${String(p?.[0]?.payload?.fase ?? '').toLowerCase()}`} />
              <Line type="monotone" dataKey="energia" name="Energía" stroke={SERIES.energia} strokeWidth={2} dot={{ r: 3 }} connectNulls animationDuration={450} />
              <Line type="monotone" dataKey="sueno" name="Sueño" stroke={SERIES.sueno} strokeWidth={2} dot={{ r: 3 }} connectNulls animationDuration={450} />
              <Line type="monotone" dataKey="animo" name="Ánimo" stroke={SERIES.animo} strokeWidth={2} dot={{ r: 3 }} connectNulls animationDuration={450} />
            </LineChart>
          </ResponsiveContainer>
        </ChartFrame>
      )}
      {symptoms.length > 0 && <SymptomChart title="Síntomas más frecuentes (60 días)" rows={symptoms} />}
    </div>
  )
}

const SYMPTOM_FIELDS = [...CYCLE_GROUPS.flatMap((g) => g.fields.filter((f) => f.scale === 'symptom')), { key: 'cramps', label: 'Cólicos', scale: 'symptom' as const }]

/** % de días registrados en que apareció cada síntoma (al menos leve). */
function symptomFrequency(logs: CycleDay[]) {
  const withAny = logs.filter((l) => SYMPTOM_FIELDS.some((f) => typeof l[f.key as keyof CycleDay] === 'number'))
  if (!withAny.length) return []
  return SYMPTOM_FIELDS.map((f) => {
    const n = withAny.filter((l) => ((l[f.key as keyof CycleDay] as number | undefined) ?? 0) >= 1).length
    return { label: f.label, dias: n, pct: Math.round((n / withAny.length) * 100) }
  })
    .filter((r) => r.dias > 0)
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 8)
}

function SymptomChart({ title, rows }: { title: string; rows: { label: string; dias: number; pct: number }[] }) {
  return (
    <ChartFrame title={title} table={{ headers: ['Síntoma', 'Días', '% de días registrados'], rows: rows.map((r) => [r.label, r.dias, `${r.pct} %`]) }}>
      <ResponsiveContainer>
        <BarChart data={rows} layout="vertical" margin={{ left: 8, right: 16, top: 4 }}>
          <CartesianGrid horizontal={false} stroke="#e9e1d6" strokeDasharray="2 4" />
          <XAxis type="number" domain={[0, 100]} {...axisProps} unit=" %" />
          <YAxis type="category" dataKey="label" {...axisProps} width={128} />
          <Tooltip {...tooltipStyle} formatter={(v, _n, p) => [`${v} % (${(p.payload as { dias: number }).dias} días)`, 'Frecuencia']} />
          <Bar dataKey="pct" name="Frecuencia" fill={PHASES.menstrual.ink} radius={[0, 4, 4, 0]} maxBarSize={16} animationDuration={450} />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  )
}

function PrefsCard({ prefs }: { prefs: CyclePrefs }) {
  const items: [keyof CyclePrefs, string][] = [
    ['inDay', 'Mostrar mi fase en «Mi día»'],
    ['inCalendar', 'Mostrar mis menstruaciones en el Calendario'],
    ['predictions', 'Mostrar estimaciones (próxima menstruación y ovulación)'],
    ['inWeekly', 'Incluir un resumen en «Mi reinicio semanal»'],
  ]
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="mb-1 font-serif text-[1.45rem]">Preferencias</h2>
      <p className="mb-3 text-sm text-ink-soft">Decide dónde más aparece tu ciclo dentro de Casita. Se guardan en este dispositivo.</p>
      <div className="flex flex-col gap-2">
        {items.map(([k, label]) => (
          <label key={k} className="flex items-center gap-3 text-sm">
            <input type="checkbox" className="h-4 w-4 accent-[var(--u-ink)]" checked={prefs[k]} onChange={(e) => setCyclePrefs({ [k]: e.target.checked })} />
            {label}
          </label>
        ))}
      </div>
    </section>
  )
}

/* ───────── Calendario ───────── */

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

/** Fase de cualquier día: real/estimada hasta el ciclo actual, proyectada después. */
function phaseOf(date: string, data: DataState, now: CycleNow | null, predictions: boolean): { phase: Phase; projected: boolean } | null {
  if (!now) return null
  const info = dayInfo(date, data.periods, data.cycleDays, now.stats)
  if (!info) return null
  const endCurrent = addDaysISO(now.cycleStart, Math.max(now.stats.cycleForEstimates, now.cycleDay) - 1)
  if (date <= endCurrent || info.cycleLengthKnown) return { phase: info.phase, projected: date > todayISO() }
  if (!predictions) return null
  const L = now.stats.cycleForEstimates
  const offset = dayDiff(now.cycleStart, date)
  const cycleDay = (((offset % L) + L) % L) + 1
  return { phase: phaseForDay(cycleDay, now.stats.periodForEstimates, estimatedOvulationDay(L, now.stats.periodForEstimates)), projected: true }
}

function CycleCalendar() {
  const data = useData()
  const now = useCycleNow()
  const prefs = useCyclePrefs()
  const today = todayISO()
  const [cursor, setCursor] = useState(() => ({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) - 1 }))
  const weeks = useMemo(() => monthGrid(cursor.y, cursor.m), [cursor])
  const from = weeks[0][0]
  const to = weeks[weeks.length - 1][6]
  const marks = useMemo(() => calendarMarks(data.periods, data.cycleDays, from, to, today), [data.periods, data.cycleDays, from, to, today])
  const shift = (n: number) => setCursor(({ y, m }) => { const d = new Date(y, m + n, 1); return { y: d.getFullYear(), m: d.getMonth() } })

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_18rem]">
      <section className="card overflow-hidden">
        <header className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-6">
          <h2 className="font-serif text-[1.4rem] first-letter:uppercase sm:text-[1.7rem]">{formatMonthYear(cursor.y, cursor.m)}</h2>
          <div className="flex items-center gap-1">
            <Button size="sm" variant="ghost" onClick={() => setCursor({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) - 1 })}>Hoy</Button>
            <IconButton label="Mes anterior" onClick={() => shift(-1)}><ChevronLeft size={18} /></IconButton>
            <IconButton label="Mes siguiente" onClick={() => shift(1)}><ChevronRight size={18} /></IconButton>
          </div>
        </header>
        <div className="grid grid-cols-7 border-b border-line text-center">
          {WEEKDAYS.map((d) => <div key={d} className="py-2 text-[0.68rem] uppercase tracking-[0.14em] text-ink-mute">{d}</div>)}
        </div>
        <div role="grid" aria-label={`Ciclo de ${formatMonthYear(cursor.y, cursor.m)}`} className="grid grid-cols-7 gap-px bg-line">
          {weeks.flat().map((d) => {
            const inMonth = parseISODate(d).getMonth() === cursor.m
            const ph = phaseOf(d, data, now, prefs.predictions)
            const mark = marks.get(d)
            const showMark = mark === 'period' || prefs.predictions
            const logged = Boolean(dayLog(data.cycleDays, d))
            const label = [
              formatLongDate(d),
              ph ? `fase ${PHASES[ph.phase].name.toLowerCase()} ${ph.projected ? 'proyectada' : 'estimada'}` : '',
              mark === 'period' ? 'menstruación registrada' : mark === 'predicted' && showMark ? 'menstruación estimada' : mark === 'ovulation' && showMark ? 'ovulación estimada' : '',
              logged ? 'con registro' : '',
            ].filter(Boolean).join(', ')
            return (
              <button
                key={d}
                type="button"
                role="gridcell"
                aria-label={label}
                data-mark={showMark ? mark : undefined}
                data-date={d}
                onClick={() => (d > today ? toast('Es una fecha futura: podrás registrarla cuando llegue.') : openCycleDay(d))}
                className={cn('relative flex min-h-16 flex-col items-center gap-1 p-1.5 text-sm transition hover:brightness-[0.97] sm:min-h-20', !inMonth && 'opacity-45')}
                style={{ background: ph ? (ph.projected ? `${PHASES[ph.phase].bg}99` : PHASES[ph.phase].bg) : '#fffdf9' }}
              >
                <span className={cn('flex h-7 w-7 items-center justify-center rounded-full', d === today && 'bg-ink text-paper',
                  showMark && mark === 'period' && d !== today && 'text-paper',
                  showMark && mark === 'predicted' && 'border border-dashed',
                )} style={showMark && mark === 'period' && d !== today ? { background: PHASES.menstrual.ink } : showMark && mark === 'predicted' ? { borderColor: PHASES.menstrual.ink } : undefined}>
                  {parseISODate(d).getDate()}
                </span>
                <span className="flex h-2 items-center gap-1" aria-hidden>
                  {showMark && mark === 'ovulation' && <span className="h-2 w-2 rounded-full border-2" style={{ borderColor: PHASES.ovulatoria.ink }} />}
                  {logged && <span className="h-1.5 w-1.5 rounded-full bg-ink/60" />}
                </span>
              </button>
            )
          })}
        </div>
      </section>
      <aside className="card h-fit p-5 text-sm">
        <h3 className="mb-3 font-serif text-xl">Cómo leer el calendario</h3>
        <ul className="flex flex-col gap-2">
          {PHASE_ORDER.map((k) => (
            <li key={k} className="flex items-center gap-2"><span className="h-4 w-6 rounded" style={{ background: PHASES[k].bg, boxShadow: `inset 0 0 0 1px ${PHASES[k].ink}33` }} />Fase {PHASES[k].name.toLowerCase()}</li>
          ))}
          <li className="mt-2 flex items-center gap-2"><span className="flex h-6 w-6 items-center justify-center rounded-full text-[0.65rem] text-paper" style={{ background: PHASES.menstrual.ink }}>8</span>Menstruación registrada</li>
          {prefs.predictions && <>
            <li className="flex items-center gap-2"><span className="flex h-6 w-6 items-center justify-center rounded-full border border-dashed text-[0.65rem]" style={{ borderColor: PHASES.menstrual.ink }}>8</span>Menstruación estimada</li>
            <li className="flex items-center gap-2"><span className="ml-2 mr-2 h-2 w-2 rounded-full border-2" style={{ borderColor: PHASES.ovulatoria.ink }} />Ovulación estimada</li>
          </>}
          <li className="flex items-center gap-2"><span className="ml-2.5 mr-2.5 h-1.5 w-1.5 rounded-full bg-ink/60" />Día con registro</li>
        </ul>
        <p className="mt-4 text-xs leading-relaxed text-ink-mute">Los colores de los días futuros son una proyección (más tenues): se recalculan con cada menstruación que registres. Toca un día para registrar cómo te sentiste.</p>
      </aside>
    </div>
  )
}

/* ───────── Historial y estadísticas ───────── */

function History() {
  const data = useData()
  const today = todayISO()
  const [range, setRange] = useState<'3' | '6' | '12'>('6')
  const all = completedCycles(data.periods)
  const cycles = all.slice(-Number(range))
  const periods = sortPeriods(data.periods)
  const stats = cycleStats(data.periods, Number(range))
  const from = cycles[0]?.start ?? periods[periods.length - 1]?.start ?? today
  const logs = data.cycleDays.filter((d) => d.date >= from && d.date <= today)
  const symptoms = symptomFrequency(logs)
  const patterns = phasePatterns(logs, data)
  const reflections = data.journal.filter((j) => (j.tags as string[] | undefined)?.includes('ciclo')).sort((a, b) => String(b.date).localeCompare(String(a.date)))
  const observations = data.notes.filter((n) => n.tags?.includes('ciclo'))

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={range} onChange={setRange} options={[['3', 'Últimos 3 ciclos'], ['6', 'Últimos 6'], ['12', 'Últimos 12']]} label="Cantidad de ciclos" />
        <Button variant="secondary" icon={<Plus size={15} />} onClick={() => openPeriodForm()}>Agregar menstruación</Button>
      </div>

      {cycles.length > 0 ? (
        <>
          <section className="card grid grid-cols-2 gap-6 p-6 md:grid-cols-4">
            <Stat label="Ciclo medio" value={stats.avgCycle ? `${stats.avgCycle} días` : '—'} hint={`${plural(stats.usedCycles, 'ciclo', 'ciclos')} en el promedio`} />
            <Stat label="Más corto" value={stats.minCycle ? `${stats.minCycle} días` : '—'} />
            <Stat label="Más largo" value={stats.maxCycle ? `${stats.maxCycle} días` : '—'} />
            <Stat label="Variación" value={stats.variation !== null ? `${stats.variation} días` : '—'} />
          </section>
          <ChartFrame title="Duración de cada ciclo" table={{ headers: ['Inicio', 'Duración del ciclo', 'Menstruación'], rows: cycles.map((c) => [formatShortDate(c.start), `${c.length} días`, c.periodLength ? `${c.periodLength} días` : '—']) }}>
            <ResponsiveContainer>
              <BarChart data={cycles.map((c) => ({ label: formatDayMonth(c.start), dias: c.length, menstruacion: c.periodLength ?? 0 }))} margin={{ left: -20, right: 8, top: 8 }}>
                <CartesianGrid vertical={false} stroke="#e9e1d6" strokeDasharray="2 4" />
                <XAxis dataKey="label" {...axisProps} />
                <YAxis {...axisProps} allowDecimals={false} />
                <Tooltip {...tooltipStyle} formatter={(v) => [`${v} días`, 'Duración']} />
                {stats.avgCycle && <ReferenceLine y={stats.avgCycle} stroke="#8f867d" strokeDasharray="4 4" label={{ value: `Media ${stats.avgCycle}`, position: 'insideTopRight', fill: '#8f867d', fontSize: 11 }} />}
                <Bar dataKey="dias" name="Duración" fill={PHASES.lutea.ink} radius={[4, 4, 0, 0]} maxBarSize={32} animationDuration={450} />
              </BarChart>
            </ResponsiveContainer>
          </ChartFrame>
        </>
      ) : (
        <div className="card"><EmptyState compact title="Aún no hay ciclos completos" text="Un ciclo va de un primer día de menstruación al siguiente. Registra al menos dos menstruaciones para ver estadísticas." /></div>
      )}

      <section className="card p-5 sm:p-6">
        <SectionTitle title="Menstruaciones registradas" />
        {periods.length ? (
          <ul className="divide-y divide-line">
            {[...periods].reverse().map((p) => {
              const next = periods[periods.indexOf(p) + 1]
              const len = periodLength(p)
              const cyc = next ? dayDiff(p.start, next.start) : undefined
              return (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <span>
                    <span className="font-medium">{formatLongDate(p.start)}</span>
                    <span className="text-ink-soft"> · {len ? `${plural(len, 'día', 'días')} de sangrado` : 'sin último día'}{cyc ? ` · ciclo de ${cyc} días` : next ? '' : ' · ciclo en curso'}</span>
                    {cyc !== undefined && (cyc < 10 || cyc > 60) && <span className="ml-2 text-xs text-danger">Revisa: duración poco habitual</span>}
                  </span>
                  <Button size="sm" variant="ghost" icon={<Pencil size={13} />} onClick={() => openPeriodForm(p.id)} aria-label={`Corregir la menstruación del ${formatLongDate(p.start)}`}>Corregir</Button>
                </li>
              )
            })}
          </ul>
        ) : <p className="text-sm text-ink-mute">Todavía no hay menstruaciones registradas.</p>}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {symptoms.length > 0 ? <SymptomChart title="Síntomas recurrentes" rows={symptoms} /> : <div className="card p-6 text-sm text-ink-mute">Registra síntomas en tu registro diario para ver cuáles se repiten.</div>}
        <EmotionsByCycle logs={logs} data={data} />
      </div>

      <section className="card p-5 sm:p-6">
        <SectionTitle title="Patrones por fase" />
        <p className="mb-3 text-sm text-ink-soft">Promedios de tus registros según la fase estimada de cada día. Muestran coincidencias, no causas: muchas cosas además del ciclo influyen en cómo te sientes.</p>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <thead>
              <tr className="text-xs text-ink-mute">
                <th className="py-2 font-medium">Fase</th><th className="font-medium">Días registrados</th><th className="font-medium">Energía</th><th className="font-medium">Sueño</th><th className="font-medium">Ánimo</th><th className="font-medium">Lo más frecuente</th>
              </tr>
            </thead>
            <tbody>
              {patterns.map((r) => (
                <tr key={r.phase} className="border-t border-line">
                  <td className="py-2.5"><PhaseChip phase={r.phase}>{PHASES[r.phase].name}</PhaseChip></td>
                  <td>{r.n}{r.n > 0 && r.n < 3 && <span className="ml-1 text-xs text-ink-mute">(pocos datos)</span>}</td>
                  <td>{r.energy}</td><td>{r.sleep}</td><td>{r.mood}</td>
                  <td className="text-ink-soft">{r.top || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-5 sm:p-6">
          <SectionTitle title="Reflexiones en mi diario" action={<Button size="sm" variant="ghost" icon={<Plus size={14} />} onClick={() => writeCycleJournal(today)}>Escribir</Button>} />
          {reflections.length ? (
            <ul className="flex flex-col gap-1.5 text-sm">
              {reflections.slice(0, 8).map((j) => {
                const info = j.date ? dayInfo(String(j.date), data.periods, data.cycleDays) : null
                return (
                  <li key={j.id}>
                    <button type="button" className="text-left hover:underline" onClick={() => openEditor({ collection: 'journal', id: j.id })}>{String(j.title)}</button>
                    <span className="text-xs text-ink-mute"> · {formatShortDate(String(j.date))}{info ? ` · fase ${PHASES[info.phase].name.toLowerCase()}` : ''}</span>
                  </li>
                )
              })}
            </ul>
          ) : <p className="text-sm text-ink-mute">Las entradas de tu diario con la etiqueta «ciclo» aparecen aquí.</p>}
        </section>
        <section className="card p-5 sm:p-6">
          <SectionTitle title="Observaciones en mis notas" action={<Button size="sm" variant="ghost" icon={<Plus size={14} />} onClick={() => writeCycleNote(today)}>Anotar</Button>} />
          {observations.length ? (
            <ul className="flex flex-col gap-1.5 text-sm">
              {observations.slice(0, 8).map((n) => (
                <li key={n.id}><button type="button" className="text-left hover:underline" onClick={() => openEditor({ collection: 'notes', id: n.id })}>{n.title}</button></li>
              ))}
            </ul>
          ) : <p className="text-sm text-ink-mute">Las notas con la etiqueta «ciclo» aparecen aquí.</p>}
        </section>
      </div>

      <DailyLogList />
    </div>
  )
}

const fmt1 = (xs: (number | undefined)[]) => {
  const v = xs.filter((x): x is number => typeof x === 'number')
  return v.length ? (v.reduce((s, x) => s + x, 0) / v.length).toFixed(1).replace('.', ',') : '—'
}

function phasePatterns(logs: CycleDay[], data: DataState) {
  const stats = cycleStats(data.periods)
  const byPhase = new Map<Phase, CycleDay[]>(PHASE_ORDER.map((k) => [k, []]))
  for (const l of logs) {
    const info = dayInfo(l.date, data.periods, data.cycleDays, stats)
    if (info) byPhase.get(info.phase)!.push(l)
  }
  return PHASE_ORDER.map((phase) => {
    const ls = byPhase.get(phase)!
    const top = symptomFrequency(ls).slice(0, 3).map((s) => `${s.label.toLowerCase()} (${s.pct} %)`).join(', ')
    return { phase, n: ls.length, energy: fmt1(ls.map((l) => l.energy)), sleep: fmt1(ls.map((l) => l.sleep)), mood: fmt1(ls.map((l) => l.mood)), top }
  })
}

/** Cambios emocionales por ciclo. */
function EmotionsByCycle({ logs, data }: { logs: CycleDay[]; data: DataState }) {
  const groups = new Map<string, CycleDay[]>()
  for (const l of logs) {
    const info = dayInfo(l.date, data.periods, data.cycleDays)
    if (info) groups.set(info.cycleStart, [...(groups.get(info.cycleStart) ?? []), l])
  }
  const rows = [...groups.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([start, ls]) => {
    const freq = (k: keyof CycleDay) => {
      const has = ls.filter((l) => typeof l[k] === 'number')
      return has.length ? `${Math.round((has.filter((l) => (l[k] as number) >= 1).length / has.length) * 100)} %` : '—'
    }
    return { start, n: ls.length, mood: fmt1(ls.map((l) => l.mood)), irritability: freq('irritability'), anxiety: freq('anxiety'), sadness: freq('sadness') }
  })
  return (
    <section className="card p-5 sm:p-6">
      <SectionTitle title="Cambios emocionales" />
      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[26rem] text-left text-sm">
            <thead><tr className="text-xs text-ink-mute"><th className="py-2 font-medium">Ciclo</th><th className="font-medium">Ánimo medio</th><th className="font-medium">Irritabilidad</th><th className="font-medium">Ansiedad</th><th className="font-medium">Tristeza</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.start} className="border-t border-line"><td className="py-2">{formatShortDate(r.start)} <span className="text-xs text-ink-mute">({r.n})</span></td><td>{r.mood}</td><td>{r.irritability}</td><td>{r.anxiety}</td><td>{r.sadness}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-xs text-ink-mute">Ánimo de 1 a 5. Los porcentajes son los días (de los registrados) en que lo marcaste al menos como leve.</p>
        </div>
      ) : <p className="text-sm text-ink-mute">Registra tu estado emocional para comparar tus ciclos.</p>}
    </section>
  )
}

function DailyLogList() {
  const data = useData()
  const logs = [...data.cycleDays].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30)
  return (
    <section className="card p-5 sm:p-6">
      <SectionTitle title="Registros diarios recientes" />
      {logs.length ? (
        <ul className="divide-y divide-line">
          {logs.map((l) => {
            const info = dayInfo(l.date, data.periods, data.cycleDays)
            return (
              <li key={l.id}>
                <button type="button" className="flex w-full flex-wrap items-center justify-between gap-2 py-2.5 text-left text-sm hover:bg-ink/[0.02]" onClick={() => openCycleDay(l.date)}>
                  <span><span className="font-medium">{formatLongDate(l.date)}</span> <span className="text-ink-soft">· {dayLogSummary(l).join(' · ') || 'registro'}</span></span>
                  {info && <span className="text-xs text-ink-mute">día {info.cycleDay} · {PHASES[info.phase].name.toLowerCase()}</span>}
                </button>
              </li>
            )
          })}
        </ul>
      ) : <p className="text-sm text-ink-mute">Aún no hay registros diarios.</p>}
    </section>
  )
}

/* ───────── Las fases ───────── */

function PhaseStrip() {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {PHASE_ORDER.map((k) => (
        <div key={k} className="rounded-[var(--radius-card)] p-5" style={{ background: PHASES[k].bg }}>
          <p className="font-serif text-xl" style={{ color: PHASES[k].ink }}>{PHASES[k].name}</p>
          <p className="mt-1 text-sm leading-relaxed text-ink">{PHASES[k].short}</p>
        </div>
      ))}
    </div>
  )
}

function PhasesGuide() {
  const now = useCycleNow()
  return (
    <div className="flex flex-col gap-5">
      <p className="max-w-prose text-[0.95rem] leading-relaxed text-ink-soft">
        El ciclo se suele describir en cuatro fases. Son una guía general: su duración cambia de una persona a otra y de un ciclo a otro, y no todo el mundo siente lo mismo en cada una. La ovulación solo se puede estimar, salvo que la observes con pruebas de ovulación o con tu temperatura basal.
      </p>
      {PHASE_ORDER.map((k) => {
        const p = PHASES[k]
        const current = now?.phase === k
        return (
          <article key={k} className={cn('card overflow-hidden', current && 'ring-2')} style={current ? { ['--tw-ring-color' as string]: p.ink } : undefined}>
            <header className="flex flex-wrap items-center justify-between gap-2 px-6 py-4" style={{ background: p.bg }}>
              <h2 className="font-serif text-[1.7rem]" style={{ color: p.ink }}>Fase {p.name.toLowerCase()}</h2>
              {current && <span className="rounded-full bg-paper px-3 py-1 text-xs">Tu fase estimada hoy · día {now!.cycleDay}</span>}
            </header>
            <div className="grid gap-5 p-6 text-sm leading-relaxed md:grid-cols-2">
              <div><h3 className="eyebrow mb-1">Qué pasa</h3><p>{p.what}</p></div>
              <div><h3 className="eyebrow mb-1">Hormonas</h3><p>{p.hormones}</p></div>
              <div><h3 className="eyebrow mb-1">En el cuerpo, a veces</h3><p>{p.body}</p></div>
              <div><h3 className="eyebrow mb-1">En las emociones, a veces</h3><p>{p.mind}</p></div>
              <p className="text-ink-soft md:col-span-2"><span className="font-medium text-ink">Duración habitual:</span> {p.duration}</p>
            </div>
          </article>
        )
      })}
    </div>
  )
}
