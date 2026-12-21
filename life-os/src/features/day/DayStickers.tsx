import { useState } from 'react'
import { Smile } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Sticker, StickerPicker } from '@/components/stickers/Sticker'
import { toast } from '@/lib/toast'
import { formatLongDate } from '@/lib/dates'
import { saveDaily, useDailyPage } from './daily'

export const MAX_DAY_STICKERS = 8

/** Stickers de un día: se guardan en la página del día, en este dispositivo (y se sincronizan si activas la sincronización). */
export function DayStickers({ date, size = 56 }: { date: string; size?: number }) {
  const page = useDailyPage(date)
  const stickers = page?.stickers ?? []
  const [open, setOpen] = useState(false)

  const toggle = (id: string) => {
    const has = stickers.includes(id)
    if (!has && stickers.length >= MAX_DAY_STICKERS) {
      toast(`Caben hasta ${MAX_DAY_STICKERS} stickers por día. Quita uno para poner otro.`, 'error')
      return
    }
    void saveDaily(date, { stickers: has ? stickers.filter((s) => s !== id) : [...stickers, id] })
  }

  return (
    <div data-day-stickers={date}>
      {stickers.length > 0 && (
        <ul className="mb-3 flex flex-wrap items-center gap-2" aria-label="Stickers del día">
          {stickers.map((id, i) => (
            <li key={id} style={{ transform: `rotate(${[-6, 4, -3, 7, -5, 3, -7, 5][i % 8]}deg)` }}>
              <Sticker id={id} size={size} />
            </li>
          ))}
        </ul>
      )}
      <Button size="sm" variant="secondary" icon={<Smile size={14} />} onClick={() => setOpen(true)}>
        {stickers.length ? 'Cambiar stickers' : 'Poner stickers'}
      </Button>
      <StickerPicker
        open={open}
        onClose={() => setOpen(false)}
        date={date}
        title={`Stickers · ${formatLongDate(date)}`}
        selected={stickers}
        onToggle={toggle}
      />
    </div>
  )
}
