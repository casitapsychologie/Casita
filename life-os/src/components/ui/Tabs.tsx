import { ChevronLeft, ChevronRight } from 'lucide-react'
import { IconButton } from './Button'
import { cn } from '@/lib/cn'
import { formatMonthYear } from '@/lib/dates'

/** Pestañas simples (control segmentado). */
export function Tabs<T extends string>({ value, onChange, options, label, className }: {
  value: T
  onChange: (v: T) => void
  options: readonly (readonly [T, string])[]
  label: string
  className?: string
}) {
  return (
    <div role="tablist" aria-label={label} className={cn('inline-flex max-w-full gap-1 overflow-x-auto rounded-full bg-ink/[0.05] p-1 text-sm', className)}>
      {options.map(([k, text]) => (
        <button
          key={k}
          type="button"
          role="tab"
          aria-selected={value === k}
          className={cn('shrink-0 rounded-full px-3.5 py-1.5 transition', value === k ? 'bg-paper shadow-sm' : 'text-ink-soft hover:text-ink')}
          onClick={() => onChange(k)}
        >
          {text}
        </button>
      ))}
    </div>
  )
}

export const monthLabel = (key: string) => formatMonthYear(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1)

export function shiftMonth(month: string, n: number) {
  const d = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1 + n, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

/** Navegación por meses («AAAA-MM») o años («AAAA»). */
export function PeriodNav({ value, onChange, className }: { value: string; onChange: (v: string) => void; className?: string }) {
  const isYear = value.length === 4
  const shift = (n: number) => onChange(isYear ? String(Number(value) + n) : shiftMonth(value, n))
  return (
    <div className={cn('flex items-center gap-1', className)}>
      <IconButton label={isYear ? 'Año anterior' : 'Mes anterior'} onClick={() => shift(-1)}><ChevronLeft size={18} /></IconButton>
      <h2 className="min-w-44 text-center font-serif text-[1.55rem] first-letter:uppercase" aria-live="polite">{isYear ? value : monthLabel(value)}</h2>
      <IconButton label={isYear ? 'Año siguiente' : 'Mes siguiente'} onClick={() => shift(1)}><ChevronRight size={18} /></IconButton>
    </div>
  )
}
