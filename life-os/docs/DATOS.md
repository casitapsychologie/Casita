# Modelo de datos y persistencia (fase 3)

## Principios

- **Un registro, muchas vistas.** Cada cosa existe una sola vez. Un pendiente de un proyecto es el mismo registro en *Mis proyectos*, *Mis pendientes*, *Mi día*, el calendario y el centro de control. Las páginas lo consultan con los selectores de `src/data/selectors.ts`; no copian datos.
- **Repeticiones calculadas.** Los eventos y pendientes que se repiten guardan la regla (`repeat`, `repeatUntil`) y las ocurrencias se calculan al mostrar (`src/lib/recurrence.ts`). No se crean registros duplicados.
- **Todo pasa por el almacén.** Los componentes usan `store.create / update / remove` y los hooks `useData`, `useCollection`, `useRecord`. El almacén delega en un `DataAdapter` (local o Supabase).

## Campos comunes (todos los registros)

| Campo | Tipo | Notas |
|---|---|---|
| `id` | texto | Único (`crypto.randomUUID`) |
| `createdAt` | fecha ISO | Fecha de creación |
| `updatedAt` | fecha ISO | Se actualiza en cada cambio |
| `status` | texto | Estado. Cada colección define sus valores; si no tiene, `activo` |
| `category` | texto | Cuando la colección usa categoría |
| `favorite`, `tags`, `photoId` | opcionales | Favoritos, etiquetas, foto |

## Colecciones centrales

| Colección | Campos principales | Estados |
|---|---|---|
| `tasks` (Mis pendientes) | `title`, `notes` (descripción), `date` (fecha límite), `priority` (alta/media/baja), `category`, `repeat`, `history[]`, `projectId`, `goalId`, `done`, `doneAt` | `pendiente`, `en curso`, `completada` (`done` se sincroniza con el estado) |
| `events` (Calendario) | `title`, `date`, `time`, `endTime`, `category`, `place`, `notes` (descripción), `repeat`, `repeatUntil`, `important` | `activo` |
| `dailyPages` (Mi día) | `date`, `priorities[3]`, `intention`, `notes` | `activo` |
| `wins` (Pequeñas victorias) | `title`, `date` | `activo` |
| `habits` (Mis hábitos) | `title`, `frequency` (`diario` o `dias`), `days[]` (0 = lunes … 6 = domingo), `log[]` (fechas cumplidas), `why`, `archived` | `activo` |
| `routines` (Mis rutinas) | `title`, `moment` (Mañana, Noche, Trabajo, Fin de semana…), `duration`, `steps[]` (elementos ordenados), `completions{fecha: [idPaso]}` | `activo` |
| `goals` (Mis metas) | `title`, `description`, `horizon` (anual/trimestral/mensual), `area`, `start`, `deadline`, `priority`, `milestones[]`, `progress` (manual, solo sin hitos), `why` | `pendiente`, `en curso`, `pausada`, `alcanzada` |
| `projects` (Mis proyectos) | `title`, `description`, `category` (Personal/Familiar/Profesional/Empresarial), `objectives[]`, `start`, `deadline`, `budget`, `goalId` | `Idea`, `En curso`, `En pausa`, `Terminado` |
| `learning` (Mi aprendizaje) | `title`, `category` (Curso, Libro de formación, Idioma, Habilidad, Taller), `source`, `deadline`, `progress`, `url` | `Por empezar`, `En curso`, `Terminado` |
| `notes` (Mis notas) | `title`, `body`, `tags`, `projectId`, `goalId` | `activa`, `archivada` |
| `ideas` (Mis ideas) | `title`, `body`, `category`, `projectId`, `goalId` | `nueva`, `en desarrollo`, `realizada` |
| `lists` (Mis listas) | `title`, `items[]`, `template` (reutilizable) | `activo` |

Los elementos de `steps`, `milestones` e `items` tienen la forma `{ id, text, done?, date? }`.

## Cálculos

- **Avance de proyecto** = pendientes completados / pendientes vinculados (`projectProgress`).
- **Avance de meta** = hitos alcanzados / hitos; sin hitos, el avance manual (`goalProgress`). Al marcar todos los hitos, la meta pasa a `alcanzada`; si se desmarca uno, vuelve a `en curso`.
- **Atrasado** = pendiente no completado con fecha límite anterior a hoy (`overdueTasks`). Se marca automáticamente en todas las listas.
- **Pendiente recurrente**: al completarlo se guarda la fecha en `history` y `date` pasa a la siguiente ocurrencia. Las estadísticas semanales cuentan también el historial.
- **Hábitos**: un día cuenta si está programado (`habitScheduled`). La racha cuenta días programados seguidos cumplidos; los días libres no la rompen. Hay porcentaje semanal, mensual, de 30 días y mejor racha.
- **Rutinas**: avance del día = pasos marcados / pasos; «completa» con todos. Se muestran los últimos 7 días.

## Migración de datos anteriores

`src/data/migrations.ts` normaliza cada registro al cargar, crear y editar. Es idempotente. Convierte, entre otros:

- listas `items: string[]` + `checked: string[]` → `items: Item[]`;
- pasos de rutina en texto → `Item[]`;
- estados de meta `En curso / En pausa / Lograda` → `en curso / pausada / alcanzada`;
- etapa de idea → estado; tipo de aprendizaje (`kind`) → `category`;
- hábito «semanal» con meta de veces → hábito diario (el registro de días se conserva);
- pendientes con `done` sin estado → estado.

Los IDs generados en la migración son deterministas (`<idRegistro>-<posición>`) para no cambiar entre recargas. Los datos se guardan en el formato nuevo la próxima vez que se edita el registro.

## Persistencia

| Modo | Dónde | Cuándo |
|---|---|---|
| Local (por defecto) | `localStorage` (`casita-life-os:data:v1`) para registros; IndexedDB para fotos | Sin variables de Supabase |
| Nube | Supabase: tabla `entries` (`id`, `user_id`, `collection`, `data jsonb`) con seguridad por fila; bucket privado `photos` | Con `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` y sesión iniciada |

Como cada registro se guarda entero en `data jsonb`, los campos nuevos de la fase 3 **no necesitan cambiar la base de datos**. La migración del cliente se aplica igual con datos que vengan de Supabase.

### Conectar Supabase más adelante

1. Crea un proyecto en supabase.com.
2. Ejecuta `supabase/migrations/0001_init.sql` en el *SQL Editor*.
3. Añade la URL de la app en *Authentication → URL Configuration*.
4. Crea `.env.local` a partir de `.env.example` con la URL y la clave **anon** (nunca la `service_role`).
5. Reinicia la app, inicia sesión con el enlace mágico y, en Configuración, sube los datos locales a tu cuenta.

El adaptador de Supabase existe pero no se ha probado contra un proyecto real: la app no simula sincronización. Mientras no haya credenciales, todo se guarda solo en el dispositivo y así lo indica la interfaz.
