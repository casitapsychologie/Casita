import type { ReactNode } from 'react'
import { Check, Hammer } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Botanical } from '../illustrations/Botanical'

export function Spinner({ className }: { className?: string }) {
  return <span className={cn('inline-block h-5 w-5 animate-spin rounded-full border-2 border-line-strong border-t-ink-soft', className)} aria-label="Cargando" />
}

export function Progress({ value, className, label }: { value: number; className?: string; label?: string }) {
  const v = Math.max(0, Math.min(100, Math.round(value)))
  return (
    <div className={cn('h-1.5 w-full overflow-hidden rounded-full bg-line', className)} role="progressbar" aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <div className="h-full rounded-full bg-[var(--u-ink)] transition-[width] duration-500" style={{ width: `${v}%` }} />
    </div>
  )
}

export function Tag({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('inline-flex items-center rounded-full bg-ink/[0.05] px-2.5 py-0.5 text-[0.72rem] text-ink-soft', className)}>{children}</span>
}

/** Casilla redonda estilo bullet journal. */
export function CheckCircle({ checked, onChange, label, className, disabled }: { checked: boolean; onChange: () => void; label: string; className?: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      className={cn(
        'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition',
        checked ? 'border-[var(--u-ink)] bg-[var(--u-ink)] text-paper' : 'border-line-strong bg-paper hover:border-ink-soft',
        'disabled:cursor-not-allowed disabled:opacity-40',
        className,
      )}
    >
      {checked && <Check size={14} strokeWidth={2.5} />}
    </button>
  )
}

export function EmptyState({ title, text, action, variant = 'sprig', compact }: { title: string; text: string; action?: ReactNode; variant?: 'branch' | 'sprig' | 'leaf' | 'bloom'; compact?: boolean }) {
  return (
    <div className={cn('flex flex-col items-center text-center', compact ? 'py-6' : 'py-14')}>
      {!compact && <Botanical variant={variant} className="mb-4 h-20 w-20 text-[var(--u-ink)] opacity-60" />}
      <h3 className={cn('font-serif italic', compact ? 'text-xl' : 'text-[1.75rem]')}>{title}</h3>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-soft">{text}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

/** Indica con honestidad que una función aún no está construida. */
export function PendingNote({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn('flex items-start gap-2 rounded-xl border border-dashed border-line-strong px-3.5 py-2.5 text-[0.8rem] text-ink-mute', className)}>
      <Hammer size={14} className="mt-0.5 shrink-0" />
      <span>
        <strong className="font-medium text-ink-soft">Pendiente de desarrollo · </strong>
        {children}
      </span>
    </p>
  )
}

export function SectionTitle({ eyebrow, title, action, className }: { eyebrow?: string; title: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('mb-4 flex items-end justify-between gap-4', className)}>
      <div>
        {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
        <h2 className="font-serif text-[1.6rem] leading-tight">{title}</h2>
      </div>
      {action}
    </div>
  )
}

export function Stat({ label, value, hint, className }: { label: string; value: ReactNode; hint?: ReactNode; className?: string }) {
  return (
    <div className={cn('min-w-0', className)}>
      <p className="eyebrow">{label}</p>
      <p className="mt-1.5 truncate font-serif text-[2rem] leading-none">{value}</p>
      {hint && <p className="mt-1.5 text-xs text-ink-mute">{hint}</p>}
    </div>
  )
}
