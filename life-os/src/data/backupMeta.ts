import { useEffect, useState } from 'react'
import { getMeta, onExternalChange, patchMeta, type BackupMeta } from './local/db'

/** Registro de copias de seguridad (fecha de la última exportación, copias ya importadas). */

const listeners = new Set<() => void>()

export async function getBackupMeta(): Promise<BackupMeta> {
  try {
    return (await getMeta<BackupMeta>('backup')) ?? {}
  } catch {
    return {}
  }
}

async function patch(p: Partial<BackupMeta>) {
  await patchMeta<BackupMeta>('backup', p)
  listeners.forEach((l) => l())
}

export const markExported = (at: string) => patch({ lastExportAt: at })
export async function markImported(backupId: string) {
  const m = await getBackupMeta()
  await patch({ importedBackupIds: [...new Set([...(m.importedBackupIds ?? []), backupId])].slice(-50) })
}
export const snoozeReminder = (days: number) => patch({ reminderSnoozedUntil: new Date(Date.now() + days * 864e5).toISOString() })

export function useBackupMeta(): BackupMeta | undefined {
  const [meta, setMeta] = useState<BackupMeta>()
  useEffect(() => {
    const load = () => void getBackupMeta().then(setMeta)
    load()
    listeners.add(load)
    const off = onExternalChange(load)
    return () => {
      listeners.delete(load)
      off()
    }
  }, [])
  return meta
}

/** Estado del almacenamiento del navegador (persistente o no, espacio usado). */
export type StorageInfo = { persisted?: boolean; usage?: number; quota?: number }
export function useStorageInfo(): StorageInfo {
  const [info, setInfo] = useState<StorageInfo>({})
  useEffect(() => {
    const s = navigator.storage
    if (!s) return
    void Promise.all([s.persisted?.().catch(() => undefined), s.estimate?.().catch(() => undefined)]).then(([persisted, est]) =>
      setInfo({ persisted, usage: est?.usage, quota: est?.quota }),
    )
  }, [])
  return info
}
