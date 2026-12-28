# CASITA LIFE OS

> Mi vida, a mi manera.

Una aplicación web personal para organizar todas las dimensiones de la vida: tareas, metas, proyectos, finanzas, bienestar, familia, recuerdos, lecturas, viajes y sueños. Combina la lógica de un bullet journal con la estética de una revista editorial.

Funciona **sin cuenta y sin internet**: los datos viven en el dispositivo (IndexedDB). La sincronización entre dispositivos con Supabase es opcional y se activa desde Configuración.

---

## Usar Casita solo en tu computador (sin publicarla)

1. Instala **Node.js** (versión LTS) desde https://nodejs.org. Solo se hace una vez.
2. Haz doble clic en **`Abrir Casita.command`** (Mac) o **`Abrir Casita.bat`** (Windows), dentro de la carpeta `life-os`.
   La primera vez tarda uno o dos minutos; luego se abre el navegador en `http://localhost:4173`.
3. Deja abierta la ventana negra mientras usas Casita. Para terminar, ciérrala.

Tus datos se guardan solo en este computador, dentro del navegador, ligados a la dirección `http://localhost:4173`:
usa siempre el mismo navegador y esa misma dirección. La app no queda accesible desde otros equipos de tu red.
Haz copias desde *Configuración → Mis datos → Exportar copia*.

## Puesta en marcha

Requisitos: Node.js 20 o superior.

```bash
cd life-os
npm install
npm run dev        # http://localhost:5173
```

Otros comandos:

| Comando | Qué hace |
|---|---|
| `npm run build` | Revisa los tipos (TypeScript) y genera `dist/` |
| `npm run preview` | Sirve la versión de producción |
| `npm run typecheck` | Solo revisa los tipos |
| `npm run qa` | Pruebas en navegador: rutas, CRUD de cada sección, flujos cruzados, regresiones, foco, fases 3, 4 y 5 en modo local (necesita `npm run preview` en el puerto 4173 y Playwright) |
| `npm run qa:sync` | Sincronización y seguridad contra un Supabase local (ver `docs/SINCRONIZACION.md`) |
| `npm run icons` | Regenera los íconos PWA desde `public/favicon.svg` (requiere Playwright) |

Para publicar en una subcarpeta (por ejemplo `https://tu-dominio.com/life-os/`):

```bash
BASE_PATH=/life-os/ npm run build
```

La app usa rutas con `#` (HashRouter), así que funciona en cualquier hosting estático sin configurar redirecciones.

## Dónde se guarda la información

Todo el acceso a datos pasa por `src/data/store.ts` y un `DataAdapter`; los componentes nunca leen IndexedDB ni Supabase directamente.

**Modo local (por defecto).** Al abrir, Casita funciona completa sin registrarse. Los registros se guardan en **IndexedDB** (Dexie, base `casita-life-os-data`) y las fotos también en IndexedDB. Si venías de una versión anterior (con `localStorage`), los datos se migran solos y queda un respaldo. El menú lo indica: «Modo local · Datos guardados en este dispositivo».

**Sincronización (opcional).** Configuración → *Mis datos y sincronización* → «Activar sincronización»: crear cuenta o iniciar sesión, revisar lo que se sube, importar y verificar. Es bidireccional, incremental y funciona sin conexión (los cambios se suben al volver). Necesita que configures **tu propio** proyecto Supabase: pasos en [`docs/SINCRONIZACION.md`](docs/SINCRONIZACION.md#4-configurar-tu-proyecto-supabase). Mientras no lo hagas, la app sigue en modo local.

**Copias de seguridad.** Exportar e importar JSON con las fotos incluidas (combinar sin duplicar o reemplazar), CSV por sección y recordatorio de copia en modo local.

**Agenda con franjas y stickers.** En el calendario, un evento con «Hasta (último día)» se ve como una franja del color que elijas (vacaciones, viajes, planes de varios días). Cada día y cada evento pueden llevar stickers: acuarelas originales de temporada (Navidad, velitas, Reyes, fechas que celebramos en Colombia, estaciones), planes, fiesta y Año Nuevo, Colombia y sus dichos, música, plata, Francia, quehaceres de la casa, humor negro, dibujos y frases de psicología, y frases en español y en francés (395 en total, con buscador). Para borrar algo, ábrelo y toca «Eliminar».

**Alarmas.** Eventos, pendientes con fecha y citas de salud tienen «Poner alarma»: Casita arma en el dispositivo un archivo iCalendar (`.ics`) con su aviso y sus repeticiones, y se añade al Calendario del iPad (desde la app instalada, pasando por `alarma.html` en Safari; los datos van después del `#` y no llegan al servidor), que suena aunque la app esté cerrada. Casita no envía notificaciones propias (haría falta un servidor) y no actualiza una alarma ya añadida.

**Fotos en el calendario.** En *Calendario*, toca un día y «Poner fotos» (hasta 6 por día). Se ven como miniaturas en las vistas de mes y semana, se abren en grande desde el día seleccionado y entran al álbum del mes. Como las demás fotos, viven en el dispositivo y van en las copias JSON.

**Decorar la agenda.** En *Mi día*, «Decorar la página» deja pegar los stickers donde quieras: se arrastran, se agrandan y se giran con el dedo (hasta 20 por día). En «Mis stickers» puedes crear los tuyos con una foto, recortándola con el dedo o con forma de corazón, círculo o cuadrado. Una guirnalda cambia con cada mes en Inicio, Mi día y Calendario (se apaga en *Configuración → Decoración del mes*), y *Mi álbum del mes* reúne stickers, ánimo, victorias, gratitudes y fotos.

**Mi ciclo.** Mi bienestar → *Mi ciclo*: menstruaciones, registro diario, fases estimadas, calendario, historial y estadísticas. Sus registros **nunca se sincronizan** aunque haya una cuenta: solo viven en el dispositivo y en las copias que exportes. Detalles y cálculos en [`docs/DATOS.md`](docs/DATOS.md#mi-ciclo-solo-en-el-dispositivo).

**Bloqueo con PIN (opcional).** Configuración → *Bloqueo con PIN*. Pide un PIN de 4 a 8 números al abrir y al volver tras más de 2 minutos en segundo plano; tras 5 intentos fallidos hay que esperar 30 segundos. Solo se guarda un resumen PBKDF2-SHA256 con sal en `localStorage` de ese dispositivo (no se sincroniza). Es una cortina contra miradas curiosas, **no cifra los datos**: la protección fuerte es el código o Face ID del dispositivo. Si se olvida, no hay recuperación: «Olvidé mi PIN» permite borrar los datos de ese dispositivo (`src/features/lock/`). La página incluye `noindex` para que los buscadores no la muestren.

**Meteorología.** Es opcional: se activa en Configuración, pide permiso de ubicación y consulta Open-Meteo (servicio abierto, sin clave). La ubicación se guarda solo en el dispositivo.

## Arquitectura

La explicación completa (carpetas, componentes, modelo de datos, decisiones de diseño y plan) está en [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md).

En resumen:

- `src/config/universes.ts`: los 6 universos, sus casitas, colores y secciones. **Toda la navegación sale de aquí.**
- `src/config/collections.ts`: el esquema de cada colección (campos, validación, vista, estados vacíos). **Los formularios y listas se construyen desde aquí.**
- `src/data/store.ts`: el almacén reactivo con actualizaciones optimistas; revierte y avisa si falla el guardado.
- `src/data/adapters/`: la persistencia local (`indexeddb`, con respaldo `local` en localStorage) detrás de la interfaz `DataAdapter`.
- `src/data/sync/`: sincronización opcional con Supabase (cola de cambios, mapeo a tablas relacionales, conflictos).
- `src/data/selectors.ts`: las consultas que cruzan módulos (agenda unificada, presupuesto, hábitos, búsqueda).
- `src/features/`: las páginas especializadas; el resto de secciones usa el motor genérico `CollectionBrowser`.

### Relaciones entre módulos

- Un pendiente con proyecto aparece en *Mis proyectos*, *Mis pendientes*, *Mi día* (si tiene fecha), el calendario y el centro de control. Completarlo en cualquier lugar actualiza el avance del proyecto. Es siempre el mismo registro.
- Un pendiente o evento que se repite no crea copias: las repeticiones se calculan al mostrar el calendario. Al completar un pendiente recurrente pasa a la siguiente fecha y la ocurrencia cumplida queda en su historial.
- Los hitos alcanzados calculan el avance de la meta; con todos cumplidos, la meta pasa a «alcanzada».
- Notas e ideas pueden vincularse a un proyecto o a una meta, y se ven dentro de ellos. Una idea puede convertirse en proyecto o en meta.
- Los hábitos con días específicos solo aparecen en *Mi día* esos días; los días libres no rompen la racha.
- Las pequeñas victorias e intenciones del día aparecen en *Mi día*, el inicio, el centro de control y el reinicio semanal.
- Un gasto actualiza el presupuesto de su categoría, el balance de *Mis finanzas*, el *Balance mensual*, el *Reinicio semanal* y el *Cierre de año*.
- Una cita aparece en el calendario, en *Mi día*, en el inicio y en el centro de control. Si es importante, puede ser el «Próximo evento importante».
- Una actividad de *Movimiento* vinculada a un hábito lo marca como cumplido ese día.
- Las comidas planeadas generan la lista de mercado (sin duplicar artículos pendientes).
- Los gastos de viajes, las compras de la lista de deseos y los aportes y retiros de ahorro son movimientos de *Mis finanzas*: alimentan el balance y los presupuestos una sola vez.
- Una tarea del hogar que toca hoy aparece en *Mis pendientes* y en *Mi día*; al marcarla como hecha se reprograma según su frecuencia.
- Un sueño del tablero vinculado a una meta muestra su avance real. Los libros terminados alimentan las estadísticas de lectura.
- *Mi balance del año* reúne metas alcanzadas, proyectos terminados, libros, viajes, experiencias, hábitos, recuerdos, emociones y finanzas del año, más tus reflexiones.
- El calendario también reúne citas y controles de salud, planes familiares, reservas de viaje, fechas especiales (anuales), cumpleaños de *Mi familia*, viajes, tareas del hogar, entregas de proyectos, fechas límite de metas, cartas de *Mi futuro yo* y vencimientos del archivo.

## Cómo seguir desarrollando

**Añadir un campo a una sección existente.** Agrégalo al arreglo `fields` de su colección en `collections.ts`. El formulario, la validación, la búsqueda y la exportación lo incluyen automáticamente. Para mostrarlo en la lista, añádelo a `meta`.

**Añadir una sección nueva.**
1. Añade la clave a `COLLECTION_KEYS` en `src/data/types.ts` (y un tipo propio en `CollectionTypeMap` si tendrá lógica especial).
2. Define su esquema en `collections.ts`.
3. Añádela a las `sections` de su universo en `universes.ts`.
No hace falta tocar rutas ni menús.

**Crear una página especializada.** Crea el componente (recibe `universe` y `section`, y usa `SectionLayout`) y regístralo en el mapa `CUSTOM` de `src/features/universe/SectionPage.tsx`.

**Añadir un widget al inicio.** Agrégalo a `HOME_WIDGETS` en `src/data/settings.ts` y a los `switch` de `HomePage.tsx`.

**Otro backend.** Implementa la interfaz `DataAdapter` (`loadAll`, `upsert`, `remove`, `replaceAll`) y conéctala en `DataGate` (`src/App.tsx`).

## Pendiente de desarrollo

Marcado como tal dentro de la app:

- Notificaciones del sistema (hoy los avisos se ven dentro de la app: Mi día, fechas especiales, citas de salud).
- Integraciones (Google Calendar, extractos bancarios).
- Listas compartidas con la familia.
- Sincronización en tiempo real (hoy: cada 60 s, al volver a la app o al recuperar conexión).
- Pasar `scripts/qa` a una suite de Playwright con integración continua.
- Mover una sola ocurrencia de una serie (hoy se edita la serie completa).
- Aprendizaje: sesiones de estudio con horas registradas (hoy hay avance en % y estado).

El informe de la auditoría de la fase 2 está en [`docs/AUDITORIA.md`](docs/AUDITORIA.md). El modelo de datos, los estados, las relaciones y la migración de datos antiguos (fase 3) están en [`docs/DATOS.md`](docs/DATOS.md). La arquitectura local-first, el esquema de Supabase, la sincronización y las copias (fase 4) están en [`docs/SINCRONIZACION.md`](docs/SINCRONIZACION.md). Los módulos avanzados (fase 5) y sus relaciones están en la sección «Módulos avanzados» de [`docs/DATOS.md`](docs/DATOS.md).
