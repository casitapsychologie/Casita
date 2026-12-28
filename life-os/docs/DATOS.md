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
| `events` (Calendario) | `title`, `date`, `endDate` (último día, para planes de varios días), `time`, `endTime`, `category`, `place`, `notes` (descripción), `repeat`, `repeatUntil`, `color` (franja: amarillo, rosa, coral, durazno, menta, cielo, lavanda, arena), `sticker`, `important` | `activo` |
| `dailyPages` (Mi día) | `date`, `priorities[3]`, `intention`, `notes`, `stickers[]` (hasta 20 por día), `placed[]` (dónde está pegado cada uno) | `activo` |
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

**Planes de varios días.** Un evento con `endDate` es un solo registro: el calendario lo dibuja como una franja de color que cruza los días (cortada por semanas) y cada día cubierto lo muestra como «día N de M». En Inicio y en los resúmenes aparece una sola vez. Si se repite, cada repetición dura lo mismo. Los viajes con fecha de inicio y fin también se ven como franja. `endDate` no puede ser anterior a `date`; si es igual, se guarda como evento de un día.

**Stickers.** Son acuarelas originales incluidas en la app (no se descargan de internet); se pintan con `node scripts/stickers/pintar.cjs`, que las guarda en `src/assets/stickers` (con `TAM=1200 SALIDA=carpeta` salen en grande, para imprimir). El selector sugiere los del mes y avisa de las celebraciones cercanas (Nochebuena, velitas, Reyes, Día de la Madre y del Padre, Día de los Niños, Amor y amistad, Halloween…). Los del día se guardan en `dailyPages.stickers`; el de un evento, en `events.sticker`. Con la sincronización activa viajan en la columna `extra`, sin cambios en la base de datos.

**Stickers pegados.** `dailyPages.stickers` dice qué stickers tiene el día; `dailyPages.placed` dice dónde está cada uno: `k` (id), `s` (sticker), `a` (tarjeta a la que está pegado), `x` (0 a 1, del ancho de la tarjeta), `y` (px desde arriba), `w` (tamaño) y `r` (giro). Sin `a`, el sticker está en la bandeja. Los días anteriores a esta función solo tienen `stickers` y se ven en la bandeja.

**Mis stickers.** Colección `customStickers`: `title` e `image` (imagen pequeña guardada dentro del registro, así que sí viaja en las copias JSON). Se usan como `mio:<id>`. Al eliminar uno se despega de los días y eventos. Con la sincronización activa se guardan en `module_records`.

**Decoración del mes** (`monthDecor`) es una preferencia del dispositivo. **Mi álbum del mes** (`/album-del-mes`) no guarda nada: se calcula con los registros del mes y no incluye datos ni fotos de Mi salud ni de Mi ciclo.

## Cálculos

- **Avance de proyecto** = pendientes completados / pendientes vinculados (`projectProgress`).
- **Avance de meta** = hitos alcanzados / hitos; sin hitos, el avance manual (`goalProgress`). Al marcar todos los hitos, la meta pasa a `alcanzada`; si se desmarca uno, vuelve a `en curso`.
- **Atrasado** = pendiente no completado con fecha límite anterior a hoy (`overdueTasks`). Se marca automáticamente en todas las listas.
- **Pendiente recurrente**: al completarlo se guarda la fecha en `history` y `date` pasa a la siguiente ocurrencia. Las estadísticas semanales cuentan también el historial.
- **Hábitos**: un día cuenta si está programado (`habitScheduled`). La racha cuenta días programados seguidos cumplidos; los días libres no la rompen. Hay porcentaje semanal, mensual, de 30 días y mejor racha.
- **Rutinas**: avance del día = pasos marcados / pasos; «completa» con todos. Se muestran los últimos 7 días.

## Módulos avanzados (fase 5)

Única fuente de verdad: cada dato vive en un solo registro; los demás módulos lo **muestran** o lo **calculan**, no lo copian.

| Colección | Campos nuevos o principales | Notas |
|---|---|---|
| `moods` | `intensity` (1–10), `emotion`, `emotions[]`, `note` | Los registros antiguos 1–5 se multiplican por 2 una sola vez (`scale: 10`). |
| `health` | `kind` (Cita médica, Control, Revisión, Examen, Vacuna, Medicamento, Síntoma, Medida, Información personal), `status` (Programada/Realizada/Cancelada), `time`, `place`, `nextDate` | Sin diagnósticos ni recomendaciones. Las citas programadas y los próximos controles entran a la agenda. |
| `workouts` | `type` (lista + opción propia), `minutes`, `habitId` | Al guardar con hábito, la fecha se agrega a `habit.log` (solo agrega). |
| `meals` / `recipes` | `meals`: `date`, `meal` (Desayuno/Almuerzo/Cena/Merienda), `recipeId`, `ingredients[]`; `recipes`: `ingredients[]`, `steps`, `minutes`, `servings`, `photoId` | El plato toma el nombre de la receta si no se escribe otro. |
| `shopping` | `source` | La lista se genera con «Generar lista de mercado»: ingredientes de la semana, sin repetir los que ya están pendientes (comparación sin tildes ni mayúsculas). |
| `gratitude` | `kind` (Gratitud / Momento positivo) | |
| `transactions` | `nature` (Fijo/Variable), `tripId`, `savingId`, `wishlistId` | Un movimiento vinculado aparece en el viaje, el ahorro o la compra: es el mismo registro. |
| `budgets` | `category` (`Total del mes` = presupuesto global) | Topes mensuales; en vista anual se multiplican por 12. Alerta al 80 % y al superarlo. |
| `savings` | `current` = ahorro inicial | Ahorrado = inicial + aportes (gasto «Ahorro») − retiros (ingreso «Retiro de ahorro»). |
| `wishlist` | `status` (pendiente/comprado/descartado), `purchasedOn` | «Lo compré» crea o actualiza **un** gasto con `wishlistId`. |
| `home` | `kind`, `room`, `frequency` (Una vez…Anual), `next`, `doneDates[]` | «Hecha» guarda la fecha y calcula `next`. Aparece en pendientes y en Mi día cuando toca. |
| `familyEvents`, `gifts` | Planes con organización marcable; regalos con `personId`, `specialDateId`, estado Idea/Comprado/Entregado | |
| `specialDates` | `remindDays`, `celebrations[]` (con día) | Aviso anticipado en la página y en Mi día. |
| `trips`, `bookings` | `trips`: `description`, `itinerary[]` (con día), `places[]`, `packing[]`, `documents[]`; `bookings`: `tripId` (obligatorio), tipo, fechas, código, costo informativo | Gasto real = movimientos con `tripId`. Al borrar un viaje se borran sus reservas; gastos y recuerdos se conservan sin vínculo. |
| `boards`, `dreams` | `dreams`: `kind` (Imagen/Frase/Texto), `area`, `goalId`, `boardId`, posición `x, y, w, h, z` en % | Se guarda al soltar. El avance de la meta se lee de la meta. |
| `lifeWheel` | `areas[8]` (renombrables), `scores{}`, `comments{}` | Una evaluación nueva parte de las áreas de la anterior. |
| `books` | `status` (Quiero leer/Leyendo/Terminado/Abandonado), `genre`, `pages`, `startedOn`, `finishedOn`, `quotes[]` | «Leído» pasa a «Terminado». Las fechas se completan solas. |
| `memories` | `category`, `tripId` | |
| `futureLetters` | `kind` (Carta / Reflexión) | Solo las cartas tienen `openOn` y se sellan. |
| `collections`, `collectionItems` | elementos con `collectionId`, calificación, «ya lo vi/probé», enlace, foto | Borrar una colección borra sus elementos. |
| `goals`, `projects` | `achievedAt`, `finishedAt` | Se guardan solas al cambiar de estado; alimentan el balance del año. |

Las colecciones nuevas se sincronizan con Supabase por la tabla genérica `module_records` (sin cambios de esquema).

## Mi ciclo (solo en el dispositivo)

Código en `src/features/cycle/`. Dos colecciones, **nunca sincronizadas** (`LOCAL_ONLY_COLLECTIONS` en `src/data/types.ts`): no entran en la cola `outbox`, el motor de sincronización las ignora al subir, al bajar y al verificar, y se descartan si llegaran desde el servidor. Solo viajan en las copias JSON que exporta la usuaria.

| Colección | Campos | Notas |
|---|---|---|
| `periods` | `start` (primer día, obligatorio), `end` (último día, opcional), `notes` | No se permiten fechas futuras, último día anterior al primero, menstruaciones que se cruzan ni registrar dos veces una menstruación en curso. |
| `cycleDays` | `date` + escalas 1–5 (`energy`, `sleep`, `libido`, `mood`, `motivation`, `concentration`), escalas 0–3 (`pain`, `bloating`, `headache`, `breasts`, `acne`, `irritability`, `anxiety`, `sadness`, `sensitivity`, `cramps`), `appetite`, `digestion[]`, `flow`, `color`, `mucus`, `ovulation[]`, `temperature` (°C), `notes` | **Un registro por día**: guardar de nuevo la misma fecha actualiza el existente. Todo es opcional. |

**Cálculos** (`cycleMath.ts`, funciones puras probadas en `scripts/qa/cycle-math.mjs`):

- **Duración del ciclo**: no se escribe; va de un primer día al siguiente. Promedio con los últimos 6 ciclos; los de menos de 10 o más de 60 días se excluyen (probable registro faltante).
- **Sin ciclos completos** se usan valores de referencia generales (28 días de ciclo, 5 de menstruación) y la app lo dice.
- **Próxima menstruación**: último primer día + duración media, con una ventana de ±3 días (o ±la mitad de la variación entre ciclos). Si pasa la fecha, se indica el retraso; nunca se presenta como certeza.
- **Ovulación**: estimada 14 días antes de la siguiente menstruación (mínimo 2 días después del sangrado). Si hay una prueba de ovulación positiva, se toma el día siguiente; si no, una subida de temperatura basal «3 sobre 6» (tres registros por encima del más alto de los seis anteriores, el tercero ≥ 0,2 °C) indica el día anterior a la subida.
- **Fases**: menstrual (días de sangrado), folicular (hasta 2 días antes de la ovulación), ovulatoria (ovulación ±1 día) y lútea (hasta el final). Son estimaciones; los textos lo aclaran.

**Integración sin duplicar**: Calendario (marcas propias, no eventos), Mi día (fase y acceso al mismo registro diario), Mi diario y Mis notas (entradas normales con la etiqueta `ciclo`, que Mi ciclo lista), Mi reinicio semanal (resumen opcional). Las preferencias de dónde mostrarlo viven en `localStorage` (`casita-life-os:cycle-prefs`).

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
| Local (por defecto) | IndexedDB (`casita-life-os-data`): registros, cola de cambios, metadatos. Fotos en IndexedDB. | Siempre, con o sin Supabase |
| Sincronizado (opcional) | Además, Supabase: tablas relacionales con RLS y bucket privado `photos` | Cuando la persona activa la sincronización y su sesión coincide con la cuenta vinculada |

La interfaz siempre lee y escribe en IndexedDB; la sincronización corre aparte. Detalles del esquema, la sincronización, la migración a la cuenta y las copias en [`SINCRONIZACION.md`](SINCRONIZACION.md). La migración del cliente (`migrations.ts`) también convierte ids antiguos a UUID estables.
