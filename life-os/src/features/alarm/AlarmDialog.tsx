import { useState } from 'react'
import { AlarmClock, CalendarPlus, Share } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { cn } from '@/lib/cn'
import { formatLongDate, formatTime, toISODate } from '@/lib/dates'
import { downloadFile } from '@/lib/export'
import { isRecurring, REPEAT_LABELS } from '@/lib/recurrence'
import { toast } from '@/lib/toast'
import { closeAlarm, useAlarmRequest } from './alarm'
import { alarmDate, buildIcs, type AlarmTarget, type AlarmWhen } from './ics'

const TIMED: [string, number][] = [['A la hora', 0], ['10 min antes', 10], ['30 min antes', 30], ['1 hora antes', 60], ['2 horas antes', 120], ['1 día antes', 1440]]
const ALL_DAY: [string, number][] = [['El mismo día', 0], ['Un día antes', 1], ['Una semana antes', 7]]

/** iPhone y iPad (el iPad se presenta como Mac con pantalla táctil). */
const isAppleMobile = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)

export function AlarmHost() {
  const target = useAlarmRequest()
  return target ? <AlarmDialog key={target.id} target={target} /> : null
}

function AlarmDialog({ target }: { target: AlarmTarget }) {
  const [title, setTitle] = useState(target.title)
  const [choice, setChoice] = useState(target.time ? 30 : 0)
  const [at, setAt] = useState('09:00')
  const apple = isAppleMobile()
  const when: AlarmWhen = target.time ? { minutes: choice } : { days: choice, at: at || '09:00' }
  const rings = alarmDate(target, when)
  const recurring = isRecurring(target.repeat)
  const past = !recurring && rings.getTime() <= Date.now()
  const ics = buildIcs({ ...target, title: title.trim() || target.title }, when)
  const hhmm = `${String(rings.getHours()).padStart(2, '0')}:${String(rings.getMinutes()).padStart(2, '0')}`

  const share = async () => {
    const file = new File([ics], 'alarma-casita.ics', { type: 'text/calendar' })
    if (apple && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] })
      } catch (err) {
        if ((err as Error).name !== 'AbortError') toast('No se pudo compartir el archivo.', 'error')
      }
      return
    }
    downloadFile('alarma-casita.ics', ics, 'text/calendar;charset=utf-8')
    toast('Archivo descargado. Ábrelo para agregarlo a tu calendario.', 'success')
  }

  return (
    <Dialog
      open
      onClose={closeAlarm}
      eyebrow="Alarma"
      title={target.title}
      footer={<Button variant="ghost" onClick={closeAlarm}>Cerrar</Button>}
    >
      <div className="flex flex-col gap-5">
        <p className="text-sm text-ink-soft">
          {formatLongDate(target.date)}{target.time ? `, ${formatTime(target.time)}` : ''}{recurring ? ` · ${REPEAT_LABELS[target.repeat!]}` : ''}
        </p>
        <div>
          <p className="mb-2 text-sm font-medium">¿Cuándo te aviso?</p>
          <div role="radiogroup" aria-label="¿Cuándo te aviso?" className="flex flex-wrap gap-2">
            {(target.time ? TIMED : ALL_DAY).map(([label, n]) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={choice === n}
                data-autofocus={choice === n || undefined}
                onClick={() => setChoice(n)}
                className={cn('min-h-10 rounded-full border px-4 text-sm transition', choice === n ? 'border-ink bg-ink text-paper' : 'border-line text-ink-soft hover:border-ink-soft')}
              >
                {label}
              </button>
            ))}
          </div>
          {!target.time && (
            <label className="mt-3 flex items-center gap-3 text-sm">
              A las
              <input type="time" className="input w-36" value={at} onChange={(e) => setAt(e.target.value)} />
            </label>
          )}
        </div>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Lo que dirá el aviso
          <input type="text" className="input font-normal" value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        <p data-alarm-when className={cn('flex items-center gap-2 rounded-xl px-4 py-3 text-sm', past ? 'bg-danger/10 text-danger' : 'bg-cream')}>
          <AlarmClock size={17} className="shrink-0" />
          {past ? 'Ese momento ya pasó. Elige un aviso más cercano.' : `${recurring ? 'Te avisa cada vez, empezando el' : 'Te avisa el'} ${formatLongDate(toISODate(rings)).toLowerCase()}, ${formatTime(hhmm)}`}
        </p>
        {!past && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap gap-2">
              {apple && (
                <a
                  href={`data:text/calendar;charset=utf-8,${encodeURIComponent(ics)}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-medium text-paper"
                >
                  <CalendarPlus size={16} /> Abrir en Calendario
                </a>
              )}
              <Button variant={apple ? 'secondary' : 'primary'} icon={apple ? <Share size={16} /> : <CalendarPlus size={16} />} onClick={() => void share()}>
                {apple ? 'Guardar como archivo' : 'Descargar para mi calendario'}
              </Button>
            </div>
            <p className="text-xs leading-relaxed text-ink-mute">
              {apple
                ? 'Toca «Abrir en Calendario» y luego «Añadir». Si no se abre, usa «Guardar como archivo», elige «Guardar en Archivos» y toca el archivo allá. '
                : 'Abre el archivo descargado con tu aplicación de calendario. '}
              La alarma queda lista solo cuando la añades al Calendario, y suena aunque Casita esté cerrada. Si después cambias o borras esto en Casita, cámbialo también allá. El aviso, la fecha y el lugar quedan en tu Calendario; si lo usas con iCloud u otra cuenta, también se guardan ahí.
            </p>
          </div>
        )}
      </div>
    </Dialog>
  )
}
