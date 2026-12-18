import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, Copy, Lightbulb, Pencil, RotateCcw, StickyNote } from 'lucide-react'
import type { Section, Universe } from '@/config/universes'
import { SectionLayout } from '@/components/layout/SectionLayout'
import { openEditor } from '@/components/records/editor'
import { CollectionBrowser, FavoriteButton } from '@/components/records/RecordViews'
import { IconButton } from '@/components/ui/Button'
import { CheckCircle, EmptyState, Progress, SectionTitle, Stat } from '@/components/ui/Primitives'
import { goalProgress, habitStreak, habitWeekCount, habitWeekTarget, projectProgress } from '@/data/selectors'
import { store, useData } from '@/data/store'
import type { AnyRecord, Item, ListRecord } from '@/data/types'
import { formatMoney } from '@/lib/format'
import { toast } from '@/lib/toast'
import { newId } from '@/lib/id'
import { ItemsEditor } from '@/components/ui/ItemsEditor'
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
          const notes = data.notes.filter((n) => n.projectId === r.id)
          const ideas = data.ideas.filter((n) => n.projectId === r.id)
          const objectives = (r.objectives as string[] | undefined) ?? []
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
                    {r.category ? <span>{String(r.category)}</span> : null}
                    {r.status ? <span>{String(r.status)}</span> : null}
                    {r.start ? <span>Inicio: {formatShortDate(String(r.start))}</span> : null}
                    {r.deadline ? <span>Finaliza: {formatShortDate(String(r.deadline))}</span> : null}
                    {r.budget ? <span>Presupuesto: {formatMoney(Number(r.budget))}</span> : null}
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
                  {objectives.length > 0 && (
                    <div className="py-2">
                      <p className="eyebrow mb-1">Objetivos</p>
                      <ul className="list-disc pl-5 text-sm text-ink-soft">{objectives.map((o, i) => <li key={i}>{o}</li>)}</ul>
                    </div>
                  )}
                  <p className="eyebrow mt-2">Pendientes</p>
                  <ul>{tasks.map((t) => <TaskLine key={t.id} task={t} showDate />)}</ul>
                  <QuickTaskInput projectId={r.id} placeholder="Añadir pendiente a este proyecto…" />
                  <p className="pb-2 text-xs text-ink-mute">Estos pendientes también aparecen en Mis pendientes y, si tienen fecha, en Mi día y en el calendario. El avance se calcula con los completados.</p>
                  <LinkedRecords notes={notes} ideas={ideas} initial={{ projectId: r.id }} />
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
  const achieved = goals.filter((g) => g.status === 'alcanzada').length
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
              <ProgressList items={goals.map((g) => ({ r: g as AnyRecord, collection: 'goals' as const, pct: goalProgress(g).pct, hint: [g.horizon && `Meta ${g.horizon}`, g.area, g.status].filter(Boolean).join(' · ') }))} empty="Sin metas." />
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
                items={data.habits.map((h) => ({ r: h as AnyRecord, collection: 'habits' as const, pct: (habitWeekCount(h) / habitWeekTarget(h)) * 100, hint: `${habitWeekCount(h)}/${habitWeekTarget(h)} esta semana · racha de ${habitStreak(h)} días` }))}
                empty="Sin hábitos."
              />
            </section>
            <section>
              <SectionTitle title="Aprendizaje" action={<Link to="/metas/aprendizaje" className="text-xs text-ink-soft hover:text-ink">Ver todo</Link>} />
              <ProgressList items={learning.map((l) => ({ r: l, collection: 'learning' as const, pct: Number(l.progress ?? 0), hint: [l.category, l.source].filter(Boolean).join(' · ') }))} empty="Nada en curso." />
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

/* ───────── Notas e ideas vinculadas ───────── */

export function LinkedRecords({ notes, ideas, initial }: { notes: AnyRecord[]; ideas: AnyRecord[]; initial: Record<string, unknown> }) {
  return (
    <div className="border-t border-line py-2">
      <p className="eyebrow mb-1">Notas e ideas vinculadas</p>
      {notes.length + ideas.length === 0 && <p className="text-xs text-ink-mute">Ninguna todavía.</p>}
      <ul className="flex flex-col">
        {notes.map((n) => (
          <li key={n.id}>
            <button type="button" className="flex items-center gap-2 py-1 text-left text-sm hover:underline" onClick={() => openEditor({ collection: 'notes', id: n.id })}>
              <StickyNote size={14} className="text-ink-mute" /> {String(n.title || 'Nota sin título')}
            </button>
          </li>
        ))}
        {ideas.map((n) => (
          <li key={n.id}>
            <button type="button" className="flex items-center gap-2 py-1 text-left text-sm hover:underline" onClick={() => openEditor({ collection: 'ideas', id: n.id })}>
              <Lightbulb size={14} className="text-ink-mute" /> {String(n.title)}
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-1 flex gap-3 text-xs">
        <button type="button" className="text-ink-soft underline underline-offset-4" onClick={() => openEditor({ collection: 'notes', initial })}>+ Nota</button>
        <button type="button" className="text-ink-soft underline underline-offset-4" onClick={() => openEditor({ collection: 'ideas', initial })}>+ Idea</button>
      </div>
    </div>
  )
}

/* ───────── Listas con elementos para marcar ───────── */

export function ListsPage({ universe, section }: { universe: Universe; section: Section }) {
  return (
    <SectionLayout universe={universe} section={section}>
      <CollectionBrowser collection="lists" renderItem={(r) => <ListBlock key={r.id} list={r as unknown as ListRecord} />} />
    </SectionLayout>
  )
}

function ListBlock({ list }: { list: ListRecord }) {
  const [editing, setEditing] = useState(false)
  const items = list.items ?? []
  const done = items.filter((i) => i.done).length
  const save = (next: Item[]) => void store.update('lists', list.id, { items: next })
  const toggle = (id: string) => save(items.map((i) => (i.id === id ? { ...i, done: !i.done } : i)))
  const reset = () => {
    save(items.map((i) => ({ ...i, done: false })))
    toast('Marcas reiniciadas. La lista está lista para usar otra vez.', 'success')
  }
  const duplicate = async () => {
    await store.create('lists', { title: `${list.title} (copia)`, items: items.map((i) => ({ id: newId(), text: i.text, done: false })), template: false, tags: list.tags })
    toast('Lista duplicada.', 'success')
  }
  return (
    <li className="group py-5" data-list={list.id}>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <h3 className="min-w-0 flex-1">
          <button type="button" className="text-left font-serif text-[1.4rem] hover:underline hover:decoration-line-strong hover:underline-offset-4" onClick={() => openEditor({ collection: 'lists', id: list.id })}>{list.title}</button>
          {list.template && <span className="ml-2 align-middle text-xs text-ink-mute">Reutilizable</span>}
        </h3>
        <span className="text-xs text-ink-mute">{done}/{items.length}</span>
        {done > 0 && <IconButton label="Reiniciar marcas" onClick={reset} className="h-8 w-8"><RotateCcw size={15} /></IconButton>}
        <IconButton label="Duplicar lista" onClick={() => void duplicate()} className="h-8 w-8"><Copy size={15} /></IconButton>
        <IconButton label={editing ? 'Terminar edición' : 'Editar elementos'} onClick={() => setEditing((v) => !v)} className={cn('h-8 w-8', editing && 'bg-[var(--u-bg)] text-[var(--u-ink)]')}><Pencil size={15} /></IconButton>
        <FavoriteButton collection="lists" record={list as unknown as AnyRecord} />
      </div>
      {editing ? (
        <ItemsEditor value={items} onChange={save} checkable placeholder="Nuevo elemento y Enter" />
      ) : items.length ? (
        <ul className="grid gap-x-8 sm:grid-cols-2">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-3 py-1.5">
              <CheckCircle checked={Boolean(item.done)} label={`Marcar ${item.text}`} onChange={() => toggle(item.id)} />
              <span className={cn('text-[0.95rem]', item.done && 'text-ink-mute line-through')}>{item.text}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-ink-mute">
          Lista vacía. <button type="button" className="underline underline-offset-4" onClick={() => setEditing(true)}>Añadir elementos</button>
        </p>
      )}
      {!editing && items.length > 0 && <QuickItemInput onAdd={(text) => save([...items, { id: newId(), text, done: false }])} />}
    </li>
  )
}

function QuickItemInput({ onAdd }: { onAdd: (text: string) => void }) {
  const [text, setText] = useState('')
  return (
    <form
      className="mt-1"
      onSubmit={(e) => {
        e.preventDefault()
        if (text.trim()) onAdd(text.trim())
        setText('')
      }}
    >
      <input aria-label="Añadir elemento" className="w-full bg-transparent py-1.5 text-sm outline-none placeholder:text-ink-mute/70" placeholder="+ Añadir elemento (Enter)" value={text} onChange={(e) => setText(e.target.value)} />
    </form>
  )
}
