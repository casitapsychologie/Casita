import { CASITAS } from '@/config/universes'
import { cn } from '@/lib/cn'

/** Monograma: seis casitas en los colores de identidad. */
export function CasitaMark({ className }: { className?: string }) {
  const colors = Object.values(CASITAS)
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      {colors.map((c, i) => {
        const x = (i % 3) * 15 + 2
        const y = Math.floor(i / 3) * 20 + 6
        return (
          <g key={c.key}>
            <path d={`M${x} ${y + 7} L${x + 7} ${y} L${x + 14} ${y + 7} V${y + 18} H${x} Z`} fill={c.color} stroke={c.ink} strokeWidth="0.9" strokeLinejoin="round" />
          </g>
        )
      })}
    </svg>
  )
}

export function CasitaLogo({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <CasitaMark className="h-8 w-8 shrink-0" />
      {!compact && (
        <span className="leading-none">
          <span className="block font-serif text-[1.35rem] font-semibold tracking-tight">Casita</span>
          <span className="mt-0.5 block text-[0.58rem] font-medium uppercase tracking-[0.3em] text-ink-mute">Life OS</span>
        </span>
      )}
    </span>
  )
}
