/**
 * Colores para las franjas del calendario (eventos de uno o varios días).
 * Cada tinta tiene contraste ≥ 5,8:1 sobre su fondo, para que el nombre se lea bien.
 */
export const EVENT_COLORS = {
  amarillo: { label: 'Amarillo', bg: '#FBE7A1', ink: '#664A00' },
  rosa: { label: 'Rosa', bg: '#F6D3DF', ink: '#882B50' },
  coral: { label: 'Coral', bg: '#F7CFCB', ink: '#8E2B22' },
  durazno: { label: 'Durazno', bg: '#F9D7C2', ink: '#873A10' },
  menta: { label: 'Menta', bg: '#D0ECDB', ink: '#1F5E3C' },
  cielo: { label: 'Cielo', bg: '#CFE5F3', ink: '#1C5677' },
  lavanda: { label: 'Lavanda', bg: '#E0D9F6', ink: '#4A3990' },
  arena: { label: 'Arena', bg: '#EAE2D3', ink: '#574A36' },
} as const

export type EventColor = keyof typeof EVENT_COLORS
export const EVENT_COLOR_KEYS = Object.keys(EVENT_COLORS) as EventColor[]

export function eventColor(key?: string) {
  return key && key in EVENT_COLORS ? EVENT_COLORS[key as EventColor] : undefined
}
