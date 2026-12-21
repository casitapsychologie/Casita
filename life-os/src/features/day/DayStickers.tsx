import { useLayoutEffect, useRef, useState } from 'react'
import { Smile, Wand2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Sticker, StickerPicker } from '@/components/stickers/Sticker'
import { formatLongDate } from '@/lib/dates'
import { useDailyPage } from './daily'
import { placedOf, toggleSticker } from './placed'

const TILT = [-6, 4, -3, 7, -5, 3, -7, 5]

/**
 * Bandeja de stickers de un día. En Mi día (`onDecorate`) solo muestra los que
 * aún no están pegados en la hoja; en el Calendario los muestra todos.
 */
export function DayStickers({ date, size = 56, decorating, onDecorate }: { date: string; size?: number; decorating?: boolean; onDecorate?: () => void }) {
  const all = placedOf(useDailyPage(date))
  const tray = onDecorate ? all.filter((p) => !p.a) : all
  const [open, setOpen] = useState(false)
  // Al decorar, la bandeja guarda su espacio aunque se vacíe: así la página no salta al pegar
  const list = useRef<HTMLUListElement>(null)
  const [room, setRoom] = useState(0)
  useLayoutEffect(() => setRoom(decorating ? (list.current?.offsetHeight ?? 0) : 0), [decorating, date])

  return (
    <div data-day-stickers={date}>
      {(tray.length > 0 || room > 0) && (
        <ul ref={list} style={{ minHeight: room }} className="mb-3 flex flex-wrap content-start items-center gap-2" aria-label={onDecorate ? 'Stickers sin pegar' : 'Stickers del día'}>
          {tray.map((p, i) => (
            <li key={p.k} data-tray={p.k} style={{ transform: `rotate(${TILT[i % 8]}deg)` }}>
              <Sticker id={p.s} size={size} />
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" icon={<Smile size={14} />} onClick={() => setOpen(true)}>
          {all.length ? 'Cambiar stickers' : 'Poner stickers'}
        </Button>
        {onDecorate && all.length > 0 && (
          <Button size="sm" variant="secondary" icon={<Wand2 size={14} />} onClick={onDecorate}>Decorar la página</Button>
        )}
      </div>
      <StickerPicker
        open={open}
        onClose={() => setOpen(false)}
        date={date}
        title={`Stickers · ${formatLongDate(date)}`}
        selected={all.map((p) => p.s)}
        onToggle={(id) => toggleSticker(date, all, id)}
      />
    </div>
  )
}
