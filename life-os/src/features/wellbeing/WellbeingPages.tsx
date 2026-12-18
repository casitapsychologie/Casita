import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Section, Universe } from '@/config/universes'
import { ChartFrame, axisProps, tooltipStyle } from '@/components/charts/ChartFrame'
import { SectionLayout } from '@/components/layout/SectionLayout'
import { CollectionBrowser } from '@/components/records/RecordViews'
import { Stat } from '@/components/ui/Primitives'
import { CASITAS } from '@/config/universes'
import { useData } from '@/data/store'
import { addDays, formatDayMonth, startOfWeek, todayISO } from '@/lib/dates'

const INK = CASITAS.valo.ink

export function MoodsPage({ universe, section }: { universe: Universe; section: Section }) {
  const data = useData()
  const today = todayISO()
  const from = addDays(today, -29)
  const recent = useMemo(() => data.moods.filter((m) => m.date >= from && m.date <= today), [data.moods, from, today])
  const byEmotion = useMemo(() => {
    const map = new Map<string, number>()
    for (const m of recent) map.set(m.emotion, (map.get(m.emotion) ?? 0) + 1)
    return [...map.entries()].map(([emotion, veces]) => ({ emotion, veces })).sort((a, b) => b.veces - a.veces)
  }, [recent])
  const avg = recent.length ? (recent.reduce((s, m) => s + Number(m.intensity || 0), 0) / recent.length).toFixed(1) : '—'

  return (
    <SectionLayout universe={universe} section={section}>
      {data.moods.length > 0 && (
        <div className="mb-8 grid gap-5 lg:grid-cols-[18rem_1fr]">
          <section className="card flex flex-col gap-6 p-6">
            <Stat label="Registros (30 días)" value={recent.length} />
            <Stat label="Emoción más frecuente" value={byEmotion[0]?.emotion ?? '—'} />
            <Stat label="Intensidad promedio" value={avg} hint="En una escala de 1 a 5" />
          </section>
          {byEmotion.length > 0 ? (
            <ChartFrame title="Tus emociones en los últimos 30 días" table={{ headers: ['Emoción', 'Veces'], rows: byEmotion.map((e) => [e.emotion, e.veces]) }}>
              <ResponsiveContainer>
                <BarChart data={byEmotion} margin={{ left: -20, right: 4, top: 4 }}>
                  <CartesianGrid vertical={false} stroke="#e9e1d6" strokeDasharray="2 4" />
                  <XAxis dataKey="emotion" {...axisProps} interval={0} />
                  <YAxis {...axisProps} allowDecimals={false} />
                  <Tooltip {...tooltipStyle} />
                  <Bar dataKey="veces" name="Veces" fill={INK} radius={[4, 4, 0, 0]} maxBarSize={28} animationDuration={450} />
                </BarChart>
              </ResponsiveContainer>
            </ChartFrame>
          ) : (
            <section className="card flex items-center justify-center p-6 text-sm text-ink-mute">Sin registros en los últimos 30 días.</section>
          )}
        </div>
      )}
      <CollectionBrowser collection="moods" />
    </SectionLayout>
  )
}

export function MovementPage({ universe, section }: { universe: Universe; section: Section }) {
  const data = useData()
  const today = todayISO()
  const weeks = useMemo(() => {
    const current = startOfWeek(today)
    return Array.from({ length: 8 }, (_, i) => {
      const start = addDays(current, -7 * (7 - i))
      const end = addDays(start, 6)
      const sessions = data.workouts.filter((w) => w.date >= start && w.date <= end)
      return { start, label: formatDayMonth(start), minutos: sessions.reduce((s, w) => s + Number(w.minutes || 0), 0), sesiones: sessions.length }
    })
  }, [data.workouts, today])
  const thisWeek = weeks[weeks.length - 1]

  return (
    <SectionLayout universe={universe} section={section}>
      {data.workouts.length > 0 && (
        <div className="mb-8 grid gap-5 lg:grid-cols-[18rem_1fr]">
          <section className="card flex flex-col gap-6 p-6">
            <Stat label="Minutos esta semana" value={thisWeek.minutos} hint="La OMS sugiere al menos 150 minutos semanales de actividad moderada." />
            <Stat label="Sesiones esta semana" value={thisWeek.sesiones} />
          </section>
          <ChartFrame title="Minutos activos por semana" table={{ headers: ['Semana del', 'Minutos', 'Sesiones'], rows: weeks.map((w) => [w.label, w.minutos, w.sesiones]) }}>
            <ResponsiveContainer>
              <BarChart data={weeks} margin={{ left: -20, right: 4, top: 4 }}>
                <CartesianGrid vertical={false} stroke="#e9e1d6" strokeDasharray="2 4" />
                <XAxis dataKey="label" {...axisProps} />
                <YAxis {...axisProps} allowDecimals={false} />
                <Tooltip {...tooltipStyle} formatter={(v) => `${v} min`} />
                <Bar dataKey="minutos" name="Minutos" fill={INK} radius={[4, 4, 0, 0]} maxBarSize={28} animationDuration={450} />
              </BarChart>
            </ResponsiveContainer>
          </ChartFrame>
        </div>
      )}
      <CollectionBrowser collection="workouts" />
    </SectionLayout>
  )
}
