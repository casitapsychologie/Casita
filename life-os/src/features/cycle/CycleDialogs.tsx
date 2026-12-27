import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { NotebookPen, StickyNote, Trash2 } from 'lucide-react'
import {
  APPETITE_LEVELS, CYCLE_GROUPS, DIGESTION_SIGNS, FLOW_COLORS, FLOW_LEVELS, LEVEL_LABELS, MUCUS_TYPES, OVULATION_SIGNS, SYMPTOM_LABELS,
} from '@/config/collections'
import { openEditor, registerEditorOverride } from '@/components/records/editor'
import { Button } from '@/components/ui/Button'
import { confirmAction } from '@/components/ui/Confirm'
import { Dialog } from '@/components/ui/Dialog'
import { store, useData } from '@/data/store'
import type { CycleDay } from '@/data/types'
import { cn } from '@/lib/cn'
import { formatLongDate, todayISO } from '@/lib/dates'
import { toast } from '@/lib/toast'
import { dayInfo } from './cycleMath'
import { dayLog, saveCycleDay, savePeriod } from './cycleData'
import { PHASES } from './phases'

/* ───────── Controlador global ───────── */

type Req = { kind: 'day'; date: string } | { kind: 'period'; id?: string; start?: string } | null
let current: Req = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/** Abre el registro diario de una fecha (crea o edita el único registro de ese día). */
export function openCycleDay(date: string) {
  current = { kind: 'day', date }
  emit()
}

/** Abre el formulario de una menstruación (nueva o existente). */
export function openPeriodForm(id?: string, start?: string) {
  current = { kind: 'period', id, start }
  emit()
}

// Búsqueda, favoritos y otros accesos abren los formularios propios de Mi ciclo
registerEditorOverride('cycleDays', (req) => {
  const day = req.id ? store.get('cycleDays', req.id) : undefined
  openCycleDay(day?.date ?? String(req.initial?.date ?? todayISO()))
})
registerEditorOverride('periods', (req) => openPeriodForm(req.id, req.initial?.start as string | undefined))

const close = () => {
  current = null
  emit()
}

export function CycleDialogsHost() {
  const req = useSyncExternalStore((l) => (listeners.add(l), () => listeners.delete(l)), () => current)
  const { pathname } = useLocation()
  useEffect(() => close(), [pathname])
  if (!req) return null
  return req.kind === 'day' ? <DayDialog key={req.date} date={req.date} /> : <PeriodDialog key={req.id ?? 'new'} id={req.id} start={req.start} />
}

/** Reflexión en Mi diario o una observación en Mis notas, vinculadas por la etiqueta «ciclo». */
export function writeCycleJournal(date: string) {
  const info = dayInfo(date, store.getSnapshot().data.periods, store.getSnapshot().data.cycleDays)
  const title = info ? `Día ${info.cycleDay} · fase ${PHASES[info.phase].name.toLowerCase()}` : 'Mi ciclo'
  openEditor({ collection: 'journal', initial: { date, title, tags: ['ciclo'] } })
}
export function writeCycleNote(date: string) {
  openEditor({ collection: 'notes', initial: { title: `Observación del ${date.split('-').reverse().join('/')}`, tags: ['ciclo'] } })
}

/* ───────── Controles visuales ───────── */

function Chips({ label, options, value, onChange, multiple, autoFocus }: { label: string; options: string[]; value?: string | string[]; onChange: (v: string | string[] | undefined) => void; multiple?: boolean; autoFocus?: boolean }) {
  const selected = (o: string) => (multiple ? ((value as string[] | undefined) ?? []).includes(o) : value === o)
  const toggle = (o: string) => {
    if (multiple) {
      const cur = (value as string[] | undefined) ?? []
      onChange(cur.includes(o) ? cur.filter((x) => x !== o) : [...cur, o])
    } else onChange(value === o ? undefined : o)
  }
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[0.8rem] font-medium text-ink-soft">{label}</span>
      <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
        {options.map((o, i) => (
          <button
            key={o}
            data-autofocus={autoFocus && i === 0 ? true : undefined}
            type="button"
            aria-pressed={selected(o)}
            onClick={() => toggle(o)}
            className={cn('rounded-full border px-3 py-1.5 text-[0.8rem] transition', selected(o) ? 'border-ink bg-ink text-paper' : 'border-line-strong bg-paper text-ink-soft hover:border-ink-soft')}
          >
            {o}
          </button>
        ))}
      </div>
    </div>
  )
}

/** Escala de puntos: 1–5 (nivel) o 0–3 (síntoma). Tocar el valor elegido lo borra. */
function Scale({ label, scale, value, onChange }: { label: string; scale: 'level' | 'symptom'; value?: number; onChange: (v?: number) => void }) {
  const labels = scale === 'level' ? LEVEL_LABELS : SYMPTOM_LABELS
  const base = scale === 'level' ? 1 : 0
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <span className="text-sm text-ink">{label}</span>
      <div className="flex items-center gap-2">
        <span className="hidden w-20 text-right text-xs text-ink-mute sm:inline" aria-hidden>{value !== undefined ? labels[value - base] : ''}</span>
        <div role="radiogroup" aria-label={label} className="flex gap-1">
          {labels.map((l, i) => {
            const v = i + base
            const on = value !== undefined && v >= 1 && v <= value
            const isSel = value === v
            return (
              <button
                key={l}
                type="button"
                role="radio"
                aria-checked={isSel}
                aria-label={`${label}: ${l}`}
                title={l}
                onClick={() => onChange(isSel ? undefined : v)}
                className={cn(
                  'flex h-8 w-8 items-center justify-center rounded-full border text-[0.7rem] transition',
                  isSel ? 'border-ink bg-ink text-paper' : on ? 'border-ink/40 bg-ink/10 text-ink' : 'border-line-strong text-ink-mute hover:border-ink-soft',
                )}
              >
                {scale === 'symptom' && v === 0 ? 'No' : v}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-line pt-4">
      <h3 className="mb-2 font-serif text-xl">{title}</h3>
      {children}
    </section>
  )
}

/* ───────── Registro diario ───────── */

function DayDialog({ date }: { date: string }) {
  const data = useData()
  const existing = dayLog(data.cycleDays, date)
  const [v, setV] = useState<Partial<CycleDay>>(() => ({ ...existing }))
  const [saving, setSaving] = useState(false)
  const info = dayInfo(date, data.periods, data.cycleDays)
  const set = (k: keyof CycleDay, value: unknown) => setV((s) => ({ ...s, [k]: value }))
  const future = date > todayISO()

  const submit = async () => {
    const temp = v.temperature
    if (temp !== undefined && (Number.isNaN(temp) || temp < 34 || temp > 43)) return toast('La temperatura basal debe estar entre 34 y 43 °C.', 'error')
    setSaving(true)
    const { id: _i, createdAt: _c, updatedAt: _u, date: _d, ...values } = v
    await saveCycleDay(date, values)
    setSaving(false)
    toast(existing ? 'Registro actualizado.' : 'Registro guardado.', 'success')
    close()
  }
  const remove = async () => {
    if (!existing) return
    const ok = await confirmAction({ title: 'Borrar el registro de este día', message: 'Se borra lo que anotaste este día en Mi ciclo. Tus menstruaciones registradas no cambian.', confirmLabel: 'Borrar', danger: true })
    if (!ok) return
    await store.remove('cycleDays', existing.id)
    toast('Registro borrado.')
    close()
  }

  return (
    <Dialog
      open
      onClose={close}
      eyebrow={formatLongDate(date)}
      title="¿Cómo te sientes?"
      size="lg"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          {existing ? (
            <Button variant="ghost" className="text-danger hover:bg-danger/10 hover:text-danger" icon={<Trash2 size={15} />} onClick={remove}>Borrar registro</Button>
          ) : <span />}
          <div className="flex gap-2">
            <Button variant="ghost" onClick={close}>Cancelar</Button>
            <Button onClick={submit} disabled={saving || future}>{saving ? 'Guardando…' : 'Guardar'}</Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {info && (
          <p className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
            <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-ink" style={{ background: PHASES[info.phase].bg }}>
              <span className="h-2 w-2 rounded-full" style={{ background: PHASES[info.phase].ink }} />
              Día {info.cycleDay} · fase {PHASES[info.phase].name.toLowerCase()} (estimada)
            </span>
          </p>
        )}
        {future && <p className="text-sm text-danger" role="alert">Solo puedes registrar días de hoy hacia atrás.</p>}
        <p className="text-sm text-ink-soft">Llena solo lo que quieras. Nada es obligatorio.</p>

        <Chips autoFocus label="Sangrado" options={FLOW_LEVELS} value={v.flow} onChange={(x) => set('flow', x)} />

        {CYCLE_GROUPS.map((g) => (
          <Group key={g.title} title={g.title}>
            <div className="divide-y divide-line/60">
              {g.fields.map((f) => (
                <Scale key={f.key} label={f.label} scale={f.scale} value={v[f.key as keyof CycleDay] as number | undefined} onChange={(x) => set(f.key as keyof CycleDay, x)} />
              ))}
            </div>
            {g.title === 'Estado físico' && (
              <div className="mt-3 flex flex-col gap-3">
                <Chips label="Hambre y apetito" options={APPETITE_LEVELS} value={v.appetite} onChange={(x) => set('appetite', x)} />
                <Chips label="Digestión" options={DIGESTION_SIGNS} value={v.digestion} onChange={(x) => set('digestion', x)} multiple />
              </div>
            )}
          </Group>
        ))}

        <Group title="Menstruación y fertilidad">
          <div className="flex flex-col gap-3">
            <Scale label="Cólicos" scale="symptom" value={v.cramps} onChange={(x) => set('cramps', x)} />
            <Chips label="Color del sangrado" options={FLOW_COLORS} value={v.color} onChange={(x) => set('color', x)} />
            <Chips label="Flujo cervical" options={MUCUS_TYPES} value={v.mucus} onChange={(x) => set('mucus', x)} />
            <Chips label="Observaciones de ovulación" options={OVULATION_SIGNS} value={v.ovulation} onChange={(x) => set('ovulation', x)} multiple />
            <label className="flex flex-col gap-1.5 text-[0.8rem] font-medium text-ink-soft">
              Temperatura basal (°C, opcional)
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                min={34}
                max={43}
                className="input max-w-[10rem]"
                value={v.temperature ?? ''}
                onChange={(e) => set('temperature', e.target.value === '' ? undefined : Number(e.target.value.replace(',', '.')))}
              />
              <span className="text-xs font-normal text-ink-mute">Tómala al despertar, antes de levantarte. Si registras varios días, Casita puede detectar la subida que suele seguir a la ovulación.</span>
            </label>
          </div>
        </Group>

        <Group title="Notas personales">
          <textarea aria-label="Notas personales" className="input min-h-24 resize-y" placeholder="Algo que quieras recordar de hoy…" value={v.notes ?? ''} onChange={(e) => set('notes', e.target.value)} />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" icon={<NotebookPen size={14} />} onClick={() => { close(); writeCycleJournal(date) }}>Escribir en mi diario</Button>
            <Button size="sm" variant="secondary" icon={<StickyNote size={14} />} onClick={() => { close(); writeCycleNote(date) }}>Guardar en mis notas</Button>
          </div>
          <p className="mt-2 text-xs text-ink-mute">Lo que no hayas guardado aquí se pierde al ir al diario o a las notas.</p>
        </Group>
      </div>
    </Dialog>
  )
}

/* ───────── Menstruación ───────── */

function PeriodDialog({ id, start }: { id?: string; start?: string }) {
  const data = useData()
  const existing = id ? data.periods.find((p) => p.id === id) : undefined
  const [form, setForm] = useState({ start: existing?.start ?? start ?? todayISO(), end: existing?.end ?? '', notes: existing?.notes ?? '' })
  const [error, setError] = useState('')
  useEffect(() => setError(''), [form.start, form.end])
  const today = todayISO()

  const submit = async () => {
    const err = await savePeriod({ id, ...form })
    if (err) return setError(err)
    toast(existing ? 'Menstruación actualizada.' : 'Menstruación registrada.', 'success')
    close()
  }
  const remove = async () => {
    if (!existing) return
    const ok = await confirmAction({ title: 'Borrar esta menstruación', message: 'Se recalculan tus promedios y predicciones. Los registros diarios de esos días se conservan.', confirmLabel: 'Borrar', danger: true })
    if (!ok) return
    await store.remove('periods', existing.id)
    toast('Menstruación borrada.')
    close()
  }

  return (
    <Dialog
      open
      onClose={close}
      eyebrow="Mi ciclo"
      title={existing ? 'Corregir menstruación' : 'Registrar menstruación'}
      size="sm"
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          {existing ? <Button variant="ghost" className="text-danger hover:bg-danger/10 hover:text-danger" icon={<Trash2 size={15} />} onClick={remove}>Borrar</Button> : <span />}
          <div className="flex gap-2">
            <Button variant="ghost" onClick={close}>Cancelar</Button>
            <Button onClick={submit}>Guardar</Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <label className="flex flex-col gap-1.5 text-[0.8rem] font-medium text-ink-soft">
          Primer día
          <input type="date" className="input" max={today} value={form.start} onChange={(e) => setForm((f) => ({ ...f, start: e.target.value }))} />
        </label>
        <label className="flex flex-col gap-1.5 text-[0.8rem] font-medium text-ink-soft">
          Último día
          <input type="date" className="input" min={form.start} max={today} value={form.end} onChange={(e) => setForm((f) => ({ ...f, end: e.target.value }))} />
          <span className="text-xs font-normal text-ink-mute">Déjalo vacío si todavía no ha terminado.</span>
        </label>
        <label className="flex flex-col gap-1.5 text-[0.8rem] font-medium text-ink-soft">
          Notas
          <textarea className="input min-h-20 resize-y" value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
        </label>
        <p className="text-xs text-ink-mute">La duración del ciclo se calcula sola: va de este primer día al primer día de la siguiente menstruación.</p>
        {error && <p className="text-sm text-danger" role="alert">{error}</p>}
      </div>
    </Dialog>
  )
}
