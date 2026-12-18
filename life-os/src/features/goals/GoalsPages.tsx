import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, Pencil } from 'lucide-react'
import type { Section, Universe } from '@/config/universes'
import { SectionLayout } from '@/components/layout/SectionLayout'
import { openEditor } from '@/components/records/editor'
import { CollectionBrowser, FavoriteButton } from '@/components/records/RecordViews'
import { IconButton } from '@/components/ui/Button'
import { CheckCircle, EmptyState, Progress, SectionTitle, Stat } from '@/components/ui/Primitives'
import { habitStreak, habitWeekCount, projectProgress } from '@/data/selectors'
import { store, useData } from '@/data/store'
import type { AnyRecord } from '@/data/types'
import { cn } from '@/lib/cn'
import { formatShortDate } from '@/lib/dates'
import { QuickTaskInput, TaskLine } from '../day/widgets'

/* ───────── Proyectos con pendientes vinculados ───────── */

export function ProjectsPage({ universe, section }: { universe: Universe; section: Section }) {
  const data = useData()
  const [open, setOpen] = useState<string>()
  return (
    <SectionLayout universe={universe} section={section}>
      <CollectionBrowser
        collection="projects"
        renderItem={(r) => {
          const prog = projectProgress(data, r.id)
          const goal = data.goals.find((g) => g.id === r.goalId)
          const tasks = data.tasks.filter((t) => t.projectId === r.id).sort((a, b) => Number(a.done ?? 0) - Number(b.done ?? 0))
          const isOpen = open === r.id
          return (
            <li key={r.id} className="group py-4">
              <div className="flex items-start gap-3">
                <button type="button" onClick={() => setOpen(isOpen ? undefined : r.id)} aria-expanded={isOpen} className="min-w-0 flex-1 text-left">
                  <span className="flex items-center gap-2">
                    <ChevronDown size={16} className={cn('shrink-0 text-ink-mute transition-transform', isOpen && 'rotate-180')} />
                    <span className="font-serif text-[1.35rem] leading-tight">{String(r.title)}</span>
                  </span>
                  <span className="ml-6 mt-1 flex flex-wrap gap-x-3 text-xs text-ink-mute">
                    {r.status ? <span>{String(r.status)}</span> : null}
                    {r.deadline ? <span>Entrega: {formatShortDate(String(r.deadline))}</span> : null}
                    {goal && <span>Meta: {goal.title}</span>}
                    <span>{prog.done}/{prog.total} pendientes</span>
                  </span>
                  <span className="ml-6 mt-2 block max-w-md"><Progress value={prog.pct} label={`Avance de ${r.title}`} /></span>
                </button>
                <IconButton label="Editar proyecto" onClick={() => openEditor({ collection: 'projects', id: r.id })} className="h-8 w-8"><Pencil size={15} /></IconButton>
                <FavoriteButton collection="projects" record={r} />
              </div>
              {isOpen && (
                <div className="ml-6 mt-3 rounded-xl border border-line bg-cream/50 px-4 py-1">
                  {r.description ? <p className="py-2 text-sm text-ink-soft">{String(r.description)}</p> : null}
                  <ul>{tasks.map((t) => <TaskLine key={t.id} task={t} showDate />)}</ul>
                  <QuickTaskInput projectId={r.id} placeholder="Añadir pendiente a este proyecto…" />
                  <p className="pb-2 text-xs text-ink-mute">Estos pendientes también aparecen en Mis pendientes y, si tienen fecha, en Mi día y en el calendario.</p>
                </div>
              )}
            </li>
          )
        }}
      />
    </SectionLayout>
  )
}

/* ───────── Seguimiento ───────── */

export function TrackingPage({ universe, section }: { universe: Universe; section: Section }) {
  const data = useData()
  const goals = data.goals
  const achieved = goals.filter((g) => g.status === 'Lograda').length
  const activeProjects = data.projects.filter((p) => p.status === 'En curso')
  const learning = data.learning.filter((l) => l.status !== 'Terminado')
  const experiencesDone = data.experiences.filter((e) => e.done).length
  const empty = !goals.length && !data.projects.length && !data.habits.length && !data.learning.length

  return (
    <SectionLayout universe={universe} section={section}>
      {empty ? (
        <EmptyState
          title="Aún no hay nada que seguir"
          text="Crea metas, proyectos, hábitos o aprendizajes y aquí verás su avance en conjunto."
          action={<Link to="/metas/metas" className="text-sm underline underline-offset-4">Crear mi primera meta</Link>}
        />
      ) : (
        <>
          <section className="card mb-8 grid grid-cols-2 gap-6 p-6 md:grid-cols-4">
            <Stat label="Metas logradas" value={`${achieved}/${goals.length}`} />
            <Stat label="Proyectos en curso" value={activeProjects.length} />
            <Stat label="Hábitos activos" value={data.habits.filter((h) => !h.archived).length} />
            <Stat label="Experiencias vividas" value={`${experiencesDone}/${data.experiences.length}`} />
          </section>

          <div className="grid gap-8 lg:grid-cols-2">
            <section>
              <SectionTitle title="Metas" action={<Link to="/metas/metas" className="text-xs text-ink-soft hover:text-ink">Ver todas</Link>} />
              <ProgressList items={goals.map((g) => ({ r: g as AnyRecord, collection: 'goals' as const, pct: g.progress ?? 0, hint: [g.area, g.status].filter(Boolean).join(' · ') }))} empty="Sin metas." />
            </section>
            <section>
              <SectionTitle title="Proyectos" action={<Link to="/metas/proyectos" className="text-xs text-ink-soft hover:text-ink">Ver todos</Link>} />
              <ProgressList
                items={data.projects.map((p) => {
                  const prog = projectProgress(data, p.id)
                  return { r: p as AnyRecord, collection: 'projects' as const, pct: prog.pct, hint: `${p.status ?? ''} · ${prog.done}/${prog.total} pendientes` }
                })}
                empty="Sin proyectos."
              />
            </section>
            <section>
              <SectionTitle title="Hábitos esta semana" action={<Link to="/dia-a-dia/habitos" className="text-xs text-ink-soft hover:text-ink">Ver hábitos</Link>} />
              <ProgressList
                items={data.habits.map((h) => ({ r: h as AnyRecord, collection: 'habits' as const, pct: (habitWeekCount(h) / (h.target ?? 7)) * 100, hint: `${habitWeekCount(h)}/${h.target ?? 7} esta semana · racha de ${habitStreak(h)} días` }))}
                empty="Sin hábitos."
              />
            </section>
            <section>
              <SectionTitle title="Aprendizaje" action={<Link to="/metas/aprendizaje" className="text-xs text-ink-soft hover:text-ink">Ver todo</Link>} />
              <ProgressList items={learning.map((l) => ({ r: l, collection: 'learning' as const, pct: Number(l.progress ?? 0), hint: [l.kind, l.source].filter(Boolean).join(' · ') }))} empty="Nada en curso." />
            </section>
          </div>
        </>
      )}
    </SectionLayout>
  )
}

function ProgressList({ items, empty }: { items: { r: AnyRecord; collection: 'goals' | 'projects' | 'habits' | 'learning'; pct: number; hint: string }[]; empty: string }) {
  if (!items.length) return <p className="text-sm text-ink-mute">{empty}</p>
  return (
    <ul className="flex flex-col gap-4">
      {items.map(({ r, collection, pct, hint }) => (
        <li key={r.id}>
          <button type="button" className="w-full text-left" onClick={() => openEditor({ collection, id: r.id })}>
            <span className="mb-1.5 flex items-baseline justify-between gap-3">
              <span className="truncate">{String(r.title)}</span>
              <span className="font-serif text-lg">{Math.min(100, Math.round(pct))}%</span>
            </span>
            <Progress value={pct} label={`Avance de ${r.title}`} />
            {hint && <span className="mt-1 block text-xs text-ink-mute">{hint}</span>}
          </button>
        </li>
      ))}
    </ul>
  )
}

/* ───────── Listas con elementos para marcar ───────── */

export function ListsPage({ universe, section }: { universe: Universe; section: Section }) {
  return (
    <SectionLayout universe={universe} section={section}>
      <CollectionBrowser
        collection="lists"
        renderItem={(r) => {
          const items = (r.items as string[] | undefined) ?? []
          const checked = new Set((r.checked as string[] | undefined) ?? [])
          const toggle = (item: string) => {
            const next = new Set(checked)
            if (next.has(item)) next.delete(item)
            else next.add(item)
            void store.update('lists', r.id, { checked: [...next] })
          }
          return (
            <li key={r.id} className="group py-5">
              <div className="mb-2 flex items-center gap-2">
                <h3 className="flex-1"><button type="button" className="text-left font-serif text-[1.4rem] hover:underline hover:decoration-line-strong hover:underline-offset-4" onClick={() => openEditor({ collection: 'lists', id: r.id })}>{String(r.title)}</button></h3>
                <span className="text-xs text-ink-mute">{items.filter((i) => checked.has(i)).length}/{items.length}</span>
                <IconButton label="Editar lista" onClick={() => openEditor({ collection: 'lists', id: r.id })} className="h-8 w-8"><Pencil size={15} /></IconButton>
                <FavoriteButton collection="lists" record={r} />
              </div>
              {items.length ? (
                <ul className="grid gap-x-8 sm:grid-cols-2">
                  {items.map((item, i) => (
                    <li key={`${item}-${i}`} className="flex items-center gap-3 py-1.5">
                      <CheckCircle checked={checked.has(item)} label={`Marcar ${item}`} onChange={() => toggle(item)} />
                      <span className={cn('text-[0.95rem]', checked.has(item) && 'text-ink-mute line-through')}>{item}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-ink-mute">Lista vacía. Edítala para añadir elementos.</p>
              )}
            </li>
          )
        }}
      />
    </SectionLayout>
  )
}
