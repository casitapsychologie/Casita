import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AlertTriangle, CheckCircle2, Cloud, CloudOff, FileSpreadsheet, HardDrive, KeyRound, LogOut, RefreshCw, ShieldCheck, Unlink, Upload, Wifi, WifiOff } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { confirmAction } from '@/components/ui/Confirm'
import { Dialog } from '@/components/ui/Dialog'
import { FieldShell } from '@/components/ui/Fields'
import { Spinner } from '@/components/ui/Primitives'
import { UNIVERSES } from '@/config/universes'
import { deleteUnusedPhotos, readBackup, referencedPhotos, restoreBackup, type LoadedBackup } from '@/data/backup'
import { markImported, getBackupMeta, useBackupMeta, useStorageInfo } from '@/data/backupMeta'
import { totalRecords } from '@/data/selectors'
import { emptyState, store, useStoreSnapshot } from '@/data/store'
import { isSupabaseConfigured, supabase } from '@/data/supabase'
import { refreshLink, useLink } from '@/data/sync/controller'
import { clearConflicts, linkAndImport, listConflicts, localInventory, syncNow, unlinkDevice, useSyncStatus, verifyImport, type ImportReport } from '@/data/sync/engine'
import { COLLECTION_KEYS, type CollectionKey } from '@/data/types'
import { formatShortDate } from '@/lib/dates'
import { exportCsv } from '@/lib/export'
import { plural } from '@/lib/format'
import { toast } from '@/lib/toast'
import { resendConfirmation, sendPasswordReset, signIn, signOut, signUp } from '../auth/account'
import { useSession } from '../auth/session'
import { BackupExportButton } from './BackupExport'

/* ───────── Nombres legibles de cada colección ───────── */

const LABELS: Partial<Record<CollectionKey, string>> = {}
for (const u of UNIVERSES) for (const s of u.sections) if (s.collection && !LABELS[s.collection]) LABELS[s.collection] = s.title.replace(/^Mis? /, '').replace(/^./, (c) => c.toUpperCase())
Object.assign(LABELS, { dailyPages: 'Páginas del día', wins: 'Pequeñas victorias', customStickers: 'Mis stickers' })
export const collectionLabel = (c: CollectionKey) => LABELS[c] ?? c

function when(iso?: string) {
  if (!iso) return 'nunca'
  const d = new Date(iso)
  const mins = Math.round((Date.now() - d.getTime()) / 60000)
  if (mins < 1) return 'hace un momento'
  if (mins < 60) return `hace ${mins} min`
  const sameDay = d.toDateString() === new Date().toDateString()
  const time = d.toLocaleTimeString('es-CO', { hour: 'numeric', minute: '2-digit' })
  return sameDay ? `hoy, ${time}` : `${formatShortDate(d.toISOString().slice(0, 10))}, ${time}`
}

const mb = (n?: number) => (n === undefined ? '—' : n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`)

function Row({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3 py-2.5">
      <span className="mt-0.5 shrink-0 text-ink-mute">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-xs uppercase tracking-[0.12em] text-ink-mute">{label}</p>
        <div className="mt-0.5 text-sm">{children}</div>
      </div>
    </div>
  )
}

/* ───────── Estado actual ───────── */

export function DataSyncStatus() {
  const link = useLink()
  const session = useSession()
  const sync = useSyncStatus()
  const { data } = useStoreSnapshot()
  const storage = useStorageInfo()
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])
  const active = Boolean(link && session?.user.id === link.userId)

  return (
    <div className="rounded-xl border border-line bg-paper px-4 py-2 divide-y divide-line">
      <Row icon={active ? <Cloud size={17} /> : <HardDrive size={17} />} label="Modo actual">
        {active ? (
          <p><span className="font-medium">Sincronización activa</span> · con la cuenta {link!.email}. Tus datos siguen guardados también en este dispositivo.</p>
        ) : link ? (
          <p><span className="font-medium">Modo local</span> · este dispositivo está vinculado a {link.email}, pero la sesión está cerrada. Tus cambios se guardan aquí y se subirán cuando vuelvas a iniciar sesión.</p>
        ) : (
          <p><span className="font-medium">Modo local</span> · datos guardados en este dispositivo. No se envía nada a ningún servidor.</p>
        )}
        <p className="mt-1 text-xs text-ink-mute">
          {totalRecords(data)} registros · espacio usado {mb(storage.usage)}
          {storage.persisted === true ? ' · almacenamiento protegido por el navegador' : storage.persisted === false ? ' · el navegador podría liberar este espacio si le falta memoria' : ''}
        </p>
      </Row>
      <Row icon={online ? <Wifi size={17} /> : <WifiOff size={17} />} label="Conexión">
        {online ? 'Con internet' : 'Sin internet · puedes seguir usando Casita con normalidad'}
      </Row>
      {link && (
        <Row icon={<RefreshCw size={17} />} label="Última sincronización">
          <p>
            {when(sync.lastSyncAt ?? link.lastSyncAt)}
            {sync.state === 'syncing' && ' · sincronizando…'}
          </p>
          <p className="mt-0.5 text-xs text-ink-mute">
            {sync.pending ? `${sync.pending} ${sync.pending === 1 ? 'cambio pendiente' : 'cambios pendientes'} de subir` : 'Sin cambios pendientes'}
          </p>
          {sync.state === 'error' && sync.lastError && <p className="mt-1 text-xs text-danger">{sync.lastError}</p>}
          {active && (
            <Button className="mt-2" size="sm" variant="secondary" icon={<RefreshCw size={14} />} disabled={sync.state === 'syncing' || !online} onClick={() => void syncNow()}>
              Sincronizar ahora
            </Button>
          )}
        </Row>
      )}
      {sync.conflicts > 0 && <ConflictsRow count={sync.conflicts} />}
    </div>
  )
}

function ConflictsRow({ count }: { count: number }) {
  const download = async () => {
    const rows = await listConflicts()
    const blob = JSON.stringify({ app: 'casita-life-os', kind: 'versiones-anteriores', rows }, null, 2)
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([blob], { type: 'application/json' }))
    a.download = 'casita-versiones-anteriores.json'
    a.click()
  }
  const clear = async () => {
    if (await confirmAction({ title: '¿Descartar las versiones anteriores?', message: 'Ya no podrás recuperarlas.', confirmLabel: 'Descartar' })) await clearConflicts()
  }
  return (
    <Row icon={<AlertTriangle size={17} />} label="Ediciones simultáneas">
      <p>
        {count === 1 ? 'Un registro se editó' : `${count} registros se editaron`} en dos dispositivos a la vez. Se conservó la edición más reciente; la otra versión está guardada aquí por si la necesitas.
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={download}>Descargar versiones</Button>
        <Button size="sm" variant="ghost" onClick={clear}>Descartar</Button>
      </div>
    </Row>
  )
}

/* ───────── Activar sincronización y cuenta ───────── */

export function SyncAccount() {
  const link = useLink()
  const session = useSession()
  const [wizard, setWizard] = useState(false)

  if (!isSupabaseConfigured) {
    return (
      <p className="rounded-xl border border-dashed border-line-strong p-4 text-sm leading-relaxed text-ink-soft">
        <span className="font-medium text-ink">Sin configurar en esta instalación.</span> La sincronización entre dispositivos todavía no está configurada en esta instalación. Casita funciona completa en modo local mientras tanto. Para activarla
        hay que crear un proyecto propio en Supabase y añadir sus claves públicas (ver <code className="rounded bg-ink/5 px-1">docs/SINCRONIZACION.md</code>).
      </p>
    )
  }

  const sessionMismatch = Boolean(link && session && session.user.id !== link.userId)

  return (
    <div className="flex flex-col gap-4">
      {!link && (
        <div className="rounded-xl border border-line bg-paper p-4 text-sm">
          <p className="font-medium">Activar sincronización entre dispositivos</p>
          <p className="mt-1 text-ink-soft">Usa Casita en tu iPad, tu computador y tu celular con la misma información, y recupérala si cambias de dispositivo.</p>
          <Button className="mt-3" icon={<Cloud size={16} />} onClick={() => setWizard(true)}>
            {session ? 'Vincular este dispositivo' : 'Activar sincronización'}
          </Button>
        </div>
      )}
      {sessionMismatch && (
        <p className="rounded-xl border border-danger/30 bg-danger/5 p-3 text-sm">
          La sesión abierta ({session!.user.email}) no es la cuenta vinculada a este dispositivo ({link!.email}). Por seguridad no se sincroniza nada. Cierra la sesión e inicia con la cuenta correcta.
        </p>
      )}
      {link && !session && <SignInInline email={link.email} />}
      {(link || session) && <AccountActions />}
      {wizard && <ActivateWizard onClose={() => setWizard(false)} />}
    </div>
  )
}

function SignInInline({ email }: { email?: string }) {
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const submit = async () => {
    setBusy(true)
    setError('')
    try {
      await signIn(email ?? '', password)
      toast('Sesión iniciada. Sincronizando…', 'success')
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form className="flex max-w-md flex-col gap-2 rounded-xl border border-line bg-paper p-4" onSubmit={(e) => (e.preventDefault(), void submit())}>
      <p className="text-sm font-medium">Inicia sesión para reanudar la sincronización</p>
      <FieldShell label={`Contraseña de ${email}`} htmlFor="resume-password" error={error}>
        <input id="resume-password" type="password" autoComplete="current-password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
      </FieldShell>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={busy || !password}>{busy ? 'Entrando…' : 'Iniciar sesión'}</Button>
        <Button type="button" variant="ghost" onClick={() => email && sendPasswordReset(email).then(() => toast('Te enviamos un correo para crear una contraseña nueva.', 'success'), (e: Error) => setError(e.message))}>
          Olvidé mi contraseña
        </Button>
      </div>
    </form>
  )
}

function AccountActions() {
  const link = useLink()
  const session = useSession()
  const logout = async () => {
    const ok = await confirmAction({
      title: '¿Cerrar sesión?',
      message: 'Tus datos seguirán en este dispositivo y podrás seguir usándolos. Los cambios que hagas se guardarán aquí y se subirán cuando vuelvas a iniciar sesión.',
      confirmLabel: 'Cerrar sesión',
    })
    if (!ok) return
    await signOut()
    toast('Sesión cerrada. Seguimos en modo local.')
  }
  const unlink = async (wipe: boolean) => {
    const ok = await confirmAction(
      wipe
        ? {
            title: '¿Desvincular y borrar los datos de este dispositivo?',
            message: 'Útil en un equipo compartido. Tu información sigue en tu cuenta; en este dispositivo quedará vacía. Los cambios que aún no se hayan subido se perderán.',
            confirmLabel: 'Desvincular y borrar',
            danger: true,
          }
        : {
            title: '¿Desvincular este dispositivo?',
            message: 'Tus datos quedan en este dispositivo, en modo local. Dejarán de sincronizarse con tu cuenta (lo que ya está en la cuenta no se borra).',
            confirmLabel: 'Desvincular',
          },
    )
    if (!ok) return
    await unlinkDevice(wipe)
    if (session) await signOut().catch(() => undefined)
    await refreshLink()
    toast(wipe ? 'Dispositivo desvinculado y datos locales borrados.' : 'Dispositivo desvinculado. Seguimos en modo local.')
  }
  const email = session?.user.email ?? link?.email
  return (
    <div className="flex flex-col gap-2 text-sm">
      {session && <p className="text-ink-soft">Sesión iniciada como <span className="font-medium text-ink">{session.user.email}</span>.</p>}
      <div className="flex flex-wrap gap-2">
        {email && (
          <Button size="sm" variant="secondary" icon={<KeyRound size={14} />} onClick={() => sendPasswordReset(email).then(() => toast('Te enviamos un correo para cambiar la contraseña.', 'success'), (e: Error) => toast(e.message, 'error'))}>
            Cambiar contraseña
          </Button>
        )}
        {session && <Button size="sm" variant="secondary" icon={<LogOut size={14} />} onClick={logout}>Cerrar sesión</Button>}
        {link && <Button size="sm" variant="ghost" icon={<Unlink size={14} />} onClick={() => unlink(false)}>Desvincular dispositivo</Button>}
        {link && <Button size="sm" variant="ghost" className="text-danger hover:bg-danger/10 hover:text-danger" onClick={() => unlink(true)}>Desvincular y borrar de este dispositivo</Button>}
      </div>
    </div>
  )
}

type Step = 'intro' | 'account' | 'confirm-email' | 'review' | 'importing' | 'done' | 'error'

function ActivateWizard({ onClose }: { onClose: () => void }) {
  const { data } = useStoreSnapshot()
  const session = useSession()
  const [step, setStep] = useState<Step>(session ? 'review' : 'intro')
  const [tab, setTab] = useState<'signup' | 'signin' | 'reset'>('signup')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [inventory, setInventory] = useState<{ collection: CollectionKey; count: number }[]>()
  const [report, setReport] = useState<ImportReport>()

  // Cuando la sesión aparece (al confirmar el correo o iniciar sesión), pasa a revisar
  useEffect(() => {
    if (session && (step === 'account' || step === 'confirm-email' || step === 'intro')) setStep('review')
  }, [session, step])
  useEffect(() => {
    if (step === 'review') void localInventory().then(setInventory)
  }, [step])

  const submitAccount = async () => {
    setError('')
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError('Escribe un correo válido.')
    if (tab !== 'reset' && password.length < 8) return setError('La contraseña debe tener al menos 8 caracteres.')
    setBusy(true)
    try {
      if (tab === 'signup') {
        const { needsConfirmation } = await signUp(email.trim(), password)
        if (needsConfirmation) setStep('confirm-email')
      } else if (tab === 'signin') {
        await signIn(email.trim(), password)
      } else {
        await sendPasswordReset(email.trim())
        toast('Si el correo tiene cuenta, te llegará un enlace para crear una contraseña nueva.', 'success')
        setTab('signin')
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  const runImport = async () => {
    if (!session || !supabase) return
    setStep('importing')
    setError('')
    try {
      const r = await linkAndImport(supabase, session.user.id, session.user.email)
      await refreshLink()
      setReport(r)
      setStep(r.some((x) => x.missing > 0) ? 'error' : 'done')
      if (r.some((x) => x.missing > 0)) setError('Algunos registros aún no aparecen en tu cuenta. Siguen guardados en este dispositivo y se volverá a intentar automáticamente.')
    } catch (e) {
      await refreshLink()
      setError(e instanceof Error ? e.message : String(e))
      setStep('error')
    }
  }

  const retryVerify = async () => {
    if (!supabase) return
    setBusy(true)
    await syncNow()
    const r = await verifyImport(supabase).catch(() => undefined)
    setBusy(false)
    if (r) {
      setReport(r)
      if (!r.some((x) => x.missing > 0)) {
        setError('')
        setStep('done')
      }
    }
  }

  const total = inventory?.reduce((s, x) => s + x.count, 0) ?? 0
  const footer: Record<Step, ReactNode> = {
    intro: (
      <>
        <Button variant="ghost" onClick={onClose}>Ahora no</Button>
        <Button onClick={() => setStep('account')}>Sí, quiero activarla</Button>
      </>
    ),
    account: (
      <>
        <Button variant="ghost" onClick={() => setStep('intro')}>Atrás</Button>
        <Button onClick={submitAccount} disabled={busy}>
          {busy ? 'Un momento…' : tab === 'signup' ? 'Crear cuenta' : tab === 'signin' ? 'Iniciar sesión' : 'Enviar enlace'}
        </Button>
      </>
    ),
    'confirm-email': (
      <>
        <Button variant="ghost" onClick={() => resendConfirmation(email).then(() => toast('Correo reenviado.', 'success'), (e: Error) => setError(e.message))}>Reenviar correo</Button>
        <Button variant="secondary" onClick={() => (setTab('signin'), setStep('account'))}>Ya confirmé: iniciar sesión</Button>
      </>
    ),
    review: (
      <>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button onClick={runImport} disabled={!inventory}>{total ? `Subir ${total} registros y activar` : 'Activar sincronización'}</Button>
      </>
    ),
    importing: null,
    done: <Button onClick={onClose}>Listo</Button>,
    error: (
      <>
        <Button variant="ghost" onClick={onClose}>Cerrar</Button>
        {report && <Button onClick={retryVerify} disabled={busy}>{busy ? 'Comprobando…' : 'Volver a comprobar'}</Button>}
      </>
    ),
  }

  return (
    <Dialog open onClose={step === 'importing' ? () => undefined : onClose} eyebrow="Mis datos" title="Sincronización entre dispositivos" footer={footer[step]}>
      {step === 'intro' && (
        <div className="flex flex-col gap-3 text-sm leading-relaxed">
          <p>Con una cuenta, Casita guarda una copia de tu información en un servidor y la mantiene igual en todos tus dispositivos.</p>
          <ul className="flex flex-col gap-1.5 pl-1">
            <li>· Usa la misma información en tu iPad, tu computador y tu celular.</li>
            <li>· Recupera todo si borras el navegador, reinstalas o cambias de dispositivo.</li>
            <li>· Sigue funcionando sin internet: los cambios se suben cuando vuelve la conexión.</li>
          </ul>
          <p className="rounded-xl bg-ink/[0.04] p-3 text-ink-soft">
            <ShieldCheck size={15} className="mr-1 inline" />
            Para esto necesitamos tu autorización: tus registros y fotos se enviarán a la base de datos del proyecto (Supabase), protegidos por tu cuenta. Solo tú
            puedes leerlos con tu sesión. Los datos viajan cifrados (HTTPS), pero no hay cifrado de extremo a extremo: quien administra el servidor técnicamente podría
            acceder a ellos. Nada se borra de este dispositivo.
          </p>
        </div>
      )}
      {step === 'account' && (
        <form className="flex flex-col gap-3" onSubmit={(e) => (e.preventDefault(), void submitAccount())}>
          <div className="flex gap-1 rounded-full bg-ink/[0.05] p-1 text-sm" role="tablist">
            {(
              [
                ['signup', 'Crear cuenta'],
                ['signin', 'Ya tengo cuenta'],
              ] as const
            ).map(([k, label]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} className={`flex-1 rounded-full px-3 py-1.5 ${tab === k ? 'bg-paper shadow-sm' : 'text-ink-soft'}`} onClick={() => (setTab(k), setError(''))}>
                {label}
              </button>
            ))}
          </div>
          <FieldShell label="Correo" htmlFor="sync-email">
            <input id="sync-email" type="email" autoComplete="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} />
          </FieldShell>
          {tab !== 'reset' && (
            <FieldShell label="Contraseña" htmlFor="sync-password" help={tab === 'signup' ? 'Mínimo 8 caracteres.' : undefined}>
              <input id="sync-password" type="password" autoComplete={tab === 'signup' ? 'new-password' : 'current-password'} className="input" value={password} onChange={(e) => setPassword(e.target.value)} />
            </FieldShell>
          )}
          {error && <p className="text-sm text-danger" role="alert">{error}</p>}
          {tab === 'signin' && (
            <button type="button" className="self-start text-sm text-ink-soft underline underline-offset-4" onClick={() => setTab('reset')}>Olvidé mi contraseña</button>
          )}
          {tab === 'reset' && <p className="text-sm text-ink-soft">Te enviaremos un enlace para crear una contraseña nueva.</p>}
          <button type="submit" className="sr-only">Enviar</button>
        </form>
      )}
      {step === 'confirm-email' && (
        <div className="flex flex-col gap-3 text-sm leading-relaxed">
          <p>Te enviamos un correo a <span className="font-medium">{email}</span>. Ábrelo y toca el enlace para confirmar tu cuenta; volverás a Casita y continuaremos aquí.</p>
          <p className="text-ink-soft">Mientras tanto puedes seguir usando Casita: nada cambia en este dispositivo.</p>
          {error && <p className="text-danger">{error}</p>}
        </div>
      )}
      {step === 'review' && (
        <div className="flex flex-col gap-3 text-sm">
          <p>Sesión iniciada como <span className="font-medium">{session?.user.email}</span>. Revisa lo que se subirá a tu cuenta:</p>
          {!inventory ? (
            <Spinner />
          ) : total === 0 ? (
            <p className="text-ink-soft">No hay registros en este dispositivo. Si tu cuenta ya tiene información, se descargará aquí.</p>
          ) : (
            <ul className="grid grid-cols-2 gap-x-4 gap-y-1 rounded-xl border border-line bg-paper p-3">
              {inventory.map((x) => (
                <li key={x.collection} className="flex justify-between gap-2">
                  <span>{collectionLabel(x.collection)}</span>
                  <span className="tabular-nums text-ink-mute">{x.count}</span>
                </li>
              ))}
            </ul>
          )}
          {data.periods.length + data.cycleDays.length > 0 && (
            <p className="rounded-xl border border-line bg-paper p-3 text-ink-soft">
              <span className="font-medium text-ink">Mi ciclo no se sube:</span> tus {data.periods.length + data.cycleDays.length} registros de Mi ciclo se quedan solo en este dispositivo.
            </p>
          )}
          <p className="text-ink-soft">
            Se conservan las relaciones (pendientes de un proyecto, hitos de una meta…). Si tu cuenta ya tiene datos de otro dispositivo, se combinan sin duplicar. Tus datos
            locales no se borran.
          </p>
        </div>
      )}
      {step === 'importing' && (
        <div className="flex items-center gap-3 py-6 text-sm">
          <Spinner /> Subiendo y comprobando tus registros…
        </div>
      )}
      {(step === 'done' || step === 'error') && (
        <div className="flex flex-col gap-3 text-sm">
          {step === 'done' ? (
            <p className="flex items-center gap-2 font-medium"><CheckCircle2 size={18} /> Sincronización activada. Todo quedó en tu cuenta.</p>
          ) : (
            <p className="flex items-start gap-2 text-danger"><CloudOff size={18} className="mt-0.5 shrink-0" /> {error}</p>
          )}
          {report && report.length > 0 && (
            <ul className="grid grid-cols-2 gap-x-4 gap-y-1 rounded-xl border border-line bg-paper p-3">
              {report.map((x) => (
                <li key={x.collection} className="flex justify-between gap-2">
                  <span>{collectionLabel(x.collection)}</span>
                  <span className="tabular-nums text-ink-mute">{x.missing ? `${x.local - x.missing} de ${x.local}` : `${x.local} ✓`}</span>
                </li>
              ))}
            </ul>
          )}
          {step === 'done' && <p className="text-ink-soft">Abre Casita en otro dispositivo, ve a Configuración › Mis datos y sincronización e inicia sesión con la misma cuenta.</p>}
        </div>
      )}
    </Dialog>
  )
}

/* ───────── Copias de seguridad ───────── */

export function BackupTools() {
  const { data } = useStoreSnapshot()
  const meta = useBackupMeta()
  const link = useLink()
  const fileInput = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<LoadedBackup & { already: boolean }>()
  const [restoring, setRestoring] = useState(false)
  const [csv, setCsv] = useState<CollectionKey>('tasks')

  const pick = async (file?: File) => {
    if (!file) return
    try {
      const backup = await readBackup(file)
      const { info } = backup
      const imported = (await getBackupMeta()).importedBackupIds ?? []
      setPending({ ...backup, already: Boolean(info.backupId && imported.includes(info.backupId)) })
    } catch (err) {
      toast(err instanceof Error ? err.message : 'No se pudo leer el archivo.', 'error')
    } finally {
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  const apply = async (how: 'merge' | 'replace') => {
    if (!pending) return
    const { info } = pending
    if (how === 'replace') {
      const ok = await confirmAction({
        title: '¿Reemplazar todo con esta copia?',
        message: `Se borrarán los ${totalRecords(data)} registros actuales${link ? ' (también en tu cuenta sincronizada)' : ''} y quedarán los ${info.total} de la copia. También se borrarán las fotos que la copia no use. Te recomendamos exportar antes una copia.`,
        confirmLabel: 'Reemplazar',
        danger: true,
      })
      if (!ok) return
    }
    setRestoring(true)
    try {
      const r = await restoreBackup(pending, how)
      const photos = (r.photos ? ` ${plural(r.photos, 'foto recuperada', 'fotos recuperadas')}.` : '') + (r.damaged ? ` ${plural(r.damaged, 'foto dañada', 'fotos dañadas')} en el archivo.` : '')
      toast((r.merged ? `Copia combinada: ${r.merged.added} nuevos, ${r.merged.updated} actualizados, ${r.merged.unchanged} ya estaban.` : 'Copia restaurada.') + photos, 'success')
      if (info.backupId) await markImported(info.backupId)
      setPending(undefined)
    } catch {
      toast('No se pudo importar la copia. Puede que no haya espacio en el dispositivo.', 'error')
    } finally {
      setRestoring(false)
    }
  }

  const wipe = async () => {
    const ok = await confirmAction({
      title: '¿Borrar toda tu información?',
      message: link ? 'Se eliminarán todos los registros y sus fotos de este dispositivo y de tu cuenta sincronizada. Esta acción no se puede deshacer.' : 'Se eliminarán todos los registros y sus fotos de este dispositivo. Esta acción no se puede deshacer.',
      confirmLabel: 'Borrar todo',
      danger: true,
    })
    if (!ok) return
    await store.replaceAll(emptyState())
    await deleteUnusedPhotos()
    toast('Tu información fue borrada.')
  }

  const withData = COLLECTION_KEYS.filter((k) => data[k].length)

  return (
    <div className="flex flex-col gap-4">
      {!link && (
        <p className="flex items-start gap-2 rounded-xl border border-line bg-paper p-3 text-sm text-ink-soft">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          En modo local, tu información solo existe en este navegador. Si borras los datos de Safari, desinstalas la app o pierdes el dispositivo, se pierde. Exporta una
          copia de vez en cuando o activa la sincronización.
        </p>
      )}
      <p className="text-sm text-ink-soft">Última copia exportada: <span className="text-ink">{meta ? when(meta.lastExportAt) : '…'}</span></p>
      <div className="flex flex-wrap gap-2">
        <BackupExportButton label="Exportar mis datos (JSON)" />
        <Button variant="secondary" icon={<Upload size={16} />} onClick={() => fileInput.current?.click()}>Importar copia</Button>
        <input ref={fileInput} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-label="Archivo de copia" onChange={(e) => pick(e.target.files?.[0])} />
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <FieldShell label="Exportar una sección a CSV (Excel)" htmlFor="csv-collection">
          <select id="csv-collection" className="input" value={csv} onChange={(e) => setCsv(e.target.value as CollectionKey)}>
            {(withData.length ? withData : COLLECTION_KEYS).map((k) => (
              <option key={k} value={k}>{collectionLabel(k)} ({data[k].length})</option>
            ))}
          </select>
        </FieldShell>
        <Button variant="secondary" icon={<FileSpreadsheet size={16} />} onClick={() => exportCsv(csv, data[csv] as never)} disabled={!data[csv].length}>Exportar CSV</Button>
      </div>
      <p className="text-xs text-ink-mute">La copia JSON lleva tus registros y tus fotos en un solo archivo. El CSV es solo una tabla, sin fotos.</p>
      <div>
        <Button variant="ghost" className="text-danger hover:bg-danger/10 hover:text-danger" onClick={wipe}>Borrar toda mi información</Button>
      </div>

      {pending && (
        <Dialog
          open
          onClose={() => setPending(undefined)}
          eyebrow="Importar copia"
          title="¿Cómo quieres importarla?"
          footer={
            <>
              <Button variant="ghost" disabled={restoring} onClick={() => setPending(undefined)}>Cancelar</Button>
              <Button variant="secondary" disabled={restoring} onClick={() => apply('replace')}>Reemplazar todo</Button>
              <Button disabled={restoring} onClick={() => apply('merge')}>{restoring ? 'Importando…' : 'Combinar'}</Button>
            </>
          }
        >
          <div className="flex flex-col gap-3 text-sm leading-relaxed">
            <p>
              La copia tiene <span className="font-medium">{pending.info.total} registros{pending.photos.length > 0 && ` y ${plural(pending.photos.length, 'foto', 'fotos')}`}</span>
              {pending.info.exportedAt && <> y se exportó el {new Date(pending.info.exportedAt).toLocaleString('es-CO', { dateStyle: 'long', timeStyle: 'short' })}</>}.
              {pending.info.skipped > 0 && ` ${pending.info.skipped} registros dañados se omitirán.`}
            </p>
            {!pending.photos.length && referencedPhotos(pending.state).size > 0 && <p>Es una copia sin fotos: vuelven los registros, pero no las imágenes que no estén ya en este dispositivo.</p>}
            {pending.already && (
              <p className="rounded-xl border border-line bg-paper p-3">
                <AlertTriangle size={15} className="mr-1 inline" /> Ya importaste esta copia antes. Si la combinas de nuevo no se duplicará nada: los registros iguales se reconocen.
              </p>
            )}
            <p><span className="font-medium">Combinar</span> añade lo que falta y actualiza lo que en la copia es más reciente, sin duplicar.</p>
            <p><span className="font-medium">Reemplazar todo</span> deja exactamente lo que hay en la copia.</p>
          </div>
        </Dialog>
      )}
    </div>
  )
}

/* ───────── Privacidad ───────── */

export function PrivacyInfo() {
  return (
    <ul className="flex flex-col gap-2 text-sm leading-relaxed text-ink-soft">
      <li><span className="font-medium text-ink">Modo local:</span> tu información se guarda en la base de datos de este navegador (IndexedDB). No se envía a ningún servidor ni se usa publicidad o analítica.</li>
      <li><span className="font-medium text-ink">Meteorología (opcional):</span> si la activas, se envían coordenadas aproximadas a Open-Meteo para consultar el clima.</li>
      <li><span className="font-medium text-ink">Sincronización (opcional):</span> solo con tu autorización. Los datos viajan por HTTPS a Supabase y cada fila está protegida con reglas de acceso (RLS) para que solo tu cuenta pueda verla. No es cifrado de extremo a extremo.</li>
      <li><span className="font-medium text-ink">Mi ciclo:</span> tus menstruaciones y registros diarios nunca salen de este dispositivo. No se sincronizan aunque actives una cuenta; solo viajan en las copias de seguridad que exportas.</li>
      <li><span className="font-medium text-ink">Tus copias:</span> los archivos que exportas quedan donde tú los guardes; trátalos como documentos privados.</li>
    </ul>
  )
}
