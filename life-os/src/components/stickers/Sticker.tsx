import { useMemo, useState } from 'react'
import { Check, Plus, Trash2 } from 'lucide-react'
import { confirmAction } from '@/components/ui/Confirm'
import { useCollection } from '@/data/store'
import { toast } from '@/lib/toast'
import { Dialog } from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { Tabs } from '@/components/ui/Tabs'
import { cn } from '@/lib/cn'
import { addDays, formatDayMonth } from '@/lib/dates'
import { normalize } from '@/lib/text'
import { STICKER_CATEGORIES, STICKER_MAP, STICKERS, stickerDay, stickerImage, type StickerCategory, type StickerDef } from './art'
import { countUses, customRef, customTitle, isCustom, removeCustomSticker, useCustomSticker } from './custom'
import { StickerMaker } from './StickerMaker'

type StickerProps = { id: string; size?: number; className?: string; decorative?: boolean }

/** Un sticker, de la biblioteca o hecho por la usuaria. */
export function Sticker({ id, size = 40, className, decorative }: StickerProps) {
  const own = useCustomSticker(id)
  const src = own?.image ?? stickerImage(id)
  if (!src) return null
  return (
    <img
      src={src}
      alt={decorative ? '' : stickerLabel(id)}
      loading="lazy"
      width={size}
      height={size}
      draggable={false}
      data-sticker={id}
      style={{ width: className?.includes('w-') ? undefined : size, height: className?.includes('h-') ? undefined : size }}
      // Las fotos llevan borde blanco y una sombra suave; las acuarelas van como pintadas en la página
      className={cn('shrink-0 object-contain', own && 'drop-shadow-[0_1.5px_1.5px_rgba(74,58,48,0.28)]', className)}
    />
  )
}

export function stickerLabel(id?: string) {
  if (!id) return undefined
  return isCustom(id) ? customTitle(id) : STICKER_MAP[id]?.label
}

export type Occasion = { sticker: StickerDef; date: string }

/** Celebraciones con sticker que caen cerca de una fecha (de 3 días antes a 3 semanas después). */
export function upcomingOccasions(date: string): Occasion[] {
  const from = addDays(date, -3)
  const to = addDays(date, 21)
  const out: Occasion[] = []
  const years = new Set([Number(from.slice(0, 4)), Number(to.slice(0, 4))])
  for (const s of STICKERS) {
    if (!s.day || !s.occasion) continue
    for (const y of years) {
      const md = stickerDay(s, y)
      const iso = `${y}-${md}`
      if (md && iso >= from && iso <= to && !out.some((x) => x.sticker.occasion === s.occasion && x.date === iso)) out.push({ sticker: s, date: iso })
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date))
}

/** Stickers sugeridos para el mes de una fecha: primero las celebraciones cercanas. */
export function stickersForMonth(date: string): StickerDef[] {
  const month = Number(date.slice(5, 7))
  const near = upcomingOccasions(date).map((o) => o.sticker)
  const seasonal = STICKERS.filter((s) => s.months?.includes(month))
  return Array.from(new Set([...near, ...seasonal]))
}

type Tab = 'mes' | 'mios' | StickerCategory

/** Cuadrícula de stickers por categorías. `selected` marca los que ya están puestos. */
export function StickerGrid({ date, selected, onToggle, size = 64 }: { date: string; selected: string[]; onToggle: (id: string) => void; size?: number }) {
  const [tab, setTab] = useState<Tab>('mes')
  const monthly = useMemo(() => stickersForMonth(date), [date])
  const occasions = useMemo(() => upcomingOccasions(date), [date])
  const mine = useCollection('customStickers')
  const [query, setQuery] = useState('')
  const [making, setMaking] = useState(false)
  const q = normalize(query).trim()
  const own = mine.map((c) => ({ id: customRef(c.id), label: c.title, own: c.id }))
  // Al buscar se mira en toda la biblioteca, por nombre o por categoría
  const found = () => {
    const cats = STICKER_CATEGORIES.filter((c) => normalize(c.label).includes(q)).map((c) => c.key)
    return [...own.filter((s) => normalize(s.label).includes(q)), ...STICKERS.filter((s) => normalize(s.label).includes(q) || cats.includes(s.category))]
  }
  const list: { id: string; label: string; own?: string }[] = q ? found() : tab === 'mes' ? monthly : tab === 'mios' ? own : STICKERS.filter((s) => s.category === tab)
  const options = [['mes', 'Este mes'], ['mios', 'Mis stickers'], ...STICKER_CATEGORIES.map((c) => [c.key, c.label])] as [Tab, string][]

  const removeOwn = async (id: string, label: string) => {
    const n = countUses(customRef(id))
    const ok = await confirmAction({
      title: `¿Eliminar «${label}»?`,
      message: `${n ? `También se despegará de donde lo pusiste (${n} ${n === 1 ? 'lugar' : 'lugares'}). ` : ''}Esta acción no se puede deshacer.`,
      confirmLabel: 'Eliminar',
      danger: true,
    })
    if (!ok) return
    await removeCustomSticker(id)
    toast('Sticker eliminado.')
  }

  return (
    // El foco inicial va aquí y no al buscador: así no se abre el teclado del iPad
    <div className="flex flex-col gap-3 outline-none" tabIndex={-1} data-autofocus>
      <input type="search" className="input" aria-label="Buscar un sticker" placeholder="Buscar: arepa, viaje, francia…" value={query} onChange={(e) => setQuery(e.target.value)} />
      {!q && <Tabs value={tab} onChange={setTab} options={options} label="Categorías de stickers" className="sm:flex-wrap sm:rounded-3xl" />}
      {q && !list.length && <p className="text-sm text-ink-mute">No hay stickers con «{query.trim()}».</p>}
      {!q && tab === 'mes' && occasions.length > 0 && (
        <p className="text-xs text-ink-mute">
          Se acerca: {occasions.map((o) => `${o.sticker.occasion} (${formatDayMonth(o.date)})`).filter((v, i, a) => a.indexOf(v) === i).join(' · ')}
        </p>
      )}
      {!q && tab === 'mios' && (
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm" variant="secondary" icon={<Plus size={14} />} onClick={() => setMaking(true)}>Crear con una foto</Button>
          {!mine.length && <p className="text-sm text-ink-mute">Recorta a tu mascota, a tus amigas o lo que quieras, y pégalo en tus días.</p>}
        </div>
      )}
      {making && <StickerMaker onClose={() => setMaking(false)} />}
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-1.5" aria-label="Stickers">
        {list.map((s) => {
          const on = selected.includes(s.id)
          return (
            <li key={s.id}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onToggle(s.id)}
                className={cn('relative flex w-full flex-col items-center gap-1 rounded-2xl px-1 pb-1.5 pt-2 text-center transition', on ? 'bg-[var(--u-bg,#F5EDE5)] ring-2 ring-ink/70' : 'hover:bg-ink/[0.04]')}
              >
                <Sticker id={s.id} size={size} decorative />
                <span className="line-clamp-2 text-[0.7rem] leading-tight text-ink-soft">{s.label}</span>
                {on && (
                  <span className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-paper">
                    <Check size={12} aria-hidden />
                  </span>
                )}
              </button>
              {s.own && (
                <button type="button" onClick={() => void removeOwn(s.own!, s.label)} className="mx-auto flex items-center gap-1 rounded-full px-2 py-1.5 text-[0.7rem] text-ink-mute hover:text-danger" aria-label={`Eliminar el sticker ${s.label}`}>
                  <Trash2 size={11} aria-hidden /> Eliminar
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** Ventana para elegir stickers. Con `single`, elegir uno cierra la ventana. */
export function StickerPicker({ open, onClose, date, selected, onToggle, title = 'Stickers', single }: {
  open: boolean
  onClose: () => void
  date: string
  selected: string[]
  onToggle: (id: string) => void
  title?: string
  single?: boolean
}) {
  return (
    <Dialog open={open} onClose={onClose} title={title} eyebrow="Stickers" size="lg" footer={<Button onClick={onClose}>Listo</Button>}>
      <StickerGrid
        date={date}
        selected={selected}
        onToggle={(id) => {
          onToggle(id)
          if (single) onClose()
        }}
      />
    </Dialog>
  )
}
