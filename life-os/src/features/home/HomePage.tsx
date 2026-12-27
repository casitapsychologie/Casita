import { BackupReminder } from './BackupReminder'
import { MonthGarland } from '@/components/decor/MonthGarland'
import { useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDown, ArrowRight, ArrowUp, Cloud, EyeOff, ImagePlus, Plus, SlidersHorizontal } from 'lucide-react'
import { CASITAS, UNIVERSES } from '@/config/universes'
import { Botanical } from '@/components/illustrations/Botanical'
import { openEditor } from '@/components/records/editor'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/Primitives'
import { themeVars } from '@/components/layout/Theme'
import { deletePhoto, savePhoto, usePhotoUrl } from '@/data/photos'
import { nextImportant, openTasks, overdueTasks, tasksForDay, upcoming } from '@/data/selectors'
import { HOME_WIDGETS, updateSettings, useSettings, type WidgetKey } from '@/data/settings'
import { useData } from '@/data/store'
import type { AnyRecord } from '@/data/types'
import { cn } from '@/lib/cn'
import { diffDays, formatLongDate, greeting, relativeDay, todayISO } from '@/lib/dates'
import { toast } from '@/lib/toast'
import { AgendaList, GoalsInProgress, HabitCheckins, IntentionEditor, PrioritiesEditor, QuickTaskInput, TaskLine, WinsWidget } from '../day/widgets'
import { useWeather } from './weather'

type Span = 'full' | 'half' | 'third'

const SPAN: Record<WidgetKey, Span> = {
  intention: 'full', priorities: 'half', agenda: 'half', tasks: 'third', habits: 'third', wins: 'third', goals: 'half', nextEvent: 'half', universes: 'full',
}

function Widget({ title, eyebrow, link, children, className }: { title: string; eyebrow?: string; link?: { to: string; label: string }; children: ReactNode; className?: string }) {
  return (
    <section className={cn('card flex h-full flex-col p-5 sm:p-6', className)}>
      <header className="mb-3 flex items-baseline justify-between gap-3">
        <div>
          {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
          <h2 className="font-serif text-[1.5rem] leading-tight">{title}</h2>
        </div>
        {link && (
          <Link to={link.to} className="inline-flex shrink-0 items-center gap-1 text-xs text-ink-soft hover:text-ink">
            {link.label} <ArrowRight size={12} />
          </Link>
        )}
      </header>
      <div className="flex-1">{children}</div>
    </section>
  )
}

export function HomePage() {
  const settings = useSettings()
  const data = useData()
  const today = todayISO()
  const [customizing, setCustomizing] = useState(false)

  const order = settings.widgetOrder
  const visible = order.filter((k) => !settings.hiddenWidgets.includes(k))
  const hidden = order.filter((k) => settings.hiddenWidgets.includes(k))

  const move = (key: WidgetKey, dir: -1 | 1) => {
    const list = [...visible]
    const i = list.indexOf(key)
    const j = i + dir
    if (j < 0 || j >= list.length) return
    ;[list[i], list[j]] = [list[j], list[i]]
    updateSettings({ widgetOrder: [...list, ...hidden] })
  }
  const hide = (key: WidgetKey) => updateSettings({ hiddenWidgets: [...settings.hiddenWidgets, key] })
  const show = (key: WidgetKey) => updateSettings({ hiddenWidgets: settings.hiddenWidgets.filter((k) => k !== key) })

  const render = (key: WidgetKey): ReactNode => {
    switch (key) {
      case 'intention':
        return (
          <section className="relative overflow-hidden rounded-[var(--radius-card)] border border-line bg-paper px-6 py-6 sm:px-8" style={themeVars('nor')}>
            <Botanical variant="sprig" className="absolute -right-6 -top-6 h-36 w-36 text-[var(--u-ink)] opacity-25" />
            <p className="eyebrow mb-2">Intención del día</p>
            <IntentionEditor date={today} large />
          </section>
        )
      case 'priorities':
        return (
          <div style={themeVars('ango')} className="h-full">
            <Widget eyebrow="Hoy" title="Tres prioridades" link={{ to: '/dia-a-dia/mi-dia', label: 'Mi día' }}>
              <PrioritiesEditor date={today} />
            </Widget>
          </div>
        )
      case 'agenda': {
        const items = upcoming(data, 7).filter((i) => i.kind !== 'pendiente')
        return (
          <div style={themeVars('ango')} className="h-full">
            <Widget eyebrow="Próximos 7 días" title="Citas y eventos" link={{ to: '/dia-a-dia/calendario', label: 'Calendario' }}>
              {items.length ? (
                <AgendaList items={items.slice(0, 6)} />
              ) : (
                <EmptyState compact title="Agenda libre" text="No tienes citas en los próximos siete días." action={<Button size="sm" variant="secondary" onClick={() => openEditor({ collection: 'events' })} icon={<Plus size={14} />}>Agendar</Button>} />
              )}
            </Widget>
          </div>
        )
      }
      case 'tasks': {
        const todays = tasksForDay(data, today)
        const overdue = overdueTasks(data, today)
        const open = openTasks(data)
        const urgent = [...overdue, ...todays.filter((t) => !t.done)]
        // Si hoy no hay nada, muestra los siguientes pendientes abiertos (con fecha próxima o sin fecha)
        const list = (urgent.length ? urgent : open.filter((t) => !t.date || t.date > today).sort((a, b) => (a.date ?? '9999').localeCompare(b.date ?? '9999'))).slice(0, 5)
        return (
          <div style={themeVars('ango')} className="h-full">
            <Widget eyebrow="Pendientes" title={open.length ? `${open.length} por hacer` : 'Todo al día'} link={{ to: '/dia-a-dia/pendientes', label: 'Ver todos' }}>
              <p className="mb-2 text-xs text-ink-mute">
                {todays.filter((t) => t.done).length}/{todays.length} de hoy hechos{overdue.length ? ` · ${overdue.length} atrasados` : ''}
                {!urgent.length && list.length > 0 && ' · Lo que sigue:'}
              </p>
              <ul>{list.map((t) => <TaskLine key={t.id} task={t} showDate />)}</ul>
              <QuickTaskInput date={today} placeholder="Añadir para hoy…" />
            </Widget>
          </div>
        )
      }
      case 'habits':
        return (
          <div style={themeVars('valo')} className="h-full">
            <Widget eyebrow="Hoy" title="Mis hábitos" link={{ to: '/dia-a-dia/habitos', label: 'Ver hábitos' }}>
              <HabitCheckins compact />
            </Widget>
          </div>
        )
      case 'wins':
        return (
          <div style={themeVars('fray')} className="h-full">
            <Widget eyebrow="Hoy" title="Pequeñas victorias" link={{ to: '/dia-a-dia/mi-dia', label: 'Mi día' }}>
              <WinsWidget date={today} />
            </Widget>
          </div>
        )
      case 'goals':
        return (
          <div style={themeVars('soi')} className="h-full">
            <Widget eyebrow="En progreso" title="Mis objetivos" link={{ to: '/metas/seguimiento', label: 'Seguimiento' }}>
              <GoalsInProgress />
            </Widget>
          </div>
        )
      case 'nextEvent': {
        const next = nextImportant(data, today)
        return (
          <section className="relative overflow-hidden rounded-[var(--radius-card)] px-6 py-7 sm:px-10" style={{ background: CASITAS.fray.color, ...themeVars('fray') }}>
            <Botanical variant="bloom" className="absolute -bottom-4 right-4 h-40 w-40 text-[var(--u-ink)] opacity-30" />
            <p className="eyebrow mb-3 !text-[var(--u-ink)]">Próximo evento importante</p>
            {next ? (
              <button type="button" className="relative flex flex-wrap items-end gap-x-8 gap-y-2 text-left" onClick={() => openEditor({ collection: next.collection, id: next.id })}>
                <span className="font-serif text-[2.4rem] leading-none sm:text-[3rem]">{next.title}</span>
                <span className="pb-1 text-sm text-ink-soft">
                  {formatLongDate(next.date)} · <strong className="font-medium text-ink">{relativeDay(next.date)}</strong>
                  {diffDays(today, next.date) > 1 && ` (faltan ${diffDays(today, next.date)} días)`}
                </span>
              </button>
            ) : (
              <div className="relative">
                <p className="font-serif text-[2rem] italic leading-tight">Aún no hay fechas importantes</p>
                <p className="mt-2 max-w-md text-sm text-ink-soft">Marca un evento como importante, o agrega cumpleaños, aniversarios y viajes.</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button size="sm" variant="secondary" onClick={() => openEditor({ collection: 'events', initial: { important: true } })}>Evento importante</Button>
                  <Button size="sm" variant="secondary" onClick={() => openEditor({ collection: 'specialDates' })}>Fecha especial</Button>
                </div>
              </div>
            )}
          </section>
        )
      }
      case 'universes':
        return <UniverseTiles />
    }
  }

  return (
    <div className="animate-rise">
      <MonthGarland month={Number(today.slice(5, 7))} className="-mt-3 mb-2" />
      <Hero />
      <BackupReminder />

      <div className="mb-4 mt-10 flex items-center justify-between">
        <p className="eyebrow">Tu tablero</p>
        <Button size="sm" variant={customizing ? 'primary' : 'ghost'} icon={<SlidersHorizontal size={14} />} onClick={() => setCustomizing((v) => !v)}>
          {customizing ? 'Listo' : 'Personalizar'}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-6">
        {visible.map((key, i) => (
          <div key={key} className={cn('relative', SPAN[key] === 'full' && 'md:col-span-2 lg:col-span-6', SPAN[key] === 'half' && 'lg:col-span-3', SPAN[key] === 'third' && 'lg:col-span-2', key === 'wins' && 'md:col-span-2 lg:col-span-2')}>
            {customizing && (
              <div className="absolute right-3 top-3 z-10 flex gap-1 rounded-full border border-line bg-paper p-1 shadow-[var(--shadow-soft)]">
                <button type="button" aria-label="Subir" disabled={i === 0} onClick={() => move(key, -1)} className="rounded-full p-1.5 hover:bg-ink/5 disabled:opacity-30"><ArrowUp size={14} /></button>
                <button type="button" aria-label="Bajar" disabled={i === visible.length - 1} onClick={() => move(key, 1)} className="rounded-full p-1.5 hover:bg-ink/5 disabled:opacity-30"><ArrowDown size={14} /></button>
                <button type="button" aria-label="Ocultar" onClick={() => hide(key)} className="rounded-full p-1.5 hover:bg-ink/5"><EyeOff size={14} /></button>
              </div>
            )}
            <div className={cn('h-full', customizing && 'pointer-events-none select-none opacity-80 ring-2 ring-line-strong ring-offset-4 ring-offset-cream rounded-[var(--radius-card)]')}>{render(key)}</div>
          </div>
        ))}
      </div>

      {customizing && hidden.length > 0 && (
        <div className="mt-6 rounded-[var(--radius-card)] border border-dashed border-line-strong p-5">
          <p className="eyebrow mb-3">Widgets ocultos</p>
          <div className="flex flex-wrap gap-2">
            {hidden.map((k) => (
              <Button key={k} size="sm" variant="secondary" icon={<Plus size={14} />} onClick={() => show(k)}>
                {HOME_WIDGETS.find((w) => w.key === k)?.label}
              </Button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

/* ───────── Portada ───────── */

function Hero() {
  const settings = useSettings()
  const today = todayISO()
  const { url } = usePhotoUrl(settings.coverPhotoId)
  const weather = useWeather(settings.weather.enabled, settings.weather.lat, settings.weather.lon)
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  const pickCover = async (file?: File) => {
    if (!file) return
    setBusy(true)
    try {
      const id = await savePhoto(file)
      if (settings.coverPhotoId) void deletePhoto(settings.coverPhotoId)
      updateSettings({ coverPhotoId: id })
    } catch (err) {
      toast(err instanceof Error ? err.message : 'No se pudo guardar la foto.', 'error')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="grid gap-6 md:grid-cols-[1.25fr_1fr] lg:gap-10">
      <div className="flex flex-col justify-end pt-2 md:py-4 lg:py-6">
        <p className="eyebrow">{formatLongDate(today)}</p>
        <h1 className="mt-4 font-serif text-[3rem] font-normal leading-[0.98] sm:text-[4.4rem]">
          {greeting()}
          {settings.name ? (
            <>
              ,<br />
              <em className="font-normal">{settings.name}</em>
            </>
          ) : (
            '.'
          )}
        </h1>
        <p className="mt-5 max-w-md text-[0.95rem] leading-relaxed text-ink-soft">
          Mi vida, a mi manera. Este es tu espacio para ordenar el día con calma y mirar lejos con intención.
        </p>
        {!settings.name && (
          <Link to="/ajustes" className="mt-3 text-sm text-ink-soft underline underline-offset-4 hover:text-ink">
            ¿Cómo quieres que te llame?
          </Link>
        )}
        <div className="mt-6 flex flex-wrap items-center gap-3 text-sm text-ink-soft">
          {settings.weather.enabled ? (
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-3.5 py-1.5">
              <Cloud size={15} />
              {weather.loading
                ? 'Consultando el clima…'
                : weather.data
                  ? `${weather.data.temp}° · ${weather.data.description}${weather.data.max !== undefined ? ` · máx. ${weather.data.max}° mín. ${weather.data.min}°` : ''}`
                  : `Clima no disponible${weather.error ? ` (${weather.error})` : ''}`}
            </span>
          ) : (
            <Link to="/ajustes#meteorologia" className="inline-flex items-center gap-2 rounded-full border border-dashed border-line-strong px-3.5 py-1.5 hover:border-ink-soft">
              <Cloud size={15} /> Conectar meteorología
            </Link>
          )}
        </div>
      </div>

      <div className="relative aspect-[16/9] overflow-hidden rounded-[1.75rem] sm:aspect-[16/10] md:aspect-auto md:min-h-[20rem] lg:min-h-[22rem]">
        {url ? (
          <img src={url} alt="Tu foto de portada" className="h-full w-full object-cover" />
        ) : (
          <div className="grid h-full grid-cols-3 grid-rows-2">
            {Object.values(CASITAS).map((c, i) => (
              <div key={c.key} className="relative flex items-end p-3" style={{ background: c.color }}>
                <Botanical variant={(['branch', 'sprig', 'leaf', 'bloom', 'sprig', 'branch'] as const)[i]} className="absolute inset-3 h-auto w-auto opacity-40" color={c.ink} />
                <span className="relative font-serif text-sm italic" style={{ color: c.ink }}>{c.name}</span>
              </div>
            ))}
          </div>
        )}
        <input ref={input} type="file" accept="image/*" className="sr-only" tabIndex={-1} onChange={(e) => pickCover(e.target.files?.[0])} />
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-paper/90 px-3.5 py-2 text-xs font-medium shadow-sm backdrop-blur hover:bg-paper"
        >
          <ImagePlus size={14} />
          {busy ? 'Guardando…' : url ? 'Cambiar portada' : 'Añadir tu foto de portada'}
        </button>
      </div>
    </section>
  )
}

/* ───────── Seis universos ───────── */

function UniverseTiles() {
  const data = useData()
  return (
    <section>
      <div className="mb-4 mt-4 flex items-end justify-between">
        <h2 className="font-serif text-[2rem] leading-none">Mis seis universos</h2>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">
        {UNIVERSES.map((u) => {
          const c = CASITAS[u.casita]
          const count = u.sections.reduce((s, sec) => s + (sec.collection ? (data[sec.collection] as AnyRecord[]).length : 0), 0)
          return (
            <Link
              key={u.slug}
              to={`/${u.slug}`}
              className="group relative flex min-h-[10.5rem] flex-col justify-between overflow-hidden rounded-[var(--radius-card)] p-5 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)] sm:min-h-[12rem] sm:p-6"
              style={{ background: c.color }}
            >
              <Botanical variant="leaf" className="absolute -bottom-6 -right-6 h-28 w-28 opacity-25 transition group-hover:opacity-40" color={c.ink} />
              <div className="relative flex items-start justify-between">
                <span className="font-serif text-[2.2rem] italic leading-none" style={{ color: c.ink }}>{u.number}</span>
                <u.icon size={18} strokeWidth={1.5} style={{ color: c.ink }} />
              </div>
              <div className="relative">
                <h3 className="font-serif text-[1.4rem] leading-tight sm:text-[1.6rem]">{u.title}</h3>
                <p className="mt-1 hidden text-xs text-ink-soft sm:block">{u.tagline}</p>
                <p className="mt-2 text-[0.7rem] uppercase tracking-[0.16em]" style={{ color: c.ink }}>
                  {u.sections.length} secciones{count ? ` · ${count} registros` : ''}
                </p>
              </div>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

