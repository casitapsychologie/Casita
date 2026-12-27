import type { Repeat } from '@/data/types'
import { isRecurring } from '@/lib/recurrence'
import { addDays, parseISODate } from '@/lib/dates'

/**
 * Alarma para el Calendario del dispositivo, en formato iCalendar (RFC 5545).
 * Una app web cerrada no puede sonar; el Calendario sí. Todo se arma en el
 * dispositivo: no pasa por ningún servidor.
 */
export type AlarmTarget = {
  id: string
  title: string
  date: string
  time?: string
  endTime?: string
  endDate?: string
  place?: string
  repeat?: Repeat
  repeatUntil?: string
}

/** Con hora: minutos antes. Sin hora: días antes y a qué hora avisar. */
export type AlarmWhen = { minutes: number } | { days: number; at: string }

const mins = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5))
const compact = (iso: string) => iso.replace(/-/g, '')
const stamp = (date: string, minutes: number) => `${compact(date)}T${String(Math.floor(minutes / 60)).padStart(2, '0')}${String(minutes % 60).padStart(2, '0')}00`
const escape = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')

/** Minutos entre el inicio del evento (o la medianoche, si es de todo el día) y la alarma. */
function offset(when: AlarmWhen): number {
  return 'minutes' in when ? -when.minutes : mins(when.at) - when.days * 1440
}

/** Momento en que sonará la primera vez. */
export function alarmDate(t: AlarmTarget, when: AlarmWhen): Date {
  const d = parseISODate(t.date)
  d.setHours(0, (t.time ? mins(t.time) : 0) + offset(when), 0, 0)
  return d
}

function rrule(t: AlarmTarget): string | undefined {
  if (!isRecurring(t.repeat)) return undefined
  const day = Number(t.date.slice(8, 10))
  // Como en Casita: si el mes no tiene ese día, cae en el último
  const lastDays = (from: number) => `BYMONTHDAY=${Array.from({ length: day - from + 1 }, (_, i) => from + i).join(',')};BYSETPOS=-1`
  let rule = { diaria: 'FREQ=DAILY', semanal: 'FREQ=WEEKLY', mensual: 'FREQ=MONTHLY', anual: 'FREQ=YEARLY' }[t.repeat]
  if (t.repeat === 'mensual' && day > 28) rule += `;${lastDays(28)}`
  if (t.repeat === 'anual' && t.date.slice(5) === '02-29') rule += `;BYMONTH=2;${lastDays(28)}`
  if (t.repeatUntil) rule += `;UNTIL=${t.time ? stamp(t.repeatUntil, 1439) : compact(t.repeatUntil)}`
  return rule
}

/** Las líneas no pueden pasar de 75 bytes; no se parte ninguna letra por la mitad. */
function fold(line: string): string {
  const enc = new TextEncoder()
  let out = ''
  let size = 0
  for (const ch of line) {
    const n = enc.encode(ch).length
    if (size + n > 74) {
      out += '\r\n '
      size = 1
    }
    out += ch
    size += n
  }
  return out
}

export function buildIcs(t: AlarmTarget, when: AlarmWhen, now = new Date()): string {
  const lastDay = t.endDate && t.endDate > t.date ? t.endDate : t.date
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Casita//Casita Life OS//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT']
  lines.push(`UID:${t.id}@casita-life-os`, `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d+/g, '')}`)
  if (t.time) {
    // Hora «flotante»: suena a esa hora del reloj. Sin hora de fin se reserva una hora.
    const start = mins(t.time)
    let endDay = lastDay
    let end = t.endTime ? mins(t.endTime) : lastDay > t.date ? 1439 : start + 60
    if (lastDay === t.date && end <= start) end = start + 60
    if (end >= 1440) {
      end -= 1440
      endDay = addDays(endDay, 1)
    }
    lines.push(`DTSTART:${stamp(t.date, start)}`, `DTEND:${stamp(endDay, end)}`)
  } else {
    lines.push(`DTSTART;VALUE=DATE:${compact(t.date)}`, `DTEND;VALUE=DATE:${compact(addDays(lastDay, 1))}`)
  }
  const rule = rrule(t)
  if (rule) lines.push(`RRULE:${rule}`)
  lines.push(`SUMMARY:${escape(t.title)}`)
  if (t.place) lines.push(`LOCATION:${escape(t.place)}`)
  const o = offset(when)
  lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escape(t.title)}`, `TRIGGER:${o < 0 ? '-' : ''}PT${Math.abs(o)}M`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR')
  return lines.map(fold).join('\r\n') + '\r\n'
}
