import type { LucideIcon } from 'lucide-react'
import {
  Sun, CalendarDays, ListChecks, Repeat, Clock, Target, FolderKanban, GraduationCap, LineChart, Compass,
  NotebookPen, HeartPulse, Stethoscope, Footprints, Soup, Bath, Flower2, Wallet, PiggyBank, ShoppingBasket,
  Gift, House, Users, Plane, CakeSlice, Sparkles, CircleDot, BookOpen, Images, Hourglass, Mail, StickyNote,
  Lightbulb, List, Shapes, Archive, Gauge, RotateCcw, CalendarRange, Flag, Moon,
} from 'lucide-react'
import type { CollectionKey } from '@/data/types'

export type CasitaKey = 'ango' | 'soi' | 'valo' | 'fray' | 'nor' | 'lie'

export type Casita = { key: CasitaKey; name: string; color: string; ink: string }

/** Identidad cromática exacta de las seis casitas. */
export const CASITAS: Record<CasitaKey, Casita> = {
  ango: { key: 'ango', name: 'Ango', color: '#F5E8E8', ink: '#9B5C5C' },
  soi: { key: 'soi', name: 'Soï', color: '#E8EAF5', ink: '#5A67B5' },
  valo: { key: 'valo', name: 'Valö', color: '#E5F0E7', ink: '#446B4A' },
  fray: { key: 'fray', name: 'Fräy', color: '#F5E8E5', ink: '#8A5040' },
  nor: { key: 'nor', name: 'Nör', color: '#F5EDE5', ink: '#8A6440' },
  lie: { key: 'lie', name: 'Lië', color: '#E8EEF3', ink: '#3F5C77' },
}

export type Section = {
  slug: string
  title: string
  description: string
  icon: LucideIcon
  /** Colección que alimenta la sección (si aplica). */
  collection?: CollectionKey
  /** Página especializada en lugar del motor genérico. */
  custom?: boolean
}

export type Universe = {
  slug: string
  number: string
  title: string
  short: string
  tagline: string
  casita: CasitaKey
  icon: LucideIcon
  sections: Section[]
}

export const UNIVERSES: Universe[] = [
  {
    slug: 'dia-a-dia', number: '01', title: 'Mi día a día', short: 'Día a día', casita: 'ango', icon: Sun,
    tagline: 'Lo cotidiano, ordenado con calma.',
    sections: [
      { slug: 'mi-dia', title: 'Mi día', description: 'Tus prioridades, citas y pendientes de hoy en una sola página.', icon: Sun, custom: true },
      { slug: 'calendario', title: 'Calendario', description: 'Citas, pendientes, viajes y fechas especiales por mes, semana o día.', icon: CalendarDays, collection: 'events', custom: true },
      { slug: 'pendientes', title: 'Mis pendientes', description: 'Todo lo que tienes por hacer, organizado por fecha y prioridad.', icon: ListChecks, collection: 'tasks', custom: true },
      { slug: 'habitos', title: 'Mis hábitos', description: 'Pequeños gestos diarios y tu constancia semana a semana.', icon: Repeat, collection: 'habits', custom: true },
      { slug: 'rutinas', title: 'Mis rutinas', description: 'Rituales de mañana, noche, trabajo y fin de semana, paso a paso.', icon: Clock, collection: 'routines', custom: true },
    ],
  },
  {
    slug: 'metas', number: '02', title: 'Mis metas y proyectos', short: 'Metas', casita: 'soi', icon: Target,
    tagline: 'Hacia dónde voy y cómo llego.',
    sections: [
      { slug: 'metas', title: 'Mis metas', description: 'Metas anuales, trimestrales y mensuales, con hitos y avance.', icon: Target, collection: 'goals', custom: true },
      { slug: 'proyectos', title: 'Mis proyectos', description: 'Proyectos con sus pendientes vinculados.', icon: FolderKanban, collection: 'projects', custom: true },
      { slug: 'aprendizaje', title: 'Mi aprendizaje', description: 'Cursos, libros de formación, idiomas y habilidades en marcha.', icon: GraduationCap, collection: 'learning' },
      { slug: 'seguimiento', title: 'Mi seguimiento', description: 'El avance de metas, proyectos, hábitos y aprendizajes en un vistazo.', icon: LineChart, custom: true },
      { slug: 'experiencias', title: 'Mi lista de experiencias', description: 'Todo lo que quieres vivir al menos una vez.', icon: Compass, collection: 'experiences' },
    ],
  },
  {
    slug: 'bienestar', number: '03', title: 'Mi bienestar', short: 'Bienestar', casita: 'valo', icon: Flower2,
    tagline: 'Cuerpo, mente y emociones en equilibrio.',
    sections: [
      { slug: 'diario', title: 'Mi diario', description: 'Tu espacio de escritura personal.', icon: NotebookPen, collection: 'journal' },
      { slug: 'mi-ciclo', title: 'Mi ciclo', description: 'Tu ciclo menstrual, sus fases y cómo te sientes en cada una. Solo en este dispositivo.', icon: Moon, collection: 'periods', custom: true },
      { slug: 'emociones', title: 'Mis emociones', description: 'Tu estado emocional día a día, con calendario y evolución.', icon: HeartPulse, collection: 'moods', custom: true },
      { slug: 'salud', title: 'Mi salud', description: 'Citas, controles, exámenes e información personal de salud.', icon: Stethoscope, collection: 'health' },
      { slug: 'movimiento', title: 'Movimiento y ejercicio', description: 'Tus actividades, con estadísticas por semana y por mes.', icon: Footprints, collection: 'workouts', custom: true },
      { slug: 'alimentacion', title: 'Alimentación y menús', description: 'Plan semanal de comidas, recetario y lista de mercado.', icon: Soup, collection: 'meals' },
      { slug: 'autocuidado', title: 'Mi autocuidado', description: 'Los gestos con los que te cuidas.', icon: Bath, collection: 'selfcare' },
      { slug: 'gratitud', title: 'Mi gratitud', description: 'Lo que agradeces y los pequeños momentos positivos.', icon: Flower2, collection: 'gratitude' },
    ],
  },
  {
    slug: 'mi-vida', number: '04', title: 'Mi vida', short: 'Mi vida', casita: 'fray', icon: House,
    tagline: 'Dinero, hogar y las personas que quiero.',
    sections: [
      { slug: 'finanzas', title: 'Mis finanzas', description: 'Ingresos, gastos, presupuestos y balance por mes o por año.', icon: Wallet, collection: 'transactions', custom: true },
      { slug: 'ahorros', title: 'Mis ahorros', description: 'Metas de ahorro con aportes, retiros y avance.', icon: PiggyBank, collection: 'savings', custom: true },
      { slug: 'compras', title: 'Mi lista de mercado', description: 'Lo que falta en casa, también desde tu plan de comidas.', icon: ShoppingBasket, collection: 'shopping' },
      { slug: 'deseos', title: 'Mis deseos y compras', description: 'Lo que te gustaría tener y el historial de lo que compraste.', icon: Gift, collection: 'wishlist' },
      { slug: 'hogar', title: 'Mi hogar', description: 'Tareas por espacio, limpieza recurrente y mantenimiento.', icon: House, collection: 'home' },
      { slug: 'familia', title: 'Mi familia', description: 'Tu gente, planes familiares, cumpleaños y regalos.', icon: Users, collection: 'family' },
      { slug: 'viajes', title: 'Mis viajes', description: 'Itinerarios, reservas, presupuesto, equipaje y recuerdos.', icon: Plane, collection: 'trips' },
      { slug: 'fechas-especiales', title: 'Fechas especiales', description: 'Aniversarios y celebraciones con aviso anticipado e ideas de regalo.', icon: CakeSlice, collection: 'specialDates' },
    ],
  },
  {
    slug: 'mundo-interior', number: '05', title: 'Mi mundo interior', short: 'Mundo interior', casita: 'nor', icon: Sparkles,
    tagline: 'Sueños, memoria y propósito.',
    sections: [
      { slug: 'tablero-de-suenos', title: 'Mi tablero de sueños', description: 'Tableros con imágenes, frases y sueños vinculados a tus metas.', icon: Sparkles, collection: 'dreams' },
      { slug: 'rueda-de-la-vida', title: 'Mi rueda de la vida', description: 'Evalúa tu equilibrio en ocho áreas y mira tu evolución.', icon: CircleDot, collection: 'lifeWheel', custom: true },
      { slug: 'biblioteca', title: 'Mi biblioteca', description: 'Lo que lees, lo que quieres leer, tus citas y reflexiones.', icon: BookOpen, collection: 'books' },
      { slug: 'recuerdos', title: 'Mis recuerdos', description: 'Tu álbum de momentos personales y familiares, en orden.', icon: Images, collection: 'memories' },
      { slug: 'balance-del-ano', title: 'Mi balance del año', description: 'Lo que lograste y viviste en el año, con tus reflexiones.', icon: Hourglass, collection: 'yearReviews' },
      { slug: 'futuro-yo', title: 'Mi futuro yo', description: 'Cartas que se abren en la fecha que elijas y reflexiones privadas.', icon: Mail, collection: 'futureLetters', custom: true },
    ],
  },
  {
    slug: 'espacio-creativo', number: '06', title: 'Mi espacio creativo', short: 'Creativo', casita: 'lie', icon: Lightbulb,
    tagline: 'Ideas, notas y todo lo que coleccionas.',
    sections: [
      { slug: 'notas', title: 'Mis notas', description: 'Notas libres, con etiquetas y favoritos.', icon: StickyNote, collection: 'notes' },
      { slug: 'ideas', title: 'Mis ideas', description: 'Ideas desde la semilla hasta hacerse realidad.', icon: Lightbulb, collection: 'ideas' },
      { slug: 'listas', title: 'Mis listas', description: 'Listas para todo, con elementos para marcar.', icon: List, collection: 'lists', custom: true },
      { slug: 'colecciones', title: 'Mis colecciones', description: 'Colecciones a tu medida: recetas, películas, lugares, frases…', icon: Shapes, collection: 'collections' },
      { slug: 'archivo', title: 'Mi archivo personal', description: 'Documentos importantes y sus vencimientos.', icon: Archive, collection: 'archive' },
    ],
  },
]

export type TransversalPage = { path: string; title: string; description: string; icon: LucideIcon }

export const TRANSVERSAL: TransversalPage[] = [
  { path: '/centro-de-control', title: 'Mi centro de control', description: 'Todo lo importante de todos tus universos.', icon: Gauge },
  { path: '/reinicio-semanal', title: 'Mi reinicio semanal', description: 'Cierra la semana y prepara la siguiente.', icon: RotateCcw },
  { path: '/balance-mensual', title: 'Mi balance mensual', description: 'Dinero, hábitos y emociones del mes.', icon: CalendarRange },
  { path: '/cierre-de-ano', title: 'Mi cierre de año', description: 'Las cifras y aprendizajes de tu año.', icon: Flag },
  { path: '/album-del-mes', title: 'Mi álbum del mes', description: 'Tus stickers, tu ánimo, tus victorias y tus fotos, en una sola página.', icon: Images },
]

export function sectionPath(u: Universe, s: Section): string {
  return `/${u.slug}/${s.slug}`
}

export function findUniverse(slug?: string): Universe | undefined {
  return UNIVERSES.find((u) => u.slug === slug)
}

export function findSection(universeSlug?: string, sectionSlug?: string) {
  const universe = findUniverse(universeSlug)
  const section = universe?.sections.find((s) => s.slug === sectionSlug)
  return { universe, section }
}

/** Ruta de la sección que muestra una colección. */
export function pathForCollection(key: CollectionKey): string | undefined {
  for (const u of UNIVERSES) {
    for (const s of u.sections) if (s.collection === key) return sectionPath(u, s)
  }
  if (key === 'dailyPages' || key === 'wins') return '/dia-a-dia/mi-dia'
  if (key === 'budgets') return '/mi-vida/finanzas'
  const extra: Partial<Record<CollectionKey, string>> = {
    recipes: '/bienestar/alimentacion', familyEvents: '/mi-vida/familia', gifts: '/mi-vida/familia',
    bookings: '/mi-vida/viajes', cycleDays: '/bienestar/mi-ciclo', boards: '/mundo-interior/tablero-de-suenos', collectionItems: '/espacio-creativo/colecciones',
  }
  return extra[key]
}

export function universeForCollection(key: CollectionKey): Universe | undefined {
  return UNIVERSES.find((u) => u.sections.some((s) => s.collection === key))
}
