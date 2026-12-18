# CASITA LIFE OS — Arquitectura del Master Prototype

> Mi vida, a mi manera.

Este documento presenta las decisiones tomadas antes de escribir código: carpetas, componentes, modelo de datos, diseño y plan de implementación.

---

## 1. Arquitectura de carpetas

```
life-os/
├── docs/                     Documentación (este archivo)
├── public/                   Íconos PWA y favicon
├── scripts/                  Utilidades (generación de íconos)
├── supabase/migrations/      Esquema SQL con seguridad por fila (RLS)
└── src/
    ├── main.tsx              Punto de entrada (fuentes, estilos, PWA)
    ├── App.tsx               Enrutador y rutas
    ├── styles/index.css      Tokens de diseño (Tailwind v4 @theme)
    ├── config/
    │   ├── universes.ts      Los 6 universos, sus casitas, colores y secciones
    │   ├── collections.ts    Esquemas de cada colección (campos, vistas, vacíos)
    │   └── transversal.ts    Páginas transversales
    ├── data/
    │   ├── types.ts          Tipos del dominio
    │   ├── store.ts          Almacén reactivo (useSyncExternalStore)
    │   ├── adapters/         indexeddb (principal) y local (respaldo localStorage)
    │   ├── local/db.ts       Base IndexedDB (Dexie): records, outbox, meta, conflicts
    │   ├── sync/             Sincronización opcional: mappers, remote, engine, controller
    │   ├── photos.ts         Fotos: siempre en IndexedDB; copia en Supabase Storage si se sincroniza
    │   ├── selectors.ts      Consultas cruzadas entre módulos
    │   └── settings.ts       Preferencias (nombre, widgets, meteorología)
    ├── lib/                  Fechas en es-CO, dinero COP, exportación, utilidades
    ├── components/
    │   ├── ui/               Botón, campos, modal, vacío, etiqueta, progreso…
    │   ├── layout/           AppShell, Sidebar, MobileNav, búsqueda, «+ Añadir»
    │   ├── illustrations/    Logo Casita y ramas botánicas en SVG
    │   └── records/          Motor genérico: lista, formulario, filtros, tarjeta
    └── features/             Páginas por dominio
        ├── home/             Página principal y widgets
        ├── day/              Mi día, calendario, pendientes, hábitos, rutinas
        ├── finance/          Finanzas con presupuesto y gráficos
        ├── wellbeing/        Emociones y movimiento con estadísticas
        ├── interior/         Rueda de la vida, futuro yo
        ├── reviews/          Centro de control, reinicio semanal, balances
        ├── universe/         Portada de cada universo
        ├── search/ favorites/ settings/ auth/
```

## 2. Arquitectura de componentes

- **AppShell** — contiene `Sidebar` (escritorio, plegable), `MobileTopBar` + `MobileNav` (celular, barra inferior con botón central «+»), `SearchDialog` (⌘K / Ctrl K) y `QuickAddDialog`.
- **Motor de registros** — la mayoría de secciones comparten el mismo comportamiento (crear, editar, eliminar, favoritos, etiquetas, filtros, búsqueda, foto, exportar CSV). Se resuelve con:
  - `CollectionPage` → cabecera editorial + `RecordToolbar` + `RecordList` / `RecordGallery` + `RecordFormDialog`.
  - `RecordForm` construye el formulario desde el esquema (`FieldDef`) con validación.
  - Las páginas especializadas (Mi día, calendario, finanzas, hábitos, rueda de la vida…) reutilizan las mismas piezas y añaden su lógica.
- **UI base** — `Button`, `IconButton`, `Field` (texto, área, fecha, número, dinero, selección, etiquetas, casilla, calificación, foto, relación), `Dialog`, `ConfirmDialog`, `EmptyState`, `PageHeader`, `Section`, `Tag`, `Progress`, `Toast`, `PendingNote` (marca lo que está pendiente de desarrollo).

## 3. Modelo inicial de datos

Todo registro comparte una base:

```ts
interface BaseRecord {
  id: string; createdAt: string; updatedAt: string;
  favorite?: boolean; tags?: string[]; photoId?: string
}
```

Colecciones principales y relaciones:

| Colección | Campos clave | Relaciones |
|---|---|---|
| `tasks` | title, date, done, priority, projectId | → `projects`; aparece en Mis pendientes, Mi día, Calendario |
| `events` | title, date, time, place, important | Calendario, Centro de control, Inicio |
| `dailyPages` | date, priorities[3], intention | Inicio y Mi día |
| `habits` | title, frequency, log[] (fechas) | Inicio, Seguimiento |
| `routines` | title, moment, steps | |
| `goals` | title, area, progress, deadline | ← `projects.goalId` |
| `projects` | title, status, goalId | ← `tasks.projectId` |
| `transactions` | kind, amount, category, date | Actualiza presupuesto y balance mensual |
| `budgets` | category, amount | Presupuesto mensual |
| `moods`, `workouts`, `journal`, `gratitude`… | fecha + campos propios | Estadísticas y balances |
| `specialDates`, `trips` | fechas | Calendario |
| `lifeWheel` | date, scores por área | Rueda de la vida |
| `reviews` | kind (semana/mes/año), period, respuestas | Reinicio semanal, balances, cierre |

**Persistencia**

- *Modo local* (por defecto, siempre): registros y fotos en IndexedDB de este navegador. Sin cuenta ni conexión.
- *Sincronización opcional* (Supabase): se activa desde Configuración; tablas relacionales con RLS, cola de cambios y conflictos «gana la edición más reciente». Ver [`SINCRONIZACION.md`](SINCRONIZACION.md).

## 4. Decisiones de diseño

- **Seis casitas, seis universos.** Cada universo hereda el color de una casita: 01 Ango `#F5E8E8`, 02 Soï `#E8EAF5`, 03 Valö `#E5F0E7`, 04 Fräy `#F5E8E5`, 05 Nör `#F5EDE5`, 06 Lië `#E8EEF3`. Para contraste accesible cada casita tiene además un tono «tinta» profundo, tomado de la web de Casita.
- **Base**: fondo crema `#FBF6EE`, papel `#FFFDF9`, texto carbón cálido `#2E2A27`, bordes `#E9E1D6`, sombras casi imperceptibles.
- **Tipografía**: Cormorant Garamond (titulares, cifras grandes, citas) y DM Sans (datos, navegación), las mismas de casita-psychologie.com, empaquetadas localmente para funcionar sin conexión.
- **Lenguaje editorial**: numeración de universos («01»), filetes finos, titulares en itálica, márgenes generosos, listas tipo bullet journal (•, ×, >) en vez de tarjetas innecesarias.
- **Ilustración**: ramas botánicas en SVG de línea fina. La fotografía es la del usuario (portada de inicio, tablero de sueños, recuerdos, viajes, biblioteca): no se usan fotos de banco ni datos inventados.
- **Estados vacíos** con ilustración, frase cálida y una acción real.
- **Navegación HashRouter** para funcionar en cualquier hosting estático sin configuración.

## 5. Plan de implementación

1. **Master Prototype (esta entrega)**: identidad, inicio modular, navegación completa, 6 universos, 41 secciones + 4 transversales, motor de registros con CRUD real y persistencia local, relaciones clave, estadísticas básicas, exportación JSON/CSV, PWA, esquema Supabase.
2. **Nube**: crear proyecto Supabase, aplicar migración, probar sincronización y fotos; migrar datos locales.
3. **Profundización por módulo**: recurrencias de eventos y tareas, recordatorios/notificaciones push, presupuestos por periodo, metas con hitos, plantillas de rutinas.
4. **Integraciones**: Google Calendar, importación bancaria, compartir listas familiares.
5. **Calidad**: pruebas unitarias del almacén y selectores, pruebas e2e con Playwright, auditoría de accesibilidad.
