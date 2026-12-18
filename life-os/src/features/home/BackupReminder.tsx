import { Download, X } from 'lucide-react'
import { Button, ButtonLink } from '@/components/ui/Button'
import { markExported, snoozeReminder, useBackupMeta } from '@/data/backupMeta'
import { totalRecords } from '@/data/selectors'
import { useStoreSnapshot } from '@/data/store'
import { useLink } from '@/data/sync/controller'
import { exportBackup } from '@/lib/export'
import { toast } from '@/lib/toast'

const DAYS = 14

/** Recordatorio amable de copia de seguridad (solo en modo local). */
export function BackupReminder() {
  const { data } = useStoreSnapshot()
  const meta = useBackupMeta()
  const link = useLink()
  if (!meta || link !== null) return null
  const count = totalRecords(data)
  if (count < 5) return null
  const now = Date.now()
  if (meta.reminderSnoozedUntil && new Date(meta.reminderSnoozedUntil).getTime() > now) return null
  const last = meta.lastExportAt ? new Date(meta.lastExportAt).getTime() : 0
  if (now - last < DAYS * 864e5) return null

  const save = async () => {
    const { exportedAt } = exportBackup(data)
    await markExported(exportedAt)
    toast('Copia descargada. Guárdala en Archivos o iCloud.', 'success')
  }

  return (
    <aside className="mt-6 flex flex-wrap items-center gap-3 rounded-[var(--radius-card)] border border-line bg-paper/70 px-4 py-3 text-sm" data-testid="backup-reminder">
      <p className="min-w-0 flex-1 text-ink-soft">
        {last ? 'Hace un tiempo que no guardas una copia.' : 'Aún no has guardado una copia de tu información.'} Tus datos viven solo en este dispositivo.
      </p>
      <div className="flex items-center gap-1">
        <Button size="sm" variant="secondary" icon={<Download size={14} />} onClick={save}>Guardar copia</Button>
        <ButtonLink size="sm" variant="ghost" to="/ajustes#mis-datos">Opciones</ButtonLink>
        <button type="button" aria-label="Recordar en una semana" title="Recordar en una semana" onClick={() => void snoozeReminder(7)} className="rounded-full p-1.5 text-ink-mute hover:bg-ink/5">
          <X size={15} />
        </button>
      </div>
    </aside>
  )
}
