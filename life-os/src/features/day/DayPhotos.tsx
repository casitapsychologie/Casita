import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, ImageOff, ImagePlus, Trash2 } from 'lucide-react'
import { Button, IconButton } from '@/components/ui/Button'
import { confirmAction } from '@/components/ui/Confirm'
import { Dialog } from '@/components/ui/Dialog'
import { deletePhoto, savePhoto, usePhotoUrl } from '@/data/photos'
import { store } from '@/data/store'
import { cn } from '@/lib/cn'
import { formatLongDate } from '@/lib/dates'
import { toast } from '@/lib/toast'
import { saveDaily, useDailyPage } from './daily'

export const MAX_DAY_PHOTOS = 6

const TILT = [-4, 3, -2, 4, -3, 2]
const photosNow = (date: string) => store.getSnapshot().data.dailyPages.find((p) => p.date === date)?.photos ?? []

/** Foto en miniatura con borde de polaroid. */
function Mini({ id, className, tilt = 0 }: { id: string; className?: string; tilt?: number }) {
  const { url, loading } = usePhotoUrl(id, true)
  return (
    <span data-mini={id} style={{ transform: `rotate(${tilt}deg)` }} className={cn('block shrink-0 overflow-hidden rounded-[3px] border-2 border-white bg-cream shadow-[0_1px_4px_rgba(74,58,48,0.28)]', className)}>
      {url && <img src={url} alt="" draggable={false} className="h-full w-full object-cover object-[50%_30%]" />}
      {!url && !loading && <span className="flex h-full items-center justify-center text-ink-mute"><ImageOff size={14} /></span>}
    </span>
  )
}

/** Fotos dentro de la casilla de un día: una en celular, dos en pantallas grandes, y cuántas más hay. */
export function CellPhotos({ photos, className }: { photos: string[]; className?: string }) {
  if (!photos.length) return null
  const more = (n: number, cls: string) => n > 0 && <span className={cn('absolute -right-2 top-0 rounded-full bg-ink px-1 py-0.5 text-[0.58rem] font-medium leading-none text-paper', cls)}>+{n}</span>
  return (
    <span data-cell-photos className={cn('pointer-events-none flex', className)}>
      <span className="relative flex">
      {photos.slice(0, 2).map((id, i) => <Mini key={id} id={id} tilt={TILT[i]} className={cn('h-7 w-7 sm:h-10 sm:w-10', i > 0 && '-ml-2 hidden sm:block')} />)}
      {more(photos.length - 1, 'sm:hidden')}
      {more(photos.length - 2, 'hidden sm:block')}
      </span>
    </span>
  )
}

/** Fotos del día seleccionado: agregar, ver en grande y quitar. */
export function DayPhotos({ date }: { date: string }) {
  const photos = useDailyPage(date)?.photos ?? []
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [openId, setOpenId] = useState<string>()
  useEffect(() => setOpenId(undefined), [date])

  const add = async (files: File[]) => {
    if (!files.length) return
    const room = MAX_DAY_PHOTOS - photosNow(date).length
    if (files.length > room) toast(`Caben hasta ${MAX_DAY_PHOTOS} fotos por día.`, 'error')
    setBusy(true)
    const saved: string[] = []
    try {
      for (const f of files.slice(0, Math.max(0, room))) saved.push(await savePhoto(f))
    } catch (err) {
      toast(err instanceof Error && err.message.endsWith('.') ? err.message : 'No se pudo guardar una de las fotos.', 'error')
    }
    try {
      if (saved.length) await saveDaily(date, { photos: [...photosNow(date), ...saved] })
    } catch {
      for (const id of saved) void deletePhoto(id)
      toast('No se pudieron guardar las fotos.', 'error')
    } finally {
      setBusy(false)
    }
  }

  const remove = async (id: string) => {
    const ok = await confirmAction({ title: '¿Quitar esta foto?', message: 'Se borra de Casita. La original sigue en tu galería, si la tienes allá.', confirmLabel: 'Quitar foto', danger: true })
    if (!ok) return
    try {
      await saveDaily(date, { photos: photosNow(date).filter((p) => p !== id) })
      setOpenId(undefined)
      void deletePhoto(id)
    } catch {
      toast('No se pudo quitar la foto.', 'error')
    }
  }

  return (
    <div data-day-photos={date}>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const files = [...(e.target.files ?? [])]
          e.target.value = '' // así se puede volver a elegir la misma
          void add(files)
        }}
      />
      {photos.length > 0 && (
        <ul className="mb-3 flex flex-wrap gap-2.5" aria-label="Fotos del día">
          {photos.map((id, i) => (
            <li key={id}>
              <button type="button" onClick={() => setOpenId(id)} aria-label={`Ver foto ${i + 1} de ${photos.length}`} className="block transition hover:brightness-95">
                <Mini id={id} tilt={TILT[i % 6]} className="h-[4.5rem] w-[4.5rem] border-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {photos.length < MAX_DAY_PHOTOS && (
        <Button size="sm" variant="secondary" icon={<ImagePlus size={14} />} disabled={busy} onClick={() => input.current?.click()}>
          {busy ? 'Guardando…' : photos.length ? 'Agregar más fotos' : 'Poner fotos'}
        </Button>
      )}
      <Viewer date={date} photos={photos} id={openId} onOpen={setOpenId} onRemove={remove} />
    </div>
  )
}

function Viewer({ date, photos, id, onOpen, onRemove }: { date: string; photos: string[]; id?: string; onOpen: (id?: string) => void; onRemove: (id: string) => void }) {
  const i = id ? photos.indexOf(id) : -1
  const { url, loading } = usePhotoUrl(i >= 0 ? id : undefined)
  const go = (n: number) => onOpen(photos[(i + n + photos.length) % photos.length])
  return (
    <Dialog
      open={i >= 0}
      onClose={() => onOpen(undefined)}
      size="lg"
      eyebrow={photos.length > 1 ? `Foto ${i + 1} de ${photos.length}` : 'Foto del día'}
      title={formatLongDate(date)}
      footer={
        <>
          <Button variant="ghost" className="mr-auto" icon={<Trash2 size={15} />} onClick={() => id && onRemove(id)}>Quitar foto</Button>
          {photos.length > 1 && (
            <>
              <IconButton label="Foto anterior" onClick={() => go(-1)}><ChevronLeft size={18} /></IconButton>
              <IconButton label="Foto siguiente" onClick={() => go(1)}><ChevronRight size={18} /></IconButton>
            </>
          )}
          <Button onClick={() => onOpen(undefined)}>Listo</Button>
        </>
      }
    >
      <div className="flex min-h-48 items-center justify-center">
        {url && <img src={url} alt={`Foto del ${formatLongDate(date)}`} className="max-h-[60dvh] max-w-full rounded-lg object-contain" />}
        {!url && !loading && <p className="text-sm text-ink-mute">Esta foto no está guardada en este dispositivo.</p>}
      </div>
    </Dialog>
  )
}
