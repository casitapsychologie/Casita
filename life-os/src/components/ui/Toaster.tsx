import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { dismissToast, subscribeToasts, type Toast } from '@/lib/toast'
import { cn } from '@/lib/cn'

export function Toaster() {
  const [items, setItems] = useState<Toast[]>([])
  useEffect(() => subscribeToasts(setItems), [])
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-6 lg:items-end lg:pr-6">
      {items.map((t) => (
        <div
          key={t.id}
          role={t.kind === 'error' ? 'alert' : 'status'}
          className={cn(
            'animate-rise pointer-events-auto flex max-w-md items-center gap-3 rounded-2xl border px-4 py-3 text-sm shadow-[var(--shadow-lift)]',
            t.kind === 'error' ? 'border-danger/30 bg-[#fbeeec] text-danger' : 'border-line bg-ink text-paper',
          )}
        >
          <span className="flex-1">{t.message}</span>
          {t.action && (
            <button className="font-medium underline underline-offset-4" onClick={() => { t.action!.run(); dismissToast(t.id) }}>
              {t.action.label}
            </button>
          )}
          <button aria-label="Cerrar aviso" onClick={() => dismissToast(t.id)} className="opacity-70 hover:opacity-100">
            <X size={15} />
          </button>
        </div>
      ))}
    </div>
  )
}
