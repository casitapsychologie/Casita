/*
 * QA Fase 4: sincronización opcional contra un Supabase LOCAL (supabase start).
 * Necesita la app compilada con las variables públicas del Supabase local y
 * servida en SYNC_URL (por defecto http://127.0.0.1:4174/). Ver docs/SINCRONIZACION.md.
 *
 *   B. modo sincronizado: cuenta, verificación de correo, sesión, cierre de sesión, recuperación de contraseña
 *   C. migración: revisión, importación, relaciones, sin duplicados, verificación, datos locales intactos
 *   D. sin conexión: cambios pendientes que se suben al volver, conflicto de edición
 */
const { chromium } = require('playwright')
const { execFileSync } = require('node:child_process')
const path = require('node:path')
const { readData, readStore, seedLegacy } = require('./lib.cjs')
const PIXEL = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='

const APP = process.env.SYNC_URL || 'http://127.0.0.1:4174/'
const MAIL = process.env.MAILPIT_URL || 'http://127.0.0.1:54324'
const DB_URL = process.env.DB_URL || 'postgresql://postgres:postgres@127.0.0.1:54322/postgres'
const base = APP + '#'
const stamp = Date.now()
const EMAIL = `casita.qa.${stamp}@example.com`
const PASS = 'Casita-prueba-1'
const PASS2 = 'Casita-prueba-2'

let failures = 0
const check = (cond, msg) => { if (!cond) { failures++; process.exitCode = 1 } console.log((cond ? 'OK  ' : 'FAIL') + ' ' + msg) }
const sql = (q) => execFileSync('psql', [DB_URL, '-tAc', q], { encoding: 'utf8' }).trim()
const uid = () => sql(`select id from auth.users where email = '${EMAIL}'`)
const count = (table, extra = '') => Number(sql(`select count(*) from public.${table} where owner_id = '${uid()}' ${extra}`))
const seen = (loc, ms = 8000) => loc.first().waitFor({ timeout: ms }).then(() => true, () => false)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function waitFor(fn, ms = 15000, step = 300) {
  const end = Date.now() + ms
  while (Date.now() < end) { try { if (await fn()) return true } catch {} await sleep(step) }
  return false
}

async function lastMail(to, subject) {
  let found
  await waitFor(async () => {
    const r = await fetch(`${MAIL}/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`).then((x) => x.json())
    found = (r.messages || []).find((m) => !subject || subject.test(m.Subject))
    return found
  })
  if (!found) return undefined
  const msg = await fetch(`${MAIL}/api/v1/message/${found.ID}`).then((x) => x.json())
  await fetch(`${MAIL}/api/v1/messages`, { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ IDs: [found.ID] }) })
  const link = (msg.Text.match(/https?:\/\/\S+/g) || []).find((u) => u.includes('/auth/v1/verify'))
  return link && link.replace(/&amp;/g, '&')
}

const uuid = (n) => `00000000-0000-4000-8000-${String(stamp).slice(-6)}${String(n).padStart(6, '0')}`

;(async () => {
  const browser = await chromium.launch()
  const errors = []
  try {
    const ctxA = await browser.newContext({ viewport: { width: 1180, height: 820 } })
    const A = await ctxA.newPage()
    A.setDefaultTimeout(10000)
    A.on('pageerror', (e) => errors.push('A: ' + e.message))
    const go = async (p, r) => { await p.goto(base + r); await p.locator('main h1').first().waitFor({ timeout: 10000 }).catch(() => {}); await p.waitForTimeout(300) }
    const toSettings = async (p) => { await go(p, '/ajustes'); await p.locator('#mis-datos').scrollIntoViewIfNeeded() }
    const syncNow = async (p) => {
      await toSettings(p)
      const btn = p.getByRole('button', { name: 'Sincronizar ahora' })
      await btn.waitFor()
      await waitFor(() => btn.isEnabled(), 10000)
      await btn.click()
      await waitFor(async () => (await btn.isEnabled()) && (await readStore(p, 'outbox')).length === 0, 20000)
      await p.waitForTimeout(500)
    }

    /* ── Modo local con Supabase configurado: sin registro obligatorio ── */
    await go(A, '/')
    check(await A.getByTestId('storage-indicator').first().textContent().then((t) => t.includes('Modo local')), 'con Supabase configurado, la app abre en modo local sin pedir cuenta')

    // Datos locales con relaciones (meta → proyecto → pendiente, hitos, hábito con registro, lista con elementos)
    const now = new Date().toISOString()
    const m = { createdAt: now, updatedAt: now }
    const today = new Date().toISOString().slice(0, 10)
    await seedLegacy(A, {
      goals: [{ id: uuid(1), title: 'Meta QA', horizon: 'anual', status: 'en curso', milestones: [{ id: uuid(2), text: 'Hito 1', done: true }, { id: uuid(3), text: 'Hito 2', done: false }], ...m }],
      projects: [{ id: uuid(4), title: 'Proyecto QA', goalId: uuid(1), status: 'En curso', ...m }],
      tasks: [
        { id: uuid(5), title: 'Pendiente del proyecto', projectId: uuid(4), goalId: uuid(1), priority: 'alta', status: 'pendiente', date: today, ...m },
        { id: uuid(6), title: 'Pendiente suelto', priority: 'media', status: 'pendiente', ...m },
      ],
      habits: [{ id: uuid(7), title: 'Leer QA', frequency: 'diario', log: [today], ...m }],
      lists: [{ id: uuid(8), title: 'Lista QA', items: [{ id: uuid(9), text: 'Pan', done: true }, { id: uuid(10), text: 'Leche', done: false }], ...m }],
      notes: [{ id: uuid(11), title: 'Nota QA', content: 'Hola', status: 'activa', ...m }],
      gratitude: [{ id: uuid(12), date: today, items: ['Café'], ...m }],
      // Planes de varios días con color y sticker, y stickers del día: viajan en `extra`
      events: [{ id: uuid(13), title: 'Vacaciones QA', date: today, endDate: '2099-01-08', color: 'amarillo', sticker: 'playa', repeat: 'ninguna', ...m }],
      dailyPages: [{ id: uuid(14), date: today, priorities: [], stickers: ['velitas', `mio:${uuid(15)}`], placed: [{ k: 'p1', s: `mio:${uuid(15)}`, a: 'prioridades', x: 0.5, y: 40, w: 150, r: 12 }], ...m }],
      customStickers: [{ id: uuid(15), title: 'Mi gato', image: PIXEL, ...m }],
      // Mi ciclo: nunca debe subirse
      periods: [{ id: uuid(30), start: today, ...m }],
      cycleDays: [{ id: uuid(31), date: today, energy: 3, flow: 'Ligero', ...m }],
    })
    // Y uno creado desde la interfaz, con foto
    await go(A, '/mundo-interior/recuerdos')
    await A.getByRole('button', { name: /Nuevo recuerdo/ }).first().click()
    await A.getByRole('dialog').locator('input[type=text]').first().fill('Recuerdo con foto')
    await A.getByRole('dialog').locator('input[type=file]').setInputFiles(path.join(__dirname, '../../public/pwa-192.png'))
    await A.getByRole('dialog').locator('img').first().waitFor({ timeout: 10000 })
    await A.getByRole('dialog').getByRole('button', { name: 'Guardar' }).click(); await A.waitForTimeout(400)
    // Y una foto puesta en el Calendario, en el día de hoy
    await go(A, '/dia-a-dia/calendario')
    await A.locator('[data-day-photos] input[type=file]').setInputFiles(path.join(__dirname, '../../public/pwa-192.png'))
    await waitFor(async () => (await readData(A)).dailyPages?.[0]?.photos?.length === 1, 8000)
    const localBefore = await readData(A)
    const localCount = Object.values(localBefore).reduce((s, a) => s + a.length, 0)
    check(localCount === 14, `datos locales preparados (${localCount} registros: ${Object.entries(localBefore).map(([k, v]) => k + '=' + v.length).join(' ')})`)
    check((await readStore(A, 'outbox')).length === 0, 'en modo local no se acumula nada para enviar')

    /* ── B1. Crear cuenta con verificación de correo ── */
    await toSettings(A)
    await A.getByRole('button', { name: 'Activar sincronización' }).click()
    check(await seen(A.getByRole('dialog').getByText(/no hay cifrado de extremo a extremo/)), 'la activación explica y pide autorización (sin prometer E2E)')
    await A.getByRole('button', { name: 'Sí, quiero activarla' }).click()
    await A.getByLabel('Correo').fill(EMAIL)
    await A.getByLabel('Contraseña').fill('corta')
    await A.getByRole('dialog').getByRole('button', { name: 'Crear cuenta' }).click()
    check(await seen(A.getByText('La contraseña debe tener al menos 8 caracteres.')), 'valida la longitud de la contraseña')
    await A.getByLabel('Contraseña').fill(PASS)
    await A.getByRole('dialog').getByRole('button', { name: 'Crear cuenta' }).click()
    check(await seen(A.getByText(/Te enviamos un correo a/)), 'tras crear la cuenta pide confirmar el correo')
    check(sql(`select email_confirmed_at is null from auth.users where email = '${EMAIL}'`) === 't', 'la cuenta queda sin confirmar hasta abrir el enlace')
    // Intentar iniciar sesión sin confirmar
    await A.getByRole('button', { name: 'Ya confirmé: iniciar sesión' }).click()
    await A.getByLabel('Correo').fill(EMAIL); await A.getByLabel('Contraseña').fill(PASS)
    await A.getByRole('dialog').getByRole('button', { name: 'Iniciar sesión' }).click()
    check(await seen(A.getByText(/Aún no has confirmado tu correo/)), 'sin confirmar, el inicio de sesión se rechaza con un mensaje claro')
    const confirm = await lastMail(EMAIL, /confirm/i)
    check(Boolean(confirm), 'llega el correo de verificación')
    A.on('console', (msg) => msg.type() === 'error' && console.log('   [A console]', msg.text().slice(0, 200)))
    await A.goto(confirm)
    const gotSession = await waitFor(() => A.evaluate(() => Object.keys(localStorage).some((k) => k.includes('auth-token') && !k.includes('verifier'))), 15000)
    check(gotSession, 'al abrir el enlace se inicia la sesión')
    check(sql(`select email_confirmed_at is not null from auth.users where email = '${EMAIL}'`) === 't', 'el enlace confirma el correo')
    check(!A.url().includes('code='), 'el código de verificación se retira de la dirección (' + A.url() + ')')

    /* ── C. Migración: revisión, importación y verificación ── */
    await toSettings(A)
    check(await seen(A.getByText(/Sesión iniciada como/).first()), 'al volver del correo la sesión está iniciada')
    check((await A.getByTestId('storage-indicator').first().textContent()).includes('Modo local'), 'con sesión pero sin vincular, todo sigue en modo local (nada se envía sin confirmar)')
    check(count('tasks') === 0, 'antes de confirmar la importación no hay nada en la nube')
    await A.getByRole('button', { name: 'Vincular este dispositivo' }).click()
    await A.getByRole('button', { name: /Subir 12 registros y activar/ }).waitFor()
    const reviewText = await A.getByRole('dialog').textContent()
    check(/Mi ciclo no se sube/.test(reviewText) && !/Registro del ciclo|Menstruación/i.test(reviewText.replace(/Mi ciclo no se sube.*?dispositivo\./, '')), 'la revisión aclara que Mi ciclo no se sube y no lo cuenta')
    check(/Pendientes\s*2/.test(reviewText) && /Recuerdos\s*1/.test(reviewText), 'la revisión muestra los registros por sección' + (/Pendientes\s*2/.test(reviewText) ? '' : ': ' + reviewText))
    await A.getByRole('button', { name: /Subir 12 registros y activar/ }).click()
    await A.getByText('Sincronización activada. Todo quedó en tu cuenta.').waitFor({ timeout: 30000 })
    check(true, 'importación completada y verificada registro por registro')
    await A.getByRole('button', { name: 'Listo' }).click()
    const U = uid()
    check(count('tasks') === 2 && count('goals') === 1 && count('projects') === 1 && count('notes') === 1, 'tablas principales con los conteos esperados')
    check(count('goal_milestones') === 2 && count('custom_list_items') === 2 && count('habit_logs') === 1, 'hijos (hitos, elementos de lista, registros de hábito) importados')
    check(count('module_records', "and collection = 'gratitude'") === 1 && count('module_records', "and collection = 'memories'") === 1, 'módulos sin tabla propia en module_records')
    check(Number(sql("select count(*) from public.module_records where collection in ('periods', 'cycleDays')")) === 0, 'Mi ciclo no llegó al servidor al vincular')
    check(sql(`select project_id = '${uuid(4)}' and goal_id = '${uuid(1)}' from public.tasks where id = '${uuid(5)}'`) === 't', 'relación pendiente → proyecto → meta conservada')
    check(sql(`select goal_id from public.projects where id = '${uuid(4)}'`) === uuid(1), 'relación proyecto → meta conservada')
    check(sql(`select string_agg(done::text, ',' order by position) from public.goal_milestones where goal_id = '${uuid(1)}'`) === 'true,false', 'estado de los hitos conservado')
    const photoId = (await readData(A)).memories[0].photoId
    await waitFor(() => sql(`select count(*) from storage.objects where name = '${U}/${photoId}.jpg'`) === '1', 15000)
    check(sql(`select count(*) from storage.objects where name = '${U}/${photoId}.jpg'`) === '1', 'la foto se subió a la carpeta privada de la cuenta')
    const dayPhoto = (await readData(A)).dailyPages.find((p) => p.date === today).photos[0]
    await waitFor(() => sql(`select count(*) from storage.objects where name = '${U}/${dayPhoto}.jpg'`) === '1', 15000)
    check(sql(`select count(*) from storage.objects where name = '${U}/${dayPhoto}.jpg'`) === '1', 'la foto del Calendario también se subió')
    const after = await readData(A)
    check(Object.values(after).reduce((s, a) => s + a.length, 0) === 14 && after.periods.length === 1 && after.cycleDays.length === 1, 'los datos locales (incluido Mi ciclo) siguen intactos después de importar')
    check((await A.getByTestId('storage-indicator').first().textContent()).includes('Sincronizado'), 'indicador: «Sincronizado entre tus dispositivos»')
    // Sin duplicados al sincronizar de nuevo
    // Un registro nuevo de Mi ciclo con la cuenta ya vinculada
    await go(A, '/bienestar/mi-ciclo')
    await A.getByRole('button', { name: /Editar mi registro de hoy/ }).click()
    await A.getByRole('dialog').getByRole('radio', { name: 'Estado de ánimo: Bueno' }).click()
    await A.getByRole('dialog').getByRole('button', { name: 'Guardar', exact: true }).click(); await A.waitForTimeout(400)
    await syncNow(A)
    check(count('tasks') === 2 && count('custom_list_items') === 2, 'sincronizar otra vez no duplica nada')
    check(Number(sql("select count(*) from public.module_records where collection in ('periods', 'cycleDays')")) === 0, 'editar Mi ciclo con la cuenta vinculada tampoco lo sube')
    check(!(await readStore(A, 'outbox')).some((o) => ['periods', 'cycleDays'].includes(o.collection)), 'Mi ciclo no queda en la cola de sincronización')

    /* ── B2. Segundo dispositivo: recuperar todo iniciando sesión ── */
    const ctxB = await browser.newContext({ viewport: { width: 820, height: 1180 } }) // iPad vertical
    const B = await ctxB.newPage()
    B.setDefaultTimeout(10000)
    B.on('pageerror', (e) => errors.push('B: ' + e.message))
    await go(B, '/')
    await B.waitForTimeout(300)
    // B tiene una nota propia antes de vincularse
    await seedLegacy(B, { notes: [{ id: uuid(20), title: 'Nota de B', content: 'local', status: 'activa', ...m }] })
    await toSettings(B)
    await B.getByRole('button', { name: 'Activar sincronización' }).click()
    await B.getByRole('button', { name: 'Sí, quiero activarla' }).click()
    await B.getByRole('tab', { name: 'Ya tengo cuenta' }).click()
    await B.getByLabel('Correo').fill(EMAIL); await B.getByLabel('Contraseña').fill('equivocada-123')
    await B.getByRole('dialog').getByRole('button', { name: 'Iniciar sesión' }).click()
    check(await seen(B.getByText('El correo o la contraseña no coinciden.')), 'contraseña incorrecta: mensaje claro')
    await B.getByLabel('Contraseña').fill(PASS)
    await B.getByRole('dialog').getByRole('button', { name: 'Iniciar sesión' }).click()
    await B.getByRole('button', { name: /Subir 1 registros y activar/ }).click()
    await B.getByText('Sincronización activada. Todo quedó en tu cuenta.').waitFor({ timeout: 30000 })
    await B.getByRole('button', { name: 'Listo' }).click()
    const dataB = await readData(B)
    check(dataB.tasks?.length === 2 && dataB.notes?.length === 2 && dataB.goals?.[0]?.milestones?.length === 2, 'el segundo dispositivo descargó todo y combinó su nota')
    check(dataB.lists?.[0]?.items?.map((i) => i.text + ':' + i.done).join() === 'Pan:true,Leche:false', 'listas con sus elementos y estados')
    check(dataB.habits?.[0]?.log?.includes(today), 'registro del hábito de hoy')
    check(!(dataB.periods?.length) && !(dataB.cycleDays?.length), 'el segundo dispositivo no recibe nada de Mi ciclo')
    const evB = dataB.events?.find((e) => e.id === uuid(13))
    check(evB?.endDate === '2099-01-08' && evB?.color === 'amarillo' && evB?.sticker === 'playa', 'el plan de varios días llega con su último día, color y sticker')
    check(JSON.stringify(dataB.dailyPages?.find((p) => p.date === today)?.stickers) === JSON.stringify(['velitas', `mio:${uuid(15)}`]), 'los stickers del día llegan al otro dispositivo')
    const placedB = dataB.dailyPages?.find((p) => p.date === today)?.placed?.[0]
    check(placedB?.a === 'prioridades' && placedB?.w === 150 && placedB?.r === 12, 'el lugar, tamaño y giro del sticker pegado también llegan')
    check(dataB.customStickers?.length === 1 && dataB.customStickers[0].image === PIXEL, 'los stickers propios llegan con su imagen')
    await go(B, '/mundo-interior/recuerdos')
    await waitFor(async () => (await B.locator('main img').count()) > 0, 10000)
    check((await B.locator('main img').count()) > 0, 'la foto se descarga en el otro dispositivo')
    await go(B, '/dia-a-dia/calendario')
    check(await waitFor(async () => (await B.locator('[data-cell-photos] img').count()) > 0, 10000).then(async () => (await B.locator('[data-cell-photos] img').count()) > 0), 'la foto del Calendario se ve en el otro dispositivo')
    await syncNow(A)
    check((await readData(A)).notes.some((n) => n.title === 'Nota de B'), 'el primer dispositivo recibe la nota creada en el segundo')

    /* ── Edición y borrado en ambos sentidos ── */
    await go(B, '/espacio-creativo/notas')
    await B.getByText('Nota QA').first().click()
    await B.getByRole('dialog').locator('input').first().fill('Nota QA editada en B')
    await B.getByRole('dialog').getByRole('button', { name: 'Guardar' }).click(); await B.waitForTimeout(300)
    await syncNow(B); await syncNow(A)
    check((await readData(A)).notes.some((n) => n.title === 'Nota QA editada en B'), 'una edición en B llega a A')
    await go(A, '/espacio-creativo/notas')
    await A.getByText('Nota de B').first().click()
    await A.getByRole('dialog').getByRole('button', { name: 'Eliminar' }).click()
    await A.getByRole('dialog').getByRole('button', { name: 'Eliminar' }).last().click(); await A.waitForTimeout(300)
    await syncNow(A)
    check(sql(`select deleted_at is not null from public.notes where id = '${uuid(20)}'`) === 't', 'un borrado queda marcado en la nube')
    await syncNow(B)
    check(!(await readData(B)).notes.some((n) => n.title === 'Nota de B'), 'un borrado en A llega a B')

    /* ── D. Sin conexión ── */
    await go(A, '/dia-a-dia/pendientes')
    await ctxA.setOffline(true)
    await A.waitForTimeout(300)
    await A.getByRole('button', { name: 'Nuevo pendiente' }).first().click()
    await A.getByRole('dialog').locator('input').first().fill('Pendiente sin conexión')
    await A.getByRole('dialog').getByRole('button', { name: 'Guardar' }).click(); await A.waitForTimeout(2500)
    check(await seen(A.getByText('Pendiente sin conexión').first()), 'sin internet se puede crear y ver un pendiente')
    check((await readStore(A, 'outbox')).length >= 1, 'el cambio queda en la cola de pendientes')
    const ind = await A.getByTestId('storage-indicator').first().textContent()
    check(/Sin conexión/.test(ind), `indicador sin conexión (${ind.trim()})`)
    await A.reload(); await A.waitForTimeout(800)
    check(await seen(A.getByText('Pendiente sin conexión').first()), 'sin internet, recargar conserva el cambio')
    check(count('tasks', "and title = 'Pendiente sin conexión'") === 0, 'mientras no hay conexión no llega a la nube')
    await ctxA.setOffline(false)
    await waitFor(() => count('tasks', "and title = 'Pendiente sin conexión'") === 1, 20000)
    check(count('tasks', "and title = 'Pendiente sin conexión'") === 1, 'al volver la conexión se sube solo')

    /* ── D2. Conflicto de edición ── */
    await syncNow(B)
    await ctxB.setOffline(true)
    await go(B, '/espacio-creativo/notas')
    await B.getByText('Nota QA editada en B').first().click()
    await B.getByRole('dialog').locator('input').first().fill('Versión vieja (B sin conexión)')
    await B.getByRole('dialog').getByRole('button', { name: 'Guardar' }).click(); await B.waitForTimeout(400)
    await A.waitForTimeout(50)
    await go(A, '/espacio-creativo/notas')
    await A.getByText('Nota QA editada en B').first().click()
    await A.getByRole('dialog').locator('input').first().fill('Versión nueva (A)')
    await A.getByRole('dialog').getByRole('button', { name: 'Guardar' }).click(); await A.waitForTimeout(300)
    await syncNow(A)
    await ctxB.setOffline(false)
    await syncNow(B)
    check(sql(`select title from public.notes where id = '${uuid(11)}'`) === 'Versión nueva (A)', 'conflicto: en la nube gana la edición más reciente')
    check((await readData(B)).notes.find((n) => n.id === uuid(11))?.title === 'Versión nueva (A)', 'conflicto: el dispositivo atrasado adopta la versión más reciente')
    const conflicts = await readStore(B, 'conflicts')
    check(conflicts.length === 1 && conflicts[0].local.title === 'Versión vieja (B sin conexión)', 'conflicto: la versión perdedora se guarda para recuperarla')
    await toSettings(B)
    check(await seen(B.getByText(/se editó en dos dispositivos a la vez/)), 'conflicto: se informa con calma en Configuración')

    /* ── B3. Cerrar sesión conservando datos, seguir trabajando, volver a entrar ── */
    await toSettings(A)
    await A.getByRole('button', { name: 'Cerrar sesión' }).click()
    await A.getByRole('dialog').getByRole('button', { name: 'Cerrar sesión' }).click(); await A.waitForTimeout(500)
    check((await A.getByTestId('storage-indicator').first().textContent()).includes('inicia sesión'), 'tras cerrar sesión: modo local, vinculado')
    check((await readData(A)).tasks.length === 3, 'cerrar sesión no borra los datos del dispositivo')
    await go(A, '/dia-a-dia/pendientes')
    await A.getByRole('button', { name: 'Nuevo pendiente' }).first().click()
    await A.getByRole('dialog').locator('input').first().fill('Pendiente con sesión cerrada')
    await A.getByRole('dialog').getByRole('button', { name: 'Guardar' }).click(); await A.waitForTimeout(2500)
    check(count('tasks', "and title = 'Pendiente con sesión cerrada'") === 0, 'con la sesión cerrada nada se envía')
    await toSettings(A)
    await A.locator('#resume-password').fill(PASS)
    await A.getByRole('button', { name: 'Iniciar sesión' }).click()
    await waitFor(() => count('tasks', "and title = 'Pendiente con sesión cerrada'") === 1, 20000)
    check(count('tasks', "and title = 'Pendiente con sesión cerrada'") === 1, 'al volver a iniciar sesión se sube lo pendiente')

    /* ── B4. Recuperar contraseña (dispositivo nuevo, tras «reinstalar») ── */
    const ctxC = await browser.newContext({ viewport: { width: 1180, height: 820 } })
    const C = await ctxC.newPage()
    C.on('pageerror', (e) => errors.push('C: ' + e.message))
    await toSettings(C)
    await C.getByRole('button', { name: 'Activar sincronización' }).click()
    await C.getByRole('button', { name: 'Sí, quiero activarla' }).click()
    await C.getByRole('tab', { name: 'Ya tengo cuenta' }).click()
    await C.getByRole('button', { name: 'Olvidé mi contraseña' }).click()
    await C.getByLabel('Correo').fill(EMAIL)
    await C.getByRole('dialog').getByRole('button', { name: 'Enviar enlace' }).click()
    const reset = await lastMail(EMAIL, /reset/i)
    check(Boolean(reset), 'llega el correo de recuperación')
    await C.goto(reset)
    await C.getByText('Elige una contraseña nueva').waitFor({ timeout: 15000 })
    await C.getByLabel('Nueva contraseña').fill(PASS2)
    await C.getByRole('button', { name: 'Guardar contraseña' }).click()
    await C.getByText('Listo, tu contraseña quedó actualizada.').waitFor()
    check(true, 'contraseña cambiada desde el enlace')
    await toSettings(C)
    await C.getByRole('button', { name: 'Vincular este dispositivo' }).click()
    await C.getByRole('button', { name: /Activar sincronización/ }).last().click()
    await C.getByText('Sincronización activada. Todo quedó en tu cuenta.').waitFor({ timeout: 30000 })
    await C.getByRole('button', { name: 'Listo' }).click()
    const dataC = await readData(C)
    check(dataC.tasks?.length === 4 && dataC.memories?.length === 1 && dataC.gratitude?.length === 1, 'dispositivo nuevo («reinstalación»): recupera todos los datos')
    // La contraseña nueva funciona y la vieja no
    const r1 = await fetch('http://127.0.0.1:54321/auth/v1/token?grant_type=password', { method: 'POST', headers: { apikey: process.env.ANON_KEY || '', 'content-type': 'application/json' }, body: JSON.stringify({ email: EMAIL, password: PASS }) })
    const r2 = await fetch('http://127.0.0.1:54321/auth/v1/token?grant_type=password', { method: 'POST', headers: { apikey: process.env.ANON_KEY || '', 'content-type': 'application/json' }, body: JSON.stringify({ email: EMAIL, password: PASS2 }) })
    check(r1.status === 400 && r2.status === 200, 'la contraseña anterior deja de funcionar y la nueva sí')

    /* ── Desvincular y borrar de un equipo compartido ── */
    await toSettings(C)
    await C.getByRole('button', { name: 'Desvincular y borrar de este dispositivo' }).click()
    await C.getByRole('dialog').getByRole('button', { name: 'Desvincular y borrar' }).click(); await C.waitForTimeout(800)
    check(Object.keys(await readData(C)).length === 0, 'desvincular y borrar deja el dispositivo vacío')
    check(count('tasks', 'and deleted_at is null') === 4, '…sin tocar los datos de la cuenta')

    check(errors.length === 0, 'sin errores de página' + (errors.length ? ': ' + errors.join(' | ') : ''))
  } finally {
    await browser.close()
  }
  console.log(failures ? `\n${failures} fallos` : '\ntodo OK')
})().catch((e) => { console.error(e); process.exit(1) })
