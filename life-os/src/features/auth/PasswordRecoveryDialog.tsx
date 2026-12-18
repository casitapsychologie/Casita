import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { FieldShell } from '@/components/ui/Fields'
import { toast } from '@/lib/toast'
import { updatePassword } from './account'
import { finishPasswordRecovery, usePasswordRecovery } from './session'

/** Aparece al abrir el enlace «Recuperar contraseña» del correo. */
export function PasswordRecoveryDialog() {
  const open = usePasswordRecovery()
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const save = async () => {
    if (password.length < 8) return setError('Usa al menos 8 caracteres.')
    setBusy(true)
    try {
      await updatePassword(password)
      toast('Listo, tu contraseña quedó actualizada.')
      setPassword('')
      finishPasswordRecovery()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={finishPasswordRecovery}
      eyebrow="Tu cuenta"
      title="Elige una contraseña nueva"
      size="sm"
      footer={
        <>
          <Button variant="ghost" onClick={finishPasswordRecovery}>Ahora no</Button>
          <Button onClick={save} disabled={busy}>{busy ? 'Guardando…' : 'Guardar contraseña'}</Button>
        </>
      }
    >
      <form onSubmit={(e) => (e.preventDefault(), void save())}>
        <FieldShell label="Nueva contraseña" htmlFor="new-password" error={error} help="Mínimo 8 caracteres.">
          <input id="new-password" type="password" autoComplete="new-password" className="input" value={password} onChange={(e) => (setPassword(e.target.value), setError(''))} />
        </FieldShell>
      </form>
    </Dialog>
  )
}
