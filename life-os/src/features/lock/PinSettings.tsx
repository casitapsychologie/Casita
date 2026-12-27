import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { toast } from '@/lib/toast'
import { checkPin, isValidPin, lockNow, removePin, RELOCK_MINUTES, setPin, usePinState } from './pin'

type Mode = 'idle' | 'set' | 'change' | 'remove'

export function PinSettings() {
  const state = usePinState()
  const active = state !== 'off'
  const [mode, setMode] = useState<Mode>('idle')
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const reset = () => {
    setMode('idle')
    setCurrent('')
    setNext('')
    setAgain('')
    setError('')
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    if (mode !== 'set' && !current) return setError('Escribe tu PIN actual.')
    if (mode !== 'remove') {
      if (!isValidPin(next)) return setError('El PIN debe tener entre 4 y 8 números.')
      if (next !== again) return setError('Los dos PIN nuevos no coinciden.')
    }
    setBusy(true)
    try {
      if (mode !== 'set' && !(await checkPin(current))) return setError('El PIN actual no es correcto.')
      if (mode === 'remove') {
        removePin()
        toast('Bloqueo con PIN desactivado.', 'success')
      } else {
        await setPin(next)
        toast(mode === 'set' ? 'PIN activado.' : 'PIN cambiado.', 'success')
      }
      reset()
    } finally {
      setBusy(false)
    }
  }

  const digits = (set: (v: string) => void) => (e: { target: { value: string } }) => set(e.target.value.replace(/\D/g, '').slice(0, 8))
  const pinInput = (id: string, label: string, value: string, set: (v: string) => void) => (
    <label htmlFor={id} className="flex flex-col gap-1.5 text-[0.8rem] font-medium text-ink-soft">
      {label}
      <input id={id} type="password" inputMode="numeric" autoComplete="off" className="input max-w-[12rem] tracking-[0.3em]" value={value} onChange={digits(set)} />
    </label>
  )

  return (
    <div className="flex max-w-xl flex-col gap-4 text-sm leading-relaxed text-ink-soft">
      <p>
        <strong className="text-ink">Estado: {active ? 'activado' : 'desactivado'}.</strong>{' '}
        {active
          ? `Casita pide el PIN al abrirse y cuando vuelves después de más de ${RELOCK_MINUTES} minutos.`
          : 'Casita se abre directamente, sin pedir nada.'}
      </p>
      <p>
        El PIN es una cortina contra miradas curiosas si alguien toma tu iPad un momento. <strong className="text-ink">No cifra tus datos</strong>: siguen guardados en este dispositivo tal como están. La protección fuerte es el código o Face ID de tu iPad: asegúrate de tenerlo activado. El PIN solo vale en este dispositivo y no se sincroniza.
      </p>
      <p>Si olvidas el PIN, no hay forma de recuperarlo: tendrías que borrar los datos de este dispositivo. Por eso conviene descargar copias de seguridad con frecuencia.</p>

      {mode === 'idle' ? (
        <div className="flex flex-wrap gap-2">
          {active ? (
            <>
              <Button variant="secondary" onClick={() => setMode('change')}>Cambiar PIN</Button>
              <Button variant="secondary" onClick={() => setMode('remove')}>Quitar PIN</Button>
              <Button variant="ghost" onClick={lockNow}>Bloquear ahora</Button>
            </>
          ) : (
            <Button onClick={() => setMode('set')}>Activar PIN</Button>
          )}
        </div>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-3 rounded-xl border border-line bg-paper p-4">
          {mode !== 'set' && pinInput('pin-current', 'PIN actual', current, setCurrent)}
          {mode !== 'remove' && pinInput('pin-new', 'PIN nuevo (4 a 8 números)', next, setNext)}
          {mode !== 'remove' && pinInput('pin-again', 'Repite el PIN nuevo', again, setAgain)}
          {error && <p className="text-sm text-danger" role="alert">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant={mode === 'remove' ? 'danger' : 'primary'} disabled={busy}>
              {mode === 'set' ? 'Guardar PIN' : mode === 'change' ? 'Cambiar PIN' : 'Quitar PIN'}
            </Button>
            <Button variant="ghost" onClick={reset}>Cancelar</Button>
          </div>
        </form>
      )}
    </div>
  )
}
