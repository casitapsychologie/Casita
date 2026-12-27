import type { CollectionDef, CollectionKey, FieldDef } from '@/data/types'

/** Campos comunes */
const title = (label = 'Título', placeholder = ''): FieldDef => ({ key: 'title', label, type: 'text', required: true, placeholder })
const date = (label = 'Fecha', key = 'date', required = false): FieldDef => ({ key, label, type: 'date', required, half: true })
const notes = (label = 'Notas', key = 'notes'): FieldDef => ({ key, label, type: 'textarea' })
const tags: FieldDef = { key: 'tags', label: 'Etiquetas', type: 'tags', placeholder: 'Escribe y presiona Enter' }
const photo: FieldDef = { key: 'photoId', label: 'Fotografía', type: 'photo' }

export const LIFE_AREAS = [
  'Salud', 'Familia', 'Pareja', 'Amistades', 'Trabajo', 'Dinero',
  'Crecimiento personal', 'Ocio', 'Hogar', 'Espiritualidad',
]

export const EXPENSE_CATEGORIES = [
  'Vivienda', 'Mercado', 'Transporte', 'Servicios', 'Salud', 'Educación',
  'Restaurantes', 'Ocio', 'Ropa', 'Regalos', 'Viajes', 'Hogar', 'Ahorro', 'Otros',
]

export const INCOME_CATEGORIES = ['Salario', 'Honorarios', 'Ventas', 'Inversiones', 'Regalos', 'Retiro de ahorro', 'Otros ingresos']

/** Categoría de presupuesto que representa el tope global del mes. */
export const TOTAL_BUDGET = 'Total del mes'

export const COLLECTION_KINDS = ['Recetas', 'Películas', 'Series', 'Lugares', 'Frases', 'Inspiración', 'Proyectos', 'Recursos', 'Música', 'Objetos']

export const MEAL_SLOTS = ['Desayuno', 'Almuerzo', 'Cena', 'Merienda']

export const DREAM_AREAS = ['Familia', 'Salud', 'Viajes', 'Trabajo', 'Proyectos', 'Hogar', 'Aprendizaje', 'Sueños personales']

export const HEALTH_APPOINTMENTS = ['Cita médica', 'Control', 'Revisión', 'Examen', 'Vacuna']

export const BOOK_STATUSES = ['Quiero leer', 'Leyendo', 'Terminado', 'Abandonado']

export const WISH_STATUSES = ['pendiente', 'comprado', 'descartado']

export const TASK_CATEGORIES = ['Personal', 'Trabajo', 'Hogar', 'Familia', 'Salud', 'Finanzas', 'Estudio', 'Diligencias', 'Otros']

export const EVENT_CATEGORIES = ['Personal', 'Trabajo', 'Familia', 'Salud', 'Social', 'Viaje', 'Estudio', 'Otros']

export const PROJECT_CATEGORIES = ['Personal', 'Familiar', 'Profesional', 'Empresarial']

export const IDEA_CATEGORIES = ['Negocio', 'Creatividad', 'Hogar', 'Viaje', 'Regalo', 'Aprendizaje', 'Personal', 'Otra']

export const REPEAT_OPTIONS = ['ninguna', 'diaria', 'semanal', 'mensual', 'anual']

export const ROUTINE_MOMENTS = ['Mañana', 'Noche', 'Trabajo', 'Fin de semana', 'Mediodía', 'Tarde']

export const TASK_STATUSES = ['pendiente', 'en curso', 'completada']
export const GOAL_STATUSES = ['pendiente', 'en curso', 'pausada', 'alcanzada']
export const PROJECT_STATUSES = ['Idea', 'En curso', 'En pausa', 'Terminado']
export const IDEA_STATUSES = ['nueva', 'en desarrollo', 'realizada', 'archivada']
export const NOTE_STATUSES = ['activa', 'archivada']

export const EMOTIONS = ['Alegría', 'Calma', 'Gratitud', 'Ilusión', 'Cansancio', 'Ansiedad', 'Tristeza', 'Enojo', 'Miedo', 'Confusión']

/* ───────── Mi ciclo ───────── */
export const FLOW_LEVELS = ['Ninguno', 'Manchado', 'Ligero', 'Moderado', 'Abundante']
export const FLOW_COLORS = ['Rojo vivo', 'Rojo oscuro', 'Marrón', 'Rosado']
export const MUCUS_TYPES = ['Seco', 'Pegajoso', 'Cremoso', 'Acuoso', 'Elástico, como clara de huevo']
export const OVULATION_SIGNS = ['Prueba de ovulación positiva', 'Prueba de ovulación negativa', 'Dolor de ovulación']
export const APPETITE_LEVELS = ['Menos que de costumbre', 'Como siempre', 'Más que de costumbre', 'Con antojos']
export const DIGESTION_SIGNS = ['Bien', 'Pesada', 'Gases', 'Estreñimiento', 'Diarrea', 'Náuseas']
/** Escala 1–5 (energía, sueño, ánimo…) */
export const LEVEL_LABELS = ['Muy bajo', 'Bajo', 'Medio', 'Bueno', 'Muy bueno']
/** Escala 0–3 (síntomas) */
export const SYMPTOM_LABELS = ['No', 'Leve', 'Moderado', 'Fuerte']

/** Campos del registro diario, agrupados como en el formulario. */
export const CYCLE_GROUPS: { title: string; fields: { key: string; label: string; scale: 'level' | 'symptom' }[] }[] = [
  {
    title: 'Estado físico',
    fields: [
      { key: 'energy', label: 'Energía', scale: 'level' },
      { key: 'sleep', label: 'Calidad del sueño', scale: 'level' },
      { key: 'pain', label: 'Dolor', scale: 'symptom' },
      { key: 'bloating', label: 'Hinchazón', scale: 'symptom' },
      { key: 'headache', label: 'Dolor de cabeza', scale: 'symptom' },
      { key: 'breasts', label: 'Sensibilidad mamaria', scale: 'symptom' },
      { key: 'acne', label: 'Acné', scale: 'symptom' },
      { key: 'libido', label: 'Libido', scale: 'level' },
    ],
  },
  {
    title: 'Estado emocional',
    fields: [
      { key: 'mood', label: 'Estado de ánimo', scale: 'level' },
      { key: 'motivation', label: 'Motivación', scale: 'level' },
      { key: 'concentration', label: 'Concentración', scale: 'level' },
      { key: 'irritability', label: 'Irritabilidad', scale: 'symptom' },
      { key: 'anxiety', label: 'Ansiedad', scale: 'symptom' },
      { key: 'sadness', label: 'Tristeza', scale: 'symptom' },
      { key: 'sensitivity', label: 'Sensibilidad emocional', scale: 'symptom' },
    ],
  },
]

export const COLLECTIONS: Record<CollectionKey, CollectionDef> = {
  /* ───────────── 01 · Mi día a día ───────────── */
  tasks: {
    key: 'tasks', singular: 'pendiente', gender: 'm', view: 'list', titleField: 'title', dateField: 'date', doneField: 'done',
    sort: { field: 'date', dir: 'asc' }, filterField: 'priority', meta: ['date', 'priority', 'category', 'repeat', 'projectId'],
    defaultStatus: 'pendiente',
    fields: [
      title('Pendiente', '¿Qué tienes que hacer?'),
      { key: 'notes', label: 'Descripción', type: 'textarea' },
      date('Fecha límite'),
      { key: 'priority', label: 'Prioridad', type: 'select', options: ['alta', 'media', 'baja'], half: true, defaultValue: 'media' },
      { key: 'category', label: 'Categoría', type: 'select', options: TASK_CATEGORIES, half: true },
      { key: 'status', label: 'Estado', type: 'select', options: TASK_STATUSES, half: true, defaultValue: 'pendiente', required: true },
      { key: 'repeat', label: 'Se repite', type: 'select', options: REPEAT_OPTIONS, half: true, defaultValue: 'ninguna', help: 'Al completarla, pasa a la siguiente fecha.' },
      { key: 'projectId', label: 'Proyecto', type: 'relation', relation: 'projects', half: true },
      { key: 'goalId', label: 'Meta', type: 'relation', relation: 'goals', half: true },
      tags,
    ],
    empty: { title: 'Tu lista está despejada', text: 'Anota lo que tienes en mente: liberar la cabeza también es autocuidado.' },
  },
  events: {
    key: 'events', singular: 'evento', gender: 'm', view: 'list', titleField: 'title', dateField: 'date', filterField: 'category',
    sort: { field: 'date', dir: 'asc' }, meta: ['date', 'endDate', 'time', 'place', 'category', 'repeat'],
    fields: [
      title('Evento o cita', 'Cita médica, cumpleaños de mamá…'),
      date('Fecha', 'date', true),
      { key: 'endDate', label: 'Hasta (último día)', type: 'date', half: true, notBefore: 'date', help: 'Para vacaciones, viajes o planes de varios días. Déjalo vacío si es de un solo día.' },
      { key: 'time', label: 'Hora de inicio', type: 'time', half: true },
      { key: 'endTime', label: 'Hora de fin', type: 'time', half: true },
      { key: 'category', label: 'Categoría', type: 'select', options: EVENT_CATEGORIES, half: true },
      { key: 'place', label: 'Lugar', type: 'text', half: true },
      { key: 'repeat', label: 'Se repite', type: 'select', options: REPEAT_OPTIONS, half: true, defaultValue: 'ninguna' },
      { key: 'repeatUntil', label: 'Hasta', type: 'date', half: true, showWhen: { field: 'repeat', values: ['diaria', 'semanal', 'mensual', 'anual'] }, help: 'Déjalo vacío para que se repita siempre.' },
      { key: 'color', label: 'Color en el calendario', type: 'color' },
      { key: 'sticker', label: 'Sticker', type: 'sticker' },
      { key: 'important', label: 'Marcar como importante', type: 'checkbox' },
      { key: 'notes', label: 'Descripción', type: 'textarea' },
      tags,
    ],
    empty: { title: 'Sin citas por ahora', text: 'Cuando agendes un evento aparecerá aquí, en el calendario y en tu centro de control.' },
  },
  dailyPages: {
    key: 'dailyPages', singular: 'página del día', gender: 'f', view: 'journal', titleField: 'date', dateField: 'date',
    sort: { field: 'date', dir: 'desc' },
    fields: [date('Fecha', 'date', true), { key: 'intention', label: 'Intención', type: 'text' }, notes()],
    empty: { title: 'Aún no hay páginas', text: 'Cada día puedes escribir tus tres prioridades y una intención.' },
  },
  habits: {
    key: 'habits', singular: 'hábito', gender: 'm', view: 'list', titleField: 'title',
    sort: { field: 'createdAt', dir: 'asc' }, meta: ['frequency'],
    fields: [
      title('Hábito', 'Tomar agua, leer 10 páginas…'),
      { key: 'frequency', label: 'Frecuencia', type: 'select', options: ['diario', 'dias'], half: true, defaultValue: 'diario', required: true },
      { key: 'days', label: 'Días de la semana', type: 'weekdays', showWhen: { field: 'frequency', values: ['dias'] }, help: 'Elige los días en que quieres cumplirlo.' },
      { key: 'why', label: '¿Para qué lo quiero?', type: 'textarea' },
      { key: 'archived', label: 'Archivar (deja de aparecer en el día)', type: 'checkbox' },
      tags,
    ],
    empty: { title: 'Empieza con un hábito pequeño', text: 'Los cambios que duran nacen de gestos sencillos repetidos con cariño.' },
  },
  routines: {
    key: 'routines', singular: 'rutina', gender: 'f', view: 'list', titleField: 'title', filterField: 'moment',
    sort: { field: 'createdAt', dir: 'asc' }, meta: ['moment', 'duration', 'steps'],
    fields: [
      title('Nombre de la rutina', 'Rutina de mañana'),
      { key: 'moment', label: 'Momento', type: 'select', options: ROUTINE_MOMENTS, half: true, required: true },
      { key: 'duration', label: 'Duración (min)', type: 'number', half: true, min: 0 },
      { key: 'steps', label: 'Pasos', type: 'items', help: 'Ordénalos con las flechas.' },
      tags,
    ],
    empty: { title: 'Diseña tus rituales', text: 'Una rutina es una forma amable de cuidar tus mañanas, tus noches y tus días de trabajo.' },
  },

  /* ───────────── 02 · Metas y proyectos ───────────── */
  goals: {
    key: 'goals', singular: 'meta', gender: 'f', view: 'list', titleField: 'title', dateField: 'deadline', filterField: 'horizon',
    sort: { field: 'deadline', dir: 'asc' }, meta: ['horizon', 'area', 'deadline', 'status'], defaultStatus: 'pendiente',
    fields: [
      title('Meta', '¿Qué quieres lograr?'),
      { key: 'description', label: 'Descripción', type: 'textarea' },
      { key: 'horizon', label: 'Horizonte', type: 'select', options: ['anual', 'trimestral', 'mensual'], half: true, defaultValue: 'anual', required: true },
      { key: 'area', label: 'Área de vida', type: 'select', options: LIFE_AREAS, half: true },
      date('Fecha de inicio', 'start'),
      date('Fecha objetivo', 'deadline'),
      { key: 'priority', label: 'Prioridad', type: 'select', options: ['alta', 'media', 'baja'], half: true, defaultValue: 'media' },
      { key: 'status', label: 'Estado', type: 'select', options: GOAL_STATUSES, half: true, defaultValue: 'pendiente', required: true },
      { key: 'milestones', label: 'Hitos', type: 'items', checkable: true, help: 'Si la meta tiene hitos, su avance se calcula con los hitos alcanzados.' },
      { key: 'progress', label: 'Avance manual (sin hitos)', type: 'range', min: 0, max: 100, defaultValue: 0 },
      { key: 'why', label: '¿Por qué es importante para mí?', type: 'textarea' },
      tags,
    ],
    empty: { title: 'Tus metas te esperan', text: 'Escribe una meta que te ilusione, divídela en hitos y conecta proyectos y pendientes.' },
  },
  projects: {
    key: 'projects', singular: 'proyecto', gender: 'm', view: 'list', titleField: 'title', dateField: 'deadline', filterField: 'category',
    sort: { field: 'deadline', dir: 'asc' }, meta: ['category', 'status', 'deadline', 'goalId'], defaultStatus: 'En curso',
    fields: [
      title('Proyecto'),
      { key: 'description', label: 'Descripción', type: 'textarea' },
      { key: 'category', label: 'Tipo', type: 'select', options: PROJECT_CATEGORIES, half: true, defaultValue: 'Personal' },
      { key: 'status', label: 'Estado', type: 'select', options: PROJECT_STATUSES, half: true, defaultValue: 'En curso', required: true },
      date('Inicio', 'start'), date('Finalización', 'deadline'),
      { key: 'goalId', label: 'Meta relacionada', type: 'relation', relation: 'goals', half: true },
      { key: 'budget', label: 'Presupuesto (COP, opcional)', type: 'money', half: true, min: 0 },
      { key: 'objectives', label: 'Objetivos', type: 'lines', help: 'Uno por línea.' },
      tags,
    ],
    empty: { title: 'Ningún proyecto todavía', text: 'Un proyecto agrupa pendientes. Su avance se calcula solo con las tareas completadas.' },
  },
  learning: {
    key: 'learning', singular: 'aprendizaje', gender: 'm', view: 'list', titleField: 'title', filterField: 'category',
    sort: { field: 'createdAt', dir: 'desc' }, meta: ['category', 'source', 'status', 'progress'], defaultStatus: 'En curso',
    fields: [
      title('¿Qué estás aprendiendo?', 'Francés, cerámica, Excel…'),
      { key: 'category', label: 'Tipo', type: 'select', options: ['Curso', 'Libro de formación', 'Idioma', 'Habilidad', 'Taller'], half: true, required: true },
      { key: 'source', label: 'Plataforma, autor o lugar', type: 'text', half: true },
      { key: 'status', label: 'Estado', type: 'select', options: ['Por empezar', 'En curso', 'Terminado'], half: true, defaultValue: 'En curso', required: true },
      date('Fecha objetivo', 'deadline'),
      { key: 'progress', label: 'Avance', type: 'range', min: 0, max: 100, defaultValue: 0 },
      { key: 'url', label: 'Enlace', type: 'url' },
      notes('Aprendizajes clave'), tags,
    ],
    empty: { title: 'Nunca es tarde para aprender', text: 'Registra cursos, libros de formación, idiomas y habilidades para ver cuánto avanzas.' },
  },
  experiences: {
    key: 'experiences', singular: 'experiencia', gender: 'f', view: 'gallery', titleField: 'title', doneField: 'done', filterField: 'category',
    sort: { field: 'createdAt', dir: 'desc' }, meta: ['category', 'done'],
    fields: [
      title('Experiencia', 'Ver auroras boreales'),
      { key: 'category', label: 'Categoría', type: 'select', options: ['Aventura', 'Viaje', 'Cultura', 'Aprendizaje', 'Familia', 'Personal'], half: true },
      { key: 'done', label: 'Ya la viví', type: 'checkbox' },
      date('¿Cuándo la viví?', 'doneOn'),
      photo, notes('Cómo fue'), tags,
    ],
    empty: { title: 'Lo que quieres vivir', text: 'Tu lista de experiencias: lugares, sensaciones y aventuras que quieres regalarte.' },
  },

  /* ───────────── 03 · Bienestar ───────────── */
  journal: {
    key: 'journal', singular: 'entrada', gender: 'f', view: 'journal', titleField: 'title', dateField: 'date', bodyField: 'body',
    sort: { field: 'date', dir: 'desc' },
    fields: [
      date('Fecha', 'date', true),
      { key: 'title', label: 'Título', type: 'text', required: true, placeholder: 'Hoy…' },
      { key: 'body', label: 'Escribe', type: 'textarea', placeholder: 'Este espacio es solo tuyo.' },
      photo, tags,
    ],
    empty: { title: 'Tu diario en blanco', text: 'Escribe sin juicio. Unas líneas al día bastan para conocerte mejor.' },
  },
  moods: {
    key: 'moods', singular: 'registro emocional', gender: 'm', view: 'list', titleField: 'emotion', dateField: 'date', filterField: 'emotion', bodyField: 'note',
    sort: { field: 'date', dir: 'desc' }, meta: ['date', 'intensity', 'emotions'],
    fields: [
      date('Fecha', 'date', true),
      { key: 'emotion', label: 'Emoción principal', type: 'select', options: EMOTIONS, required: true, half: true },
      { key: 'intensity', label: 'Intensidad', type: 'range', min: 1, max: 10, step: 1, unit: '/10', defaultValue: 5 },
      { key: 'emotions', label: 'También sentí', type: 'multiselect', options: EMOTIONS },
      { key: 'note', label: 'Comentario: ¿qué la despertó?', type: 'textarea' },
      tags,
    ],
    empty: { title: '¿Cómo te sientes hoy?', text: 'Nombrar lo que sientes es el primer paso para cuidarlo.' },
  },
  health: {
    key: 'health', singular: 'registro de salud', gender: 'm', view: 'list', titleField: 'title', dateField: 'date', filterField: 'kind',
    sort: { field: 'date', dir: 'desc' }, meta: ['date', 'time', 'kind', 'status', 'professional', 'nextDate'],
    fields: [
      title('Registro', 'Control anual, examen de sangre…'),
      { key: 'kind', label: 'Tipo', type: 'select', options: [...HEALTH_APPOINTMENTS, 'Medicamento', 'Síntoma', 'Medida', 'Información personal'], half: true, required: true, defaultValue: 'Cita médica' },
      date('Fecha', 'date', true),
      { key: 'time', label: 'Hora', type: 'time', half: true, showWhen: { field: 'kind', values: HEALTH_APPOINTMENTS } },
      { key: 'status', label: 'Estado', type: 'select', options: ['Programada', 'Realizada', 'Cancelada'], half: true, defaultValue: 'Programada', showWhen: { field: 'kind', values: HEALTH_APPOINTMENTS } },
      { key: 'professional', label: 'Profesional o entidad', type: 'text', half: true },
      { key: 'place', label: 'Lugar', type: 'text', half: true, showWhen: { field: 'kind', values: HEALTH_APPOINTMENTS } },
      date('Próximo control', 'nextDate'),
      notes('Indicaciones y resultados'), tags,
    ],
    empty: { title: 'Tu historial de salud', text: 'Guarda citas, controles, exámenes y medicamentos para tenerlos siempre a mano.' },
  },
  workouts: {
    key: 'workouts', singular: 'sesión', gender: 'f', view: 'list', titleField: 'title', dateField: 'date', filterField: 'type',
    sort: { field: 'date', dir: 'desc' }, meta: ['date', 'type', 'minutes', 'habitId'],
    fields: [
      title('Actividad', 'Caminata en el parque'),
      date('Fecha', 'date', true),
      { key: 'type', label: 'Tipo', type: 'select', options: ['Caminata', 'Yoga', 'Pilates', 'Fuerza', 'Cardio', 'Baile', 'Natación', 'Bicicleta', 'Estiramiento'], half: true, allowCustom: true },
      { key: 'minutes', label: 'Duración (minutos)', type: 'number', min: 0, half: true, required: true },
      { key: 'habitId', label: 'Cuenta para el hábito', type: 'relation', relation: 'habits', help: 'Al guardar, el hábito queda marcado como cumplido ese día.' },
      notes('Observaciones: ¿cómo te sentiste?'), tags,
    ],
    empty: { title: 'Mover el cuerpo', text: 'Cada caminata cuenta. Registra tus sesiones y mira tu constancia semana a semana.' },
  },
  meals: {
    key: 'meals', singular: 'comida planeada', gender: 'f', view: 'list', titleField: 'title', dateField: 'date', filterField: 'meal',
    sort: { field: 'date', dir: 'desc' }, meta: ['date', 'meal', 'recipeId'],
    fields: [
      date('Fecha', 'date', true),
      { key: 'meal', label: 'Comida', type: 'select', options: MEAL_SLOTS, half: true, required: true },
      { key: 'recipeId', label: 'Receta', type: 'relation', relation: 'recipes', help: 'Sus ingredientes van a la lista de mercado.' },
      { key: 'title', label: 'Plato', type: 'text', placeholder: 'Ajiaco, ensalada de quinua…', help: 'Si eliges una receta puedes dejarlo vacío.', requiredUnless: 'recipeId' },
      { key: 'ingredients', label: 'Ingredientes adicionales', type: 'lines', help: 'Uno por línea.' },
      notes(), tags,
    ],
    empty: { title: 'Planea tus menús', text: 'Organiza la semana, reutiliza tus recetas y genera la lista de mercado.' },
  },
  recipes: {
    key: 'recipes', singular: 'receta', gender: 'f', view: 'gallery', titleField: 'title', filterField: 'category',
    sort: { field: 'title', dir: 'asc' }, meta: ['category', 'minutes', 'servings'],
    fields: [
      title('Receta', 'Arepas de la abuela'),
      { key: 'category', label: 'Tipo', type: 'select', options: ['Desayuno', 'Plato fuerte', 'Sopa', 'Ensalada', 'Postre', 'Bebida', 'Merienda', 'Otra'], half: true, allowCustom: true },
      { key: 'minutes', label: 'Tiempo (minutos)', type: 'number', min: 0, half: true },
      { key: 'servings', label: 'Porciones', type: 'number', min: 1, half: true },
      { key: 'ingredients', label: 'Ingredientes', type: 'lines', help: 'Uno por línea, por ejemplo «2 tomates».' },
      { key: 'steps', label: 'Preparación', type: 'textarea' },
      photo, tags,
    ],
    empty: { title: 'Tu recetario', text: 'Guarda las recetas que te gustan y úsalas en el plan de la semana.' },
  },
  periods: {
    key: 'periods', singular: 'menstruación', gender: 'f', view: 'list', titleField: 'start', dateField: 'start',
    sort: { field: 'start', dir: 'desc' }, meta: ['start', 'end'],
    fields: [date('Primer día', 'start', true), date('Último día', 'end'), notes()],
    empty: { title: 'Aún no hay menstruaciones registradas', text: 'Registra el primer día de tu menstruación para empezar a conocer tu ciclo.' },
  },
  cycleDays: {
    key: 'cycleDays', singular: 'registro del ciclo', gender: 'm', view: 'list', titleField: 'date', dateField: 'date', bodyField: 'notes',
    sort: { field: 'date', dir: 'desc' }, meta: ['date', 'flow'],
    fields: [
      date('Fecha', 'date', true),
      ...[
        ['energy', 'Energía'], ['sleep', 'Calidad del sueño'], ['pain', 'Dolor'], ['bloating', 'Hinchazón'], ['headache', 'Dolor de cabeza'],
        ['breasts', 'Sensibilidad mamaria'], ['acne', 'Acné'], ['libido', 'Libido'], ['mood', 'Estado de ánimo'], ['motivation', 'Motivación'],
        ['concentration', 'Concentración'], ['irritability', 'Irritabilidad'], ['anxiety', 'Ansiedad'], ['sadness', 'Tristeza'],
        ['sensitivity', 'Sensibilidad emocional'], ['cramps', 'Cólicos'],
      ].map(([key, label]): FieldDef => ({ key, label, type: 'number', half: true })),
      { key: 'appetite', label: 'Hambre y apetito', type: 'select', options: APPETITE_LEVELS, half: true },
      { key: 'digestion', label: 'Digestión', type: 'multiselect', options: DIGESTION_SIGNS },
      { key: 'flow', label: 'Sangrado', type: 'select', options: FLOW_LEVELS, half: true },
      { key: 'color', label: 'Color del sangrado', type: 'select', options: FLOW_COLORS, half: true },
      { key: 'mucus', label: 'Flujo cervical', type: 'select', options: MUCUS_TYPES, half: true },
      { key: 'ovulation', label: 'Observaciones de ovulación', type: 'multiselect', options: OVULATION_SIGNS },
      { key: 'temperature', label: 'Temperatura basal (°C)', type: 'number', half: true, step: 0.01 },
      notes(),
    ],
    empty: { title: 'Sin registros diarios', text: 'Anota cómo te sientes: con el tiempo verás tus propios patrones.' },
  },
  selfcare: {
    key: 'selfcare', singular: 'momento de autocuidado', gender: 'm', view: 'list', titleField: 'title', dateField: 'date', filterField: 'kind',
    sort: { field: 'date', dir: 'desc' }, meta: ['date', 'kind'],
    fields: [
      title('Momento', 'Baño largo, siesta, terapia…'),
      date(),
      { key: 'kind', label: 'Tipo', type: 'select', options: ['Cuerpo', 'Mente', 'Emociones', 'Social', 'Descanso', 'Espiritual'], half: true },
      notes('¿Cómo me hizo sentir?'), tags,
    ],
    empty: { title: 'Lo que te hace bien', text: 'Registra los gestos con los que te cuidas y crea tu propio menú de autocuidado.' },
  },
  gratitude: {
    key: 'gratitude', singular: 'gratitud', gender: 'f', view: 'journal', titleField: 'title', dateField: 'date', bodyField: 'items', filterField: 'kind',
    sort: { field: 'date', dir: 'desc' },
    fields: [
      date('Fecha', 'date', true),
      { key: 'kind', label: 'Tipo', type: 'select', options: ['Gratitud', 'Momento positivo'], defaultValue: 'Gratitud', half: true, required: true },
      { key: 'title', label: 'Hoy agradezco… / Un momento bonito', type: 'text', required: true },
      { key: 'items', label: 'Otras cosas por las que doy gracias', type: 'lines', help: 'Una por línea.' },
      tags,
    ],
    empty: { title: 'Gracias por…', text: 'Anota tres cosas buenas de tu día. La gratitud entrena la mirada.' },
  },

  /* ───────────── 04 · Mi vida ───────────── */
  transactions: {
    key: 'transactions', singular: 'movimiento', gender: 'm', view: 'list', titleField: 'title', dateField: 'date', filterField: 'category',
    sort: { field: 'date', dir: 'desc' }, meta: ['date', 'category', 'amount', 'nature', 'tripId', 'savingId'],
    fields: [
      { key: 'kind', label: 'Tipo', type: 'select', options: ['gasto', 'ingreso'], required: true, half: true, defaultValue: 'gasto' },
      { key: 'amount', label: 'Valor (COP)', type: 'money', required: true, half: true, min: 0 },
      title('Concepto', 'Mercado de la semana'),
      { key: 'category', label: 'Categoría', type: 'select', options: [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES], optionsWhen: { field: 'kind', map: { gasto: EXPENSE_CATEGORIES, ingreso: INCOME_CATEGORIES } }, half: true, allowCustom: true },
      date('Fecha', 'date', true),
      { key: 'method', label: 'Medio de pago', type: 'select', options: ['Efectivo', 'Débito', 'Crédito', 'Transferencia', 'Nequi / Daviplata'], half: true, allowCustom: true },
      { key: 'nature', label: 'Fijo o variable', type: 'select', options: ['Fijo', 'Variable'], half: true, defaultValue: 'Variable', showWhen: { field: 'kind', values: ['gasto'] } },
      { key: 'savingId', label: 'Meta de ahorro', type: 'relation', relation: 'savings', half: true, showWhen: { field: 'category', values: ['Ahorro', 'Retiro de ahorro'] } },
      { key: 'tripId', label: 'Viaje', type: 'relation', relation: 'trips', half: true },
      notes(), tags,
    ],
    empty: { title: 'Tus finanzas, en calma', text: 'Registra ingresos y gastos. El presupuesto y el balance mensual se actualizan solos.' },
  },
  budgets: {
    key: 'budgets', singular: 'presupuesto', gender: 'm', view: 'list', titleField: 'title',
    sort: { field: 'category', dir: 'asc' }, meta: ['category', 'amount'],
    fields: [
      { key: 'category', label: 'Categoría', type: 'select', options: [TOTAL_BUDGET, ...EXPENSE_CATEGORIES], required: true, half: true, allowCustom: true, help: '«Total del mes» es tu tope global de gastos.' },
      { key: 'amount', label: 'Tope mensual (COP)', type: 'money', required: true, half: true, min: 0 },
      { key: 'title', label: 'Nombre (opcional)', type: 'text', placeholder: 'Mercado del mes' },
    ],
    empty: { title: 'Sin presupuesto definido', text: 'Define un tope mensual global o por categoría para saber cómo vas.' },
  },
  savings: {
    key: 'savings', singular: 'meta de ahorro', gender: 'f', view: 'list', titleField: 'title', dateField: 'deadline',
    sort: { field: 'deadline', dir: 'asc' }, meta: ['deadline'],
    fields: [
      title('¿Para qué ahorras?', 'Fondo de emergencia'),
      { key: 'target', label: 'Meta (COP)', type: 'money', required: true, half: true, min: 0 },
      { key: 'current', label: 'Ahorro inicial (COP)', type: 'money', half: true, min: 0, defaultValue: 0, help: 'Lo que ya tenías antes de registrar aportes. Los aportes y retiros se suman solos.' },
      date('Fecha objetivo', 'deadline'),
      notes(), tags,
    ],
    empty: { title: 'Ahorrar con propósito', text: 'Ponle nombre a tu ahorro: es más fácil cuidarlo cuando sabes para qué es.' },
  },
  shopping: {
    key: 'shopping', singular: 'artículo', gender: 'm', view: 'list', titleField: 'title', doneField: 'done', filterField: 'store',
    sort: { field: 'createdAt', dir: 'asc' }, meta: ['quantity', 'store', 'source'],
    fields: [
      title('Artículo', 'Café, aguacates…'),
      { key: 'quantity', label: 'Cantidad', type: 'text', half: true },
      { key: 'store', label: 'Dónde comprarlo', type: 'select', options: ['Supermercado', 'Plaza de mercado', 'Droguería', 'Ferretería', 'En línea', 'Otro'], half: true },
      { key: 'done', label: 'Comprado', type: 'checkbox' },
      { key: 'source', label: 'Origen', type: 'text', help: 'Se llena solo cuando el artículo viene del plan de comidas.' },
      tags,
    ],
    empty: { title: 'La lista de mercado está vacía', text: 'Anota lo que falta en casa y táchalo cuando lo compres.' },
  },
  wishlist: {
    key: 'wishlist', singular: 'deseo', gender: 'm', view: 'gallery', titleField: 'title', filterField: 'status',
    sort: { field: 'createdAt', dir: 'desc' }, meta: ['price', 'priority', 'category', 'status'], defaultStatus: 'pendiente',
    fields: [
      title('¿Qué te gustaría comprar?'),
      { key: 'price', label: 'Precio estimado (COP)', type: 'money', half: true, min: 0 },
      { key: 'priority', label: 'Prioridad', type: 'select', options: ['Me encantaría', 'Algún día', 'Capricho'], half: true },
      { key: 'category', label: 'Categoría', type: 'select', options: ['Hogar', 'Ropa', 'Tecnología', 'Libros', 'Belleza', 'Experiencias', 'Regalos', 'Otros'], half: true, allowCustom: true },
      { key: 'status', label: 'Estado', type: 'select', options: WISH_STATUSES, half: true, defaultValue: 'pendiente', required: true },
      date('Comprado el', 'purchasedOn'),
      { key: 'url', label: 'Enlace', type: 'url' },
      photo, notes(), tags,
    ],
    empty: { title: 'Tus antojos con intención', text: 'Guarda lo que deseas y date tiempo para decidir. Lo que sigue aquí en un mes, quizás vale la pena.' },
  },
  home: {
    key: 'home', singular: 'tarea del hogar', gender: 'f', view: 'list', titleField: 'title', dateField: 'next', filterField: 'room',
    sort: { field: 'next', dir: 'asc' }, meta: ['kind', 'room', 'frequency', 'next'],
    fields: [
      title('Tarea o mantenimiento', 'Cambiar filtro del agua'),
      { key: 'kind', label: 'Tipo', type: 'select', options: ['Limpieza', 'Mantenimiento', 'Orden', 'Proyecto'], half: true, defaultValue: 'Limpieza' },
      { key: 'room', label: 'Espacio', type: 'select', options: ['Cocina', 'Sala', 'Comedor', 'Habitación', 'Baño', 'Ropas', 'Jardín y plantas', 'Toda la casa'], half: true, allowCustom: true },
      { key: 'frequency', label: 'Frecuencia', type: 'select', options: ['Una vez', 'Diaria', 'Semanal', 'Quincenal', 'Mensual', 'Trimestral', 'Anual'], half: true, defaultValue: 'Semanal' },
      date('Próxima vez', 'next', true),
      notes(), tags,
    ],
    empty: { title: 'Un hogar que te abraza', text: 'Organiza limpiezas, mantenimientos y pequeños proyectos de casa.' },
  },
  family: {
    key: 'family', singular: 'persona', gender: 'f', view: 'gallery', titleField: 'title', filterField: 'relationship',
    sort: { field: 'title', dir: 'asc' }, meta: ['relationship', 'birthday'],
    fields: [
      title('Nombre'),
      { key: 'relationship', label: 'Relación', type: 'select', options: ['Pareja', 'Hija/o', 'Mamá', 'Papá', 'Hermana/o', 'Abuela/o', 'Tía/o', 'Prima/o', 'Amiga/o', 'Mascota'], half: true },
      date('Cumpleaños', 'birthday'),
      { key: 'phone', label: 'Teléfono', type: 'text', half: true },
      { key: 'likes', label: 'Le gusta…', type: 'textarea', help: 'Ideas para regalos, comidas favoritas, tallas…' },
      photo, notes(), tags,
    ],
    empty: { title: 'Tu gente', text: 'Guarda lo importante de las personas que quieres: cumpleaños, gustos y detalles.' },
  },
  familyEvents: {
    key: 'familyEvents', singular: 'plan familiar', gender: 'm', view: 'list', titleField: 'title', dateField: 'date', filterField: 'kind',
    sort: { field: 'date', dir: 'desc' }, meta: ['date', 'time', 'kind', 'status', 'place', 'items'],
    fields: [
      title('Plan o acontecimiento', 'Almuerzo de domingo donde la abuela'),
      { key: 'kind', label: 'Tipo', type: 'select', options: ['Plan', 'Actividad', 'Acontecimiento', 'Celebración', 'Reunión'], half: true, defaultValue: 'Plan' },
      { key: 'status', label: 'Estado', type: 'select', options: ['Por organizar', 'Organizado', 'Realizado'], half: true, defaultValue: 'Por organizar' },
      date('Fecha', 'date', true),
      { key: 'time', label: 'Hora', type: 'time', half: true },
      { key: 'place', label: 'Lugar', type: 'text', half: true },
      { key: 'people', label: 'Quiénes', type: 'text', half: true },
      { key: 'items', label: 'Organización', type: 'items', checkable: true },
      photo, notes('Cómo fue / detalles'), tags,
    ],
    empty: { title: 'Planes en familia', text: 'Organiza actividades, reuniones y acontecimientos. Aparecen en tu calendario.' },
  },
  gifts: {
    key: 'gifts', singular: 'idea de regalo', gender: 'f', view: 'list', titleField: 'title', filterField: 'status',
    sort: { field: 'createdAt', dir: 'desc' }, meta: ['personId', 'specialDateId', 'price', 'status'], defaultStatus: 'Idea',
    fields: [
      title('Regalo', 'Libro de cocina tailandesa'),
      { key: 'personId', label: 'Para', type: 'relation', relation: 'family', half: true },
      { key: 'specialDateId', label: 'Ocasión', type: 'relation', relation: 'specialDates', half: true },
      { key: 'price', label: 'Precio aproximado (COP)', type: 'money', half: true, min: 0 },
      { key: 'status', label: 'Estado', type: 'select', options: ['Idea', 'Comprado', 'Entregado'], half: true, defaultValue: 'Idea', required: true },
      { key: 'url', label: 'Enlace', type: 'url' },
      notes(), tags,
    ],
    empty: { title: 'Ideas de regalo', text: 'Anota ideas cuando se te ocurran y llega a cada fecha con el detalle listo.' },
  },
  trips: {
    key: 'trips', singular: 'viaje', gender: 'm', view: 'gallery', titleField: 'title', dateField: 'start', filterField: 'status',
    sort: { field: 'start', dir: 'asc' }, meta: ['start', 'end', 'status', 'budget'],
    fields: [
      title('Destino', 'Salento, Quindío'),
      { key: 'status', label: 'Estado', type: 'select', options: ['Soñado', 'Planeando', 'Reservado', 'Vivido'], half: true, defaultValue: 'Planeando' },
      { key: 'budget', label: 'Presupuesto previsto (COP)', type: 'money', half: true, min: 0 },
      date('Salida', 'start'), date('Regreso', 'end'),
      { key: 'description', label: 'Descripción', type: 'textarea' },
      { key: 'itinerary', label: 'Itinerario día a día', type: 'items', dated: true, placeholder: 'Actividad del día y pulsa Enter' },
      { key: 'places', label: 'Lugares y actividades por visitar', type: 'items', checkable: true },
      { key: 'packing', label: 'Lista de equipaje', type: 'items', checkable: true },
      { key: 'documents', label: 'Documentos y enlaces importantes', type: 'items', placeholder: 'Pasaporte vigente, https://…' },
      photo, tags,
    ],
    empty: { title: '¿A dónde quieres ir?', text: 'Planea viajes con itinerario, reservas, maleta y gastos, y vuelve a ellos como recuerdos.' },
  },
  bookings: {
    key: 'bookings', singular: 'reserva', gender: 'f', view: 'list', titleField: 'title', dateField: 'start', filterField: 'kind',
    sort: { field: 'start', dir: 'asc' }, meta: ['kind', 'start', 'time', 'code', 'cost'],
    fields: [
      { key: 'tripId', label: 'Viaje', type: 'relation', relation: 'trips', required: true },
      { key: 'kind', label: 'Tipo', type: 'select', options: ['Alojamiento', 'Vuelo', 'Bus', 'Tren', 'Carro', 'Tour', 'Restaurante', 'Otro'], half: true, required: true, defaultValue: 'Alojamiento' },
      title('Nombre', 'Hotel Boutique La Candelaria'),
      date('Desde / salida', 'start'), date('Hasta / llegada', 'end'),
      { key: 'time', label: 'Hora', type: 'time', half: true },
      { key: 'code', label: 'Código de reserva', type: 'text', half: true },
      { key: 'place', label: 'Dirección o terminal', type: 'text' },
      { key: 'cost', label: 'Costo (COP)', type: 'money', half: true, min: 0, help: 'Informativo. Para que cuente en tus finanzas, regístralo como gasto del viaje.' },
      { key: 'url', label: 'Enlace o confirmación', type: 'url' },
      notes(),
    ],
    empty: { title: 'Sin reservas', text: 'Guarda alojamientos, vuelos y transporte con sus códigos.' },
  },
  specialDates: {
    key: 'specialDates', singular: 'fecha especial', gender: 'f', view: 'list', titleField: 'title', dateField: 'date', filterField: 'kind',
    sort: { field: 'date', dir: 'asc' }, meta: ['date', 'kind', 'person'],
    fields: [
      title('Celebración', 'Cumpleaños de la abuela'),
      date('Fecha', 'date', true),
      { key: 'kind', label: 'Tipo', type: 'select', options: ['Cumpleaños', 'Aniversario', 'Celebración', 'Conmemoración'], half: true },
      { key: 'person', label: 'Persona', type: 'text', half: true },
      { key: 'yearly', label: 'Se repite cada año', type: 'checkbox', defaultValue: true },
      { key: 'remindDays', label: 'Avisarme con anticipación (días)', type: 'number', min: 0, max: 60, half: true, defaultValue: 7 },
      { key: 'celebrations', label: 'Historial de celebraciones', type: 'items', dated: true, help: 'Cómo lo celebraron cada año.' },
      notes('Ideas para celebrar'), tags,
    ],
    empty: { title: 'Fechas que importan', text: 'Cumpleaños y aniversarios aparecerán en tu calendario y en tu página de inicio.' },
  },

  /* ───────────── 05 · Mundo interior ───────────── */
  boards: {
    key: 'boards', singular: 'tablero', gender: 'm', view: 'list', titleField: 'title',
    sort: { field: 'createdAt', dir: 'asc' },
    fields: [
      title('Nombre del tablero', 'Mi 2027'),
      { key: 'color', label: 'Fondo', type: 'select', options: ['Ango', 'Soï', 'Valö', 'Fräy', 'Nör', 'Lië', 'Papel'], half: true, defaultValue: 'Nör' },
      { key: 'description', label: 'Intención', type: 'textarea' },
    ],
    empty: { title: 'Sin tableros', text: 'Crea un tablero para reunir tus sueños.' },
  },
  dreams: {
    key: 'dreams', singular: 'sueño', gender: 'm', view: 'gallery', titleField: 'title', filterField: 'area',
    sort: { field: 'createdAt', dir: 'desc' }, meta: ['area', 'goalId'],
    fields: [
      { key: 'kind', label: 'Elemento', type: 'select', options: ['Imagen', 'Frase', 'Texto'], half: true, required: true, defaultValue: 'Imagen' },
      { key: 'area', label: 'Categoría', type: 'select', options: DREAM_AREAS, half: true },
      title('Frase o sueño', 'Una casa con jardín y luz'),
      photo,
      { key: 'goalId', label: 'Meta vinculada', type: 'relation', relation: 'goals', help: 'El elemento mostrará el avance de la meta.' },
      { key: 'boardId', label: 'Tablero', type: 'relation', relation: 'boards' },
      notes('¿Cómo se siente cuando se cumpla?'), tags,
    ],
    empty: { title: 'Tu tablero de sueños', text: 'Sube imágenes y frases que te inspiren. Este es tu mural personal.' },
  },
  lifeWheel: {
    key: 'lifeWheel', singular: 'evaluación', gender: 'f', view: 'list', titleField: 'date', dateField: 'date',
    sort: { field: 'date', dir: 'desc' },
    fields: [date('Fecha', 'date', true), notes('Reflexión', 'note')],
    empty: { title: 'Mira tu vida en perspectiva', text: 'Califica cada área del 1 al 10 y observa cómo evoluciona tu equilibrio.' },
  },
  books: {
    key: 'books', singular: 'libro', gender: 'm', view: 'gallery', titleField: 'title', filterField: 'status',
    sort: { field: 'createdAt', dir: 'desc' }, meta: ['author', 'status', 'genre', 'rating'], defaultStatus: 'Quiero leer',
    fields: [
      title('Título'),
      { key: 'author', label: 'Autor/a', type: 'text', half: true },
      { key: 'status', label: 'Estado', type: 'select', options: BOOK_STATUSES, half: true, defaultValue: 'Quiero leer', required: true },
      { key: 'genre', label: 'Género', type: 'select', options: ['Novela', 'Cuento', 'Poesía', 'Ensayo', 'Biografía', 'Desarrollo personal', 'Historia', 'Ciencia', 'Infantil', 'Otro'], half: true, allowCustom: true },
      { key: 'pages', label: 'Páginas', type: 'number', min: 0, half: true },
      date('Empecé el', 'startedOn'),
      date('Terminé el', 'finishedOn'),
      { key: 'rating', label: 'Mi calificación', type: 'rating', max: 5 },
      { key: 'quotes', label: 'Citas favoritas', type: 'lines' },
      { key: 'photoId', label: 'Portada', type: 'photo' },
      notes('Notas y reflexiones'), tags,
    ],
    empty: { title: 'Tu biblioteca', text: 'Lleva registro de lo que lees, lo que quieres leer y las frases que te marcaron.' },
  },
  memories: {
    key: 'memories', singular: 'recuerdo', gender: 'm', view: 'gallery', titleField: 'title', dateField: 'date', filterField: 'category',
    sort: { field: 'date', dir: 'desc' }, meta: ['date', 'category', 'place'],
    fields: [
      title('Recuerdo'),
      date('Fecha', 'date', true),
      { key: 'category', label: 'Categoría', type: 'select', options: ['Personal', 'Familiar', 'Pareja', 'Amistades', 'Viaje', 'Logro', 'Otro'], half: true, allowCustom: true },
      { key: 'place', label: 'Lugar', type: 'text', half: true },
      { key: 'people', label: 'Con quién', type: 'text', half: true },
      { key: 'tripId', label: 'Viaje', type: 'relation', relation: 'trips', half: true },
      photo, notes('La historia'), tags,
    ],
    empty: { title: 'Guarda lo que no quieres olvidar', text: 'Fotos, lugares y momentos. Tu álbum personal, con contexto.' },
  },
  yearReviews: {
    key: 'yearReviews', singular: 'balance', gender: 'm', view: 'journal', titleField: 'title', bodyField: 'proud',
    sort: { field: 'title', dir: 'desc' },
    fields: [
      { key: 'title', label: 'Año', type: 'text', required: true, placeholder: String(new Date().getFullYear()) },
      { key: 'word', label: 'La palabra que definió mi año', type: 'text' },
      { key: 'proud', label: '¿De qué me siento orgullosa/o?', type: 'textarea' },
      { key: 'learned', label: '¿Qué aprendí?', type: 'textarea' },
      { key: 'release', label: '¿Qué dejo ir?', type: 'textarea' },
      { key: 'next', label: '¿Qué quiero sembrar el próximo año?', type: 'textarea' },
      tags,
    ],
    empty: { title: 'Mirar atrás con ternura', text: 'Un espacio para reflexionar sobre cada año vivido.' },
  },
  futureLetters: {
    key: 'futureLetters', singular: 'carta', gender: 'f', view: 'list', titleField: 'title', dateField: 'openOn',
    sort: { field: 'openOn', dir: 'asc' }, meta: ['kind', 'openOn'],
    fields: [
      { key: 'kind', label: 'Tipo', type: 'select', options: ['Carta', 'Reflexión'], half: true, required: true, defaultValue: 'Carta' },
      title('Título', 'Para mí, dentro de un año'),
      { ...date('Abrir el', 'openOn', true), showWhen: { field: 'kind', values: ['Carta'] } },
      { key: 'body', label: 'Querida yo del futuro… / La vida que quiero construir', type: 'textarea', required: true },
    ],
    empty: { title: 'Escríbele a tu futuro yo', text: 'La carta quedará cerrada hasta la fecha que elijas.' },
  },

  /* ───────────── 06 · Espacio creativo ───────────── */
  notes: {
    key: 'notes', singular: 'nota', gender: 'f', view: 'journal', titleField: 'title', bodyField: 'body',
    sort: { field: 'updatedAt', dir: 'desc' }, defaultStatus: 'activa', archivedStatus: 'archivada',
    fields: [
      title(),
      { key: 'body', label: 'Contenido', type: 'textarea' },
      { key: 'projectId', label: 'Proyecto', type: 'relation', relation: 'projects', half: true },
      { key: 'goalId', label: 'Meta', type: 'relation', relation: 'goals', half: true },
      tags,
    ],
    empty: { title: 'Una página en blanco', text: 'Anota lo que quieras recordar. Puedes etiquetarla, archivarla o vincularla a un proyecto.' },
  },
  ideas: {
    key: 'ideas', singular: 'idea', gender: 'f', view: 'gallery', titleField: 'title', bodyField: 'body', filterField: 'status',
    sort: { field: 'createdAt', dir: 'desc' }, meta: ['status', 'category'], defaultStatus: 'nueva', archivedStatus: 'archivada',
    fields: [
      title('Idea'),
      { key: 'status', label: 'Estado', type: 'select', options: IDEA_STATUSES, half: true, defaultValue: 'nueva', required: true },
      { key: 'category', label: 'Categoría', type: 'select', options: IDEA_CATEGORIES, half: true },
      { key: 'body', label: 'Desarróllala', type: 'textarea' },
      { key: 'projectId', label: 'Proyecto', type: 'relation', relation: 'projects', half: true },
      { key: 'goalId', label: 'Meta', type: 'relation', relation: 'goals', half: true },
      photo, tags,
    ],
    empty: { title: 'Atrapa tus ideas', text: 'Las ideas llegan de repente. Guárdalas aquí y conviértelas en proyecto o meta cuando estén listas.' },
  },
  lists: {
    key: 'lists', singular: 'lista', gender: 'f', view: 'list', titleField: 'title',
    sort: { field: 'updatedAt', dir: 'desc' }, meta: ['items'], defaultStatus: 'activa', archivedStatus: 'archivada',
    fields: [
      title('Nombre de la lista', 'Películas por ver'),
      { key: 'items', label: 'Elementos', type: 'items', checkable: true },
      { key: 'template', label: 'Lista reutilizable (por ejemplo, la maleta de viaje)', type: 'checkbox' },
      tags,
    ],
    empty: { title: 'Listas para todo', text: 'Películas, regalos, mercado, maleta… crea listas y reutilízalas cuando quieras.' },
  },
  collections: {
    key: 'collections', singular: 'colección', gender: 'f', view: 'gallery', titleField: 'title', filterField: 'kind',
    sort: { field: 'createdAt', dir: 'desc' }, meta: ['kind'], defaultStatus: 'activa', archivedStatus: 'archivada',
    fields: [
      title('Colección', 'Películas por ver, recetas de la abuela…'),
      { key: 'kind', label: 'Qué guarda', type: 'select', options: COLLECTION_KINDS, half: true, allowCustom: true, defaultValue: 'Inspiración' },
      { key: 'items', label: 'Notas rápidas (opcional)', type: 'lines' },
      photo, notes('Historia de la colección'), tags,
    ],
    empty: { title: 'Lo que coleccionas', text: 'Recetas, películas, lugares, frases, inspiración: dales un hogar.' },
  },
  collectionItems: {
    key: 'collectionItems', singular: 'elemento', gender: 'm', view: 'gallery', titleField: 'title',
    sort: { field: 'createdAt', dir: 'desc' }, meta: ['subtitle', 'rating', 'done'],
    fields: [
      { key: 'collectionId', label: 'Colección', type: 'relation', relation: 'collections', required: true },
      title('Nombre'),
      { key: 'subtitle', label: 'Detalle', type: 'text', placeholder: 'Autor, director, dirección…' },
      { key: 'rating', label: 'Calificación', type: 'rating', max: 5 },
      { key: 'done', label: 'Ya lo vi / probé / visité', type: 'checkbox' },
      { key: 'url', label: 'Enlace', type: 'url' },
      photo, notes(), tags,
    ],
    empty: { title: 'Colección vacía', text: 'Añade el primer elemento.' },
  },
  archive: {
    key: 'archive', singular: 'documento', gender: 'm', view: 'list', titleField: 'title', dateField: 'date', filterField: 'category',
    sort: { field: 'date', dir: 'desc' }, meta: ['category', 'date', 'expires'], defaultStatus: 'activa', archivedStatus: 'archivada',
    fields: [
      title('Documento', 'Pasaporte, póliza del carro…'),
      { key: 'category', label: 'Categoría', type: 'select', options: ['Identidad', 'Salud', 'Hogar', 'Finanzas', 'Estudios', 'Trabajo', 'Vehículo', 'Otros'], half: true },
      date('Fecha del documento'),
      date('Vence el', 'expires'),
      { key: 'url', label: 'Enlace al archivo', type: 'url', help: 'Por ejemplo, una carpeta en tu nube.' },
      photo, notes(), tags,
    ],
    empty: { title: 'Tu archivo personal', text: 'Guarda referencias a documentos importantes y sus fechas de vencimiento.' },
  },

  /* ───────────── Transversales ───────────── */
  reviews: {
    key: 'reviews', singular: 'revisión', gender: 'f', view: 'journal', titleField: 'period', dateField: 'period',
    sort: { field: 'period', dir: 'desc' },
    fields: [],
    empty: { title: 'Sin revisiones', text: 'Tus reinicios y balances aparecerán aquí.' },
  },
  wins: {
    key: 'wins', singular: 'pequeña victoria', gender: 'f', view: 'list', titleField: 'title', dateField: 'date',
    sort: { field: 'date', dir: 'desc' }, meta: ['date'],
    fields: [title('Pequeña victoria', 'Hoy logré…'), date('Fecha', 'date', true), tags],
    empty: { title: 'Celebra lo pequeño', text: 'Anota lo que salió bien hoy, por pequeño que sea.' },
  },
  // Se crean y se borran desde el selector de stickers, no con el formulario general
  customStickers: {
    key: 'customStickers', singular: 'sticker', gender: 'm', view: 'gallery', titleField: 'title',
    fields: [title('Nombre')],
    empty: { title: 'Aún no tienes stickers propios', text: 'Hazlos con tus fotos desde el selector de stickers.' },
  },
}

export function newLabel(def: CollectionDef): string {
  return `${def.gender === 'f' ? 'Nueva' : 'Nuevo'} ${def.singular}`
}
