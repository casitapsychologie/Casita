import { Link } from 'react-router-dom'
import { Droplet, EyeOff, HeartPulse } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useData } from '@/data/store'
import type { CycleDay } from '@/data/types'
import { formatDayMonth, todayISO } from '@/lib/dates'
import { plural } from '@/lib/format'
import { addDaysISO, dayInfo, type CycleNow, type Phase } from './cycleMath'
import { dayLog, endPeriodOn, openPeriod, setCyclePrefs, startPeriodOn, useCycleNow, useCyclePrefs } from './cycleData'
import { openCycleDay } from './CycleDialogs'
import { PHASES, PHASE_ORDER } from './phases'

export const CYCLE_PATH = '/bienestar/mi-ciclo'

/** Chip con el color de la fase. */
export function PhaseChip({ phase, children }: { phase: Phase; children?: React.ReactNode }) {
  const p = PHASES[phase]
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm text-ink" style={{ background: p.bg }}>
      <span className="h-2 w-2 rounded-full" style={{ background: p.ink }} aria-hidden />
      {children ?? `Fase ${p.name.toLowerCase()}`}
    </span>
  )
}

/** Longitud de cada fase en el ciclo actual (para la rueda). */
export function phaseSpans(now: CycleNow): Record<Phase, number> {
  const ovDay = Math.round((Date.parse(now.ovulationDate) - Date.parse(now.cycleStart)) / 86_400_000) + 1
  const len = Math.max(now.cycleLength, now.cycleDay)
  const menstrual = Math.min(now.periodLength, len)
  const folicular = Math.max(0, ovDay - 2 - menstrual)
  const ovulatoria = Math.max(0, Math.min(3, len - menstrual - folicular))
  return { menstrual, folicular, ovulatoria, lutea: Math.max(0, len - menstrual - folicular - ovulatoria) }
}

/** Rueda del ciclo: cuatro arcos (uno por fase) y un punto en el día actual. */
export function PhaseWheel({ now, size = 200 }: { now: CycleNow; size?: number }) {
  const spans = phaseSpans(now)
  const total = PHASE_ORDER.reduce((s, k) => s + spans[k], 0) || 1
  const r = size / 2 - 16
  const c = size / 2
  const circ = 2 * Math.PI * r
  const gap = 3
  let offset = 0
  const pos = Math.min(now.cycleDay - 0.5, total) / total
  const angle = pos * 2 * Math.PI - Math.PI / 2
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Día ${now.cycleDay} del ciclo, fase ${PHASES[now.phase].name.toLowerCase()} estimada`}>
      <g transform={`rotate(-90 ${c} ${c})`}>
        {PHASE_ORDER.map((k) => {
          const len = (spans[k] / total) * circ
          const el = len > gap ? (
            <circle key={k} cx={c} cy={c} r={r} fill="none" stroke={PHASES[k].ink} strokeOpacity={k === now.phase ? 0.95 : 0.35} strokeWidth={14} strokeDasharray={`${len - gap} ${circ - len + gap}`} strokeDashoffset={-offset} strokeLinecap="butt" />
          ) : null
          offset += len
          return el
        })}
      </g>
      <circle cx={c + r * Math.cos(angle)} cy={c + r * Math.sin(angle)} r={9} fill="#fffdf9" stroke="#2e2a27" strokeWidth={2.5} />
      <text x={c} y={c - 6} textAnchor="middle" className="fill-ink-mute" style={{ fontSize: 11, letterSpacing: '0.14em' }}>DÍA</text>
      <text x={c} y={c + 30} textAnchor="middle" className="fill-ink font-serif" style={{ fontSize: 44 }}>{now.cycleDay}</text>
    </svg>
  )
}

/** Frase honesta sobre la próxima menstruación. */
export function nextPeriodText(now: CycleNow): string {
  if (now.late) {
    const n = -now.daysUntilNext
    return `Se esperaba alrededor del ${formatDayMonth(now.nextStart)}; han pasado ${plural(n, 'día', 'días')}. Los ciclos varían: regístrala cuando llegue.`
  }
  if (now.daysUntilNext === 0) return `Podría llegar hoy (estimación entre el ${formatDayMonth(now.nextRange[0])} y el ${formatDayMonth(now.nextRange[1])}).`
  return `Alrededor del ${formatDayMonth(now.nextStart)}, en ${plural(now.daysUntilNext, 'día', 'días')} (probablemente entre el ${formatDayMonth(now.nextRange[0])} y el ${formatDayMonth(now.nextRange[1])}).`
}

/** Botones «Me llegó / Terminó». */
export function PeriodQuickButtons({ date = todayISO(), size = 'md' as 'sm' | 'md' }) {
  const data = useData()
  const open = openPeriod(data.periods, date)
  const isToday = date === todayISO()
  return open ? (
    <Button size={size} variant="secondary" icon={<Droplet size={15} />} onClick={() => void endPeriodOn(open, date)}>
      {isToday ? 'Mi menstruación terminó hoy' : 'Terminó este día'}
    </Button>
  ) : (
    <Button size={size} variant="secondary" icon={<Droplet size={15} />} onClick={() => void startPeriodOn(date)}>
      {isToday ? 'Me llegó hoy' : 'Me llegó este día'}
    </Button>
  )
}

/** Resumen corto del registro de un día. */
export function dayLogSummary(log?: CycleDay): string[] {
  if (!log) return []
  const out: string[] = []
  if (log.flow && log.flow !== 'Ninguno') out.push(`Sangrado ${log.flow.toLowerCase()}`)
  if (log.energy) out.push(`Energía ${log.energy}/5`)
  if (log.sleep) out.push(`Sueño ${log.sleep}/5`)
  if (log.mood) out.push(`Ánimo ${log.mood}/5`)
  const strong = (['pain', 'cramps', 'headache', 'bloating', 'anxiety', 'irritability', 'sadness'] as const).filter((k) => (log[k] ?? 0) >= 2)
  const names: Record<string, string> = { pain: 'dolor', cramps: 'cólicos', headache: 'dolor de cabeza', bloating: 'hinchazón', anxiety: 'ansiedad', irritability: 'irritabilidad', sadness: 'tristeza' }
  if (strong.length) out.push(strong.map((k) => names[k]).join(', '))
  if (log.notes) out.push('con notas')
  return out
}

/* ───────── Mi día ───────── */

export function CycleDayCard({ date }: { date: string }) {
  const prefs = useCyclePrefs()
  const data = useData()
  const now = useCycleNow()
  if (!prefs.inDay) return null
  const info = dayInfo(date, data.periods, data.cycleDays)
  const log = dayLog(data.cycleDays, date)
  const summary = dayLogSummary(log)
  const future = date > todayISO()
  return (
    <section className="card p-5 sm:p-6">
      <div className="mb-2 flex items-center justify-between gap-3">
        <h2 className="font-serif text-[1.45rem]">Mi ciclo</h2>
        <Link to={CYCLE_PATH} className="text-xs text-ink-soft hover:text-ink">Ver mi ciclo</Link>
      </div>
      {info ? (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <PhaseChip phase={info.phase} />
            <span className="text-sm text-ink-soft">Día {info.cycleDay} · estimación</span>
          </div>
          {date === todayISO() && now && prefs.predictions && <p className="text-sm text-ink-soft">Próxima menstruación: {nextPeriodText(now)}</p>}
        </div>
      ) : (
        <p className="text-sm text-ink-soft">Registra el primer día de tu menstruación para ver aquí tu fase estimada.</p>
      )}
      {summary.length > 0 && <p className="mt-2 text-sm text-ink">{summary.join(' · ')}</p>}
      {!future && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" icon={<HeartPulse size={14} />} onClick={() => openCycleDay(date)}>
            {log ? 'Editar cómo me sentí' : 'Registrar cómo me siento'}
          </Button>
          <PeriodQuickButtons date={date} size="sm" />
        </div>
      )}
    </section>
  )
}

/* ───────── Reinicio semanal ───────── */

const avg = (xs: (number | undefined)[]) => {
  const v = xs.filter((x): x is number => typeof x === 'number')
  return v.length ? (v.reduce((s, x) => s + x, 0) / v.length).toFixed(1).replace('.', ',') : '—'
}

export function WeeklyCycleSummary({ week }: { week: string }) {
  const prefs = useCyclePrefs()
  const data = useData()
  if (!prefs.inWeekly) return null
  const end = addDaysISO(week, 6)
  const logs = data.cycleDays.filter((d) => d.date >= week && d.date <= end)
  const days = Array.from({ length: 7 }, (_, i) => addDaysISO(week, i))
  const infos = days.map((d) => (d <= todayISO() ? dayInfo(d, data.periods, data.cycleDays) : null))
  const bleeding = days.filter((d) => data.periods.some((p) => p.start <= d && (p.end ?? p.start) >= d)).length
  const phases = PHASE_ORDER.filter((k) => infos.some((i) => i?.phase === k))
  if (!logs.length && !infos.some(Boolean)) return null
  return (
    <section className="card p-5 sm:p-6" aria-label="Bienestar y ciclo de la semana">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-[1.45rem]">Bienestar y ciclo</h2>
        <div className="flex items-center gap-3">
          <Link to={CYCLE_PATH} className="text-xs text-ink-soft hover:text-ink">Mi ciclo</Link>
          <button type="button" className="inline-flex items-center gap-1 text-xs text-ink-mute hover:text-ink" onClick={() => setCyclePrefs({ inWeekly: false })}>
            <EyeOff size={12} /> Ocultar
          </button>
        </div>
      </div>
      {phases.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {phases.map((k) => <PhaseChip key={k} phase={k} />)}
        </div>
      )}
      <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-5">
        <div><dt className="text-xs text-ink-mute">Días registrados</dt><dd className="font-serif text-xl">{logs.length}/7</dd></div>
        <div><dt className="text-xs text-ink-mute">Días de menstruación</dt><dd className="font-serif text-xl">{bleeding}</dd></div>
        <div><dt className="text-xs text-ink-mute">Energía media</dt><dd className="font-serif text-xl">{avg(logs.map((l) => l.energy))}</dd></div>
        <div><dt className="text-xs text-ink-mute">Sueño medio</dt><dd className="font-serif text-xl">{avg(logs.map((l) => l.sleep))}</dd></div>
        <div><dt className="text-xs text-ink-mute">Ánimo medio</dt><dd className="font-serif text-xl">{avg(logs.map((l) => l.mood))}</dd></div>
      </dl>
      <p className="mt-3 text-xs text-ink-mute">Escalas de 1 a 5. Fases estimadas.</p>
    </section>
  )
}

