/*
 * QA Fase 4 · F. Seguridad del esquema en un Supabase LOCAL:
 * RLS en todas las tablas, aislamiento entre dos cuentas, propietario
 * falsificado, enlaces entre cuentas, Storage privado, rol anónimo y
 * regla «gana la edición más reciente».
 */
const { execFileSync, spawnSync } = require('node:child_process')
const { randomUUID } = require('node:crypto')
const fs = require('node:fs')
const path = require('node:path')

const DB_URL = process.env.DB_URL || 'postgresql://postgres:postgres@127.0.0.1:54322/postgres'
let failures = 0
const check = (cond, msg) => { if (!cond) { failures++; process.exitCode = 1 } console.log((cond ? 'OK  ' : 'FAIL') + ' ' + msg) }

const psql = (q) => {
  const r = spawnSync('psql', [DB_URL, '-tA', '-v', 'ON_ERROR_STOP=1', '-c', q], { encoding: 'utf8' })
  return { ok: r.status === 0, out: r.stdout.trim(), err: r.stderr.trim() }
}
const sql = (q) => {
  const r = psql(q)
  if (!r.ok) throw new Error(r.err)
  return r.out
}
/** Ejecuta como usuario autenticado (o anónimo) dentro de una transacción. */
const as = (user, q) => {
  const claims = user ? JSON.stringify({ sub: user, role: 'authenticated' }) : JSON.stringify({ role: 'anon' })
  const role = user ? 'authenticated' : 'anon'
  const r = psql(`begin; set local role ${role}; set local request.jwt.claims = '${claims}'; ${q}; commit;`)
  // psql imprime BEGIN/SET/COMMIT con -tA? No: con -c y varias órdenes solo devuelve la última salida
  return r
}
const rows = (r) => r.out.split('\n').filter((l) => l && !/^(BEGIN|SET|COMMIT|INSERT|UPDATE \d|DELETE \d)/.test(l))

const u1 = randomUUID()
const u2 = randomUUID()
const mkUser = (id, email) => sql(`insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at, raw_app_meta_data, raw_user_meta_data)
  values ('00000000-0000-0000-0000-000000000000', '${id}', 'authenticated', 'authenticated', '${email}', crypt('x', gen_salt('bf')), now(), now(), now(), '{}', '{}')`)

try {
  /* Todas las tablas públicas con RLS */
  const noRls = sql(`select string_agg(tablename, ',') from pg_tables where schemaname = 'public' and not rowsecurity`)
  check(noRls === '', 'todas las tablas públicas tienen RLS activado' + (noRls ? ` (faltan: ${noRls})` : ''))
  const tables = sql(`select count(*) from pg_tables where schemaname = 'public'`)
  const withPolicies = sql(`select count(distinct tablename) from pg_policies where schemaname = 'public'`)
  check(tables === withPolicies, `todas las tablas tienen políticas (${withPolicies}/${tables})`)

  mkUser(u1, `rls1.${Date.now()}@example.com`)
  mkUser(u2, `rls2.${Date.now()}@example.com`)
  check(sql(`select count(*) from public.profiles where id in ('${u1}','${u2}')`) === '2', 'al crear la cuenta se crean perfil y preferencias')

  const g = randomUUID(), p = randomUUID(), t = randomUUID(), m = randomUUID(), l = randomUUID()
  const ins = as(u1, `insert into public.goals (id, title) values ('${g}', 'Meta privada');
    insert into public.projects (id, title, goal_id) values ('${p}', 'Proyecto privado', '${g}');
    insert into public.tasks (id, title, project_id, client_updated_at) values ('${t}', 'Pendiente privado', '${p}', '2026-01-02T00:00:00Z');
    insert into public.goal_milestones (id, goal_id, position, text) values ('${m}', '${g}', 0, 'Hito');
    insert into public.custom_lists (id, title) values ('${l}', 'Lista privada')`)
  check(ins.ok, 'la cuenta 1 crea sus registros (propietario = su sesión por defecto)' + (ins.ok ? '' : ': ' + ins.err))
  check(sql(`select owner_id from public.tasks where id = '${t}'`) === u1, 'owner_id se asigna desde la sesión')

  /* Aislamiento */
  const see = as(u2, `select count(*) from public.tasks where id = '${t}'`)
  check(rows(see)[0] === '0', 'la cuenta 2 no ve los pendientes de la cuenta 1')
  check(rows(as(u2, `select count(*) from public.goal_milestones where id = '${m}'`))[0] === '0', 'la cuenta 2 no ve los hitos de la cuenta 1')
  check(rows(as(u2, `select count(*) from public.profiles where id = '${u1}'`))[0] === '0', 'la cuenta 2 no ve el perfil de la cuenta 1')
  const upd = as(u2, `update public.tasks set title = 'hackeado' where id = '${t}'`)
  check(sql(`select title from public.tasks where id = '${t}'`) === 'Pendiente privado', 'la cuenta 2 no puede editar registros ajenos' + (upd.ok ? '' : ''))
  as(u2, `delete from public.tasks where id = '${t}'`)
  check(sql(`select count(*) from public.tasks where id = '${t}'`) === '1', 'la cuenta 2 no puede borrar registros ajenos')
  const spoof = as(u2, `insert into public.tasks (id, title, owner_id) values ('${randomUUID()}', 'Falsificado', '${u1}')`)
  check(!spoof.ok && /row-level security/.test(spoof.err), 'no se puede crear un registro a nombre de otra cuenta')
  const steal = as(u2, `update public.tasks set owner_id = '${u2}' where id = '${t}'`)
  check(sql(`select owner_id from public.tasks where id = '${t}'`) === u1, 'no se puede cambiar el propietario de un registro ajeno' + (steal.ok ? '' : ''))
  const own2 = randomUUID()
  as(u2, `insert into public.tasks (id, title) values ('${own2}', 'Mío')`)
  as(u2, `update public.tasks set owner_id = '${u1}' where id = '${own2}'`)
  check(sql(`select owner_id from public.tasks where id = '${own2}'`) === u2, 'no se puede regalar un registro propio a otra cuenta')
  const link = as(u2, `insert into public.tasks (id, title, project_id) values ('${randomUUID()}', 'Enlace ajeno', '${p}')`)
  check(!link.ok, 'no se puede enlazar un pendiente a un proyecto de otra cuenta (clave foránea compuesta)')
  const child = as(u2, `insert into public.goal_milestones (id, goal_id, position, text) values ('${randomUUID()}', '${g}', 1, 'intruso')`)
  check(!child.ok, 'no se pueden añadir hitos a la meta de otra cuenta')
  const dup = as(u2, `insert into public.tasks (id, title) values ('${t}', 'mismo id')`)
  check(!dup.ok && sql(`select title from public.tasks where id = '${t}'`) === 'Pendiente privado', 'reutilizar el id de un registro ajeno no lo sobrescribe')

  /* Rol anónimo */
  const anon = as(null, `select count(*) from public.tasks`)
  check(!anon.ok && /permission denied/.test(anon.err), 'sin sesión (anon) no hay acceso a las tablas')
  const anonIns = as(null, `insert into public.notes (id, title) values ('${randomUUID()}', 'anon')`)
  check(!anonIns.ok, 'sin sesión (anon) no se puede escribir')

  /* Gana la edición más reciente (hora del cliente) */
  as(u1, `update public.tasks set title = 'Versión vieja', client_updated_at = '2026-01-01T00:00:00Z' where id = '${t}'`)
  check(sql(`select title from public.tasks where id = '${t}'`) === 'Pendiente privado', 'una versión más antigua no sobrescribe a una más nueva')
  as(u1, `update public.tasks set title = 'Versión nueva', client_updated_at = '2026-01-03T00:00:00Z' where id = '${t}'`)
  check(sql(`select title from public.tasks where id = '${t}'`) === 'Versión nueva', 'una versión más nueva sí se guarda')
  const before = sql(`select updated_at from public.tasks where id = '${t}'`)
  check(Boolean(before), 'updated_at lo fija el servidor')

  /* Restricciones de integridad */
  const bad = as(u1, `insert into public.tasks (id, title, priority) values ('${randomUUID()}', 'x', 'urgentísima')`)
  check(!bad.ok && /check/.test(bad.err), 'las restricciones rechazan valores no válidos')
  const empty = as(u1, `insert into public.goals (id, title) values ('${randomUUID()}', '')`)
  check(!empty.ok, 'no se aceptan títulos vacíos')
  as(u1, `delete from public.projects where id = '${p}'`)
  check(sql(`select project_id is null from public.tasks where id = '${t}'`) === 't', 'al borrar un proyecto, el pendiente queda desvinculado (no se borra)')

  /* Storage privado */
  const obj = `${u1}/${randomUUID()}.jpg`
  const put = as(u1, `insert into storage.objects (bucket_id, name, owner_id) values ('photos', '${obj}', '${u1}')`)
  check(put.ok, 'la cuenta 1 puede guardar fotos en su carpeta' + (put.ok ? '' : ': ' + put.err))
  check(rows(as(u2, `select count(*) from storage.objects where name = '${obj}'`))[0] === '0', 'la cuenta 2 no ve las fotos de la cuenta 1')
  const put2 = as(u2, `insert into storage.objects (bucket_id, name, owner_id) values ('photos', '${u1}/intruso.jpg', '${u2}')`)
  check(!put2.ok, 'la cuenta 2 no puede guardar fotos en la carpeta de la cuenta 1')
  as(u2, `delete from storage.objects where name = '${obj}'`)
  check(sql(`select count(*) from storage.objects where name = '${obj}'`) === '1', 'la cuenta 2 no puede borrar fotos ajenas')
  check(sql(`select public from storage.buckets where id = 'photos'`) === 'f', 'el bucket de fotos es privado')
  check(rows(as(null, `select count(*) from storage.objects where bucket_id = 'photos'`))[0] === '0' || !as(null, `select 1 from storage.objects`).ok, 'sin sesión no se listan fotos')

  /* Borrar la cuenta borra sus datos */
  sql(`delete from auth.users where id in ('${u1}', '${u2}')`)
  check(sql(`select count(*) from public.tasks where owner_id in ('${u1}','${u2}')`) === '0', 'al eliminar la cuenta se eliminan sus datos')


  /* Ninguna clave privada en el frontend */
  const dist = path.join(__dirname, '../../', process.env.DIST || 'dist-sync')
  const files = fs.readdirSync(path.join(dist, 'assets')).filter((f) => f.endsWith('.js')).map((f) => fs.readFileSync(path.join(dist, 'assets', f), 'utf8'))
  const secret = execFileSync('npx', ['supabase', 'status', '-o', 'env'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  const val = (k) => (secret.match(new RegExp(`^${k}="([^"]+)"`, 'm')) || [])[1]
  const leaked = ['SERVICE_ROLE_KEY', 'SECRET_KEY', 'JWT_SECRET'].filter((k) => val(k) && files.some((f) => f.includes(val(k))))
  check(leaked.length === 0, 'el build no contiene service_role, secret key ni JWT secret' + (leaked.length ? `: ${leaked}` : ''))
  check(!files.some((f) => f.includes('c2VydmljZV9yb2xl')), 'el build no contiene ningún JWT con rol service_role')
  check(files.some((f) => f.includes(val('ANON_KEY'))), 'el build solo lleva la clave pública (anon)')
} catch (e) {
  console.error(e.message)
  process.exitCode = 1
}
console.log(failures ? `\n${failures} fallos` : '\ntodo OK')
