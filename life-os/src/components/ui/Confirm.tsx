import { useSyncExternalStore } from 'react'
import { Button } from './Button'
import { Dialog } from './Dialog'

type Request = { title: string; message: string; confirmLabel?: string; danger?: boolean; resolve: (ok: boolean) => void }

let current: Request | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

/** Pide confirmación con un diálogo propio (no el confirm() del navegador). */
export function confirmAction(opts: Omit<Request, 'resolve'>): Promise<boolean> {
  return new Promise((resolve) => {
    current = { ...opts, resolve }
    emit()
  })
}

function close(ok: boolean) {
  current?.resolve(ok)
  current = null
  emit()
}

export function ConfirmHost() {
  const req = useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => current,
  )
  return (
    <Dialog
      open={Boolean(req)}
      onClose={() => close(false)}
      title={req?.title ?? ''}
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={() => close(false)}>Cancelar</Button>
          <Button variant={req?.danger ? 'danger' : 'primary'} onClick={() => close(true)} data-autofocus>
            {req?.confirmLabel ?? 'Confirmar'}
          </Button>
        </>
      }
    >
      <p className="text-ink-soft">{req?.message}</p>
    </Dialog>
  )
}
