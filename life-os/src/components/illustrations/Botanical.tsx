import { cn } from '@/lib/cn'

type Props = { className?: string; color?: string; variant?: 'branch' | 'sprig' | 'leaf' | 'bloom' }

/** Ilustraciones botánicas de línea fina (SVG propio). */
export function Botanical({ className, color = 'currentColor', variant = 'branch' }: Props) {
  const common = { fill: 'none', stroke: color, strokeWidth: 1.1, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  return (
    <svg viewBox="0 0 120 120" className={cn('pointer-events-none select-none', className)} aria-hidden="true">
      {variant === 'branch' && (
        <g {...common}>
          <path d="M18 108 C40 80, 58 58, 102 14" />
          <path d="M38 84 C30 74, 30 64, 36 56 C42 64, 43 75, 38 84Z" />
          <path d="M52 68 C60 60, 70 58, 80 60 C72 68, 62 71, 52 68Z" />
          <path d="M60 56 C54 46, 54 36, 60 28 C66 36, 66 47, 60 56Z" />
          <path d="M76 40 C84 34, 93 33, 101 36 C94 42, 85 44, 76 40Z" />
          <path d="M30 94 C22 92, 16 86, 14 78 C22 80, 28 86, 30 94Z" />
        </g>
      )}
      {variant === 'sprig' && (
        <g {...common}>
          <path d="M60 112 C60 80, 58 50, 60 10" />
          {[24, 40, 56, 72, 88].map((y, i) => (
            <g key={y}>
              <path d={`M60 ${y + 6} C${48 - i} ${y + 2}, ${42 - i} ${y - 6}, ${40 - i} ${y - 12} C${50 - i} ${y - 10}, 57 ${y - 2}, 60 ${y + 6}`} />
              <path d={`M60 ${y + 14} C${72 + i} ${y + 10}, ${78 + i} ${y + 2}, ${80 + i} ${y - 4} C${70 + i} ${y - 2}, 63 ${y + 6}, 60 ${y + 14}`} />
            </g>
          ))}
        </g>
      )}
      {variant === 'leaf' && (
        <g {...common}>
          <path d="M20 100 C20 50, 50 20, 100 20 C100 70, 70 100, 20 100Z" />
          <path d="M20 100 C45 75, 70 50, 100 20" />
          <path d="M40 80 L38 62 M55 66 L53 46 M70 52 L69 34 M40 80 L58 82 M55 66 L74 67 M70 52 L86 52" />
        </g>
      )}
      {variant === 'bloom' && (
        <g {...common}>
          <path d="M60 112 C60 90, 62 76, 60 60" />
          <path d="M60 86 C50 82, 44 74, 44 66 C54 68, 60 76, 60 86Z" />
          {[0, 72, 144, 216, 288].map((r) => (
            <ellipse key={r} cx="60" cy="38" rx="7" ry="15" transform={`rotate(${r} 60 52)`} />
          ))}
          <circle cx="60" cy="52" r="4" />
        </g>
      )}
    </svg>
  )
}
