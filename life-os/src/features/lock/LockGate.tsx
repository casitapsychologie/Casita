import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { CasitaMark } from '@/components/illustrations/CasitaLogo'
import { Button } from '@/components/ui/Button'
import { eraseDevice, unlock, usePinState } from './pin'

const MAX_TRIES = 5
const WAIT_SECONDS = 30
const ERASE_WORD = 'BORRAR'
// Intentos y espera sobreviven a recargar la página (para que recargar no salte la espera).
const TRIES_KEY = 'casita-life-os:pin-tries'
const readTries = (): { fails: number; waitUntil: number } => {
  try {
    return { fails: 0, waitUntil: 0, ...JSON.parse(localStorage.getItem(TRIES_KEY) ?? '{}') }
  } catch {
    return { fails: 0, waitUntil: 0 }
  }
}
const saveTries = (fails: number, waitUntil: number) =>
  fails || waitUntil ? localStorage.setItem(TRIES_KEY, JSON.stringify({ fails, waitUntil })) : localStorage.removeItem(TRIES_KEY)

/** Oculta toda la app hasta escribir el PIN (si hay uno configurado). */
export function LockGate({ children }: { children: ReactNode }) {
  const state = usePinState()
  if (state === 'locked') return <LockScreen />
  return <>{children}</>
}

function LockScreen() {
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)
  const [fails, setFails] = useState(() => readTries().fails)
  const [waitUntil, setWaitUntil] = useState(() => readTries().waitUntil)
  const [now, setNow] = useState(() => Date.now())
  const [forgot, setForgot] = useState(false)
  const [word, setWord] = useState('')
  const input = useRef<HTMLInputElement>(null)

  const waiting = waitUntil > now
  useEffect(() => {
    if (!waiting) return
    const t = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(t)
  }, [waiting])
  useEffect(() => {
    if (!waiting) input.current?.focus()
  }, [waiting, forgot])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (waiting || checking || !pin) return
    setChecking(true)
    const ok = await unlock(pin)
    setChecking(false)
    if (ok) return saveTries(0, 0)
    const n = fails + 1
    setPin('')
    if (n >= MAX_TRIES) {
      const until = Date.now() + WAIT_SECONDS * 1000
      saveTries(0, until)
      setFails(0)
      setWaitUntil(until)
      setNow(Date.now())
      setError(`Demasiados intentos. Espera ${WAIT_SECONDS} segundos.`)
    } else {
      saveTries(n, 0)
      setFails(n)
      setError('PIN incorrecto.')
    }
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <CasitaMark className="h-14 w-14" />
      <h1 className="mt-5 font-serif text-3xl">Casita está bloqueada</h1>

      {!forgot ? (
        <form onSubmit={submit} className="mt-6 flex w-full max-w-xs flex-col gap-3">
          <label htmlFor="pin-unlock" className="text-sm text-ink-soft">
            Escribe tu PIN
          </label>
          <input
            ref={input}
            id="pin-unlock"
            type="password"
            inputMode="numeric"
            autoComplete="off"
            maxLength={8}
            className="input text-center text-2xl tracking-[0.5em]"
            value={pin}
            disabled={waiting}
            onChange={(e) => {
              setPin(e.target.value.replace(/\D/g, ''))
              setError('')
            }}
          />
          <p className="min-h-5 text-sm text-danger" role="alert">
            {waiting ? `Demasiados intentos. Espera ${Math.ceil((waitUntil - now) / 1000)} segundos.` : error}
          </p>
          <Button type="submit" size="lg" disabled={waiting || checking || pin.length < 4}>
            {checking ? 'Comprobando…' : 'Entrar'}
          </Button>
          <button type="button" className="mt-2 text-sm text-ink-mute underline underline-offset-4" onClick={() => setForgot(true)}>
            Olvidé mi PIN
          </button>
        </form>
      ) : (
        <div className="mt-6 flex w-full max-w-sm flex-col gap-3 text-left text-sm leading-relaxed text-ink-soft">
          <p>
            El PIN no se puede recuperar: no se guarda en ningún lado, ni nosotros lo conocemos. La única salida es <strong>borrar todo lo que Casita guarda en este dispositivo</strong> y empezar de nuevo.
          </p>
          <p>Si tienes una copia de seguridad, después podrás importarla desde Configuración. Si tienes la sincronización activada, tus datos vuelven al iniciar sesión.</p>
          <label htmlFor="pin-erase" className="mt-2 font-medium text-ink">
            Para confirmar, escribe {ERASE_WORD}
          </label>
          <input ref={input} id="pin-erase" className="input" autoComplete="off" value={word} onChange={(e) => setWord(e.target.value)} />
          <div className="mt-2 flex flex-wrap gap-2">
            <Button variant="danger" disabled={word.trim().toUpperCase() !== ERASE_WORD} onClick={() => void eraseDevice()}>
              Borrar los datos de este dispositivo
            </Button>
            <Button variant="ghost" onClick={() => setForgot(false)}>
              Volver
            </Button>
          </div>
        </div>
      )}
    </main>
  )
}
