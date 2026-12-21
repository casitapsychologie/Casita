/**
 * Biblioteca de stickers de Casita: acuarelas originales. Los dibujos se pintan
 * con scripts/stickers/pintar.cjs y van incluidos en la app (funcionan sin conexión).
 */

const IMAGES = import.meta.glob<string>('../../assets/stickers/*.webp', { eager: true, query: '?url', import: 'default' })

export const stickerImage = (id: string): string | undefined => IMAGES[`../../assets/stickers/${id}.webp`]

export type StickerCategory = 'navidad' | 'fiestas' | 'estaciones' | 'planes' | 'frases'

export const STICKER_CATEGORIES: { key: StickerCategory; label: string }[] = [
  { key: 'navidad', label: 'Navidad y Reyes' },
  { key: 'fiestas', label: 'Fechas que celebramos' },
  { key: 'estaciones', label: 'Estaciones' },
  { key: 'planes', label: 'Planes y momentos' },
  { key: 'frases', label: 'Frases' },
]

export type StickerDef = {
  id: string
  label: string
  category: StickerCategory
  /** Meses (1–12) en que se sugiere. Sin meses: se sugiere todo el año. */
  months?: number[]
  /** Día del año en que se celebra (MM-DD), o una función para fechas móviles. */
  day?: string | ((year: number) => string)
  /** Nombre de la celebración, si tiene una fecha concreta. */
  occasion?: string
}

/** n-ésimo día de la semana (0 = domingo) de un mes; n = -1 para el último. */
function nthWeekday(year: number, month: number, weekday: number, n: number) {
  if (n > 0) {
    const first = new Date(year, month - 1, 1).getDay()
    const day = 1 + ((weekday - first + 7) % 7) + (n - 1) * 7
    return `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  }
  const lastDate = new Date(year, month, 0)
  const day = lastDate.getDate() - ((lastDate.getDay() - weekday + 7) % 7)
  return `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

export const STICKERS: StickerDef[] = [
  // Navidad y Reyes
  { id: 'arbolito', label: 'Arbolito de Navidad', category: 'navidad', months: [11, 12], day: '12-24', occasion: 'Nochebuena' },
  { id: 'muneco-nieve', label: 'Muñeco de nieve', category: 'navidad', months: [12, 1, 2] },
  { id: 'corona-navidad', label: 'Corona de Navidad', category: 'navidad', months: [11, 12] },
  { id: 'velitas', label: 'Velitas de colores', category: 'navidad', months: [12], day: '12-07', occasion: 'Día de las velitas' },
  { id: 'regalo', label: 'Regalo', category: 'navidad', months: [12] },
  { id: 'estrella', label: 'Estrella', category: 'navidad', months: [12, 1] },
  { id: 'bunuelos', label: 'Buñuelos y natilla', category: 'navidad', months: [12] },
  { id: 'brindis', label: 'Brindis de Año Nuevo', category: 'navidad', months: [12, 1], day: '12-31', occasion: 'Fin de año' },
  { id: 'galette', label: 'Galette des rois', category: 'navidad', months: [1], day: '01-06', occasion: 'Día de Reyes' },
  { id: 'coronita', label: 'Coronita de rey o reina', category: 'navidad', months: [1], day: '01-06', occasion: 'Día de Reyes' },
  // Fechas que celebramos
  { id: 'antifaz', label: 'Antifaz de carnaval', category: 'fiestas', months: [2] },
  { id: 'dia-madre', label: 'Día de la Madre', category: 'fiestas', months: [5], day: (y) => nthWeekday(y, 5, 0, 2), occasion: 'Día de la Madre' },
  { id: 'dia-padre', label: 'Día del Padre', category: 'fiestas', months: [6], day: (y) => nthWeekday(y, 6, 0, 3), occasion: 'Día del Padre' },
  { id: 'dia-ninos', label: 'Día de los Niños', category: 'fiestas', months: [4], day: (y) => nthWeekday(y, 4, 6, -1), occasion: 'Día de los Niños' },
  { id: 'cometa', label: 'Cometa de agosto', category: 'fiestas', months: [8] },
  { id: 'amor-amistad', label: 'Amor y amistad', category: 'fiestas', months: [9], day: (y) => nthWeekday(y, 9, 6, 3), occasion: 'Amor y amistad' },
  { id: 'amigo-secreto', label: 'Amigo secreto', category: 'fiestas', months: [9, 12] },
  { id: 'cumpleanos', label: 'Cumpleaños', category: 'fiestas' },
  { id: 'calabaza', label: 'Calabaza de Halloween', category: 'fiestas', months: [10], day: '10-31', occasion: 'Halloween' },
  { id: 'fantasmita', label: 'Fantasmita', category: 'fiestas', months: [10] },
  // Estaciones
  { id: 'sol', label: 'Sol de verano', category: 'estaciones', months: [6, 7, 8] },
  { id: 'playa', label: 'Vacaciones de playa', category: 'estaciones', months: [6, 7, 8, 12, 1] },
  { id: 'flores', label: 'Flores de primavera', category: 'estaciones', months: [3, 4, 5] },
  { id: 'hojitas', label: 'Hojitas de otoño', category: 'estaciones', months: [9, 10, 11] },
  { id: 'calabacitas', label: 'Calabacitas', category: 'estaciones', months: [10, 11] },
  { id: 'copo', label: 'Copo de nieve', category: 'estaciones', months: [12, 1, 2] },
  { id: 'lluvia', label: 'Día de lluvia', category: 'estaciones', months: [4, 5, 10, 11] },
  { id: 'arcoiris', label: 'Arcoíris', category: 'estaciones' },
  { id: 'mariposa', label: 'Mariposa', category: 'estaciones', months: [3, 4] },
  { id: 'helado', label: 'Helado', category: 'estaciones', months: [6, 7, 8] },
  // Planes y momentos
  { id: 'amigas', label: 'Reunión con amigas', category: 'planes' },
  { id: 'viaje', label: 'Viaje', category: 'planes' },
  { id: 'maleta', label: 'Maleta lista', category: 'planes' },
  { id: 'cafe', label: 'Tacita de café', category: 'planes' },
  { id: 'te', label: 'Tacita de té', category: 'planes' },
  { id: 'libro', label: 'Leer un libro', category: 'planes' },
  { id: 'descanso', label: 'Descanso', category: 'planes' },
  { id: 'palomitas', label: 'Plan de cine', category: 'planes' },
  { id: 'corazon', label: 'Corazón', category: 'planes' },
  // Frases
  { id: 'frase-perfecta', label: 'Hoy estoy perfecta', category: 'frases' },
  { id: 'frase-divina', label: 'Hoy estoy divina', category: 'frases' },
  { id: 'frase-mierda', label: 'Este día está una mierda', category: 'frases' },
  { id: 'frase-logre', label: '¡Lo logré!', category: 'frases' },
  { id: 'frase-descanso', label: 'Día de descanso', category: 'frases' },
  { id: 'frase-paso', label: 'Paso a paso', category: 'frases' },
  { id: 'frase-gracias', label: 'Gracias', category: 'frases' },
  { id: 'frase-orgullo', label: '¡Qué orgullo!', category: 'frases' },
  { id: 'frase-respira', label: 'Respira', category: 'frases' },
  { id: 'frase-pijama', label: 'Día de pijama', category: 'frases' },
  { id: 'frase-merezco', label: 'Me lo merezco', category: 'frases' },
]

export const STICKER_MAP: Record<string, StickerDef> = Object.fromEntries(STICKERS.map((s) => [s.id, s]))

/** Fecha (MM-DD) de la celebración de un sticker en un año dado. */
export function stickerDay(s: StickerDef, year: number): string | undefined {
  return typeof s.day === 'function' ? s.day(year) : s.day
}
