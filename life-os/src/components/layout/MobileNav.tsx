import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { NavLink, useLocation } from 'react-router-dom'
import { Home, Menu, Plus, Search, Sun, X } from 'lucide-react'
import { cn } from '@/lib/cn'
import { CasitaLogo } from '../illustrations/CasitaLogo'
import { NavContent } from './Sidebar'
import { StorageIndicator } from './StorageIndicator'
import { openQuickAdd } from './QuickAdd'
import { openSearch } from './SearchDialog'

export function MobileTopBar() {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line/70 bg-cream/90 px-4 pb-2.5 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur lg:hidden">
      <NavLink to="/" aria-label="Ir al inicio">
        <CasitaLogo />
      </NavLink>
      <button type="button" onClick={openSearch} aria-label="Buscar" className="flex h-10 w-10 items-center justify-center rounded-full text-ink-soft hover:bg-ink/5">
        <Search size={19} />
      </button>
    </header>
  )
}

/** Barra inferior para usar con una sola mano. */
export function MobileNav() {
  const [drawer, setDrawer] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setDrawer(false), [pathname])

  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!drawer) return
    const previous = document.activeElement as HTMLElement | null
    requestAnimationFrame(() => panel.current?.querySelector<HTMLElement>('a, button')?.focus())
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawer(false)
      if (e.key === 'Tab' && panel.current) {
        const f = panel.current.querySelectorAll<HTMLElement>('a, button')
        const first = f[0]
        const last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      previous?.focus?.()
    }
  }, [drawer])

  const item = 'flex flex-1 flex-col items-center justify-center gap-1 py-2 text-[0.68rem]'
  return (
    <>
      <nav aria-label="Navegación rápida" className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 backdrop-blur lg:hidden">
        <div className="mx-auto flex h-16 max-w-md items-stretch px-2">
          <NavLink to="/" end className={({ isActive }) => cn(item, isActive ? 'text-ink' : 'text-ink-mute')}>
            <Home size={20} strokeWidth={1.6} />
            Inicio
          </NavLink>
          <NavLink to="/dia-a-dia/mi-dia" className={({ isActive }) => cn(item, isActive ? 'text-ink' : 'text-ink-mute')}>
            <Sun size={20} strokeWidth={1.6} />
            Mi día
          </NavLink>
          <div className="flex flex-1 items-center justify-center">
            <button type="button" onClick={openQuickAdd} aria-label="Añadir" className="-mt-7 flex h-14 w-14 items-center justify-center rounded-full bg-ink text-paper shadow-[var(--shadow-lift)] active:scale-95">
              <Plus size={24} />
            </button>
          </div>
          <button type="button" onClick={openSearch} className={cn(item, 'text-ink-mute')}>
            <Search size={20} strokeWidth={1.6} />
            Buscar
          </button>
          <button type="button" onClick={() => setDrawer(true)} className={cn(item, drawer ? 'text-ink' : 'text-ink-mute')} aria-expanded={drawer} aria-label="Abrir menú">
            <Menu size={20} strokeWidth={1.6} />
            Menú
          </button>
        </div>
      </nav>

      {drawer &&
        createPortal(
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menú">
            <div className="absolute inset-0 bg-ink/25" onClick={() => setDrawer(false)} />
            <div ref={panel} className="animate-rise safe-bottom absolute inset-x-0 bottom-0 flex max-h-[88dvh] flex-col rounded-t-[1.75rem] bg-cream shadow-[var(--shadow-lift)]">
              <div className="flex items-center justify-between px-5 pb-2 pt-4">
                <CasitaLogo />
                <button type="button" onClick={() => setDrawer(false)} aria-label="Cerrar menú" className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-ink/5">
                  <X size={19} />
                </button>
              </div>
              <div className="overflow-y-auto px-3 pb-6">
                <NavContent onNavigate={() => setDrawer(false)} />
                <StorageIndicator className="mt-4 px-3 text-[0.72rem] text-ink-mute" onNavigate={() => setDrawer(false)} />
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
