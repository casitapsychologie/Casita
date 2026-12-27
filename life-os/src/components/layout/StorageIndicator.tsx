import { Link } from 'react-router-dom'
import { useLink } from '@/data/sync/controller'
import { useSyncStatus } from '@/data/sync/engine'
import { useSession } from '@/features/auth/session'
import { cn } from '@/lib/cn'

/** Indicador discreto de dónde se guardan los datos. */
export function StorageIndicator({ className, onNavigate }: { className?: string; onNavigate?: () => void }) {
  const link = useLink()
  const session = useSession()
  const sync = useSyncStatus()
  const active = Boolean(link && session?.user.id === link.userId)

  let text = 'Modo local · Datos guardados en este dispositivo'
  let dot = 'bg-ink/25'
  if (active) {
    if (sync.state === 'syncing') text = 'Sincronizando…'
    else if (sync.state === 'offline' || !sync.online) text = sync.pending ? `Sin conexión · ${sync.pending} cambios se subirán luego` : 'Sin conexión · todo guardado aquí'
    else if (sync.state === 'error') text = 'Sincronización en pausa · ver detalles'
    else text = 'Sincronizado entre tus dispositivos'
    dot = sync.state === 'error' ? 'bg-amber-500/70' : sync.state === 'offline' || !sync.online ? 'bg-ink/25' : 'bg-emerald-600/60'
  } else if (link) {
    text = 'Modo local · inicia sesión para sincronizar'
  }

  return (
    <Link to="/ajustes#mis-datos" onClick={onNavigate} className={cn('flex items-center gap-2 hover:text-ink', className)} data-testid="storage-indicator">
      <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', dot)} aria-hidden />
      <span>{text}</span>
    </Link>
  )
}
