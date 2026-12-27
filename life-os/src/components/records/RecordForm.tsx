import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Star, Trash2 } from 'lucide-react'
import { COLLECTIONS, newLabel } from '@/config/collections'
import { CASITAS, universeForCollection } from '@/config/universes'
import { deletePhoto } from '@/data/photos'
import { store, useData } from '@/data/store'
import type { AnyRecord, CollectionKey, FieldDef } from '@/data/types'
import { alarmTarget, openAlarm } from '@/features/alarm/alarm'
import { todayISO } from '@/lib/dates'
import { toast } from '@/lib/toast'
import { Button, IconButton } from '../ui/Button'
import { confirmAction } from '../ui/Confirm'
import { Dialog } from '../ui/Dialog'
import { FieldInput } from '../ui/Fields'
import { closeEditor, openEditor, useEditorRequest } from './editor'
import { AlarmClock, Archive, ArchiveRestore, Check, FolderKanban, ShoppingBag, Target } from 'lucide-react'
import { completeHomeTask, openWishPurchase } from './flows'

type Values = Record<string, unknown>

function initialValues(fields: FieldDef[], existing?: AnyRecord, initial?: Values): Values {
  if (existing) return { ...existing }
  const v: Values = {}
  for (const f of fields) {
    if (f.defaultValue !== undefined) v[f.key] = f.defaultValue
    else if (f.type === 'date' && f.required) v[f.key] = todayISO()
  }
  return { ...v, ...initial }
}

/** Campos visibles según `showWhen`. */
export function visibleFields(fields: FieldDef[], values: Values): FieldDef[] {
  return fields.filter((f) => !f.showWhen || f.showWhen.values.includes(String(values[f.showWhen.field] ?? '')))
}

export function validate(fields: FieldDef[], values: Values): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const f of visibleFields(fields, values)) {
    const v = values[f.key]
    const empty = v === undefined || v === null || (typeof v === 'string' && !v.trim()) || (Array.isArray(v) && !v.length)
    if (f.required && empty) errors[f.key] = 'Este campo es obligatorio.'
    else if (f.requiredUnless && empty && !values[f.requiredUnless]) errors[f.key] = 'Escribe el plato o elige una receta.'
    else if ((f.type === 'number' || f.type === 'money') && v !== undefined && v !== null) {
      const n = Number(v)
      if (Number.isNaN(n)) errors[f.key] = 'Escribe un número válido.'
      else if (f.min !== undefined && n < f.min) errors[f.key] = `El valor mínimo es ${f.min}.`
      else if (f.max !== undefined && n > f.max) errors[f.key] = `El valor máximo es ${f.max}.`
    } else if (f.notBefore && typeof v === 'string' && v && typeof values[f.notBefore] === 'string' && v < String(values[f.notBefore])) {
      errors[f.key] = 'No puede ser antes de la fecha de inicio.'
    } else if (f.type === 'url' && typeof v === 'string' && v.trim() && !/^https?:\/\/\S+$/i.test(v.trim())) {
      errors[f.key] = 'El enlace debe empezar por http:// o https://'
    }
  }
  return errors
}

function clean(fields: FieldDef[], values: Values): Values {
  const out: Values = { ...values }
  for (const f of fields) {
    const v = out[f.key]
    if (typeof v === 'string') out[f.key] = v.trim()
    if (f.type === 'lines' && Array.isArray(v)) out[f.key] = v.map((s) => String(s).trim()).filter(Boolean)
    if (f.type === 'items' && Array.isArray(v)) out[f.key] = v.map((it) => ({ ...it, text: String(it.text ?? '').trim() })).filter((it) => it.text)
    // Los campos ocultos por showWhen no se guardan
    if (f.showWhen && !f.showWhen.values.includes(String(values[f.showWhen.field] ?? ''))) out[f.key] = undefined
    // Una fecha final igual a la inicial no aporta nada: el evento es de un solo día
    if (f.notBefore && out[f.key] && out[f.key] === out[f.notBefore]) out[f.key] = undefined
    if ((f.type === 'color' || f.type === 'sticker') && !out[f.key]) out[f.key] = undefined
  }
  if (values.frequency === 'dias' && Array.isArray(values.days) && !values.days.length) out.frequency = 'diario'
  return out
}

/** Diálogo global para crear y editar cualquier registro. */
export function EditorHost() {
  const req = useEditorRequest()
  return req ? <RecordFormDialog key={`${req.collection}:${req.id ?? 'new'}`} collection={req.collection} id={req.id} initial={req.initial} onClose={closeEditor} /> : null
}

/** Opciones de un campo personalizable: las predefinidas más las que ya se usaron. */
export function usedOptions(f: FieldDef, base: string[], records: AnyRecord[], where?: (r: AnyRecord) => boolean): string[] {
  const extra = new Set<string>()
  for (const r of records) {
    const v = r[f.key]
    if (typeof v === 'string' && v && !base.includes(v) && (!where || where(r))) extra.add(v)
  }
  return [...base, ...[...extra].sort((a, b) => a.localeCompare(b, 'es'))]
}

export function RecordFormDialog({ collection, id, initial, onClose }: { collection: CollectionKey; id?: string; initial?: Values; onClose: () => void }) {
  const def = COLLECTIONS[collection]
  const existing = id ? (store.get(collection, id) as AnyRecord | undefined) : undefined
  const [values, setValues] = useState<Values>(() => initialValues(def.fields, existing, initial))
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const universe = universeForCollection(collection)
  const casita = universe ? CASITAS[universe.casita] : CASITAS.nor
  const formId = `form-${collection}`

  useEffect(() => {
    if (id && !existing) {
      toast('Este registro ya no existe.', 'error')
      onClose()
    }
  }, [id, existing, onClose])

  // Las opciones de algunos campos dependen de otro (categorías según gasto o ingreso)
  // y las categorías personalizables suman las opciones que ya se usaron
  const all = useData()[collection] as AnyRecord[]
  const fields = useMemo(
    () =>
      def.fields.map((f) => {
        let options = f.optionsWhen ? (f.optionsWhen.map[String(values[f.optionsWhen.field])] ?? f.options) : f.options
        if (f.allowCustom && options) options = usedOptions(f, options, all, f.optionsWhen ? (r) => r[f.optionsWhen!.field] === values[f.optionsWhen!.field] : undefined)
        return options === f.options ? f : { ...f, options }
      }),
    [def, values, all],
  )

  // Fotos: solo se borran al guardar (la reemplazada) o al cancelar (las subidas en vano)
  const uploads = useRef(new Set<string>())
  const outcome = useRef<{ saved: boolean; finalPhoto?: string }>({ saved: false })
  const originalPhoto = existing?.photoId
  useEffect(() => {
    const session = uploads.current
    const result = outcome.current
    return () => {
      if (result.saved) {
        for (const id of session) if (id !== result.finalPhoto) void deletePhoto(id)
        if (originalPhoto && originalPhoto !== result.finalPhoto) void deletePhoto(originalPhoto)
      } else {
        for (const id of session) void deletePhoto(id)
      }
      session.clear()
    }
  }, [originalPhoto])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const errs = validate(fields, values)
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    try {
      const data = clean(fields, values)
      if (existing) await store.update(collection, existing.id, data as never)
      const created = existing ? undefined : await store.create(collection, data as never)
      const alarm = created && alarmTarget(collection, created as never)
      outcome.current.saved = true
      outcome.current.finalPhoto = data.photoId as string | undefined
      toast(existing ? 'Cambios guardados.' : `${def.singular.replace(/^./, (c) => c.toUpperCase())} guardad${def.gender === 'f' ? 'a' : 'o'}.`, 'success', alarm && { label: 'Poner alarma', run: () => openAlarm(alarm) })
      onClose()
    } catch {
      /* el almacén ya mostró el error */
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!existing) return
    const extra: Partial<Record<CollectionKey, string>> = {
      collections: ' También se eliminarán los elementos de esta colección.',
      trips: ' También se eliminarán sus reservas. Los gastos y recuerdos del viaje se conservan, sin vínculo.',
      savings: ' Los aportes y retiros se conservan en tus finanzas, sin vínculo.',
    }
    const ok = await confirmAction({ title: '¿Eliminar este registro?', message: `Esta acción no se puede deshacer.${extra[collection] ?? ''}`, confirmLabel: 'Eliminar', danger: true })
    if (!ok) return
    try {
      await store.remove(collection, existing.id)
      outcome.current.saved = true
      outcome.current.finalPhoto = undefined
      toast('Registro eliminado.')
      onClose()
    } catch {
      /* manejado por el almacén */
    }
  }

  return (
      <Dialog
        open
        style={{ ['--u-bg' as string]: casita.color, ['--u-ink' as string]: casita.ink }}
        onClose={onClose}
        eyebrow={universe ? `${universe.number} · ${universe.title}` : undefined}
        title={existing ? `Editar ${def.singular}` : newLabel(def)}
        footer={
          <>
            {existing && (
              <>
                <Button variant="ghost" onClick={remove} icon={<Trash2 size={17} />} className="mr-auto text-danger hover:bg-danger/10 hover:text-danger">
                  Eliminar
                </Button>
                <IconButton label={values.favorite ? 'Quitar de favoritos' : 'Marcar como favorito'} onClick={() => setValues((v) => ({ ...v, favorite: !v.favorite }))}>
                  <Star size={18} fill={values.favorite ? 'currentColor' : 'none'} />
                </IconButton>
              </>
            )}
            <Button variant="ghost" onClick={onClose}>Cancelar</Button>
            <Button type="submit" form={formId} disabled={saving}>{saving ? 'Guardando…' : 'Guardar'}</Button>
          </>
        }
      >
        <form id={formId} onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
          {existing && <RecordActions collection={collection} record={existing} values={values} onDone={onClose} />}
          {visibleFields(fields, values).map((f) => (
            <FieldInput
              key={f.key}
              field={f}
              value={values[f.key]}
              error={errors[f.key]}
              onChange={(v) => {
                if (f.type === 'photo' && typeof v === 'string' && v !== originalPhoto) uploads.current.add(v)
                setValues((prev) => {
                  const next = { ...prev, [f.key]: v }
                  // Si cambia el campo del que dependen otras opciones, limpia los valores que ya no aplican
                  for (const dep of def.fields) {
                    if (dep.optionsWhen?.field !== f.key) continue
                    const allowed = dep.optionsWhen.map[String(v)]
                    if (allowed && next[dep.key] !== undefined && !allowed.includes(String(next[dep.key]))) next[dep.key] = undefined
                  }
                  return next
                })
                if (errors[f.key]) setErrors((prev) => {
                  const next = { ...prev }
                  delete next[f.key]
                  return next
                })
              }}
            />
          ))}
        </form>
      </Dialog>
  )
}

/** Acciones propias de algunas colecciones: archivar notas, convertir ideas. */
function RecordActions({ collection, record, values, onDone }: { collection: CollectionKey; record: AnyRecord; values: Values; onDone: () => void }) {
  const def = COLLECTIONS[collection]
  const actions: { label: string; icon: typeof Archive; run: () => Promise<void> }[] = []

  if (def.archivedStatus) {
    const archived = record.status === def.archivedStatus
    actions.push({
      label: archived ? 'Restaurar' : 'Archivar',
      icon: archived ? ArchiveRestore : Archive,
      run: async () => {
        await store.update(collection, record.id, { status: archived ? def.defaultStatus : def.archivedStatus } as never)
        toast(archived ? 'Restaurada.' : 'Archivada. La encuentras con «Ver archivadas».', 'success')
        onDone()
      },
    })
  }

  if (collection === 'ideas') {
    const title = String(values.title ?? record.title ?? '').trim()
    const body = String(values.body ?? record.body ?? '').trim() || undefined
    const convert = async (target: 'projects' | 'goals') => {
      const ok = await confirmAction({
        title: target === 'projects' ? '¿Convertir en proyecto?' : '¿Convertir en meta?',
        message: `Se creará ${target === 'projects' ? 'un proyecto' : 'una meta'} con «${title}». La idea quedará vinculada y pasará a «en desarrollo».`,
        confirmLabel: 'Convertir',
      })
      if (!ok) return
      const created =
        target === 'projects'
          ? await store.create('projects', { title, description: body, status: 'En curso', category: 'Personal', goalId: record.goalId as string | undefined } as never)
          : await store.create('goals', { title, description: body, status: 'pendiente', horizon: 'anual', priority: 'media', milestones: [] } as never)
      await store.update('ideas', record.id, { [target === 'projects' ? 'projectId' : 'goalId']: created.id, status: 'en desarrollo' } as never)
      toast(target === 'projects' ? 'Proyecto creado a partir de la idea.' : 'Meta creada a partir de la idea.', 'success')
      onDone()
      setTimeout(() => openEditor({ collection: target, id: created.id }), 0)
    }
    if (!record.projectId) actions.push({ label: 'Convertir en proyecto', icon: FolderKanban, run: () => convert('projects') })
    if (!record.goalId) actions.push({ label: 'Convertir en meta', icon: Target, run: () => convert('goals') })
  }

  const alarm = alarmTarget(collection, { ...record, ...values })
  if (alarm) actions.push({ label: 'Poner alarma', icon: AlarmClock, run: async () => openAlarm(alarm) })

  if (collection === 'home') {
    actions.push({ label: 'Marcar como hecha', icon: Check, run: async () => (await completeHomeTask(record), onDone()) })
  }

  if (collection === 'wishlist' && record.status !== 'descartado') {
    const hasTx = store.getSnapshot().data.transactions.some((t) => t.wishlistId === record.id)
    actions.push({ label: hasTx ? 'Editar gasto de la compra' : 'Lo compré: registrar gasto', icon: ShoppingBag, run: async () => { onDone(); setTimeout(() => openWishPurchase(record), 0) } })
  }

  if (!actions.length) return null
  return (
    <div className="flex flex-wrap gap-2 sm:col-span-2">
      {actions.map((a) => (
        <button
          key={a.label}
          type="button"
          onClick={() => void a.run().catch(() => undefined)}
          className="inline-flex items-center gap-1.5 rounded-full border border-line px-3.5 py-1.5 text-sm text-ink-soft transition hover:bg-[var(--u-bg)] hover:text-[var(--u-ink)]"
        >
          <a.icon size={15} strokeWidth={1.6} /> {a.label}
        </button>
      ))}
    </div>
  )
}
