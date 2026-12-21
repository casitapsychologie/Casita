import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '@/lib/cn'
import { IconButton } from './Button'

type Props = {
  open: boolean
  onClose: () => void
  title: string
  eyebrow?: string
  children: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg'
  style?: CSSProperties
}

/** Diálogos abiertos, en orden: el teclado solo le responde al de encima. */
const stack: symbol[] = []

/** Diálogo accesible: hoja inferior en celular, ventana centrada en escritorio. */
export function Dialog({ open, onClose, title, eyebrow, children, footer, size = 'md', style }: Props) {
  const panel = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    const me = Symbol('dialog')
    stack.push(me)
    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== me) return
      if (e.key === 'Escape') closeRef.current()
      if (e.key === 'Tab' && panel.current) {
        const f = panel.current.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
        if (!f.length) return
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
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    requestAnimationFrame(() => {
      // Si ya se está escribiendo en otro campo, no se le quita el cursor
      if (panel.current?.contains(document.activeElement) && document.activeElement !== panel.current) return
      const target = panel.current?.querySelector<HTMLElement>('[data-autofocus], input, textarea, select')
      target?.focus()
    })
    return () => {
      // Se retira al final del turno: si no, un mismo Escape cerraría también el de abajo
      document.removeEventListener('keydown', onKey)
      setTimeout(() => stack.splice(stack.indexOf(me), 1))
      document.body.style.overflow = overflow
      previous?.focus?.()
    }
  }, [open])

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6" role="presentation" style={style}>
      <div className="absolute inset-0 bg-ink/25 backdrop-blur-[2px]" onClick={onClose} />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={cn(
          'animate-rise relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[1.75rem] border border-line bg-paper shadow-[var(--shadow-lift)] sm:rounded-[1.5rem]',
          size === 'sm' && 'sm:max-w-md',
          size === 'md' && 'sm:max-w-xl',
          size === 'lg' && 'sm:max-w-3xl',
        )}
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-line-strong sm:hidden" />
        <header className="flex items-start justify-between gap-4 px-6 pb-3 pt-4 sm:pt-6">
          <div>
            {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
            <h2 className="font-serif text-[1.7rem] leading-tight">{title}</h2>
          </div>
          <IconButton label="Cerrar" onClick={onClose} className="-mr-2 -mt-1">
            <X size={18} />
          </IconButton>
        </header>
        <div className="flex-1 overflow-y-auto px-6 pb-6">{children}</div>
        {footer && <footer className="safe-bottom flex flex-wrap items-center justify-end gap-2 border-t border-line bg-cream/60 px-6 py-4">{footer}</footer>}
      </div>
    </div>,
    document.body,
  )
}
