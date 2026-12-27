import { useState } from 'react'
import { Download } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { buildBackup, type BuiltBackup } from '@/data/backup'
import { markExported } from '@/data/backupMeta'
import { store } from '@/data/store'
import { isAppleMobile } from '@/lib/device'
import { downloadBlob } from '@/lib/export'
import { formatBytes, plural } from '@/lib/format'
import { toast } from '@/lib/toast'

/**
 * Guarda una copia completa. En iPhone y iPad la app instalada no descarga
 * archivos de forma confiable: se usa «Compartir», que necesita un toque
 * propio cuando el archivo ya está listo.
 */
export function BackupExportButton({ label, size }: { label: string; size?: 'sm' | 'md' }) {
  const [busy, setBusy] = useState(false)
  const [ready, setReady] = useState<BuiltBackup>()

  const missingText = (b: BuiltBackup) => (b.missing ? ` ${plural(b.missing, 'foto no estaba', 'fotos no estaban')} en este dispositivo y no ${b.missing === 1 ? 'va' : 'van'} en la copia.` : '')
  const finish = async (b: BuiltBackup, message: string) => {
    await markExported(b.exportedAt)
    toast(message + missingText(b), 'success')
  }

  const start = async () => {
    setBusy(true)
    try {
      const b = await buildBackup(store.getSnapshot().data)
      if (isAppleMobile() && navigator.canShare?.({ files: [b.file] })) return setReady(b)
      downloadBlob(b.file.name, b.file)
      await finish(b, `Copia descargada${b.photos ? ` con ${plural(b.photos, 'foto', 'fotos')}` : ''} (${formatBytes(b.file.size)}). Guárdala en un lugar seguro.`)
    } catch {
      toast('No se pudo preparar la copia. Inténtalo de nuevo.', 'error')
    } finally {
      setBusy(false)
    }
  }

  const share = async () => {
    if (!ready) return
    try {
      await navigator.share({ files: [ready.file] })
      await finish(ready, 'Listo. Revisa que la copia esté donde la guardaste.')
      setReady(undefined)
    } catch (err) {
      if ((err as Error).name !== 'AbortError') toast('No se pudo guardar la copia. Inténtalo de nuevo.', 'error')
    }
  }

  return (
    <>
      <Button size={size} variant="secondary" icon={<Download size={size === 'sm' ? 14 : 16} />} disabled={busy} onClick={() => void start()}>
        {busy ? 'Preparando copia…' : label}
      </Button>
      {ready && (
        <Dialog
          open
          onClose={() => setReady(undefined)}
          size="sm"
          eyebrow="Copia de seguridad"
          title="Tu copia está lista"
          footer={
            <>
              <Button variant="ghost" onClick={() => setReady(undefined)}>Cancelar</Button>
              <Button data-autofocus onClick={() => void share()}>Guardar copia</Button>
            </>
          }
        >
          <div className="flex flex-col gap-3 text-sm leading-relaxed text-ink-soft">
            <p>Lleva todos tus registros{ready.photos ? ` y ${plural(ready.photos, 'foto', 'fotos')}` : ''}. Pesa {formatBytes(ready.file.size)}.{missingText(ready)}</p>
            <p>Toca «Guardar copia» y elige <span className="font-medium text-ink">Guardar en Archivos</span>. Si la pones en iCloud Drive, la tendrás aunque cambies de iPad.</p>
            <p>El archivo no tiene contraseña: guárdalo como un documento privado.</p>
          </div>
        </Dialog>
      )}
    </>
  )
}
