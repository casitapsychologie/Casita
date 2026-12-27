/** Modelo de datos de Casita Life OS. */

export type BaseRecord = {
  id: string
  createdAt: string
  updatedAt: string
  /** Estado del registro (cada colección define sus valores; por defecto «activo»). */
  status?: string
  /** Categoría, cuando la colección la usa. */
  category?: string
  favorite?: boolean
  tags?: string[]
  photoId?: string
}

/** Elemento ordenable con texto: pasos de rutina, elementos de lista, hitos de meta. */
export type Item = { id: string; text: string; done?: boolean; date?: string; /** Día asignado (itinerarios, historiales) */ day?: string }

export type Repeat = 'ninguna' | 'diaria' | 'semanal' | 'mensual' | 'anual'

export type AnyRecord = BaseRecord & { [key: string]: unknown }

export const COLLECTION_KEYS = [
  // 01 Mi día a día
  'tasks', 'events', 'dailyPages', 'habits', 'routines',
  // 02 Metas y proyectos
  'goals', 'projects', 'learning', 'experiences',
  // 03 Bienestar
  'journal', 'moods', 'health', 'workouts', 'meals', 'recipes', 'selfcare', 'gratitude', 'periods', 'cycleDays',
  // 04 Mi vida
  'transactions', 'budgets', 'savings', 'shopping', 'wishlist', 'home', 'family', 'familyEvents', 'gifts', 'trips', 'bookings', 'specialDates',
  // 05 Mundo interior
  'boards', 'dreams', 'lifeWheel', 'books', 'memories', 'yearReviews', 'futureLetters',
  // 06 Espacio creativo
  'notes', 'ideas', 'lists', 'collections', 'collectionItems', 'archive',
  // Transversales
  'reviews', 'wins', 'customStickers',
] as const

export type CollectionKey = (typeof COLLECTION_KEYS)[number]

/**
 * Colecciones que NUNCA salen del dispositivo: no entran en la cola de
 * sincronización, no se suben ni se bajan aunque haya una cuenta vinculada.
 * Solo viajan dentro de las copias de seguridad que la usuaria exporta.
 */
export const LOCAL_ONLY_COLLECTIONS: readonly CollectionKey[] = ['periods', 'cycleDays']
export const isLocalOnly = (c: string) => (LOCAL_ONLY_COLLECTIONS as readonly string[]).includes(c)

export type Priority = 'alta' | 'media' | 'baja'

export type TaskStatus = 'pendiente' | 'en curso' | 'completada'

export type Task = BaseRecord & {
  title: string
  /** Descripción */
  notes?: string
  /** Fecha límite */
  date?: string
  status?: TaskStatus
  /** Derivado de status === 'completada' (se mantiene por compatibilidad). */
  done?: boolean
  doneAt?: string
  priority?: Priority
  projectId?: string
  goalId?: string
  repeat?: Repeat
  /** Fechas de las ocurrencias ya completadas de una tarea recurrente. */
  history?: string[]
}

export type CalendarEvent = BaseRecord & {
  title: string
  date: string
  time?: string
  endTime?: string
  place?: string
  important?: boolean
  /** Descripción */
  notes?: string
  repeat?: Repeat
  repeatUntil?: string
  /** Último día, para planes de varios días (vacaciones, viajes…). */
  endDate?: string
  /** Color de la franja en el calendario (clave de EVENT_COLORS). */
  color?: string
  /** Sticker que acompaña al evento. */
  sticker?: string
}

export type DailyPriority = { text: string; done: boolean }

export type DailyPage = BaseRecord & {
  date: string
  priorities: DailyPriority[]
  intention?: string
  notes?: string
  /** Stickers puestos en ese día (ids de la biblioteca de stickers). */
  stickers?: string[]
  /** Dónde está pegado cada sticker en la hoja de Mi día (sin `a`: sigue en la bandeja). */
  placed?: PlacedSticker[]
  /** Fotos de ese día en el Calendario (ids del almacén de fotos). */
  photos?: string[]
}

export type PlacedSticker = {
  /** Clave propia: el mismo sticker puede estar pegado varias veces. */
  k: string
  /** Id del sticker (de la biblioteca, o `mio:<id>` si es propio). */
  s: string
  /** Tarjeta de Mi día a la que está pegado; así no se corre al cambiar de pantalla. */
  a?: string
  /** Centro: fracción del ancho de la tarjeta (0–1) y píxeles desde su borde superior. */
  x?: number
  y?: number
  /** Ancho en píxeles y giro en grados. */
  w?: number
  r?: number
}

/** Sticker hecho por la usuaria con una foto. La imagen va dentro del registro para que entre en las copias. */
export type CustomSticker = BaseRecord & { title: string; image: string }

export type Habit = BaseRecord & {
  title: string
  /** «diario» o «dias» (solo determinados días de la semana) */
  frequency?: 'diario' | 'dias'
  /** Días programados, 0 = lunes … 6 = domingo (solo con frequency «dias») */
  days?: number[]
  why?: string
  /** Fechas (AAAA-MM-DD) en que se cumplió */
  log: string[]
  archived?: boolean
}

export type Routine = BaseRecord & {
  title: string
  moment?: string
  duration?: number
  steps: Item[]
  /** Pasos cumplidos por fecha: { '2026-12-18': [idPaso, …] } */
  completions?: Record<string, string[]>
}

export type Win = BaseRecord & {
  title: string
  date: string
}

export type Note = BaseRecord & {
  title: string
  body?: string
  projectId?: string
  goalId?: string
}

export type Idea = BaseRecord & {
  title: string
  body?: string
  projectId?: string
  goalId?: string
}

export type ListRecord = BaseRecord & {
  title: string
  items: Item[]
  /** Lista reutilizable: se puede reiniciar o duplicar */
  template?: boolean
}

export type GoalStatus = 'pendiente' | 'en curso' | 'pausada' | 'alcanzada'

export type Goal = BaseRecord & {
  title: string
  description?: string
  horizon?: 'anual' | 'trimestral' | 'mensual'
  area?: string
  why?: string
  start?: string
  /** Fecha objetivo */
  deadline?: string
  priority?: Priority
  /** Avance manual (se usa solo si la meta no tiene hitos) */
  progress?: number
  milestones?: Item[]
  status?: GoalStatus
  /** Fecha en que se alcanzó (se guarda sola al marcarla como alcanzada) */
  achievedAt?: string
}

export type Project = BaseRecord & {
  title: string
  status?: string
  goalId?: string
  start?: string
  /** Fecha de finalización */
  deadline?: string
  description?: string
  objectives?: string[]
  budget?: number
  /** Fecha en que se terminó (se guarda sola) */
  finishedAt?: string
}

export type Transaction = BaseRecord & {
  title: string
  kind: 'ingreso' | 'gasto'
  amount: number
  category?: string
  date: string
  method?: string
  notes?: string
  nature?: 'Fijo' | 'Variable'
  /** Gasto de un viaje (aparece en el viaje; es el mismo registro). */
  tripId?: string
  /** Aporte (gasto «Ahorro») o retiro («Retiro de ahorro») de una meta de ahorro. */
  savingId?: string
  /** Compra de un deseo de la lista. */
  wishlistId?: string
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
  /** Escala de 1 a 10 */
  intensity: number
  emotions?: string[]
  scale?: number
  note?: string
  title?: string
}

export type Workout = BaseRecord & {
  title: string
  date: string
  type?: string
  minutes?: number
  notes?: string
  habitId?: string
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
  /** Áreas evaluadas (configurables); si falta, las ocho por defecto. */
  areas?: string[]
  /** Comentario por área */
  comments?: Record<string, string>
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
  /** Solo las cartas tienen fecha de apertura; las reflexiones no se sellan. */
  openOn?: string
  kind?: 'Carta' | 'Reflexión'
}

export type Dream = BaseRecord & {
  title: string
  kind?: 'Imagen' | 'Frase' | 'Texto'
  area?: string
  goalId?: string
  boardId?: string
  notes?: string
  /** Posición y tamaño en el tablero, en % del ancho/alto */
  x?: number
  y?: number
  w?: number
  h?: number
  z?: number
}

export type Board = BaseRecord & { title: string; color?: string; description?: string }

export type HomeTask = BaseRecord & {
  title: string
  kind?: string
  room?: string
  frequency?: string
  next?: string
  /** Fechas en que se hizo */
  doneDates?: string[]
  notes?: string
}

/** Una menstruación: primer día y (cuando termina) último día. */
export type Period = BaseRecord & { start: string; end?: string; notes?: string }

/** Registro diario de Mi ciclo (todos los campos son opcionales salvo la fecha). */
export type CycleDay = BaseRecord & {
  date: string
  // Estado físico (1–5: energía, sueño, libido · 0–3: síntomas)
  energy?: number
  sleep?: number
  pain?: number
  bloating?: number
  headache?: number
  breasts?: number
  acne?: number
  appetite?: string
  digestion?: string[]
  libido?: number
  // Estado emocional
  mood?: number
  irritability?: number
  anxiety?: number
  sadness?: number
  motivation?: number
  concentration?: number
  sensitivity?: number
  // Menstruación y fertilidad
  flow?: string
  color?: string
  cramps?: number
  mucus?: string
  ovulation?: string[]
  /** Temperatura basal en °C */
  temperature?: number
  notes?: string
}

/** Tipos concretos para colecciones con lógica cruzada; el resto usa AnyRecord. */
export type CollectionTypeMap = {
  routines: Routine
  wins: Win
  notes: Note
  ideas: Idea
  lists: ListRecord
  tasks: Task
  events: CalendarEvent
  dailyPages: DailyPage
  customStickers: CustomSticker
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
  dreams: Dream
  boards: Board
  home: HomeTask
  periods: Period
  cycleDays: CycleDay
}

export type RecordOf<K extends CollectionKey> = K extends keyof CollectionTypeMap ? CollectionTypeMap[K] : AnyRecord

export type DataState = { [K in CollectionKey]: RecordOf<K>[] }

export type NewRecord<K extends CollectionKey> = Omit<RecordOf<K>, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }

/** Campos de formulario */
export type FieldType =
  | 'text' | 'textarea' | 'date' | 'time' | 'number' | 'money' | 'select'
  | 'tags' | 'checkbox' | 'rating' | 'photo' | 'relation' | 'url' | 'range' | 'lines' | 'items' | 'weekdays' | 'multiselect'
  | 'color' | 'sticker'

export type FieldDef = {
  /** Obligatorio salvo que otro campo tenga valor */
  requiredUnless?: string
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
  /** Solo se muestra cuando otro campo tiene alguno de estos valores. */
  showWhen?: { field: string; values: unknown[] }
  /** Para 'items': permite marcar elementos como cumplidos (hitos). */
  checkable?: boolean
  /** Para 'select': permite escribir una opción nueva (categorías personalizables). */
  allowCustom?: boolean
  /** Para 'items': cada elemento lleva un día. */
  dated?: boolean
  /** Para 'range' y 'number': incremento y unidad mostrada. */
  step?: number
  unit?: string
  /** Para fechas: no puede ser anterior a la fecha de este otro campo. */
  notBefore?: string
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
  /** Estado inicial de los registros nuevos (por defecto «activo»). */
  defaultStatus?: string
  /** Estado que oculta el registro de la vista normal (p. ej. notas archivadas). */
  archivedStatus?: string
}
