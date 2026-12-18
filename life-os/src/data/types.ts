/** Modelo de datos de Casita Life OS. */

export type BaseRecord = {
  id: string
  createdAt: string
  updatedAt: string
  favorite?: boolean
  tags?: string[]
  photoId?: string
}

export type AnyRecord = BaseRecord & { [key: string]: unknown }

export const COLLECTION_KEYS = [
  // 01 Mi día a día
  'tasks', 'events', 'dailyPages', 'habits', 'routines',
  // 02 Metas y proyectos
  'goals', 'projects', 'learning', 'experiences',
  // 03 Bienestar
  'journal', 'moods', 'health', 'workouts', 'meals', 'selfcare', 'gratitude',
  // 04 Mi vida
  'transactions', 'budgets', 'savings', 'shopping', 'wishlist', 'home', 'family', 'trips', 'specialDates',
  // 05 Mundo interior
  'dreams', 'lifeWheel', 'books', 'memories', 'yearReviews', 'futureLetters',
  // 06 Espacio creativo
  'notes', 'ideas', 'lists', 'collections', 'archive',
  // Transversales
  'reviews',
] as const

export type CollectionKey = (typeof COLLECTION_KEYS)[number]

export type Priority = 'alta' | 'media' | 'baja'

export type Task = BaseRecord & {
  title: string
  notes?: string
  date?: string
  done?: boolean
  doneAt?: string
  priority?: Priority
  projectId?: string
  context?: string
}

export type CalendarEvent = BaseRecord & {
  title: string
  date: string
  time?: string
  endTime?: string
  place?: string
  important?: boolean
  notes?: string
}

export type DailyPriority = { text: string; done: boolean }

export type DailyPage = BaseRecord & {
  date: string
  priorities: DailyPriority[]
  intention?: string
  notes?: string
}

export type Habit = BaseRecord & {
  title: string
  frequency?: 'diario' | 'semanal'
  target?: number
  why?: string
  log: string[]
  archived?: boolean
}

export type Goal = BaseRecord & {
  title: string
  area?: string
  why?: string
  deadline?: string
  progress?: number
  status?: string
}

export type Project = BaseRecord & {
  title: string
  status?: string
  goalId?: string
  start?: string
  deadline?: string
  description?: string
}

export type Transaction = BaseRecord & {
  title: string
  kind: 'ingreso' | 'gasto'
  amount: number
  category?: string
  date: string
  method?: string
  notes?: string
}

export type Budget = BaseRecord & {
  title: string
  category: string
  amount: number
}

export type Saving = BaseRecord & {
  title: string
  target: number
  current: number
  deadline?: string
}

export type Mood = BaseRecord & {
  date: string
  emotion: string
  intensity: number
  note?: string
  title?: string
}

export type Workout = BaseRecord & {
  title: string
  date: string
  type?: string
  minutes?: number
  notes?: string
}

export type SpecialDate = BaseRecord & {
  title: string
  date: string
  yearly?: boolean
  kind?: string
  person?: string
}

export type Trip = BaseRecord & {
  title: string
  start?: string
  end?: string
  status?: string
  budget?: number
}

export type LifeWheelEntry = BaseRecord & {
  date: string
  scores: Record<string, number>
  note?: string
  title?: string
}

export type Review = BaseRecord & {
  kind: 'semana' | 'mes' | 'año'
  period: string
  answers: Record<string, string>
  title?: string
}

export type FutureLetter = BaseRecord & {
  title: string
  body: string
  openOn: string
}

/** Tipos concretos para colecciones con lógica cruzada; el resto usa AnyRecord. */
export type CollectionTypeMap = {
  tasks: Task
  events: CalendarEvent
  dailyPages: DailyPage
  habits: Habit
  goals: Goal
  projects: Project
  transactions: Transaction
  budgets: Budget
  savings: Saving
  moods: Mood
  workouts: Workout
  specialDates: SpecialDate
  trips: Trip
  lifeWheel: LifeWheelEntry
  reviews: Review
  futureLetters: FutureLetter
}

export type RecordOf<K extends CollectionKey> = K extends keyof CollectionTypeMap ? CollectionTypeMap[K] : AnyRecord

export type DataState = { [K in CollectionKey]: RecordOf<K>[] }

export type NewRecord<K extends CollectionKey> = Omit<RecordOf<K>, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }

/** Campos de formulario */
export type FieldType =
  | 'text' | 'textarea' | 'date' | 'time' | 'number' | 'money' | 'select'
  | 'tags' | 'checkbox' | 'rating' | 'photo' | 'relation' | 'url' | 'range' | 'lines'

export type FieldDef = {
  key: string
  label: string
  type: FieldType
  required?: boolean
  options?: string[]
  placeholder?: string
  help?: string
  relation?: CollectionKey
  min?: number
  max?: number
  /** Ancho en el formulario de escritorio */
  half?: boolean
  defaultValue?: unknown
  /** Opciones que dependen del valor de otro campo (p. ej. categorías según gasto o ingreso). */
  optionsWhen?: { field: string; map: Record<string, string[]> }
}

export type CollectionView = 'list' | 'gallery' | 'journal'

export type CollectionDef = {
  key: CollectionKey
  singular: string
  /** Género gramatical para «Nuevo / Nueva» */
  gender: 'm' | 'f'
  fields: FieldDef[]
  titleField: string
  dateField?: string
  doneField?: string
  view: CollectionView
  sort?: { field: string; dir: 'asc' | 'desc' }
  filterField?: string
  bodyField?: string
  empty: { title: string; text: string }
  /** Campos mostrados como metadatos en la lista */
  meta?: string[]
}
