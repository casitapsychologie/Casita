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
  'Restaurantes', 'Ocio', 'Ropa', 'Regalos', 'Ahorro', 'Otros',
]

export const INCOME_CATEGORIES = ['Salario', 'Honorarios', 'Ventas', 'Inversiones', 'Regalos', 'Otros ingresos']

export const TASK_CATEGORIES = ['Personal', 'Trabajo', 'Hogar', 'Familia', 'Salud', 'Finanzas', 'Estudio', 'Diligencias', 'Otros']

export const EVENT_CATEGORIES = ['Personal', 'Trabajo', 'Familia', 'Salud', 'Social', 'Viaje', 'Estudio', 'Otros']

export const PROJECT_CATEGORIES = ['Personal', 'Familiar', 'Profesional', 'Empresarial']

export const IDEA_CATEGORIES = ['Negocio', 'Creatividad', 'Hogar', 'Viaje', 'Regalo', 'Aprendizaje', 'Personal', 'Otra']

export const REPEAT_OPTIONS = ['ninguna', 'diaria', 'semanal', 'mensual', 'anual']

export const ROUTINE_MOMENTS = ['Mañana', 'Noche', 'Trabajo', 'Fin de semana', 'Mediodía', 'Tarde']

export const TASK_STATUSES = ['pendiente', 'en curso', 'completada']
export const GOAL_STATUSES = ['pendiente', 'en curso', 'pausada', 'alcanzada']
export const PROJECT_STATUSES = ['Idea', 'En curso', 'En pausa', 'Terminado']
export const IDEA_STATUSES = ['nueva', 'en desarrollo', 'realizada']
export const NOTE_STATUSES = ['activa', 'archivada']

export const EMOTIONS = ['Alegría', 'Calma', 'Gratitud', 'Ilusión', 'Cansancio', 'Ansiedad', 'Tristeza', 'Enojo', 'Miedo', 'Confusión']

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
    sort: { field: 'date', dir: 'asc' }, meta: ['date', 'time', 'place', 'category', 'repeat'],
    fields: [
      title('Evento o cita', 'Cita médica, cumpleaños de mamá…'),
      date('Fecha', 'date', true),
      { key: 'time', label: 'Hora de inicio', type: 'time', half: true },
      { key: 'endTime', label: 'Hora de fin', type: 'time', half: true },
      { key: 'category', label: 'Categoría', type: 'select', options: EVENT_CATEGORIES, half: true },
      { key: 'place', label: 'Lugar', type: 'text', half: true },
      { key: 'repeat', label: 'Se repite', type: 'select', options: REPEAT_OPTIONS, half: true, defaultValue: 'ninguna' },
      { key: 'repeatUntil', label: 'Hasta', type: 'date', half: true, showWhen: { field: 'repeat', values: ['diaria', 'semanal', 'mensual', 'anual'] }, help: 'Déjalo vacío para que se repita siempre.' },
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
    sort: { field: 'date', dir: 'desc' }, meta: ['date', 'intensity'],
    fields: [
      date('Fecha', 'date', true),
      { key: 'emotion', label: 'Emoción principal', type: 'select', options: EMOTIONS, required: true, half: true },
      { key: 'intensity', label: 'Intensidad', type: 'rating', max: 5, defaultValue: 3 },
      { key: 'note', label: '¿Qué la despertó?', type: 'textarea' },
      tags,
    ],
    empty: { title: '¿Cómo te sientes hoy?', text: 'Nombrar lo que sientes es el primer paso para cuidarlo.' },
  },
  health: {
    key: 'health', singular: 'registro de salud', gender: 'm', view: 'list', titleField: 'title', dateField: 'date', filterField: 'kind',
    sort: { field: 'date', dir: 'desc' }, meta: ['date', 'kind', 'professional'],
    fields: [
      title('Registro', 'Control anual, examen de sangre…'),
      { key: 'kind', label: 'Tipo', type: 'select', options: ['Cita médica', 'Examen', 'Medicamento', 'Síntoma', 'Vacuna', 'Medida'], half: true },
      date(),
      { key: 'professional', label: 'Profesional o entidad', type: 'text', half: true },
      notes('Indicaciones y resultados'), tags,
    ],
    empty: { title: 'Tu historial de salud', text: 'Guarda citas, exámenes y medicamentos para tenerlos siempre a mano.' },
  },
  workouts: {
    key: 'workouts', singular: 'sesión', gender: 'f', view: 'list', titleField: 'title', dateField: 'date', filterField: 'type',
    sort: { field: 'date', dir: 'desc' }, meta: ['date', 'type', 'minutes'],
    fields: [
      title('Actividad', 'Caminata en el parque'),
      date('Fecha', 'date', true),
      { key: 'type', label: 'Tipo', type: 'select', options: ['Caminata', 'Yoga', 'Pilates', 'Fuerza', 'Cardio', 'Baile', 'Natación', 'Bicicleta', 'Estiramiento'], half: true },
      { key: 'minutes', label: 'Minutos', type: 'number', min: 0, half: true },
      notes('¿Cómo te sentiste?'), tags,
    ],
    empty: { title: 'Mover el cuerpo', text: 'Cada caminata cuenta. Registra tus sesiones y mira tu constancia semana a semana.' },
  },
  meals: {
    key: 'meals', singular: 'menú', gender: 'm', view: 'list', titleField: 'title', dateField: 'date', filterField: 'meal',
    sort: { field: 'date', dir: 'desc' }, meta: ['date', 'meal'],
    fields: [
      title('Plato o menú', 'Ajiaco, ensalada de quinua…'),
      date(),
      { key: 'meal', label: 'Comida', type: 'select', options: ['Desayuno', 'Almuerzo', 'Comida', 'Onces', 'Merienda'], half: true },
      { key: 'ingredients', label: 'Ingredientes', type: 'lines', help: 'Uno por línea.' },
      notes('Preparación'), photo, tags,
    ],
    empty: { title: 'Planea tus menús', text: 'Organiza la semana, guarda recetas y cocina con más calma.' },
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
    key: 'gratitude', singular: 'gratitud', gender: 'f', view: 'journal', titleField: 'title', dateField: 'date', bodyField: 'items',
    sort: { field: 'date', dir: 'desc' },
    fields: [
      date('Fecha', 'date', true),
      { key: 'title', label: 'Hoy agradezco…', type: 'text', required: true },
      { key: 'items', label: 'Otras cosas por las que doy gracias', type: 'lines', help: 'Una por línea.' },
      tags,
    ],
    empty: { title: 'Gracias por…', text: 'Anota tres cosas buenas de tu día. La gratitud entrena la mirada.' },
  },

  /* ───────────── 04 · Mi vida ───────────── */
  transactions: {
    key: 'transactions', singular: 'movimiento', gender: 'm', view: 'list', titleField: 'title', dateField: 'date', filterField: 'category',
    sort: { field: 'date', dir: 'desc' }, meta: ['date', 'category', 'amount'],
    fields: [
      { key: 'kind', label: 'Tipo', type: 'select', options: ['gasto', 'ingreso'], required: true, half: true, defaultValue: 'gasto' },
      { key: 'amount', label: 'Valor (COP)', type: 'money', required: true, half: true, min: 0 },
      title('Concepto', 'Mercado de la semana'),
      { key: 'category', label: 'Categoría', type: 'select', options: [...EXPENSE_CATEGORIES, ...INCOME_CATEGORIES], optionsWhen: { field: 'kind', map: { gasto: EXPENSE_CATEGORIES, ingreso: INCOME_CATEGORIES } }, half: true },
      date('Fecha', 'date', true),
      { key: 'method', label: 'Medio de pago', type: 'select', options: ['Efectivo', 'Débito', 'Crédito', 'Transferencia', 'Nequi / Daviplata'], half: true },
      notes(), tags,
    ],
    empty: { title: 'Tus finanzas, en calma', text: 'Registra ingresos y gastos. El presupuesto y el balance mensual se actualizan solos.' },
  },
  budgets: {
    key: 'budgets', singular: 'presupuesto', gender: 'm', view: 'list', titleField: 'title',
    sort: { field: 'category', dir: 'asc' }, meta: ['category', 'amount'],
    fields: [
      { key: 'category', label: 'Categoría', type: 'select', options: EXPENSE_CATEGORIES, required: true, half: true },
      { key: 'amount', label: 'Tope mensual (COP)', type: 'money', required: true, half: true, min: 0 },
      title('Nombre', 'Mercado del mes'),
    ],
    empty: { title: 'Sin presupuesto definido', text: 'Define un tope mensual por categoría para saber cómo vas.' },
  },
  savings: {
    key: 'savings', singular: 'meta de ahorro', gender: 'f', view: 'list', titleField: 'title', dateField: 'deadline',
    sort: { field: 'deadline', dir: 'asc' }, meta: ['deadline'],
    fields: [
      title('¿Para qué ahorras?', 'Fondo de emergencia'),
      { key: 'target', label: 'Meta (COP)', type: 'money', required: true, half: true, min: 0 },
      { key: 'current', label: 'Ahorrado hasta hoy (COP)', type: 'money', half: true, min: 0, defaultValue: 0 },
      date('Fecha objetivo', 'deadline'),
      notes(), tags,
    ],
    empty: { title: 'Ahorrar con propósito', text: 'Ponle nombre a tu ahorro: es más fácil cuidarlo cuando sabes para qué es.' },
  },
  shopping: {
    key: 'shopping', singular: 'artículo', gender: 'm', view: 'list', titleField: 'title', doneField: 'done', filterField: 'store',
    sort: { field: 'createdAt', dir: 'asc' }, meta: ['quantity', 'store'],
    fields: [
      title('Artículo', 'Café, aguacates…'),
      { key: 'quantity', label: 'Cantidad', type: 'text', half: true },
      { key: 'store', label: 'Dónde comprarlo', type: 'select', options: ['Supermercado', 'Plaza de mercado', 'Droguería', 'Ferretería', 'En línea', 'Otro'], half: true },
      { key: 'done', label: 'Comprado', type: 'checkbox' },
      tags,
    ],
    empty: { title: 'La lista de compras está vacía', text: 'Anota lo que falta en casa y táchalo cuando lo compres.' },
  },
  wishlist: {
    key: 'wishlist', singular: 'deseo', gender: 'm', view: 'gallery', titleField: 'title', filterField: 'priority',
    sort: { field: 'createdAt', dir: 'desc' }, meta: ['price', 'priority'],
    fields: [
      title('Deseo'),
      { key: 'price', label: 'Precio aproximado (COP)', type: 'money', half: true, min: 0 },
      { key: 'priority', label: 'Prioridad', type: 'select', options: ['Me encantaría', 'Algún día', 'Capricho'], half: true },
      { key: 'url', label: 'Enlace', type: 'url' },
      photo, notes(), tags,
    ],
    empty: { title: 'Tus antojos con intención', text: 'Guarda lo que deseas y date tiempo para decidir. Lo que sigue aquí en un mes, quizás vale la pena.' },
  },
  home: {
    key: 'home', singular: 'tarea del hogar', gender: 'f', view: 'list', titleField: 'title', dateField: 'next', filterField: 'room',
    sort: { field: 'next', dir: 'asc' }, meta: ['room', 'frequency', 'next'],
    fields: [
      title('Tarea o mantenimiento', 'Cambiar filtro del agua'),
      { key: 'room', label: 'Espacio', type: 'select', options: ['Cocina', 'Sala', 'Habitación', 'Baño', 'Ropas', 'Jardín y plantas', 'Toda la casa'], half: true },
      { key: 'frequency', label: 'Frecuencia', type: 'select', options: ['Una vez', 'Semanal', 'Quincenal', 'Mensual', 'Trimestral', 'Anual'], half: true },
      date('Próxima vez', 'next'),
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
  trips: {
    key: 'trips', singular: 'viaje', gender: 'm', view: 'gallery', titleField: 'title', dateField: 'start', filterField: 'status',
    sort: { field: 'start', dir: 'asc' }, meta: ['start', 'end', 'status', 'budget'],
    fields: [
      title('Destino', 'Salento, Quindío'),
      { key: 'status', label: 'Estado', type: 'select', options: ['Soñado', 'Planeando', 'Reservado', 'Vivido'], half: true, defaultValue: 'Soñado' },
      { key: 'budget', label: 'Presupuesto (COP)', type: 'money', half: true, min: 0 },
      date('Salida', 'start'), date('Regreso', 'end'),
      { key: 'packing', label: 'Qué empacar', type: 'lines' },
      photo, notes('Itinerario e ideas'), tags,
    ],
    empty: { title: '¿A dónde quieres ir?', text: 'Planea viajes, guarda itinerarios y vuelve a ellos como recuerdos.' },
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
      notes('Ideas para celebrar'), tags,
    ],
    empty: { title: 'Fechas que importan', text: 'Cumpleaños y aniversarios aparecerán en tu calendario y en tu página de inicio.' },
  },

  /* ───────────── 05 · Mundo interior ───────────── */
  dreams: {
    key: 'dreams', singular: 'sueño', gender: 'm', view: 'gallery', titleField: 'title', filterField: 'area',
    sort: { field: 'createdAt', dir: 'desc' }, meta: ['area'],
    fields: [
      title('Frase o sueño', 'Una casa con jardín y luz'),
      { key: 'area', label: 'Área de vida', type: 'select', options: LIFE_AREAS, half: true },
      photo, notes('¿Cómo se siente cuando se cumpla?'), tags,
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
    sort: { field: 'createdAt', dir: 'desc' }, meta: ['author', 'status', 'rating'],
    fields: [
      title('Título'),
      { key: 'author', label: 'Autor/a', type: 'text', half: true },
      { key: 'status', label: 'Estado', type: 'select', options: ['Quiero leer', 'Leyendo', 'Leído', 'Abandonado'], half: true, defaultValue: 'Quiero leer' },
      { key: 'rating', label: 'Calificación', type: 'rating', max: 5 },
      date('Terminado el', 'finishedOn'),
      { key: 'quotes', label: 'Citas favoritas', type: 'lines' },
      photo, notes('Reseña'), tags,
    ],
    empty: { title: 'Tu biblioteca', text: 'Lleva registro de lo que lees, lo que quieres leer y las frases que te marcaron.' },
  },
  memories: {
    key: 'memories', singular: 'recuerdo', gender: 'm', view: 'gallery', titleField: 'title', dateField: 'date',
    sort: { field: 'date', dir: 'desc' }, meta: ['date', 'place'],
    fields: [
      title('Recuerdo'),
      date(),
      { key: 'place', label: 'Lugar', type: 'text', half: true },
      { key: 'people', label: 'Con quién', type: 'text', half: true },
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
    sort: { field: 'openOn', dir: 'asc' }, meta: ['openOn'],
    fields: [
      title('Título de la carta', 'Para mí, dentro de un año'),
      date('Abrir el', 'openOn', true),
      { key: 'body', label: 'Querida yo del futuro…', type: 'textarea', required: true },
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
    sort: { field: 'createdAt', dir: 'desc' }, meta: ['status', 'category'], defaultStatus: 'nueva',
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
    sort: { field: 'updatedAt', dir: 'desc' }, meta: ['items'],
    fields: [
      title('Nombre de la lista', 'Películas por ver'),
      { key: 'items', label: 'Elementos', type: 'items', checkable: true },
      { key: 'template', label: 'Lista reutilizable (por ejemplo, la maleta de viaje)', type: 'checkbox' },
      tags,
    ],
    empty: { title: 'Listas para todo', text: 'Películas, regalos, mercado, maleta… crea listas y reutilízalas cuando quieras.' },
  },
  collections: {
    key: 'collections', singular: 'colección', gender: 'f', view: 'gallery', titleField: 'title',
    sort: { field: 'createdAt', dir: 'desc' }, meta: ['count'],
    fields: [
      title('Colección', 'Tazas de viaje, recetas de la abuela…'),
      { key: 'count', label: 'Piezas', type: 'number', min: 0, half: true },
      { key: 'items', label: 'Piezas destacadas', type: 'lines' },
      photo, notes('Historia de la colección'), tags,
    ],
    empty: { title: 'Lo que coleccionas', text: 'Recetas, objetos, frases, canciones: dales un hogar.' },
  },
  archive: {
    key: 'archive', singular: 'documento', gender: 'm', view: 'list', titleField: 'title', dateField: 'date', filterField: 'category',
    sort: { field: 'date', dir: 'desc' }, meta: ['category', 'date', 'expires'],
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
}

export function newLabel(def: CollectionDef): string {
  return `${def.gender === 'f' ? 'Nueva' : 'Nuevo'} ${def.singular}`
}
