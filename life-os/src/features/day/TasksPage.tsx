import { useMemo, useState } from 'react'
import { Download, Plus, Search } from 'lucide-react'
import type { Section, Universe } from '@/config/universes'
import { SectionLayout } from '@/components/layout/SectionLayout'
import { openEditor } from '@/components/records/editor'
import { Button, IconButton } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/Primitives'
import { byPriority, homeDue } from '@/data/selectors'
import { HomeDueList } from '../life/HomeFamilyPages'
import { TASK_CATEGORIES, TASK_STATUSES } from '@/config/collections'
import { optionLabel } from '@/components/ui/Fields'
import { useData } from '@/data/store'
import type { Task } from '@/data/types'
import { cn } from '@/lib/cn'
import { addDays, todayISO } from '@/lib/dates'
import { exportCsv } from '@/lib/export'
import { matches } from '@/lib/text'
import { QuickTaskInput, TaskLine } from './widgets'

const TABS = [
  { key: 'hoy', label: 'Hoy' },
  { key: 'proximos', label: 'Próximos 7 días' },
  { key: 'atrasados', label: 'Atrasados' },
  { key: 'sinFecha', label: 'Sin fecha' },
  { key: 'todos', label: 'Todos' },
  { key: 'hechos', label: 'Completados' },
] as const

type TabKey = (typeof TABS)[number]['key']

function filterTab(tasks: Task[], tab: TabKey, today: string): Task[] {
  const week = addDays(today, 7)
  switch (tab) {
    case 'hoy': return tasks.filter((t) => t.date === today)
    case 'proximos': return tasks.filter((t) => !t.done && t.date && t.date > today && t.date <= week)
    case 'atrasados': return tasks.filter((t) => !t.done && t.date && t.date < today)
    case 'sinFecha': return tasks.filter((t) => !t.done && !t.date)
    case 'hechos': return tasks.filter((t) => t.done)
    default: return tasks
  }
}

export function TasksPage({ universe, section }: { universe: Universe; section: Section }) {
  const data = useData()
  const today = todayISO()
  const [tab, setTab] = useState<TabKey>('hoy')
  const [query, setQuery] = useState('')
  const [project, setProject] = useState('')
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const [category, setCategory] = useState('')
  const [day, setDay] = useState('')
  const [sort, setSort] = useState<'date' | 'priority' | 'title' | 'created'>('date')

  const base = useMemo(
    () =>
      data.tasks.filter(
        (t) =>
          (!project || t.projectId === project) &&
          (!status || t.status === status) &&
          (!priority || (t.priority ?? 'media') === priority) &&
          (!category || t.category === category) &&
          (!day || t.date === day) &&
          (!query || matches(`${t.title} ${t.notes ?? ''} ${t.category ?? ''} ${(t.tags ?? []).join(' ')}`, query)),
      ),
    [data.tasks, project, status, priority, category, day, query],
  )
  const filtersOn = Boolean(project || status || priority || category || day || query)
  const counts = useMemo(() => Object.fromEntries(TABS.map((t) => [t.key, filterTab(base, t.key, today).length])), [base, today])
  const list = useMemo(() => {
    const l = filterTab(base, tab, today)
    return tab === 'hechos'
      ? l.sort((a, b) => String(b.doneAt ?? b.updatedAt).localeCompare(String(a.doneAt ?? a.updatedAt)))
      : l.sort((a, b) => {
          if (sort === 'priority') return byPriority(a, b) || (a.date ?? '9999').localeCompare(b.date ?? '9999')
          if (sort === 'title') return a.title.localeCompare(b.title, 'es')
          if (sort === 'created') return b.createdAt.localeCompare(a.createdAt)
          return (a.date ?? '9999').localeCompare(b.date ?? '9999') || byPriority(a, b)
        })
  }, [base, tab, today, sort])

  const quickDate = tab === 'hoy' ? today : undefined

  return (
    <SectionLayout universe={universe} section={section} actions={<Button icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'tasks', initial: { date: quickDate, projectId: project || undefined } })}>Nuevo pendiente</Button>}>
      <div className="-mx-4 mb-5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div role="tablist" className="flex gap-1.5">
          {TABS.map((t) => (
            <button
              key={t.key}
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => setTab(t.key)}
              className={cn('whitespace-nowrap rounded-full px-4 py-2 text-sm transition', tab === t.key ? 'bg-ink text-paper' : 'bg-paper text-ink-soft hover:text-ink border border-line', t.key === 'atrasados' && counts.atrasados > 0 && tab !== t.key && 'text-danger')}
            >
              {t.label} <span className="ml-1 opacity-60">{counts[t.key]}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <label className="relative min-w-[12rem] flex-1">
          <span className="sr-only">Buscar pendientes</span>
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-mute" />
          <input className="input h-10 rounded-full py-0 pl-10" placeholder="Buscar…" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <select aria-label="Filtrar por proyecto" className="input h-10 w-auto rounded-full py-0 pr-8" value={project} onChange={(e) => setProject(e.target.value)}>
          <option value="">Todos los proyectos</option>
          {data.projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
        <select aria-label="Filtrar por estado" className="input h-10 w-auto rounded-full py-0 pr-8" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Estado: todos</option>
          {TASK_STATUSES.map((o) => <option key={o} value={o}>{optionLabel(o)}</option>)}
        </select>
        <select aria-label="Filtrar por prioridad" className="input h-10 w-auto rounded-full py-0 pr-8" value={priority} onChange={(e) => setPriority(e.target.value)}>
          <option value="">Prioridad: todas</option>
          {['alta', 'media', 'baja'].map((o) => <option key={o} value={o}>{optionLabel(o)}</option>)}
        </select>
        <select aria-label="Filtrar por categoría" className="input h-10 w-auto rounded-full py-0 pr-8" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">Categoría: todas</option>
          {TASK_CATEGORIES.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
        <input type="date" aria-label="Filtrar por fecha" title="Filtrar por fecha" className="input h-10 w-auto rounded-full py-0" value={day} onChange={(e) => setDay(e.target.value)} />
        <select aria-label="Ordenar" className="input h-10 w-auto rounded-full py-0 pr-8" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
          <option value="date">Ordenar: fecha</option>
          <option value="priority">Ordenar: prioridad</option>
          <option value="title">Ordenar: título</option>
          <option value="created">Ordenar: más recientes</option>
        </select>
        {filtersOn && (
          <Button size="sm" variant="ghost" className="h-10" onClick={() => { setProject(''); setStatus(''); setPriority(''); setCategory(''); setDay(''); setQuery('') }}>
            Quitar filtros
          </Button>
        )}
        <IconButton label="Exportar a CSV" onClick={() => exportCsv('pendientes', list)} disabled={!list.length} className="disabled:opacity-30">
          <Download size={17} />
        </IconButton>
      </div>

      <section className="card px-5 py-2 sm:px-6">
        {tab !== 'hechos' && <QuickTaskInput date={quickDate} projectId={project || undefined} placeholder={tab === 'hoy' ? 'Añadir pendiente para hoy…' : 'Añadir pendiente…'} />}
        {list.length ? (
          <ul className="border-t border-line">{list.map((t) => <TaskLine key={t.id} task={t} showDate={tab !== 'hoy'} />)}</ul>
        ) : (
          <EmptyState
            compact={data.tasks.length > 0}
            title={data.tasks.length ? 'Nada por aquí' : 'Tu lista está despejada'}
            text={data.tasks.length ? 'No hay pendientes en esta vista.' : 'Anota lo que tienes en mente: liberar la cabeza también es autocuidado.'}
          />
        )}
      </section>
      {tab !== 'hechos' && homeDue(data).length > 0 && (
        <section className="card mt-5 px-5 py-4 sm:px-6">
          <p className="eyebrow mb-1">Del hogar · para hoy o atrasadas</p>
          <HomeDueList tasks={homeDue(data)} />
        </section>
      )}
    </SectionLayout>
  )
}
