import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { Cloud, Download, HardDrive, LogOut, Upload } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { UniverseTheme } from '@/components/layout/Theme'
import { Button } from '@/components/ui/Button'
import { confirmAction } from '@/components/ui/Confirm'
import { PendingNote } from '@/components/ui/Primitives'
import { CASITAS } from '@/config/universes'
import { LocalAdapter } from '@/data/adapters/local'
import { totalRecords } from '@/data/selectors'
import { HOME_WIDGETS, updateSettings, useSettings } from '@/data/settings'
import { emptyState, store, useStoreSnapshot } from '@/data/store'
import { isSupabaseConfigured, supabase } from '@/data/supabase'
import { COLLECTION_KEYS, type DataState } from '@/data/types'
import { exportBackup, parseBackup } from '@/lib/export'
import { toast } from '@/lib/toast'
import { requestLocation } from '../home/weather'
import { useSession } from '../auth/session'

function Block({ id, title, description, children }: { id?: string; title: string; description?: string; children: ReactNode }) {
  return (
    <section id={id} className="grid gap-4 border-b border-line py-8 md:grid-cols-[18rem_1fr] md:gap-10">
      <div>
        <h2 className="font-serif text-[1.6rem] leading-tight">{title}</h2>
        {description && <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{description}</p>}
      </div>
      <div>{children}</div>
    </section>
  )
}

export function SettingsPage() {
  const settings = useSettings()
  const { data, mode } = useStoreSnapshot()
  const session = useSession()
  const [name, setName] = useState(settings.name)
  const [locating, setLocating] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const { hash } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [hash])

  const connectWeather = async () => {
    setLocating(true)
    try {
      const { lat, lon } = await requestLocation()
      updateSettings({ weather: { enabled: true, lat, lon } })
      toast('Meteorología conectada.', 'success')
    } catch (err) {
      toast(err instanceof Error ? err.message : 'No se pudo obtener tu ubicación.', 'error')
    } finally {
      setLocating(false)
    }
  }

  const importFile = async (file?: File) => {
    if (!file) return
    try {
      const incoming = parseBackup(await file.text())
      const n = COLLECTION_KEYS.reduce((s, k) => s + incoming[k].length, 0)
      const ok = await confirmAction({
        title: '¿Restaurar esta copia?',
        message: `La copia tiene ${n} registros. Reemplazará toda la información actual (${totalRecords(data)} registros). Te recomendamos exportar antes una copia.`,
        confirmLabel: 'Restaurar',
        danger: true,
      })
      if (!ok) return
      await store.replaceAll(incoming)
      toast('Copia restaurada.', 'success')
    } catch (err) {
      toast(err instanceof Error ? err.message : 'No se pudo leer el archivo.', 'error')
    } finally {
      if (fileInput.current) fileInput.current.value = ''
    }
  }

  const wipe = async () => {
    const ok = await confirmAction({ title: '¿Borrar toda tu información?', message: 'Se eliminarán todos los registros. Esta acción no se puede deshacer.', confirmLabel: 'Borrar todo', danger: true })
    if (!ok) return
    await store.replaceAll(emptyState())
    toast('Tu información fue borrada.')
  }

  const uploadLocal = async () => {
    const local = await new LocalAdapter().loadAll()
    const state = { ...emptyState(), ...local } as DataState
    const n = COLLECTION_KEYS.reduce((s, k) => s + (state[k]?.length ?? 0), 0)
    if (!n) return toast('No hay datos guardados en este dispositivo.')
    const added = await store.mergeAll(state)
    toast(`${added} registros subidos a tu cuenta.`, 'success')
  }

  return (
    <UniverseTheme casita="lie">
      <PageHeader crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Configuración' }]} eyebrow="Ajustes" title="Configuración" description="Personaliza tu Casita y cuida tu información." botanical="leaf" />

      <Block title="Sobre ti" description="Así te saludará Casita en la página de inicio.">
        <form
          className="flex max-w-md gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            updateSettings({ name: name.trim() })
            toast('Nombre guardado.', 'success')
          }}
        >
          <label className="flex-1">
            <span className="sr-only">Tu nombre</span>
            <input className="input" placeholder="Tu nombre" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
          </label>
          <Button type="submit">Guardar</Button>
        </form>
      </Block>

      <Block title="Página de inicio" description="Elige qué widgets ver. También puedes reordenarlos con «Personalizar» en el inicio.">
        <ul className="grid gap-2 sm:grid-cols-2">
          {HOME_WIDGETS.map((w) => {
            const on = !settings.hiddenWidgets.includes(w.key)
            return (
              <li key={w.key}>
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-line bg-paper px-3.5 py-3 text-sm">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[var(--u-ink)]"
                    checked={on}
                    onChange={() => updateSettings({ hiddenWidgets: on ? [...settings.hiddenWidgets, w.key] : settings.hiddenWidgets.filter((k) => k !== w.key) })}
                  />
                  {w.label}
                </label>
              </li>
            )
          })}
        </ul>
      </Block>

      <Block id="meteorologia" title="Meteorología" description="Usa tu ubicación para mostrar el clima en el inicio. Los datos vienen de Open-Meteo, un servicio abierto; tu ubicación solo se guarda en este dispositivo.">
        {settings.weather.enabled ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm text-ink-soft">Conectada para tu ubicación actual.</span>
            <Button variant="secondary" size="sm" onClick={connectWeather} disabled={locating}>Actualizar ubicación</Button>
            <Button variant="ghost" size="sm" onClick={() => updateSettings({ weather: { enabled: false } })}>Desconectar</Button>
          </div>
        ) : (
          <Button variant="secondary" icon={<Cloud size={16} />} onClick={connectWeather} disabled={locating}>
            {locating ? 'Pidiendo ubicación…' : 'Conectar meteorología'}
          </Button>
        )}
      </Block>

      <Block title="Tu información" description="Exporta una copia de seguridad cuando quieras. Las fotos no se incluyen en el archivo.">
        <div className="mb-5 flex items-start gap-3 rounded-xl border border-line bg-paper p-4 text-sm">
          {mode === 'cloud' ? <Cloud size={18} className="mt-0.5 shrink-0" /> : <HardDrive size={18} className="mt-0.5 shrink-0" />}
          <div>
            <p className="font-medium">{mode === 'cloud' ? 'Sincronizado con tu cuenta' : 'Guardado en este dispositivo'}</p>
            <p className="mt-0.5 text-ink-soft">
              {mode === 'cloud'
                ? `Sesión iniciada como ${session?.user.email ?? 'usuario'}. Tus datos se guardan en Supabase, protegidos por tu cuenta.`
                : 'Tus datos se guardan en el almacenamiento de este navegador. Si borras los datos del navegador o cambias de dispositivo, no los verás. Exporta copias con frecuencia.'}
            </p>
            <p className="mt-1 text-xs text-ink-mute">{totalRecords(data)} registros en total.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" icon={<Download size={16} />} onClick={() => exportBackup(data)}>Exportar copia (JSON)</Button>
          <Button variant="secondary" icon={<Upload size={16} />} onClick={() => fileInput.current?.click()}>Restaurar copia</Button>
          <input ref={fileInput} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} onChange={(e) => importFile(e.target.files?.[0])} />
          {mode === 'cloud' && <Button variant="secondary" icon={<Upload size={16} />} onClick={uploadLocal}>Subir datos de este dispositivo</Button>}
          <Button variant="ghost" className="text-danger hover:bg-danger/10 hover:text-danger" onClick={wipe}>Borrar toda mi información</Button>
        </div>
        <p className="mt-3 text-xs text-ink-mute">Cada sección también permite exportar sus registros a CSV (compatible con Excel).</p>
      </Block>

      <Block title="Cuenta y nube" description="Sincroniza entre dispositivos con una cuenta segura.">
        {isSupabaseConfigured ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm text-ink-soft">{session ? `Conectada como ${session.user.email}` : 'Sin sesión'}</span>
            {session && supabase && (
              <Button variant="secondary" size="sm" icon={<LogOut size={14} />} onClick={() => void supabase!.auth.signOut()}>
                Cerrar sesión
              </Button>
            )}
          </div>
        ) : (
          <PendingNote>
            La sincronización en la nube está preparada pero aún no conectada. Para activarla, crea un proyecto en Supabase, aplica la migración incluida y configura
            <code className="mx-1 rounded bg-ink/5 px-1">VITE_SUPABASE_URL</code> y <code className="mx-1 rounded bg-ink/5 px-1">VITE_SUPABASE_ANON_KEY</code>
            (ver README).
          </PendingNote>
        )}
      </Block>

      <Block title="Próximamente" description="Funciones previstas en la hoja de ruta.">
        <div className="flex flex-col gap-2">
          <PendingNote>Recordatorios y notificaciones de pendientes, citas y cumpleaños.</PendingNote>
          <PendingNote>Eventos y pendientes que se repiten automáticamente.</PendingNote>
          <PendingNote>Conexión con Google Calendar e importación de extractos bancarios.</PendingNote>
          <PendingNote>Listas compartidas con tu familia.</PendingNote>
        </div>
      </Block>

      <Block title="Las seis casitas" description="La identidad cromática de tus universos.">
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-6">
          {Object.values(CASITAS).map((c) => (
            <li key={c.key} className="overflow-hidden rounded-xl border border-line">
              <div className="h-16" style={{ background: c.color }} />
              <div className="bg-paper px-2.5 py-2 text-xs">
                <p className="font-serif text-base" style={{ color: c.ink }}>{c.name}</p>
                <p className="text-ink-mute">{c.color}</p>
              </div>
            </li>
          ))}
        </ul>
      </Block>
    </UniverseTheme>
  )
}
