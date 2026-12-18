import { useState, type FormEvent } from 'react'
import { Botanical } from '@/components/illustrations/Botanical'
import { CasitaLogo } from '@/components/illustrations/CasitaLogo'
import { Button } from '@/components/ui/Button'
import { supabase } from '@/data/supabase'

/** Inicio de sesión con enlace mágico (solo cuando Supabase está configurado). */
export function LoginPage() {
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [error, setError] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError('Escribe un correo válido.')
      return
    }
    setStatus('sending')
    setError('')
    const { error: err } = await supabase!.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin + window.location.pathname } })
    if (err) {
      setStatus('error')
      setError(err.message)
    } else setStatus('sent')
  }

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden px-6">
      <Botanical variant="branch" className="absolute -left-10 top-10 h-72 w-72 text-[#9B5C5C] opacity-20" />
      <Botanical variant="sprig" className="absolute -right-10 bottom-0 h-80 w-80 text-[#446B4A] opacity-20" />
      <div className="relative w-full max-w-sm">
        <CasitaLogo />
        <h1 className="mt-10 font-serif text-[3rem] leading-none">Mi vida,<br /><em>a mi manera.</em></h1>
        <p className="mt-4 text-sm text-ink-soft">Entra con tu correo. Te enviaremos un enlace seguro, sin contraseñas.</p>
        {status === 'sent' ? (
          <p className="mt-8 rounded-2xl border border-line bg-paper p-5 text-sm">Revisa tu correo <strong>{email}</strong> y abre el enlace para entrar.</p>
        ) : (
          <form onSubmit={submit} noValidate className="mt-8 flex flex-col gap-3">
            <label className="flex flex-col gap-1.5 text-[0.8rem] font-medium text-ink-soft">
              Correo electrónico
              <input type="email" autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={Boolean(error)} />
            </label>
            {error && <p role="alert" className="text-xs text-danger">{error}</p>}
            <Button type="submit" size="lg" disabled={status === 'sending'}>{status === 'sending' ? 'Enviando…' : 'Recibir enlace'}</Button>
          </form>
        )}
      </div>
    </main>
  )
}
