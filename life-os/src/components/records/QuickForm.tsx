import { useId, useState, useSyncExternalStore, type FormEvent } from 'react'
import type { FieldDef } from '@/data/types'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { FieldInput } from '../ui/Fields'
import { validate, visibleFields } from './RecordForm'

type Values = Record<string, unknown>
type Request = {
  title: string
  eyebrow?: string
  intro?: string
  fields: FieldDef[]
  initial?: Values
  submitLabel?: string
  onSubmit: (values: Values) => Promise<void> | void
}

let current: Request | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/** Formulario breve en un diálogo (aportes, compras…), con la misma validación que los registros. */
export function openQuickForm(req: Request) {
  current = req
  emit()
}

function close() {
  current = null
  emit()
}

export function QuickFormHost() {
  const req = useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => current,
    () => current,
  )
  if (!req) return null
  return <QuickFormDialog key={req.title + JSON.stringify(req.initial ?? {})} req={req} />
}

function QuickFormDialog({ req }: { req: Request }) {
  const formId = useId()
  const [values, setValues] = useState<Values>(() => {
    const v: Values = {}
    for (const f of req.fields) if (f.defaultValue !== undefined) v[f.key] = f.defaultValue
    return { ...v, ...req.initial }
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const errs = validate(req.fields, values)
    setErrors(errs)
    if (Object.keys(errs).length) return
    setSaving(true)
    try {
      const out: Values = {}
      for (const f of visibleFields(req.fields, values)) {
        const v = values[f.key]
        out[f.key] = typeof v === 'string' ? v.trim() || undefined : f.type === 'money' || f.type === 'number' ? (v === undefined || v === '' ? undefined : Number(v)) : v
      }
      await req.onSubmit(out)
      close()
    } catch {
      /* el almacén ya mostró el error */
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open
      onClose={close}
      title={req.title}
      eyebrow={req.eyebrow}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={close}>Cancelar</Button>
          <Button type="submit" form={formId} disabled={saving}>{saving ? 'Guardando…' : (req.submitLabel ?? 'Guardar')}</Button>
        </>
      }
    >
      {req.intro && <p className="mb-4 text-sm text-ink-soft">{req.intro}</p>}
      <form id={formId} onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        {visibleFields(req.fields, values).map((f) => (
          <FieldInput key={f.key} field={f} value={values[f.key]} error={errors[f.key]} onChange={(v) => setValues((prev) => ({ ...prev, [f.key]: v }))} />
        ))}
      </form>
    </Dialog>
  )
}
