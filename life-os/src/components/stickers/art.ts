/**
 * Biblioteca de stickers de Casita: acuarelas originales. Los dibujos se pintan
 * con scripts/stickers/pintar.cjs y van incluidos en la app (funcionan sin conexión).
 */

const IMAGES = import.meta.glob<string>('../../assets/stickers/*.webp', { eager: true, query: '?url', import: 'default' })

export const stickerImage = (id: string): string | undefined => IMAGES[`../../assets/stickers/${id}.webp`]

export type StickerCategory = 'fiesta' | 'colombia' | 'dichos' | 'frases' | 'humor' | 'musica' | 'plata' | 'francia' | 'planes' | 'estaciones' | 'fiestas' | 'navidad'

export const STICKER_CATEGORIES: { key: StickerCategory; label: string }[] = [
  { key: 'fiesta', label: 'Fiesta y Año Nuevo' },
  { key: 'colombia', label: 'Colombia' },
  { key: 'dichos', label: 'Dichos colombianos' },
  { key: 'frases', label: 'Frases' },
  { key: 'humor', label: 'Humor negro' },
  { key: 'musica', label: 'Música y carretera' },
  { key: 'plata', label: 'Plata' },
  { key: 'francia', label: 'Francia' },
  { key: 'planes', label: 'Planes y momentos' },
  { key: 'estaciones', label: 'Estaciones' },
  { key: 'fiestas', label: 'Fechas que celebramos' },
  { key: 'navidad', label: 'Navidad y Reyes' },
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
  // Colombia
  { id: 'chiva', label: 'Chiva', category: 'colombia' },
  { id: 'monserrate', label: 'Cerro de Monserrate', category: 'colombia' },
  { id: 'bogota', label: 'Bogotá', category: 'colombia' },
  { id: 'sombrero-vueltiao', label: 'Sombrero vueltiao', category: 'colombia' },
  { id: 'acordeon', label: 'Acordeón', category: 'colombia' },
  { id: 'arepa', label: 'Arepa con queso', category: 'colombia' },
  { id: 'empanada', label: 'Empanada con ají', category: 'colombia' },
  { id: 'aguardiente', label: 'Guarito', category: 'colombia' },
  { id: 'papaya', label: 'Papaya', category: 'colombia' },
  { id: 'aguacate', label: 'Aguacate', category: 'colombia' },
  { id: 'mochila', label: 'Mochila', category: 'colombia' },
  { id: 'palma-cera', label: 'Palmas de cera', category: 'colombia' },
  { id: 'orquidea', label: 'Orquídea', category: 'colombia' },
  { id: 'balcon', label: 'Balcón colonial', category: 'colombia' },
  { id: 'hamaca', label: 'Hamaca', category: 'colombia' },
  // Dichos colombianos
  { id: 'dicho-hijueputez', label: '¡Qué hijueputez!', category: 'dichos' },
  { id: 'dicho-impulso', label: 'Para atrás ni para coger impulso', category: 'dichos' },
  { id: 'dicho-reina', label: 'Buenos días, mi reina linda', category: 'dichos' },
  { id: 'dicho-papaya', label: 'Dio papaya', category: 'dichos' },
  { id: 'dicho-bobada', label: 'Me dio la bobada', category: 'dichos' },
  { id: 'dicho-avemaria', label: '¡Ave María purísima!', category: 'dichos' },
  { id: 'dicho-pereza', label: '¡Qué pereza tan hijuemadre!', category: 'dichos' },
  { id: 'dicho-hagale', label: '¡Hágale pues!', category: 'dichos' },
  { id: 'dicho-oso', label: '¡Qué oso!', category: 'dichos' },
  { id: 'dicho-deuna', label: '¡De una!', category: 'dichos' },
  { id: 'dicho-empata', label: 'El que peca y reza empata', category: 'dichos' },
  { id: 'dicho-sumerce', label: 'Sumercé puede', category: 'dichos' },
  { id: 'dicho-guayabo', label: 'Qué guayabo tan berraco', category: 'dichos' },
  { id: 'dicho-tenaz', label: 'Tenaz', category: 'dichos' },
  { id: 'dicho-berraca', label: 'Yo soy una berraca', category: 'dichos' },
  { id: 'dicho-pena', label: 'Qué pena con usted... pero no', category: 'dichos' },
  { id: 'dicho-tinto', label: 'Primero un tintico', category: 'dichos' },
  { id: 'dicho-chicha', label: 'Ni chicha ni limonada', category: 'dichos' },
  { id: 'dicho-camello', label: 'Mucho camello', category: 'dichos' },
  { id: 'dicho-juiciosa', label: 'Hoy sí juiciosa', category: 'dichos' },
  // Humor negro
  { id: 'calavera', label: 'Calavera con flores', category: 'humor', months: [10, 11] },
  { id: 'lapida', label: 'Aquí yacen mis ganas', category: 'humor' },
  { id: 'gato-negro', label: 'Gato negro', category: 'humor', months: [10] },
  { id: 'humor-milagro', label: 'Viva de milagro', category: 'humor' },
  { id: 'humor-lunes', label: 'Sobreviví al lunes', category: 'humor' },
  { id: 'humor-paciencia', label: 'Mi paciencia (Q.E.P.D.)', category: 'humor' },
  { id: 'humor-nadie', label: 'Hoy tampoco maté a nadie', category: 'humor' },
  { id: 'humor-bien', label: 'Todo está bajo control', category: 'humor' },
  { id: 'humor-cansancio', label: 'Muerta pero del cansancio', category: 'humor' },
  { id: 'humor-cafe', label: 'Café o funeral', category: 'humor' },
  { id: 'humor-gente', label: 'Me cae bien la gente (de lejos)', category: 'humor' },
  { id: 'humor-caos', label: 'Un desastre, pero divino', category: 'humor' },
  // Música y carretera
  { id: 'carro-musica', label: 'Carro con música', category: 'musica' },
  { id: 'carretera', label: 'Carretera', category: 'musica' },
  { id: 'peaje', label: 'Peaje francés', category: 'musica' },
  { id: 'radio', label: 'Radio', category: 'musica' },
  { id: 'vinilo', label: 'Vinilo', category: 'musica' },
  { id: 'audifonos', label: 'Audífonos', category: 'musica' },
  { id: 'guitarra', label: 'Guitarra', category: 'musica' },
  { id: 'notas', label: 'Música', category: 'musica' },
  { id: 'mapa', label: 'Mapa de ruta', category: 'musica' },
  { id: 'musica-subale', label: '¡Súbale a esa!', category: 'musica' },
  { id: 'musica-desafinada', label: 'Desafinada pero feliz', category: 'musica' },
  { id: 'musica-tusa', label: 'Canción de tusa, no molestar', category: 'musica' },
  { id: 'musica-bailar', label: 'Lo que no se llora, se baila', category: 'musica' },
  { id: 'musica-ruta', label: 'Carretera y música', category: 'musica' },
  // Plata
  { id: 'marranito', label: 'Marranito alcancía', category: 'plata' },
  { id: 'billetes', label: 'Fajo de billetes', category: 'plata' },
  { id: 'monedas', label: 'Monedas', category: 'plata' },
  { id: 'billetera', label: 'Billetera', category: 'plata' },
  { id: 'plata-quincena', label: '¡Llegó la quincena!', category: 'plata' },
  { id: 'plata-pelada', label: 'Estoy pelada', category: 'plata' },
  { id: 'plata-ahorrando', label: 'Ahorrando ando', category: 'plata' },
  { id: 'plata-antojo', label: 'Se me fue la plata en bobadas', category: 'plata' },
  // Francia
  { id: 'baguette', label: 'Baguette', category: 'francia' },
  { id: 'croissant', label: 'Croissant', category: 'francia' },
  { id: 'provence', label: 'La Provence', category: 'francia', months: [6, 7] },
  { id: 'lavanda', label: 'Lavande', category: 'francia', months: [6, 7] },
  { id: 'plage', label: 'La plage', category: 'francia', months: [6, 7, 8] },
  { id: 'paddle', label: 'Paddle', category: 'francia', months: [6, 7, 8] },
  { id: 'lac', label: 'Le lac', category: 'francia', months: [6, 7, 8] },
  { id: 'tour-eiffel', label: 'Tour Eiffel', category: 'francia' },
  { id: 'vin-fromage', label: 'Vin et fromage', category: 'francia' },
  { id: 'marche', label: 'Le marché', category: 'francia' },
  { id: 'fr-cestlavie', label: 'C’est la vie', category: 'francia' },
  { id: 'fr-ohlala', label: 'Oh là là !', category: 'francia' },
  { id: 'fr-flemme', label: 'La flemme', category: 'francia' },
  { id: 'fr-marre', label: 'J’en ai marre', category: 'francia' },
  { id: 'fr-vacances', label: 'Vive les vacances !', category: 'francia' },
  { id: 'fr-table', label: 'À table !', category: 'francia' },
  { id: 'fr-dodo', label: 'Métro, boulot, dodo', category: 'francia' },
  { id: 'fr-tranquille', label: 'Tranquille', category: 'francia' },
  { id: 'fr-bisous', label: 'Bisous', category: 'francia' },
  { id: 'fr-merde', label: 'Quelle journée de merde', category: 'francia' },
  { id: 'fr-courage', label: 'Bon courage !', category: 'francia' },
  { id: 'fr-jourapres', label: 'Un jour après l’autre', category: 'francia' },
  // Más planes
  { id: 'tarde-pelicula', label: 'Tarde de película', category: 'planes' },
  // Fiesta y Año Nuevo
  { id: 'fuegos', label: 'Fuegos artificiales', category: 'fiesta', months: [12, 1], day: '12-31', occasion: 'Fin de año' },
  { id: 'uvas', label: 'Las doce uvas', category: 'fiesta', months: [12, 1], day: '12-31', occasion: 'Fin de año' },
  { id: 'doce-campanadas', label: 'Casi las doce', category: 'fiesta', months: [12, 1], day: '12-31', occasion: 'Fin de año' },
  { id: 'champana', label: 'Champaña', category: 'fiesta', months: [12, 1], day: '12-31', occasion: 'Fin de año' },
  { id: 'calzones-amarillos', label: 'Calzones amarillos', category: 'fiesta', months: [12, 1] },
  { id: 'lentejas', label: 'Lentejas para la abundancia', category: 'fiesta', months: [12, 1] },
  { id: 'maleta-ano', label: 'Maleta de los viajes', category: 'fiesta', months: [12, 1] },
  { id: 'ano-viejo', label: 'Quema del año viejo', category: 'fiesta', months: [12, 1] },
  { id: 'espigas-trigo', label: 'Espigas de la buena suerte', category: 'fiesta', months: [12, 1] },
  { id: 'tamal', label: 'Tamal', category: 'fiesta', months: [12, 1] },
  { id: 'bengala', label: 'Bengala', category: 'fiesta', months: [12, 1] },
  { id: 'bola-disco', label: 'Bola de disco', category: 'fiesta' },
  { id: 'globos', label: 'Globos', category: 'fiesta' },
  { id: 'confeti', label: 'Confeti', category: 'fiesta' },
  { id: 'coctel', label: 'Coctelito', category: 'fiesta' },
  { id: 'tacones', label: 'Tacones', category: 'fiesta' },
  { id: 'baile', label: 'A bailar', category: 'fiesta' },
  { id: 'parlante', label: 'Parlante', category: 'fiesta' },
  { id: 'gorro-fiesta', label: 'Gorrito de fiesta', category: 'fiesta' },
  { id: 'labial', label: 'Labial rojo', category: 'fiesta' },
  { id: 'fiesta-feliz', label: '¡Feliz año nuevo!', category: 'fiesta', months: [12, 1], day: '12-31', occasion: 'Fin de año' },
  { id: 'fiesta-2027', label: '¡Hola, 2027!', category: 'fiesta', months: [12, 1], day: '12-31', occasion: 'Fin de año' },
  { id: 'fiesta-chao', label: 'Chao, año viejo', category: 'fiesta', months: [12, 1] },
  { id: 'fiesta-berraca', label: 'Año nuevo, misma berraca', category: 'fiesta', months: [12, 1] },
  { id: 'fiesta-deseos', label: 'Doce uvas, doce deseos', category: 'fiesta', months: [12, 1] },
  { id: 'fiesta-estesi', label: 'Este año sí es', category: 'fiesta', months: [12, 1] },
  { id: 'fiesta-bonneannee', label: 'Bonne année !', category: 'fiesta', months: [12, 1] },
  { id: 'fiesta-rumba', label: '¡Hoy hay rumba!', category: 'fiesta' },
  { id: 'fiesta-salud', label: '¡Salud!', category: 'fiesta' },
  { id: 'fiesta-sante', label: 'Santé !', category: 'fiesta' },
  { id: 'fiesta-ultima', label: 'La última y nos vamos', category: 'fiesta' },
  { id: 'fiesta-bailado', label: 'Lo bailado nadie me lo quita', category: 'fiesta' },
  { id: 'fiesta-tarde', label: 'Llego tarde pero divina', category: 'fiesta' },
  { id: 'fiesta-amanecer', label: 'Hasta que amanezca', category: 'fiesta' },
]

export const STICKER_MAP: Record<string, StickerDef> = Object.fromEntries(STICKERS.map((s) => [s.id, s]))

/** Fecha (MM-DD) de la celebración de un sticker en un año dado. */
export function stickerDay(s: StickerDef, year: number): string | undefined {
  return typeof s.day === 'function' ? s.day(year) : s.day
}
