import { useSyncExternalStore } from 'react'

/**
 * Preferencias. Nombre, orden y visibilidad de widgets y foto de portada se
 * sincronizan con la cuenta (si está activa); meteorología y el estado de la
 * barra lateral son siempre de este dispositivo.
 */

export const HOME_WIDGETS = [
  { key: 'intention', label: 'Intención del día' },
  { key: 'priorities', label: 'Tres prioridades' },
  { key: 'agenda', label: 'Próximas citas' },
  { key: 'tasks', label: 'Pendientes' },
  { key: 'habits', label: 'Hábitos de hoy' },
  { key: 'wins', label: 'Pequeñas victorias' },
  { key: 'goals', label: 'Objetivos en progreso' },
  { key: 'nextEvent', label: 'Próximo evento importante' },
  { key: 'universes', label: 'Mis seis universos' },
] as const

export type WidgetKey = (typeof HOME_WIDGETS)[number]['key']

export type Settings = {
  name: string
  widgetOrder: WidgetKey[]
  hiddenWidgets: WidgetKey[]
  weather: { enabled: boolean; lat?: number; lon?: number; place?: string }
  coverPhotoId?: string
  sidebarCollapsed: boolean
  /** Guirnalda y colores del mes (preferencia de este dispositivo). */
  monthDecor: boolean
  /** Última edición de las preferencias que se sincronizan. */
  updatedAt?: string
}

const SYNCED = ['name', 'widgetOrder', 'hiddenWidgets', 'coverPhotoId'] as const
type SyncedKey = (typeof SYNCED)[number]

const KEY = 'casita-life-os:settings:v1'

const defaults: Settings = {
  name: '',
  widgetOrder: HOME_WIDGETS.map((w) => w.key),
  hiddenWidgets: [],
  weather: { enabled: false },
  sidebarCollapsed: false,
  monthDecor: true,
}

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return defaults
    const parsed = { ...defaults, ...(JSON.parse(raw) as Partial<Settings>) }
    // Garantiza que widgets nuevos aparezcan aunque la configuración sea antigua
    const known = new Set(parsed.widgetOrder)
    parsed.widgetOrder = [...parsed.widgetOrder.filter((k) => HOME_WIDGETS.some((w) => w.key === k)), ...defaults.widgetOrder.filter((k) => !known.has(k))]
    return parsed
  } catch {
    return defaults
  }
}

let settings = load()
const listeners = new Set<() => void>()

export function getSettings() {
  return settings
}

const syncListeners = new Set<() => void>()

function persist(next: Settings) {
  settings = next
  localStorage.setItem(KEY, JSON.stringify(settings))
  listeners.forEach((l) => l())
}

export function updateSettings(patch: Partial<Settings>) {
  const touchesSynced = Object.keys(patch).some((k) => (SYNCED as readonly string[]).includes(k))
  persist({ ...settings, ...patch, ...(touchesSynced ? { updatedAt: new Date().toISOString() } : {}) })
  if (touchesSynced) syncListeners.forEach((l) => l())
}

/** Avisa cuando cambia una preferencia que se sincroniza. */
export function onSettingsChange(fn: () => void): () => void {
  syncListeners.add(fn)
  return () => syncListeners.delete(fn)
}

/** Preferencias que viajan con la cuenta. */
export function syncedSettings(): Partial<Pick<Settings, SyncedKey>> {
  const out: Record<string, unknown> = {}
  for (const k of SYNCED) if (settings[k] !== undefined) out[k] = settings[k]
  return out as Partial<Pick<Settings, SyncedKey>>
}

/** Aplica preferencias recibidas de la cuenta (sin volver a marcarlas como cambio local). */
export function replaceSyncedSettings(data: Record<string, unknown>, at: string) {
  const patch: Partial<Settings> = {}
  if (typeof data.name === 'string') patch.name = data.name
  if (Array.isArray(data.widgetOrder)) patch.widgetOrder = data.widgetOrder.filter((k): k is WidgetKey => HOME_WIDGETS.some((w) => w.key === k))
  if (Array.isArray(data.hiddenWidgets)) patch.hiddenWidgets = data.hiddenWidgets.filter((k): k is WidgetKey => HOME_WIDGETS.some((w) => w.key === k))
  patch.coverPhotoId = typeof data.coverPhotoId === 'string' ? data.coverPhotoId : undefined
  const order = patch.widgetOrder ?? settings.widgetOrder
  const known = new Set(order)
  patch.widgetOrder = [...order, ...defaults.widgetOrder.filter((k) => !known.has(k))]
  persist({ ...settings, ...patch, updatedAt: at })
}

export function resetSettings() {
  settings = defaults
  localStorage.removeItem(KEY)
  listeners.forEach((l) => l())
}

export function useSettings(): Settings {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => settings,
    () => settings,
  )
}
