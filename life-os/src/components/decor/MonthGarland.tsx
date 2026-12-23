import { Sticker } from '@/components/stickers/Sticker'
import { useSettings } from '@/data/settings'
import { cn } from '@/lib/cn'
import { decorOf } from './months'

/** Altura de la cuerda (0–1) en cada punto: dos curvas suaves entre tres nudos. */
const sag = (t: number) => {
  const u = (t * 2) % 1
  return 4 * u * (1 - u)
}
/** Posición horizontal de cada adorno; en celular se muestran cinco y en pantallas anchas, nueve. */
const SPOTS = [0.055, 0.17, 0.28, 0.39, 0.5, 0.61, 0.72, 0.83, 0.945]
const ORDER = [0, 3, 1, 4, 2, 0, 3, 1, 4]

/** Guirnalda del mes: solo decora, no se puede tocar y se apaga en Configuración. */
export function MonthGarland({ month, className, always }: { month: number; className?: string; always?: boolean }) {
  const { monthDecor } = useSettings()
  if (!monthDecor && !always) return null
  const d = decorOf(month)
  return (
    <div aria-hidden data-garland={month} className={cn('pointer-events-none relative h-[4.75rem] select-none', className)}>
      <svg viewBox="0 0 100 24" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-6 w-full">
        <path d="M0 2 Q25 38 50 2 Q75 38 100 2" fill="none" stroke={d.string} strokeWidth={1.6} vectorEffect="non-scaling-stroke" strokeLinecap="round" />
      </svg>
      {SPOTS.map((x, i) => (
        <span
          key={x}
          className={cn('absolute flex -translate-x-1/2 flex-col items-center', i % 2 === 1 && 'max-sm:hidden')}
          style={{ left: `${x * 100}%`, top: 2 + sag(x) * 18 }}
        >
          <span className="garland-swing flex flex-col items-center" style={{ animationDelay: `${-i * 0.7}s` }}>
            <span className="block w-px" style={{ height: 7, background: d.string }} />
            <Sticker id={d.items[ORDER[i]]} size={42} decorative className="-mt-1" />
          </span>
        </span>
      ))}
    </div>
  )
}
