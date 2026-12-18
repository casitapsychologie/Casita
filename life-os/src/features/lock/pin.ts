import { useSyncExternalStore } from 'react'

/**
 * Bloqueo con PIN de este dispositivo.
 *
 * Es una «cortina» para miradas curiosas: oculta la app hasta escribir el PIN.
 * Los datos siguen guardados sin cifrar en el dispositivo; la protección fuerte
 * es el código o Face ID del propio iPad. El PIN no se guarda: solo un resumen
 * (PBKDF2-SHA256 con sal) y nunca se sincroniza.
 */
const KEY = 'casita-life-os:pin'
const ITERATIONS = 150_000
/** Minutos en segundo plano antes de volver a pedir el PIN. */
export const RELOCK_MINUTES = 2

type Stored = { salt: string; hash: string; iterations: number }

const toB64 = (buf: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(buf)))
const fromB64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

async function derive(pin: string, salt: Uint8Array, iterations: number) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: salt as BufferSource, iterations }, key, 256)
  return toB64(bits)
}

function read(): Stored | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Stored) : null
  } catch {
    return null
  }
}

export const isValidPin = (pin: string) => /^\d{4,8}$/.test(pin)

/* ───────── Estado (bloqueada o no) ───────── */

let locked = read() !== null
let hiddenAt: number | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now()
    else {
      if (hiddenAt && read() && Date.now() - hiddenAt > RELOCK_MINUTES * 60_000) {
        locked = true
        emit()
      }
      hiddenAt = null
    }
  })
}

export function usePinState() {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => (read() ? (locked ? 'locked' : 'unlocked') : 'off') as 'off' | 'locked' | 'unlocked',
  )
}

export function hasPin() {
  return read() !== null
}

export async function checkPin(pin: string): Promise<boolean> {
  const s = read()
  if (!s) return true
  return (await derive(pin, fromB64(s.salt), s.iterations)) === s.hash
}

export async function unlock(pin: string): Promise<boolean> {
  if (!(await checkPin(pin))) return false
  locked = false
  emit()
  return true
}

export function lockNow() {
  if (!read()) return
  locked = true
  emit()
}

export async function setPin(pin: string) {
  if (!isValidPin(pin)) throw new Error('El PIN debe tener entre 4 y 8 números.')
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const stored: Stored = { salt: toB64(salt), hash: await derive(pin, salt, ITERATIONS), iterations: ITERATIONS }
  localStorage.setItem(KEY, JSON.stringify(stored))
  locked = false
  emit()
}

export function removePin() {
  localStorage.removeItem(KEY)
  locked = false
  emit()
}

/** Último recurso si se olvida el PIN: borra todo lo guardado en este dispositivo. */
export async function eraseDevice() {
  const del = (name: string) =>
    new Promise<void>((resolve) => {
      const req = indexedDB.deleteDatabase(name)
      req.onsuccess = req.onerror = req.onblocked = () => resolve()
    })
  await Promise.all([del('casita-life-os-data'), del('casita-life-os')])
  localStorage.clear()
  window.location.reload()
}
