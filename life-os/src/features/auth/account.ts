import type { AuthError } from '@supabase/supabase-js'
import { supabase } from '@/data/supabase'

/** Acciones de cuenta (Supabase Auth, correo y contraseña). */

/** Dirección a la que vuelven los enlaces de verificación y recuperación. */
export function redirectUrl() {
  return window.location.origin + window.location.pathname
}

function client() {
  if (!supabase) throw new Error('La sincronización no está configurada en esta instalación.')
  return supabase
}

/** Traduce los errores habituales de Supabase Auth. */
export function authMessage(error: AuthError | Error | null | undefined): string {
  if (!error) return ''
  const m = error.message.toLowerCase()
  if (m.includes('invalid login credentials')) return 'El correo o la contraseña no coinciden.'
  if (m.includes('email not confirmed')) return 'Aún no has confirmado tu correo. Revisa tu bandeja de entrada (y la de spam).'
  if (m.includes('already registered') || m.includes('already been registered')) return 'Ya existe una cuenta con este correo. Inicia sesión.'
  if (m.includes('password should be') || m.includes('weak')) return 'La contraseña debe tener al menos 8 caracteres.'
  if (m.includes('rate limit') || m.includes('too many')) return 'Demasiados intentos seguidos. Espera unos minutos e inténtalo de nuevo.'
  if (m.includes('unable to validate email') || m.includes('invalid email')) return 'Ese correo no parece válido.'
  if (m.includes('failed to fetch') || m.includes('network')) return 'No hay conexión con el servidor. Revisa tu internet.'
  if (m.includes('same password') || m.includes('should be different')) return 'La nueva contraseña debe ser distinta de la anterior.'
  return error.message
}

export async function signUp(email: string, password: string): Promise<{ needsConfirmation: boolean }> {
  const { data, error } = await client().auth.signUp({ email, password, options: { emailRedirectTo: redirectUrl() } })
  if (error) throw new Error(authMessage(error))
  // Supabase no revela si el correo ya existía: devuelve un usuario sin identidades
  if (data.user && data.user.identities?.length === 0) throw new Error('Ya existe una cuenta con este correo. Inicia sesión.')
  return { needsConfirmation: !data.session }
}

export async function signIn(email: string, password: string) {
  const { data, error } = await client().auth.signInWithPassword({ email, password })
  if (error) throw new Error(authMessage(error))
  return data.user
}

export async function signOut() {
  const { error } = await client().auth.signOut({ scope: 'local' })
  if (error) throw new Error(authMessage(error))
}

export async function sendPasswordReset(email: string) {
  const { error } = await client().auth.resetPasswordForEmail(email, { redirectTo: redirectUrl() })
  if (error) throw new Error(authMessage(error))
}

export async function updatePassword(password: string) {
  const { error } = await client().auth.updateUser({ password })
  if (error) throw new Error(authMessage(error))
}

export async function resendConfirmation(email: string) {
  const { error } = await client().auth.resend({ type: 'signup', email, options: { emailRedirectTo: redirectUrl() } })
  if (error) throw new Error(authMessage(error))
}
