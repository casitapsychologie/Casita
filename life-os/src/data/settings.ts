import { useSyncExternalStore } from 'react'

/** Preferencias de este dispositivo. */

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
}

const KEY = 'casita-life-os:settings:v1'

const defaults: Settings = {
  name: '',
  widgetOrder: HOME_WIDGETS.map((w) => w.key),
  hiddenWidgets: [],
  weather: { enabled: false },
  sidebarCollapsed: false,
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

export function updateSettings(patch: Partial<Settings>) {
  settings = { ...settings, ...patch }
  localStorage.setItem(KEY, JSON.stringify(settings))
  listeners.forEach((l) => l())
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
