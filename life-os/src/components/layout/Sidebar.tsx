import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { ChevronDown, Home, PanelLeftClose, PanelLeftOpen, Plus, Search, Settings, Star } from 'lucide-react'
import { CASITAS, TRANSVERSAL, UNIVERSES, sectionPath } from '@/config/universes'
import { updateSettings, useSettings } from '@/data/settings'
import { useStoreSnapshot } from '@/data/store'
import { cn } from '@/lib/cn'
import { CasitaLogo } from '../illustrations/CasitaLogo'
import { openQuickAdd } from './QuickAdd'
import { openSearch } from './SearchDialog'

const linkBase = 'flex items-center gap-3 rounded-xl px-3 py-2 text-[0.88rem] transition'
const linkIdle = 'text-ink-soft hover:bg-ink/[0.04] hover:text-ink'
const linkActive = 'bg-paper text-ink shadow-[var(--shadow-soft)]'

/** Contenido de navegación (compartido entre escritorio y el cajón del celular). */
export function NavContent({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const { pathname } = useLocation()
  const activeUniverse = UNIVERSES.find((u) => pathname.startsWith(`/${u.slug}`))?.slug
  const [open, setOpen] = useState<string | undefined>(activeUniverse)
  useEffect(() => setOpen(activeUniverse), [activeUniverse])

  return (
    <nav aria-label="Navegación principal" className="flex flex-col gap-1">
      <NavLink to="/" end onClick={onNavigate} className={({ isActive }) => cn(linkBase, isActive ? linkActive : linkIdle, collapsed && 'justify-center px-0')} title="Inicio">
        <Home size={17} strokeWidth={1.6} />
        {!collapsed && 'Inicio'}
      </NavLink>

      {!collapsed && <p className="eyebrow mb-1 mt-5 px-3">Mis universos</p>}
      {collapsed && <div className="rule my-3" />}

      {UNIVERSES.map((u) => {
        const c = CASITAS[u.casita]
        const isOpen = open === u.slug
        const isActive = activeUniverse === u.slug
        if (collapsed) {
          return (
            <NavLink key={u.slug} to={`/${u.slug}`} onClick={onNavigate} title={u.title} className={cn(linkBase, 'justify-center px-0', isActive ? linkActive : linkIdle)}>
              <span className="flex h-7 w-7 items-center justify-center rounded-lg text-[0.7rem] font-medium" style={{ background: c.color, color: c.ink }}>{u.number}</span>
            </NavLink>
          )
        }
        return (
          <div key={u.slug}>
            <div className={cn('flex items-center rounded-xl transition', isActive && !isOpen ? linkActive : '')}>
              <NavLink to={`/${u.slug}`} end onClick={onNavigate} className={({ isActive: exact }) => cn(linkBase, 'flex-1 pr-1', exact ? 'text-ink' : linkIdle)}>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[0.68rem] font-medium" style={{ background: c.color, color: c.ink }}>{u.number}</span>
                <span className="truncate">{u.title}</span>
              </NavLink>
              <button
                type="button"
                onClick={() => setOpen(isOpen ? undefined : u.slug)}
                aria-expanded={isOpen}
                aria-label={`${isOpen ? 'Ocultar' : 'Mostrar'} secciones de ${u.title}`}
                className="mr-1 rounded-lg p-1.5 text-ink-mute hover:bg-ink/5 hover:text-ink"
              >
                <ChevronDown size={15} className={cn('transition-transform', isOpen && 'rotate-180')} />
              </button>
            </div>
            {isOpen && (
              <ul className="mb-2 ml-[1.35rem] mt-0.5 border-l pl-3" style={{ borderColor: c.color }}>
                {u.sections.map((s) => (
                  <li key={s.slug}>
                    <NavLink
                      to={sectionPath(u, s)}
                      onClick={onNavigate}
                      className={({ isActive: a }) => cn('block rounded-lg px-2.5 py-1.5 text-[0.84rem] transition', a ? 'font-medium text-ink' : 'text-ink-soft hover:text-ink')}
                      style={({ isActive: a }) => (a ? { background: c.color } : undefined)}
                    >
                      {s.title}
                    </NavLink>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )
      })}

      {!collapsed && <p className="eyebrow mb-1 mt-5 px-3">Revisiones</p>}
      {collapsed && <div className="rule my-3" />}
      {TRANSVERSAL.map((t) => (
        <NavLink key={t.path} to={t.path} onClick={onNavigate} title={t.title} className={({ isActive }) => cn(linkBase, isActive ? linkActive : linkIdle, collapsed && 'justify-center px-0')}>
          <t.icon size={17} strokeWidth={1.6} />
          {!collapsed && t.title}
        </NavLink>
      ))}

      {!collapsed && <div className="rule my-4" />}
      <NavLink to="/favoritos" onClick={onNavigate} title="Favoritos" className={({ isActive }) => cn(linkBase, isActive ? linkActive : linkIdle, collapsed && 'justify-center px-0')}>
        <Star size={17} strokeWidth={1.6} />
        {!collapsed && 'Favoritos'}
      </NavLink>
      <NavLink to="/ajustes" onClick={onNavigate} title="Configuración" className={({ isActive }) => cn(linkBase, isActive ? linkActive : linkIdle, collapsed && 'justify-center px-0')}>
        <Settings size={17} strokeWidth={1.6} />
        {!collapsed && 'Configuración'}
      </NavLink>
    </nav>
  )
}

export function Sidebar() {
  const { sidebarCollapsed: collapsed } = useSettings()
  const { mode } = useStoreSnapshot()
  return (
    <aside
      className={cn(
        'sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-cream transition-[width] duration-300 lg:flex',
        collapsed ? 'w-[4.75rem]' : 'w-[17.5rem]',
      )}
    >
      <div className={cn('flex items-center pb-4 pt-6', collapsed ? 'flex-col gap-3 px-2' : 'justify-between px-5')}>
        <NavLink to="/" aria-label="Casita Life OS, ir al inicio">
          <CasitaLogo compact={collapsed} />
        </NavLink>
        <button
          type="button"
          onClick={() => updateSettings({ sidebarCollapsed: !collapsed })}
          className="rounded-lg p-1.5 text-ink-mute hover:bg-ink/5 hover:text-ink"
          aria-label={collapsed ? 'Expandir menú' : 'Contraer menú'}
          title={collapsed ? 'Expandir menú' : 'Contraer menú'}
        >
          {collapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
        </button>
      </div>

      <div className={cn('flex gap-2 pb-4', collapsed ? 'flex-col items-center px-2' : 'px-4')}>
        <button
          type="button"
          onClick={openSearch}
          className={cn('flex h-10 items-center gap-2 rounded-full border border-line bg-paper text-sm text-ink-mute transition hover:border-line-strong hover:text-ink-soft', collapsed ? 'w-10 justify-center' : 'min-w-0 flex-1 px-3.5')}
          aria-label="Buscar"
        >
          <Search size={15} />
          {!collapsed && (
            <>
              <span className="flex-1 text-left">Buscar</span>
              <kbd className="hidden whitespace-nowrap rounded border border-line px-1.5 text-[0.65rem] xl:inline">Ctrl K</kbd>
            </>
          )}
        </button>
        <button
          type="button"
          onClick={openQuickAdd}
          className={cn('flex h-10 items-center justify-center gap-1.5 rounded-full bg-ink text-sm font-medium text-paper transition hover:bg-ink/88', collapsed ? 'w-10' : 'px-4')}
          aria-label="Añadir"
          title="Añadir"
        >
          <Plus size={16} />
          {!collapsed && 'Añadir'}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 pb-6">
        <NavContent collapsed={collapsed} />
      </div>

      {!collapsed && (
        <div className="border-t border-line px-5 py-4 text-[0.72rem] text-ink-mute">
          <p className="font-serif text-sm italic text-ink-soft">Mi vida, a mi manera.</p>
          <p className="mt-1">{mode === 'cloud' ? 'Sincronizado en la nube' : 'Guardado en este dispositivo'}</p>
        </div>
      )}
    </aside>
  )
}
