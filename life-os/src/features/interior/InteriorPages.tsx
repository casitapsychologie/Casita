import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Lock, Mail, Plus, Trash2 } from 'lucide-react'
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip } from 'recharts'
import { CASITAS, type Section, type Universe } from '@/config/universes'
import { ChartFrame, tooltipStyle } from '@/components/charts/ChartFrame'
import { SectionLayout } from '@/components/layout/SectionLayout'
import { openEditor } from '@/components/records/editor'
import { Button, IconButton } from '@/components/ui/Button'
import { confirmAction } from '@/components/ui/Confirm'
import { Dialog } from '@/components/ui/Dialog'
import { EmptyState } from '@/components/ui/Primitives'
import { store, useCollection } from '@/data/store'
import type { FutureLetter, LifeWheelEntry } from '@/data/types'
import { formatLongDate, formatShortDate, relativeDay, todayISO } from '@/lib/dates'
import { toast } from '@/lib/toast'

export const WHEEL_AREAS = ['Salud', 'Familia', 'Pareja y amor', 'Amistades', 'Trabajo y propósito', 'Dinero', 'Crecimiento personal', 'Ocio y diversión']

/* ───────── Rueda de la vida ───────── */

export function LifeWheelPage({ universe, section }: { universe: Universe; section: Section }) {
  const entries = [...useCollection('lifeWheel')].sort((a, b) => b.date.localeCompare(a.date))
  const location = useLocation()
  const navigate = useNavigate()
  const [editing, setEditing] = useState<LifeWheelEntry | 'new' | null>(null)
  // «+ Añadir» llega con ?nueva=1 para abrir directamente el formulario de puntajes
  useEffect(() => {
    if (new URLSearchParams(location.search).get('nueva') === '1') {
      setEditing('new')
      navigate(location.pathname, { replace: true })
    }
  }, [location.search, location.pathname, navigate])
  const [selectedId, setSelectedId] = useState<string>()
  const current = entries.find((e) => e.id === selectedId) ?? entries[0]
  const previous = current ? entries[entries.indexOf(current) + 1] : undefined
  const ink = CASITAS[universe.casita].ink

  const chartData = WHEEL_AREAS.map((a) => ({ area: a, actual: current?.scores?.[a] ?? 0, anterior: previous?.scores?.[a] ?? 0 }))

  return (
    <SectionLayout universe={universe} section={section} actions={<Button icon={<Plus size={16} />} onClick={() => setEditing('new')}>Nueva evaluación</Button>}>
      {!current ? (
        <EmptyState
          variant="bloom"
          title="Mira tu vida en perspectiva"
          text="Califica del 1 al 10 cómo te sientes en ocho áreas de tu vida. Repite cada mes o trimestre para ver tu evolución."
          action={<Button icon={<Plus size={16} />} onClick={() => setEditing('new')}>Hacer mi primera evaluación</Button>}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
          <ChartFrame
            title={`Evaluación del ${formatShortDate(current.date)}`}
            legend={previous ? [{ label: 'Esta evaluación', color: ink }, { label: `Anterior (${formatShortDate(previous.date)})`, color: '#b8aea3' }] : undefined}
            table={{ headers: ['Área', 'Puntaje', ...(previous ? ['Anterior'] : [])], rows: chartData.map((d) => [d.area, d.actual, ...(previous ? [d.anterior] : [])]) }}
          >
            <ResponsiveContainer>
              <RadarChart data={chartData} outerRadius="72%">
                <PolarGrid stroke="#e9e1d6" />
                <PolarAngleAxis dataKey="area" tick={{ fill: '#5f5852', fontSize: 11 }} />
                <PolarRadiusAxis domain={[0, 10]} tickCount={6} tick={false} axisLine={false} />
                {previous && <Radar name="Anterior" dataKey="anterior" stroke="#b8aea3" strokeDasharray="4 3" strokeWidth={1.5} fill="none" />}
                <Radar name="Esta evaluación" dataKey="actual" stroke={ink} strokeWidth={2} fill={ink} fillOpacity={0.15} dot={{ r: 3, fill: ink }} />
                <Tooltip {...tooltipStyle} />
              </RadarChart>
            </ResponsiveContainer>
          </ChartFrame>
          <aside className="card h-fit p-5">
            <p className="eyebrow mb-2">Historial</p>
            <ul className="flex flex-col">
              {entries.map((e) => {
                const avg = WHEEL_AREAS.reduce((s, a) => s + ((e.scores ?? {})[a] ?? 0), 0) / WHEEL_AREAS.length
                return (
                  <li key={e.id} className="flex items-center gap-2 border-b border-line py-2 last:border-0">
                    <button type="button" onClick={() => setSelectedId(e.id)} className={`flex-1 text-left text-sm ${e.id === current.id ? 'font-medium' : 'text-ink-soft'}`}>
                      {formatShortDate(e.date)} <span className="text-xs text-ink-mute">· promedio {avg.toFixed(1)}</span>
                    </button>
                    <Button size="sm" variant="ghost" onClick={() => setEditing(e)}>Editar</Button>
                  </li>
                )
              })}
            </ul>
            {current.note && <p className="mt-4 font-serif text-lg italic leading-snug text-ink-soft">“{current.note}”</p>}
          </aside>
        </div>
      )}
      {editing && <WheelForm entry={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />}
    </SectionLayout>
  )
}

function WheelForm({ entry, onClose }: { entry?: LifeWheelEntry; onClose: () => void }) {
  const [date, setDate] = useState(entry?.date ?? todayISO())
  const [scores, setScores] = useState<Record<string, number>>(() => ({ ...Object.fromEntries(WHEEL_AREAS.map((a) => [a, 5])), ...(entry?.scores ?? {}) }))
  const [note, setNote] = useState(entry?.note ?? '')

  const save = async () => {
    try {
      if (entry) await store.update('lifeWheel', entry.id, { date, scores, note })
      else await store.create('lifeWheel', { date, scores, note })
      toast('Evaluación guardada.', 'success')
      onClose()
    } catch {
      /* el almacén muestra el error */
    }
  }
  const remove = async () => {
    if (!entry) return
    if (await confirmAction({ title: '¿Eliminar esta evaluación?', message: 'No se puede deshacer.', confirmLabel: 'Eliminar', danger: true })) {
      await store.remove('lifeWheel', entry.id)
      onClose()
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      eyebrow="Rueda de la vida"
      title={entry ? 'Editar evaluación' : 'Nueva evaluación'}
      footer={
        <>
          {entry && <IconButton label="Eliminar" onClick={remove} className="mr-auto text-danger"><Trash2 size={18} /></IconButton>}
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button onClick={save}>Guardar</Button>
        </>
      }
    >
      <label className="mb-5 flex flex-col gap-1.5 text-[0.8rem] font-medium text-ink-soft">
        Fecha
        <input type="date" className="input" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
      </label>
      <div className="flex flex-col gap-4">
        {WHEEL_AREAS.map((a) => (
          <label key={a} className="flex items-center gap-4 text-sm">
            <span className="w-40 shrink-0">{a}</span>
            <input type="range" min={1} max={10} className="flex-1 accent-[var(--u-ink)]" value={scores[a] ?? 5} onChange={(e) => setScores((s) => ({ ...s, [a]: Number(e.target.value) }))} />
            <span className="w-6 text-right font-serif text-xl">{scores[a] ?? 5}</span>
          </label>
        ))}
      </div>
      <label className="mt-5 flex flex-col gap-1.5 text-[0.8rem] font-medium text-ink-soft">
        Reflexión
        <textarea className="input min-h-24" value={note} onChange={(e) => setNote(e.target.value)} placeholder="¿Qué área quieres cuidar más este mes?" />
      </label>
    </Dialog>
  )
}

/* ───────── Mi futuro yo ───────── */

export function FutureSelfPage({ universe, section }: { universe: Universe; section: Section }) {
  const letters = [...useCollection('futureLetters')].sort((a, b) => a.openOn.localeCompare(b.openOn))
  const [reading, setReading] = useState<FutureLetter | null>(null)
  const today = todayISO()

  const remove = async (l: FutureLetter) => {
    if (await confirmAction({ title: '¿Eliminar esta carta?', message: 'Se borrará sin abrirse. No se puede deshacer.', confirmLabel: 'Eliminar', danger: true })) {
      await store.remove('futureLetters', l.id)
    }
  }

  return (
    <SectionLayout universe={universe} section={section} actions={<Button icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'futureLetters' })}>Escribir una carta</Button>}>
      {letters.length === 0 ? (
        <EmptyState
          variant="bloom"
          title="Escríbele a tu futuro yo"
          text="Cuéntale cómo estás hoy, qué sueñas y qué esperas. La carta quedará sellada hasta la fecha que elijas."
          action={<Button icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'futureLetters' })}>Escribir una carta</Button>}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {letters.map((l) => {
            const locked = l.openOn > today
            return (
              <article key={l.id} className="card group relative flex flex-col p-6">
                <div className="mb-6 flex h-28 items-center justify-center rounded-xl bg-[var(--u-bg)] text-[var(--u-ink)]">
                  {locked ? <Lock size={28} strokeWidth={1.2} /> : <Mail size={28} strokeWidth={1.2} />}
                </div>
                <h3 className="font-serif text-[1.35rem] leading-tight">{l.title}</h3>
                <p className="mt-1 text-xs text-ink-mute">
                  {locked ? `Sellada · se abre el ${formatShortDate(l.openOn)} (${relativeDay(l.openOn).toLowerCase()})` : `Lista para leer desde el ${formatShortDate(l.openOn)}`}
                </p>
                <div className="mt-5 flex gap-2">
                  {locked ? (
                    <Button size="sm" variant="secondary" onClick={() => toast(`Paciencia: esta carta se abre el ${formatLongDate(l.openOn).toLowerCase()}.`)}>Sellada</Button>
                  ) : (
                    <Button size="sm" onClick={() => setReading(l)}>Leer carta</Button>
                  )}
                  <IconButton label="Eliminar carta" onClick={() => remove(l)} className="ml-auto h-8 w-8"><Trash2 size={15} /></IconButton>
                </div>
              </article>
            )
          })}
        </div>
      )}
      <Dialog open={Boolean(reading)} onClose={() => setReading(null)} title={reading?.title ?? ''} eyebrow={reading ? `Escrita el ${formatShortDate(reading.createdAt.slice(0, 10))}` : ''}>
        <p className="whitespace-pre-wrap font-serif text-xl leading-relaxed">{reading?.body}</p>
      </Dialog>
    </SectionLayout>
  )
}
