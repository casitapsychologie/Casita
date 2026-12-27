import { useEffect, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { Cloud } from 'lucide-react'
import { PageHeader } from '@/components/layout/PageHeader'
import { UniverseTheme } from '@/components/layout/Theme'
import { Button } from '@/components/ui/Button'
import { PendingNote } from '@/components/ui/Primitives'
import { CASITAS } from '@/config/universes'
import { HOME_WIDGETS, updateSettings, useSettings } from '@/data/settings'
import { toast } from '@/lib/toast'
import { requestLocation } from '../home/weather'
import { BackupTools, DataSyncStatus, PrivacyInfo, SyncAccount } from './DataSyncSection'
import { InstallGuide } from './InstallGuide'
import { PinSettings } from '../lock/PinSettings'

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
  const [name, setName] = useState(settings.name)
  const [locating, setLocating] = useState(false)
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

      <Block title="Decoración del mes" description="Una guirnalda distinta cada mes en Inicio, Mi día y Calendario. Solo cambia en este dispositivo.">
        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-line bg-paper px-3.5 py-3 text-sm sm:max-w-sm">
          <input type="checkbox" className="h-4 w-4 accent-[var(--u-ink)]" checked={settings.monthDecor} onChange={(e) => updateSettings({ monthDecor: e.target.checked })} />
          Mostrar la guirnalda del mes
        </label>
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

      <Block id="mis-datos" title="Mis datos y sincronización" description="Dónde vive tu información, cómo protegerla y cómo llevarla a tus otros dispositivos.">
        <div className="flex flex-col gap-8">
          <DataSyncStatus />
          <div>
            <h3 className="mb-3 font-serif text-xl">Sincronización y cuenta</h3>
            <SyncAccount />
          </div>
          <div>
            <h3 className="mb-3 font-serif text-xl">Copias de seguridad</h3>
            <BackupTools />
          </div>
          <div>
            <h3 className="mb-3 font-serif text-xl">Privacidad</h3>
            <PrivacyInfo />
          </div>
          <div id="instalar">
            <h3 className="mb-3 font-serif text-xl">Instalar en tu iPad</h3>
            <InstallGuide />
          </div>
        </div>
      </Block>

      <Block id="pin" title="Bloqueo con PIN" description="Pide un código para abrir Casita en este dispositivo.">
        <PinSettings />
      </Block>

      <Block title="Próximamente" description="Funciones previstas en la hoja de ruta.">
        <div className="flex flex-col gap-2">
          <PendingNote>Avisos propios de Casita y alarmas de cumpleaños. Por ahora, «Poner alarma» en eventos, pendientes y citas usa el Calendario de tu dispositivo.</PendingNote>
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
