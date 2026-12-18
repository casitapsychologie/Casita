import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Lock, Mail, NotebookPen, Plus, Trash2 } from 'lucide-react'
import { CartesianGrid, Line, LineChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CASITAS, type Section, type Universe } from '@/config/universes'
import { ChartFrame, axisProps, tooltipStyle } from '@/components/charts/ChartFrame'
import { SectionLayout } from '@/components/layout/SectionLayout'
import { openEditor } from '@/components/records/editor'
import { Button, IconButton } from '@/components/ui/Button'
import { confirmAction } from '@/components/ui/Confirm'
import { Dialog } from '@/components/ui/Dialog'
import { EmptyState, SectionTitle } from '@/components/ui/Primitives'
import { Tabs } from '@/components/ui/Tabs'
import { store, useCollection } from '@/data/store'
import type { FutureLetter, LifeWheelEntry } from '@/data/types'
import { formatLongDate, formatShortDate, relativeDay, todayISO } from '@/lib/dates'
import { toast } from '@/lib/toast'

export const WHEEL_AREAS = ['Salud', 'Familia', 'Pareja y amor', 'Amistades', 'Trabajo y propósito', 'Dinero', 'Crecimiento personal', 'Ocio y diversión']

/** Áreas de una evaluación: las que se configuraron al hacerla, o las ocho por defecto. */
export const wheelAreas = (e?: LifeWheelEntry) => (e?.areas?.length ? e.areas : WHEEL_AREAS)
const wheelAvg = (e: LifeWheelEntry) => {
  const areas = wheelAreas(e)
  return areas.reduce((s, a) => s + ((e.scores ?? {})[a] ?? 0), 0) / areas.length
}

/* ───────── Rueda de la vida ───────── */

export function LifeWheelPage({ universe, section }: { universe: Universe; section: Section }) {
  const raw = useCollection('lifeWheel')
  const entries = useMemo(() => [...raw].sort((a, b) => b.date.localeCompare(a.date)), [raw])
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
  const [compareId, setCompareId] = useState<string>()
  const [trendArea, setTrendArea] = useState('promedio')
  const current = entries.find((e) => e.id === selectedId) ?? entries[0]
  const defaultCompare = current ? entries[entries.indexOf(current) + 1] : undefined
  const compare = compareId === 'ninguna' ? undefined : (entries.find((e) => e.id === compareId && e.id !== current?.id) ?? defaultCompare)
  const ink = CASITAS[universe.casita].ink
  const areas = wheelAreas(current)

  const chartData = areas.map((a) => ({ area: a, actual: current?.scores?.[a] ?? 0, comparada: compare?.scores?.[a] ?? 0 }))
  const allAreas = useMemo(() => Array.from(new Set(entries.flatMap((e) => wheelAreas(e)))), [entries])
  const evolution = useMemo(
    () =>
      [...entries].reverse().map((e) => ({
        label: formatShortDate(e.date),
        valor: trendArea === 'promedio' ? Math.round(wheelAvg(e) * 10) / 10 : (e.scores ?? {})[trendArea] ?? null,
      })),
    [entries, trendArea],
  )

  return (
    <SectionLayout universe={universe} section={section} actions={<Button icon={<Plus size={16} />} onClick={() => setEditing('new')}>Nueva evaluación</Button>}>
      {!current ? (
        <EmptyState
          variant="bloom"
          title="Mira tu vida en perspectiva"
          text="Califica del 1 al 10 cómo te sientes en ocho áreas de tu vida (puedes renombrarlas). Repite cada mes o trimestre para ver tu evolución."
          action={<Button icon={<Plus size={16} />} onClick={() => setEditing('new')}>Hacer mi primera evaluación</Button>}
        />
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
            <div>
              {entries.length > 1 && (
                <label className="mb-3 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
                  Comparar con
                  <select className="input h-9 w-auto rounded-full py-0 pr-8 text-sm" value={compare?.id ?? 'ninguna'} onChange={(e) => setCompareId(e.target.value)}>
                    <option value="ninguna">Sin comparación</option>
                    {entries.filter((e) => e.id !== current.id).map((e) => <option key={e.id} value={e.id}>{formatShortDate(e.date)}</option>)}
                  </select>
                </label>
              )}
              <ChartFrame
                title={`Evaluación del ${formatShortDate(current.date)}`}
                legend={compare ? [{ label: 'Esta evaluación', color: ink }, { label: `Comparada (${formatShortDate(compare.date)})`, color: '#b8aea3' }] : undefined}
                table={{ headers: ['Área', 'Puntaje', ...(compare ? ['Comparada'] : [])], rows: chartData.map((d) => [d.area, d.actual, ...(compare ? [d.comparada] : [])]) }}
              >
                <ResponsiveContainer>
                  <RadarChart data={chartData} outerRadius="72%">
                    <PolarGrid stroke="#e9e1d6" />
                    <PolarAngleAxis dataKey="area" tick={{ fill: '#5f5852', fontSize: 11 }} />
                    <PolarRadiusAxis domain={[0, 10]} tickCount={6} tick={false} axisLine={false} />
                    {compare && <Radar name="Comparada" dataKey="comparada" stroke="#b8aea3" strokeDasharray="4 3" strokeWidth={1.5} fill="none" />}
                    <Radar name="Esta evaluación" dataKey="actual" stroke={ink} strokeWidth={2} fill={ink} fillOpacity={0.15} dot={{ r: 3, fill: ink }} />
                    <Tooltip {...tooltipStyle} />
                  </RadarChart>
                </ResponsiveContainer>
              </ChartFrame>
            </div>
            <aside className="card h-fit p-5">
              <p className="eyebrow mb-2">Historial</p>
              <ul className="flex flex-col">
                {entries.map((e) => (
                  <li key={e.id} className="flex items-center gap-2 border-b border-line py-2 last:border-0">
                    <button type="button" onClick={() => (setSelectedId(e.id), setCompareId(undefined))} aria-pressed={e.id === current.id} className={`flex-1 text-left text-sm ${e.id === current.id ? 'font-medium' : 'text-ink-soft'}`}>
                      {formatShortDate(e.date)} <span className="text-xs text-ink-mute">· promedio {wheelAvg(e).toFixed(1)}</span>
                    </button>
                    <Button size="sm" variant="ghost" onClick={() => setEditing(e)}>Editar</Button>
                  </li>
                ))}
              </ul>
              {current.note && <p className="mt-4 font-serif text-lg italic leading-snug text-ink-soft">“{current.note}”</p>}
            </aside>
          </div>

          {Object.values(current.comments ?? {}).some(Boolean) && (
            <section className="card mt-6 p-5 sm:p-6">
              <SectionTitle title="Comentarios por área" className="!mb-3" />
              <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
                {areas.filter((a) => current.comments?.[a]).map((a) => (
                  <div key={a}>
                    <dt className="text-sm font-medium">{a} <span className="font-serif text-ink-mute">· {current.scores?.[a] ?? '—'}/10</span></dt>
                    <dd className="text-sm text-ink-soft">{current.comments![a]}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {entries.length > 1 && (
            <div className="mt-6">
              <label className="mb-3 flex flex-wrap items-center gap-2 text-sm text-ink-soft">
                Evolución de
                <select className="input h-9 w-auto rounded-full py-0 pr-8 text-sm" value={trendArea} onChange={(e) => setTrendArea(e.target.value)}>
                  <option value="promedio">Promedio de todas las áreas</option>
                  {allAreas.map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </label>
              <ChartFrame title="Tu evolución" table={{ headers: ['Evaluación', 'Puntaje'], rows: evolution.map((e) => [e.label, e.valor ?? '—']) }}>
                <ResponsiveContainer>
                  <LineChart data={evolution} margin={{ left: -20, right: 8, top: 8 }}>
                    <CartesianGrid vertical={false} stroke="#e9e1d6" strokeDasharray="2 4" />
                    <XAxis dataKey="label" {...axisProps} />
                    <YAxis {...axisProps} domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} />
                    <Tooltip {...tooltipStyle} />
                    <Line type="monotone" dataKey="valor" name="Puntaje" stroke={ink} strokeWidth={2} dot={{ r: 3 }} connectNulls animationDuration={450} />
                  </LineChart>
                </ResponsiveContainer>
              </ChartFrame>
            </div>
          )}
        </>
      )}
      {editing && <WheelForm entry={editing === 'new' ? undefined : editing} lastAreas={wheelAreas(entries[0])} onClose={() => setEditing(null)} />}
    </SectionLayout>
  )
}

function WheelForm({ entry, lastAreas, onClose }: { entry?: LifeWheelEntry; lastAreas: string[]; onClose: () => void }) {
  const [date, setDate] = useState(entry?.date ?? todayISO())
  // Una evaluación nueva parte de las áreas de la última (se pueden renombrar)
  const [areas, setAreas] = useState<string[]>(() => [...wheelAreas(entry ?? ({ areas: lastAreas } as LifeWheelEntry))])
  const [scores, setScores] = useState<number[]>(() => areas.map((a) => entry?.scores?.[a] ?? 5))
  const [comments, setComments] = useState<string[]>(() => areas.map((a) => entry?.comments?.[a] ?? ''))
  const [openComment, setOpenComment] = useState<number | null>(null)
  const [note, setNote] = useState(entry?.note ?? '')
  const [error, setError] = useState('')

  const save = async () => {
    const names = areas.map((a) => a.trim())
    if (names.some((n) => !n)) return setError('Cada área necesita un nombre.')
    if (new Set(names.map((n) => n.toLowerCase())).size !== names.length) return setError('Hay dos áreas con el mismo nombre.')
    const payload = {
      date,
      areas: names,
      scores: Object.fromEntries(names.map((n, i) => [n, scores[i]])),
      comments: Object.fromEntries(names.map((n, i) => [n, comments[i].trim()]).filter(([, c]) => c)),
      note,
    }
    try {
      if (entry) await store.update('lifeWheel', entry.id, payload)
      else await store.create('lifeWheel', payload)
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
  const set = <T,>(list: T[], i: number, v: T) => list.map((x, j) => (j === i ? v : x))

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
      <label className="mb-4 flex flex-col gap-1.5 text-[0.8rem] font-medium text-ink-soft">
        Fecha
        <input type="date" className="input" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
      </label>
      <p className="mb-3 text-xs text-ink-mute">Puedes cambiar el nombre de cualquier área. Tus próximas evaluaciones usarán las mismas.</p>
      <div className="flex flex-col gap-3">
        {areas.map((a, i) => (
          <div key={i}>
            <div className="flex items-center gap-3 text-sm">
              <input aria-label={`Nombre del área ${i + 1}`} className="w-40 shrink-0 rounded-lg border border-transparent bg-transparent px-1.5 py-1 hover:border-line focus:border-line-strong" value={a} onChange={(e) => (setAreas(set(areas, i, e.target.value)), setError(''))} />
              <input type="range" min={1} max={10} aria-label={`Puntaje de ${a}`} className="flex-1 accent-[var(--u-ink)]" value={scores[i]} onChange={(e) => setScores(set(scores, i, Number(e.target.value)))} />
              <span className="w-6 text-right font-serif text-xl">{scores[i]}</span>
              <IconButton label={`Comentario sobre ${a}`} className="h-8 w-8" onClick={() => setOpenComment(openComment === i ? null : i)}>
                <NotebookPen size={15} className={comments[i] ? 'text-[var(--u-ink)]' : ''} />
              </IconButton>
            </div>
            {openComment === i && (
              <textarea aria-label={`Comentario sobre ${a}`} className="input mt-2 min-h-16 text-sm" value={comments[i]} onChange={(e) => setComments(set(comments, i, e.target.value))} placeholder={`¿Por qué este puntaje en ${a.toLowerCase()}?`} />
            )}
          </div>
        ))}
      </div>
      {error && <p role="alert" className="mt-3 text-sm text-danger">{error}</p>}
      <label className="mt-5 flex flex-col gap-1.5 text-[0.8rem] font-medium text-ink-soft">
        Reflexión
        <textarea className="input min-h-24" value={note} onChange={(e) => setNote(e.target.value)} placeholder="¿Qué área quieres cuidar más este mes?" />
      </label>
    </Dialog>
  )
}

/* ───────── Mi futuro yo ───────── */

export function FutureSelfPage({ universe, section }: { universe: Universe; section: Section }) {
  const all = useCollection('futureLetters')
  const [tab, setTab] = useState<'cartas' | 'reflexiones'>('cartas')
  const letters = [...all].filter((l) => l.kind !== 'Reflexión').sort((a, b) => String(a.openOn).localeCompare(String(b.openOn)))
  const reflections = [...all].filter((l) => l.kind === 'Reflexión').sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const [reading, setReading] = useState<FutureLetter | null>(null)
  const today = todayISO()

  const remove = async (l: FutureLetter) => {
    const isLetter = l.kind !== 'Reflexión'
    if (await confirmAction({ title: isLetter ? '¿Eliminar esta carta?' : '¿Eliminar esta reflexión?', message: isLetter ? 'Se borrará sin abrirse. No se puede deshacer.' : 'No se puede deshacer.', confirmLabel: 'Eliminar', danger: true })) {
      await store.remove('futureLetters', l.id)
    }
  }
  const write = (kind: 'Carta' | 'Reflexión') => openEditor({ collection: 'futureLetters', initial: { kind } })

  return (
    <SectionLayout
      universe={universe}
      section={section}
      actions={
        <>
          <Button variant="secondary" icon={<NotebookPen size={16} />} onClick={() => write('Reflexión')}>Reflexión</Button>
          <Button icon={<Plus size={16} />} onClick={() => write('Carta')}>Escribir una carta</Button>
        </>
      }
    >
      <p className="mb-5 text-sm text-ink-soft">Este espacio es solo tuyo: las cartas no se pueden leer ni editar antes de su fecha.</p>
      <Tabs className="mb-5" label="Tipo" value={tab} onChange={setTab} options={[['cartas', `Cartas (${letters.length})`], ['reflexiones', `Reflexiones (${reflections.length})`]] as const} />
      {tab === 'cartas' &&
        (letters.length === 0 ? (
          <EmptyState
            variant="bloom"
            title="Escríbele a tu futuro yo"
            text="Cuéntale cómo estás hoy, qué sueñas y qué esperas. La carta quedará sellada hasta la fecha que elijas."
            action={<Button icon={<Plus size={16} />} onClick={() => write('Carta')}>Escribir una carta</Button>}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {letters.map((l) => {
              const locked = Boolean(l.openOn && l.openOn > today)
              return (
                <article key={l.id} className="card group relative flex flex-col p-6">
                  <div className="mb-6 flex h-28 items-center justify-center rounded-xl bg-[var(--u-bg)] text-[var(--u-ink)]">
                    {locked ? <Lock size={28} strokeWidth={1.2} /> : <Mail size={28} strokeWidth={1.2} />}
                  </div>
                  <h3 className="font-serif text-[1.35rem] leading-tight">{l.title}</h3>
                  <p className="mt-1 text-xs text-ink-mute">
                    {locked ? `Sellada · se abre el ${formatShortDate(l.openOn!)} (${relativeDay(l.openOn!).toLowerCase()})` : l.openOn ? `Lista para leer desde el ${formatShortDate(l.openOn)}` : 'Lista para leer'}
                  </p>
                  <div className="mt-5 flex gap-2">
                    {locked ? (
                      <Button size="sm" variant="secondary" onClick={() => toast(`Paciencia: esta carta se abre el ${formatLongDate(l.openOn!).toLowerCase()}.`)}>Sellada</Button>
                    ) : (
                      <Button size="sm" onClick={() => setReading(l)}>Leer carta</Button>
                    )}
                    <IconButton label="Eliminar carta" onClick={() => remove(l)} className="ml-auto h-8 w-8"><Trash2 size={15} /></IconButton>
                  </div>
                </article>
              )
            })}
          </div>
        ))}
      {tab === 'reflexiones' &&
        (reflections.length === 0 ? (
          <EmptyState
            variant="sprig"
            title="La vida que quieres construir"
            text="Escribe reflexiones sobre la persona que quieres ser. A diferencia de las cartas, puedes leerlas cuando quieras."
            action={<Button icon={<NotebookPen size={16} />} onClick={() => write('Reflexión')}>Escribir una reflexión</Button>}
          />
        ) : (
          <ul className="divide-y divide-line border-y border-line">
            {reflections.map((r) => (
              <li key={r.id} className="flex items-start gap-3 py-4">
                <button type="button" className="min-w-0 flex-1 text-left" onClick={() => openEditor({ collection: 'futureLetters', id: r.id })}>
                  <span className="block font-serif text-xl">{r.title}</span>
                  <span className="text-xs text-ink-mute">{formatShortDate(r.createdAt.slice(0, 10))}</span>
                  <span className="mt-1 line-clamp-3 block whitespace-pre-wrap text-sm text-ink-soft">{r.body}</span>
                </button>
                <IconButton label="Eliminar reflexión" onClick={() => remove(r)} className="h-8 w-8"><Trash2 size={15} /></IconButton>
              </li>
            ))}
          </ul>
        ))}
      <Dialog open={Boolean(reading)} onClose={() => setReading(null)} title={reading?.title ?? ''} eyebrow={reading ? `Escrita el ${formatShortDate(reading.createdAt.slice(0, 10))}` : ''}>
        <p className="whitespace-pre-wrap font-serif text-xl leading-relaxed">{reading?.body}</p>
      </Dialog>
    </SectionLayout>
  )
}
