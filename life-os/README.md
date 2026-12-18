# CASITA LIFE OS

> Mi vida, a mi manera.

Una aplicación web personal para organizar todas las dimensiones de la vida: tareas, metas, proyectos, finanzas, bienestar, familia, recuerdos, lecturas, viajes y sueños. Combina la lógica de un bullet journal con la estética de una revista editorial.

Este es el **Master Prototype**: identidad visual, navegación completa, los seis universos con todas sus secciones, el motor de registros y la persistencia real.

---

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
| `npm run qa` | Pruebas en navegador: rutas, CRUD de cada sección, flujos cruzados, regresiones, foco y funcionalidad central de la fase 3 (necesita `npm run preview` en el puerto 4173 y Playwright) |
| `npm run icons` | Regenera los íconos PWA desde `public/favicon.svg` (requiere Playwright) |

Para publicar en una subcarpeta (por ejemplo `https://tu-dominio.com/life-os/`):

```bash
BASE_PATH=/life-os/ npm run build
```

La app usa rutas con `#` (HashRouter), así que funciona en cualquier hosting estático sin configurar redirecciones.

## Dónde se guarda la información

Todo el acceso a datos pasa por `src/data/store.ts` y un `DataAdapter`; los componentes nunca leen `localStorage` ni Supabase directamente. Cambiar de modo no obliga a reescribir componentes.

**Modo local (por defecto).** Sin configuración, todo se guarda en el navegador: los registros en `localStorage` y las fotos en IndexedDB. Persiste entre sesiones en ese navegador y dispositivo. La app lo indica en el menú y en Configuración. Desde Configuración se puede exportar una copia (JSON) y restaurarla; cada sección exporta sus registros a CSV.

**Modo nube (Supabase).** Para sincronizar entre dispositivos:

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. En *SQL Editor*, ejecuta `supabase/migrations/0001_init.sql` (crea la tabla `entries` con seguridad por fila y el bucket privado `photos`).
3. En *Authentication → URL Configuration*, añade la URL de tu app a las URL de redirección.
4. Copia `.env.example` como `.env.local` y completa `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (la clave **anon**, que es pública; nunca uses la `service_role`).
5. Reinicia `npm run dev`. La app pedirá iniciar sesión con un enlace mágico por correo. Desde Configuración puedes subir a tu cuenta los datos que tenías en el dispositivo.

> El adaptador de Supabase está implementado pero **todavía no se ha probado contra un proyecto real**. Hazlo con datos de prueba antes de usarlo con tu información.

**Meteorología.** Es opcional: se activa en Configuración, pide permiso de ubicación y consulta Open-Meteo (servicio abierto, sin clave). La ubicación se guarda solo en el dispositivo.

## Arquitectura

La explicación completa (carpetas, componentes, modelo de datos, decisiones de diseño y plan) está en [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md).

En resumen:

- `src/config/universes.ts`: los 6 universos, sus casitas, colores y secciones. **Toda la navegación sale de aquí.**
- `src/config/collections.ts`: el esquema de cada colección (campos, validación, vista, estados vacíos). **Los formularios y listas se construyen desde aquí.**
- `src/data/store.ts`: el almacén reactivo con actualizaciones optimistas; revierte y avisa si falla el guardado.
- `src/data/adapters/`: la persistencia (`local` y `supabase`) detrás de una misma interfaz `DataAdapter`.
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
- El calendario también reúne fechas especiales (anuales), cumpleaños de *Mi familia*, viajes, tareas del hogar, entregas de proyectos, fechas límite de metas, cartas de *Mi futuro yo* y vencimientos del archivo.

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

- Recordatorios y notificaciones.
- Integraciones (Google Calendar, extractos bancarios).
- Listas compartidas con la familia.
- Sincronizar preferencias (nombre, widgets, portada) en la nube: hoy se guardan por dispositivo.
- Pasar `scripts/qa` a una suite de Playwright con integración continua.
- Mover una sola ocurrencia de una serie (hoy se edita la serie completa).
- Aprendizaje: sesiones de estudio con horas registradas (hoy hay avance en % y estado).

El informe de la auditoría de la fase 2 está en [`docs/AUDITORIA.md`](docs/AUDITORIA.md). El modelo de datos, los estados, las relaciones y la migración de datos antiguos (fase 3) están en [`docs/DATOS.md`](docs/DATOS.md).
