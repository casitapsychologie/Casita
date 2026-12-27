# Datos locales, sincronización y copias (Fase 4)

Casita es **local-first**. La app funciona completa sin cuenta y sin internet. La sincronización con Supabase es opcional: se activa cuando la persona lo decide y nunca borra los datos del dispositivo.

## 1. Arquitectura

```
 Interfaz (React)
      │  store.create / update / remove (optimista)
      ▼
 IndexedDBAdapter ──► IndexedDB «casita-life-os-data»     ◄── fuente de verdad de la interfaz
      │                 records · outbox · meta · conflicts
      │ (solo si el dispositivo está vinculado)
      ▼
 Motor de sincronización (src/data/sync/engine.ts)
      │  sube la cola «outbox» · baja cambios por cursor · resuelve conflictos
      ▼
 Supabase: Auth · PostgreSQL (tablas relacionales + RLS) · Storage (bucket privado «photos»)
```

- La interfaz **nunca** espera a la red. Todo cambio se guarda primero en IndexedDB.
- En la misma transacción, si el dispositivo está vinculado a una cuenta, se añade una entrada a la cola `outbox`.
- El motor corre aparte. Si falla la red, la cola queda intacta.
- Si IndexedDB no está disponible (algunos modos privados antiguos), se usa `localStorage` como respaldo (`LocalAdapter`).

## 2. Almacenamiento local (IndexedDB con Dexie)

Base `casita-life-os-data`, versión 1:

| Tabla | Clave | Contenido |
|---|---|---|
| `records` | `[collection+id]` (índices `collection`, `updatedAt`) | Cada registro: `{ collection, id, updatedAt, data }` |
| `outbox` | `++seq` (índice `[collection+id]`) | Cambios pendientes de subir: `{ collection, id, op: 'upsert'\|'delete', at }` |
| `meta` | `key` | `workspace` (id del espacio local), `sync` (vínculo, cursores, última sincronización), `backup` (última copia, copias importadas), `migration` |
| `conflicts` | `++seq` | Versiones locales que perdieron un conflicto, para poder recuperarlas |

Las fotos se guardan en otro almacén de IndexedDB (`casita-life-os` / `photos`, con idb-keyval).

**Cada registro lleva:**
- `id`: UUID estable.
- `createdAt` y `updatedAt`.
- `ownerId`: el espacio local o, una vez vinculado, la cuenta.
- `status`: según la colección.

**Versionado.** Cada cambio de esquema local añade un `db.version(n)` con su `upgrade()`. Nunca se modifica una versión publicada. La normalización de los registros (`src/data/migrations.ts`) se aplica al cargar, así que los datos antiguos se actualizan solos.

**Migración desde la versión anterior** (registros en `localStorage`):
1. Al abrir la app se copian a IndexedDB en una transacción. Si un registro ya existe, se conserva la versión más reciente.
2. Los ids antiguos que no eran UUID se convierten en UUID **estables**, derivados del id original. Así las relaciones se mantienen y repetir la migración no duplica nada.
3. El contenido original queda en `casita-life-os:data:v1:respaldo-migracion`.

La app también pide al navegador almacenamiento persistente (`navigator.storage.persist()`). Configuración muestra si se concedió.

## 3. Esquema en Supabase

Están en `supabase/migrations/`:

- `20261218000001_casita_schema.sql`: tablas, restricciones, índices, disparadores y RLS.
- `20261218000002_storage.sql`: bucket privado `photos` y sus políticas.

| Área | Tablas |
|---|---|
| Organización | `profiles`, `user_preferences`, `tags` |
| Mi día a día | `tasks`, `calendar_events`, `habits`, `habit_logs`, `routines`, `routine_steps`, `routine_step_logs`, `daily_pages`, `wins` |
| Metas y proyectos | `goals`, `goal_milestones`, `projects` (los pendientes de un proyecto son `tasks.project_id`), `learning_items` |
| Espacio creativo | `notes`, `ideas`, `custom_lists`, `custom_list_items` |
| Resto de módulos | `module_records (collection, data jsonb)`. Finanzas, salud, familia, viajes, recuerdos y demás colecciones sin tabla propia. Fase 5 puede darles tabla relacional sin cambiar la app: basta añadir un *mapper* en `src/data/sync/mappers.ts`. |

**Columnas comunes de las tablas principales:**
- `id uuid`.
- `owner_id`: por defecto `auth.uid()`, con borrado en cascada desde `auth.users`.
- `created_at`, `updated_at`: los fija el servidor.
- `client_updated_at`: hora de edición en el dispositivo.
- `deleted_at`: borrado lógico, para que el borrado llegue a los demás dispositivos.
- `status`, `category`, `tags text[]`, `favorite`, `photo_id`.
- `extra jsonb`: campos sin columna propia, para no perder nada.

**Integridad**
- Restricciones `check` en estados, prioridades, horizontes, repeticiones, días de la semana, porcentajes y longitud de títulos.
- Claves foráneas **compuestas** `(x_id, owner_id) → padre(id, owner_id)`. Impiden enlazar un registro con otro de otra cuenta.
- Al borrar un proyecto o una meta, sus pendientes, notas e ideas quedan desvinculados, no borrados.
- Índices `(owner_id, updated_at)` en todas las tablas, para la sincronización incremental.

**Seguridad**
- RLS activado en **todas** las tablas, con políticas `owner_id = auth.uid()` para ver, crear, editar y borrar.
- El rol `anon` no tiene permisos.
- Storage: cada cuenta solo accede a su carpeta `photos/<id de usuario>/`.
- El frontend solo usa la clave pública (*anon/publishable*). La `service_role` no se usa en ningún lugar de la app.

## 4. Configurar tu proyecto Supabase

> Hay que hacerlo una vez, desde tu cuenta de Supabase. La app **no** incluye credenciales. Mientras no lo configures, Casita sigue funcionando en modo local.

1. Crea un proyecto en <https://supabase.com> (plan gratuito). Elige una región cercana, por ejemplo São Paulo, y guarda la contraseña de la base de datos.
2. Aplica las migraciones, de una de estas dos formas:
   - **SQL Editor:** pega y ejecuta, en orden, `20261218000001_casita_schema.sql` y luego `20261218000002_storage.sql`.
   - **CLI:** ejecuta `npx supabase link --project-ref <ref>` y después `npx supabase db push`.
3. En *Authentication → Sign In / Providers → Email*: deja activado **Confirm email** y pon la longitud mínima de contraseña en 8.
4. En *Authentication → URL Configuration*:
   - **Site URL:** la dirección donde publicas Casita, por ejemplo `https://tu-dominio.com/life-os/`.
   - **Redirect URLs:** esa misma dirección y, para desarrollo, `http://localhost:5173/`.
5. Opcional pero recomendado: en *Authentication → Emails → SMTP* configura tu propio servidor de correo. El de Supabase tiene límites muy bajos (pocos correos por hora).
6. En *Project Settings → API* copia **Project URL** y la clave **anon/publishable**. Nunca copies la `service_role` ni la `secret`.
7. Copia `.env.example` como `.env.local` y complétalo:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ… (la clave anon)
   ```
   En el hosting, define las mismas dos variables al compilar.
8. Vuelve a compilar y publicar. En Configuración aparecerá «Activar sincronización».

## 5. Autenticación

Usa Supabase Auth con correo y contraseña y flujo PKCE (el código vuelve en `?code=`, compatible con las rutas `#`).

| Acción | Dónde |
|---|---|
| Crear cuenta | Configuración → Activar sincronización → Crear cuenta. Se envía un correo de verificación. |
| Verificar correo | El enlace del correo vuelve a Casita con la sesión iniciada. Hasta verificarlo, el inicio de sesión se rechaza con un mensaje claro. |
| Iniciar sesión | «Ya tengo cuenta», o el formulario corto si el dispositivo ya estaba vinculado. |
| Recuperar contraseña | «Olvidé mi contraseña». El enlace abre el diálogo «Elige una contraseña nueva». |
| Cambiar contraseña | Configuración → «Cambiar contraseña» (envía el mismo enlace). |
| Cerrar sesión | Conserva los datos en el dispositivo. Los cambios se acumulan y se suben al volver a entrar. |
| Desvincular | Deja el dispositivo en modo local con sus datos, o «Desvincular y borrar» (para equipos compartidos). |

Si la sesión abierta no es la cuenta vinculada al dispositivo, no se sincroniza nada y se avisa.

## 6. Sincronización

Es **bidireccional e incremental**.

**Cuándo se ejecuta un ciclo:**
- unos 1,5 s después de cada cambio local;
- al recuperar la conexión;
- al volver a la pestaña;
- cada 60 s;
- con «Sincronizar ahora».

Solo una pestaña sincroniza a la vez (`navigator.locks`).

1. **Subida.** Se lee la cola y se queda el último cambio de cada registro. Se sube en orden: metas, luego proyectos, luego el resto (por las claves foráneas).
   - Los hijos (hitos, elementos de lista, registros de hábitos y rutinas) se reemplazan por padre. Los que ya no existen se marcan como borrados.
   - Los borrados se suben como `deleted_at`.
   - Si un lote falla por un dato inválido, se reintenta registro por registro. El que falla queda en la cola y se informa, sin bloquear a los demás.
2. **Bajada.** Por cada tabla se piden las filas con `updated_at` mayor que el cursor guardado, menos 2 minutos de margen, incluidas las borradas. Se reconstruyen los registros con sus hijos.
3. **Conflictos: gana la edición más reciente.**
   - El servidor ignora una versión con `client_updated_at` más antiguo que la que ya tiene (disparador `app.sync_write`).
   - Si la versión local pierde, se guarda en `conflicts` y se adopta la remota. Configuración lo informa y permite descargar esas versiones.
   - Si un cambio local pendiente es más reciente que el remoto, se conserva y se sube.
4. **Fotos.** Se suben a `photos/<uid>/<id>.jpg`. En otro dispositivo se descargan la primera vez que se ven y quedan guardadas localmente.
5. **Preferencias.** Nombre, widgets del inicio y portada viajan con la cuenta (gana la más reciente). Meteorología y la barra lateral son por dispositivo.
6. **Páginas del día.** Si dos dispositivos crearon la página del mismo día, se fusionan en una.

**Sin conexión:** todo sigue funcionando. Los cambios quedan en la cola, el indicador lo muestra con calma («Sin conexión · N cambios se subirán luego») y se suben solos al volver.

**Límites conocidos**
- La resolución de conflictos es por registro completo, no por campo.
- La hora usada es la del dispositivo: un reloj muy desajustado puede hacer ganar una edición antigua.
- No hay tiempo real (websockets). Los cambios de otro dispositivo llegan en el siguiente ciclo, en 60 s o menos, o al volver a la app.

## 7. Migración de los datos locales a la cuenta

1. **Explicación y autorización:** qué se envía, a dónde, y que no es cifrado de extremo a extremo.
2. **Crear cuenta o iniciar sesión,** con verificación de correo.
3. **Revisión:** cuántos registros hay por sección.
4. **Confirmación:** «Subir N registros y activar».
5. **Importación:** se vincula el dispositivo, se encolan todos los registros y se ejecuta un ciclo completo (subida y bajada). Si la cuenta ya tenía datos de otro dispositivo, se combinan; los ids son estables, así que no hay duplicados.
6. **Verificación:** se comprueba que **cada** id local exista en la nube y se muestra el resultado por sección. Si falta alguno, se dice cuántos y se puede volver a comprobar. Los datos siguen en el dispositivo y se reintentará solo.
7. **Los datos locales no se borran.**

## 8. Copias de seguridad

Están en Configuración → Mis datos y sincronización → Copias de seguridad:

- **Exportar (JSON):** formato `version: 2`, con `backupId`, fecha, conteos por sección y todos los datos. Las fotos usadas por algún registro (y la portada) van al final, en `photos` (`id` → imagen en base64), una por línea para poder leerlas de a una. En iPhone y iPad se guarda con la ventana de compartir. Las copias sin `photos` se siguen importando. Código: `src/data/backup.ts`.
- **Importar:** valida el archivo (formato, versión, secciones, registros dañados) y ofrece dos opciones:
  - **Combinar:** añade lo nuevo y actualiza lo que en la copia es más reciente. Nunca duplica.
  - **Reemplazar todo:** con confirmación.
  - Si la copia ya se importó antes, se avisa.
- **CSV:** se puede exportar cualquier sección (con BOM para Excel). Cada sección también tiene su propio botón.
- **Avisos:**
  - En modo local, un aviso permanente explica que los datos pueden perderse si se borra el navegador o se pierde el dispositivo.
  - En el inicio aparece un recordatorio discreto si hay 5 registros o más y no se ha exportado una copia en 14 días. Se puede posponer una semana.

## 9. Privacidad

- **Modo local:** nada sale del dispositivo. Sin analítica ni publicidad. La única petición externa es Open-Meteo, solo si se activa la meteorología.
- **Modo sincronizado:** HTTPS, RLS en todas las tablas y Storage privado por usuario. **No es cifrado de extremo a extremo**: quien administra el proyecto de Supabase podría técnicamente leer los datos.

## 10. Pruebas

| Comando | Qué prueba | Requiere |
|---|---|---|
| `npm run qa` | Rutas, CRUD, flujos, regresiones, foco, fase 3 y **fase 4 local** (IndexedDB, migración, copias, recordatorio, sin conexión con service worker, PWA, iPad emulado) | `npm run build` y `npx vite preview --port 4173` |
| `npm run qa:sync` | Cuenta con verificación de correo, importación con relaciones y sin duplicados, dos dispositivos, edición y borrado en ambos sentidos, sin conexión, conflicto, cerrar y volver a abrir sesión, recuperación de contraseña, dispositivo nuevo, desvincular. Además, la seguridad: RLS, aislamiento, propietario falsificado, enlaces entre cuentas, Storage, anon, claves en el build. | Docker, `npx supabase start`, build con las claves locales servido en el puerto 4174 (ver abajo) |

Preparación de `qa:sync`:

```bash
npx supabase start -x realtime,imgproxy,studio,edge-runtime,logflare,vector,supavisor,postgres-meta
npx supabase db reset
export ANON_KEY=$(npx supabase status -o env | grep '^ANON_KEY' | cut -d'"' -f2)
VITE_SUPABASE_URL=http://127.0.0.1:54321 VITE_SUPABASE_ANON_KEY=$ANON_KEY npx vite build --outDir dist-sync
npx vite preview --outDir dist-sync --port 4174 --host 127.0.0.1 --bypass-lock &
npm run qa:sync
```

`supabase/config.jsonc` deja la verificación de correo activada y la URL de retorno en `http://127.0.0.1:4174`. Los correos de prueba se leen en Mailpit (`http://127.0.0.1:54324`).
