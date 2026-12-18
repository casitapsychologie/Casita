import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Star, Trash2 } from 'lucide-react'
import { COLLECTIONS, newLabel } from '@/config/collections'
import { CASITAS, universeForCollection } from '@/config/universes'
import { deletePhoto } from '@/data/photos'
import { store } from '@/data/store'
import type { AnyRecord, CollectionKey, FieldDef } from '@/data/types'
import { todayISO } from '@/lib/dates'
import { toast } from '@/lib/toast'
import { Button, IconButton } from '../ui/Button'
import { confirmAction } from '../ui/Confirm'
import { Dialog } from '../ui/Dialog'
import { FieldInput } from '../ui/Fields'
import { closeEditor, useEditorRequest } from './editor'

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

export function validate(fields: FieldDef[], values: Values): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const f of fields) {
    const v = values[f.key]
    const empty = v === undefined || v === null || (typeof v === 'string' && !v.trim()) || (Array.isArray(v) && !v.length)
    if (f.required && empty) errors[f.key] = 'Este campo es obligatorio.'
    else if ((f.type === 'number' || f.type === 'money') && v !== undefined && v !== null) {
      const n = Number(v)
      if (Number.isNaN(n)) errors[f.key] = 'Escribe un número válido.'
      else if (f.min !== undefined && n < f.min) errors[f.key] = `El valor mínimo es ${f.min}.`
      else if (f.max !== undefined && n > f.max) errors[f.key] = `El valor máximo es ${f.max}.`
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
  }
  return out
}

/** Diálogo global para crear y editar cualquier registro. */
export function EditorHost() {
  const req = useEditorRequest()
  return req ? <RecordFormDialog key={`${req.collection}:${req.id ?? 'new'}`} collection={req.collection} id={req.id} initial={req.initial} onClose={closeEditor} /> : null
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
  const fields = useMemo(
    () => def.fields.map((f) => (f.optionsWhen ? { ...f, options: f.optionsWhen.map[String(values[f.optionsWhen.field])] ?? f.options } : f)),
    [def, values],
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
      else await store.create(collection, data as never)
      outcome.current.saved = true
      outcome.current.finalPhoto = data.photoId as string | undefined
      toast(existing ? 'Cambios guardados.' : `${def.singular.replace(/^./, (c) => c.toUpperCase())} guardad${def.gender === 'f' ? 'a' : 'o'}.`, 'success')
      onClose()
    } catch {
      /* el almacén ya mostró el error */
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!existing) return
    const ok = await confirmAction({ title: '¿Eliminar este registro?', message: 'Esta acción no se puede deshacer.', confirmLabel: 'Eliminar', danger: true })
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
                <IconButton label="Eliminar" onClick={remove} className="mr-auto text-danger hover:bg-danger/10 hover:text-danger">
                  <Trash2 size={18} />
                </IconButton>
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
          {fields.map((f) => (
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
