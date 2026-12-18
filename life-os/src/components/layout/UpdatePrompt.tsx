import { useRegisterSW } from 'virtual:pwa-register/react'
import { Button } from '../ui/Button'

/** Aviso cuando hay una nueva versión de la app instalada (PWA). */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()
  if (!needRefresh) return null
  return (
    <div role="status" className="fixed inset-x-4 bottom-24 z-[60] mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-line bg-paper px-4 py-3 text-sm shadow-[var(--shadow-lift)] lg:bottom-6 lg:left-auto lg:right-6">
      <span className="flex-1">Hay una nueva versión de Casita.</span>
      <Button size="sm" variant="ghost" onClick={() => setNeedRefresh(false)}>Luego</Button>
      <Button size="sm" onClick={() => updateServiceWorker(true)}>Actualizar</Button>
    </div>
  )
}
