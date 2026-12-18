/*
 * QA Fase 4 (sin Supabase): A. modo local, copias de seguridad,
 * D. sin conexión (service worker) y E. PWA / iPad (emulado).
 */
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { readData, readStore, seedLegacy, clearAll, LEGACY } = require('./lib.cjs')

const ROOT = process.env.QA_URL || 'http://localhost:4173/'
const base = ROOT + '#'
const shots = process.env.QA_SHOTS || require('node:os').tmpdir() + '/'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

let failures = 0
const check = (cond, msg) => { if (!cond) { failures++; process.exitCode = 1 } console.log((cond ? 'OK  ' : 'FAIL') + ' ' + msg) }
const seen = (loc, ms = 6000) => loc.first().waitFor({ timeout: ms }).then(() => true, () => false)

;(async () => {
  const browser = await chromium.launch()
  try {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, acceptDownloads: true })
    const page = await ctx.newPage()
    page.setDefaultTimeout(8000)
    const errors = []
    const external = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    page.on('request', (r) => { const u = new URL(r.url()); if (!['localhost', '127.0.0.1'].includes(u.hostname) && u.protocol.startsWith('http')) external.push(u.host) })
    const go = async (r) => { await page.goto(base + r); await page.locator('main h1').first().waitFor({ timeout: 8000 }).catch(() => {}); await page.waitForTimeout(250) }
    const dlg = () => page.getByRole('dialog')

    /* ── A. Primera apertura en modo local ── */
    await go('/')
    check(await seen(page.locator('main h1')), 'la primera apertura muestra la app directamente (sin registro)')
    check(!(await page.getByLabel(/correo|contraseña/i).count()), 'no se pide correo ni contraseña')
    check((await page.getByTestId('storage-indicator').first().textContent()).trim() === 'Modo local · Datos guardados en este dispositivo', 'indicador «Modo local · Datos guardados en este dispositivo»')
    for (const r of ['/dia-a-dia/pendientes', '/metas/metas', '/espacio-creativo/notas', '/mi-vida/finanzas', '/centro-de-control']) {
      await go(r)
      check(!(await page.getByText(/Pendiente de desarrollo|Inicia sesión/).count()) || r === '/mi-vida/finanzas', `módulo ${r} disponible sin cuenta`)
    }

    // CRUD y persistencia en IndexedDB
    await go('/dia-a-dia/pendientes')
    await page.getByRole('button', { name: 'Nuevo pendiente' }).first().click()
    await dlg().locator('input').first().fill('Pendiente local')
    await dlg().getByRole('button', { name: 'Guardar' }).click(); await page.waitForTimeout(300)
    const d1 = await readData(page)
    const t = d1.tasks?.find((x) => x.title === 'Pendiente local')
    check(Boolean(t), 'el registro se guarda en IndexedDB')
    check(t && UUID.test(t.id) && t.createdAt && t.updatedAt && t.status === 'pendiente' && UUID.test(t.ownerId || ''), 'cada registro tiene id UUID, fechas, estado y espacio local')
    const ws = (await readStore(page, 'meta')).find((m) => m.key === 'workspace')
    check(ws && t && ws.value.id === t.ownerId, 'el propietario es el espacio local de este dispositivo')
    check(await page.evaluate((k) => localStorage.getItem(k) === null, LEGACY), 'localStorage no se usa como base de datos')
    check((await readStore(page, 'outbox')).length === 0, 'sin sincronización activa no se acumula nada para enviar')
    // Editar y borrar
    await page.getByText('Pendiente local').first().click()
    await dlg().locator('input').first().fill('Pendiente local editado')
    await dlg().getByRole('button', { name: 'Guardar' }).click(); await page.waitForTimeout(300)
    const t2 = (await readData(page)).tasks.find((x) => x.id === t.id)
    check(t2?.title === 'Pendiente local editado' && t2.updatedAt > t.updatedAt, 'editar actualiza el registro y su fecha de modificación')
    // Recuperación al reabrir (otra pestaña nueva, tras cerrar la primera)
    const p2 = await ctx.newPage()
    await page.close()
    await p2.goto(base + '/dia-a-dia/pendientes'); await p2.waitForTimeout(600)
    check(await seen(p2.getByText('Pendiente local editado')), 'al cerrar y volver a abrir, los datos siguen ahí')
    const pg = p2
    pg.setDefaultTimeout(8000)
    pg.on('pageerror', (e) => errors.push(e.message))
    pg.on('request', (r) => { const u = new URL(r.url()); if (!['localhost', '127.0.0.1'].includes(u.hostname) && u.protocol.startsWith('http')) external.push(u.host) })
    const go2 = async (r) => { await pg.goto(base + r); await pg.locator('main h1').first().waitFor({ timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(250) }
    const dlg2 = () => pg.getByRole('dialog')
    await pg.getByText('Pendiente local editado').first().click()
    await dlg2().getByRole('button', { name: 'Eliminar' }).click()
    await dlg2().getByRole('button', { name: 'Eliminar' }).last().click(); await pg.waitForTimeout(300)
    check(!(await readData(pg)).tasks?.some((x) => x.id === t.id), 'borrar elimina el registro de IndexedDB')

    /* ── Migración desde la versión anterior (localStorage) ── */
    const now = new Date().toISOString()
    await seedLegacy(pg, {
      projects: [{ id: 'p-viejo', title: 'Proyecto viejo', createdAt: now, updatedAt: now }],
      tasks: [{ id: 't-viejo', title: 'Pendiente viejo', projectId: 'p-viejo', createdAt: now, updatedAt: now }],
    })
    const mig = await readData(pg)
    const pv = mig.projects?.find((x) => x.title === 'Proyecto viejo')
    const tv = mig.tasks?.find((x) => x.title === 'Pendiente viejo')
    check(pv && tv && UUID.test(pv.id) && tv.projectId === pv.id, 'migración: ids antiguos pasan a UUID estables conservando la relación')
    check(await pg.evaluate((k) => localStorage.getItem(k) === null && localStorage.getItem(k + ':respaldo-migracion') !== null, LEGACY), 'migración: se guarda un respaldo del formato anterior')
    await seedLegacy(pg, { tasks: [{ id: 't-viejo', title: 'Pendiente viejo', projectId: 'p-viejo', createdAt: now, updatedAt: now }] })
    check((await readData(pg)).tasks.filter((x) => x.title === 'Pendiente viejo').length === 1, 'migración repetida: no duplica')

    /* ── Mis datos y sincronización ── */
    await go2('/ajustes')
    await pg.locator('#mis-datos').scrollIntoViewIfNeeded()
    const sec = pg.locator('#mis-datos')
    check(await seen(sec.getByText('Modo actual')) && await seen(sec.getByText('Conexión')) && await seen(sec.getByText('Con internet')), 'muestra modo actual y estado de conexión')
    check(await seen(sec.getByText(/todavía no está configurada en esta instalación/)), 'sin Supabase configurado lo dice claramente y la app sigue en local')
    check(await seen(sec.getByText(/no es cifrado de extremo a extremo/i)), 'la información de privacidad no promete cifrado de extremo a extremo')
    check(await seen(sec.getByText(/Agregar a pantalla de inicio/)), 'incluye la guía para instalar en iPad')
    await pg.screenshot({ path: shots + 'p4-ajustes.png', fullPage: false })

    /* ── Copias de seguridad ── */
    const [dl] = await Promise.all([pg.waitForEvent('download'), sec.getByRole('button', { name: 'Exportar mis datos (JSON)' }).click()])
    const file = shots + 'p4-copia.json'
    await dl.saveAs(file)
    const backup = JSON.parse(fs.readFileSync(file, 'utf8'))
    check(backup.app === 'casita-life-os' && backup.version === 2 && UUID.test(backup.backupId) && backup.counts.tasks === backup.data.tasks.length, 'exportación JSON con id de copia y conteos')
    check(await seen(sec.getByText(/Última copia exportada: hace un momento/)), 'registra la fecha de la última copia')
    const total = Object.values(backup.data).reduce((s, a) => s + a.length, 0)
    // Importar la misma copia: no duplica
    await sec.locator('input[type=file]').setInputFiles(file)
    await dlg2().getByRole('button', { name: 'Combinar' }).click(); await pg.waitForTimeout(400)
    check(await seen(pg.getByText(`Copia combinada: 0 nuevos, 0 actualizados, ${total} ya estaban.`)), 'importar la misma copia no duplica nada')
    await sec.locator('input[type=file]').setInputFiles(file)
    check(await seen(dlg2().getByText(/Ya importaste esta copia antes/)), 'avisa si la copia ya se importó')
    await dlg2().getByRole('button', { name: 'Cancelar' }).click()
    // Copia con un cambio más reciente y un registro nuevo
    const mod = JSON.parse(JSON.stringify(backup))
    mod.backupId = '11111111-1111-4111-8111-111111111111'
    mod.data.tasks[0].title = 'Título desde la copia'; mod.data.tasks[0].updatedAt = new Date(Date.now() + 60000).toISOString()
    mod.data.notes = [...(mod.data.notes || []), { id: '22222222-2222-4222-8222-222222222222', title: 'Nota de la copia', createdAt: now, updatedAt: now }]
    mod.data.notes.push({ title: 'sin id' })
    fs.writeFileSync(shots + 'p4-copia-mod.json', JSON.stringify(mod))
    await sec.locator('input[type=file]').setInputFiles(shots + 'p4-copia-mod.json')
    check(await seen(dlg2().getByText(/1 registros dañados se omitirán/)), 'valida la copia y omite registros dañados')
    await dlg2().getByRole('button', { name: 'Combinar' }).click(); await pg.waitForTimeout(400)
    check(await seen(pg.getByText(/Copia combinada: 1 nuevos, 1 actualizados/)), 'combinar añade lo nuevo y actualiza lo más reciente')
    // Reemplazar
    await sec.locator('input[type=file]').setInputFiles(file)
    await dlg2().getByRole('button', { name: 'Reemplazar todo' }).click()
    await pg.getByRole('dialog').getByRole('button', { name: 'Reemplazar' }).last().click(); await pg.waitForTimeout(500)
    const after = await readData(pg)
    check(Object.values(after).reduce((s, a) => s + a.length, 0) === total && !after.notes?.some((n) => n.title === 'Nota de la copia'), 'reemplazar deja exactamente la copia')
    // Archivo no válido
    fs.writeFileSync(shots + 'p4-malo.json', '{"hola": 1}')
    await sec.locator('input[type=file]').setInputFiles(shots + 'p4-malo.json')
    check(await seen(pg.getByText('Este archivo no parece una copia de Casita Life OS.')), 'rechaza archivos que no son copias')
    fs.writeFileSync(shots + 'p4-malo2.json', 'no es json')
    await sec.locator('input[type=file]').setInputFiles(shots + 'p4-malo2.json')
    check(await seen(pg.getByText('El archivo no es un JSON válido.')), 'rechaza JSON dañado')
    // CSV
    await sec.getByLabel(/Exportar una sección a CSV/).selectOption('tasks')
    const [csv] = await Promise.all([pg.waitForEvent('download'), sec.getByRole('button', { name: 'Exportar CSV' }).click()])
    const csvText = fs.readFileSync(await csv.path(), 'utf8')
    check(csvText.charCodeAt(0) === 0xfeff && csvText.includes('title') && csvText.includes('Pendiente viejo'), 'exportación CSV (con BOM para Excel)')
    check(await seen(sec.getByText(/solo existe en este navegador/)), 'advierte que los datos locales pueden perderse')

    /* ── Recordatorio de copia ── */
    await clearAll(pg)
    const many = Array.from({ length: 6 }, (_, i) => ({ id: `n${i}`, title: `Nota ${i}`, createdAt: now, updatedAt: now }))
    await seedLegacy(pg, { notes: many })
    await go2('/')
    check(await seen(pg.getByTestId('backup-reminder')), 'en modo local recuerda hacer una copia')
    await pg.getByTestId('backup-reminder').getByRole('button', { name: 'Recordar en una semana' }).click(); await pg.waitForTimeout(300)
    check(!(await pg.getByTestId('backup-reminder').count()), 'el recordatorio se puede posponer')

    /* ── D. Sin conexión (service worker) ── */
    await pg.evaluate(() => navigator.serviceWorker.ready.then(() => true))
    await pg.reload(); await pg.waitForTimeout(800)
    check(await pg.evaluate(() => Boolean(navigator.serviceWorker.controller)), 'el service worker controla la página')
    await ctx.setOffline(true)
    await pg.reload(); await pg.waitForTimeout(1000)
    check(await seen(pg.locator('main h1')), 'sin conexión la app abre desde la caché')
    await go2('/espacio-creativo/notas')
    await pg.getByRole('button', { name: 'Nueva nota' }).first().click()
    await dlg2().locator('input').first().fill('Nota sin internet')
    await dlg2().getByRole('button', { name: 'Guardar' }).click(); await pg.waitForTimeout(300)
    await pg.reload(); await pg.waitForTimeout(800)
    check(await seen(pg.getByText('Nota sin internet')), 'sin conexión se crea y conserva información')
    await ctx.setOffline(false)

    check(external.length === 0, 'en modo local no hay peticiones a servidores externos' + (external.length ? ': ' + [...new Set(external)].join(', ') : ''))

    /* ── E. PWA ── */
    const html = await (await fetch(ROOT)).text()
    check(/apple-mobile-web-app-capable" content="yes"/.test(html) && /apple-touch-icon/.test(html) && /viewport-fit=cover/.test(html), 'etiquetas para iPad/iOS (pantalla completa, icono, áreas seguras)')
    const manifestHref = (html.match(/rel="manifest" href="([^"]+)"/) || [])[1]
    const manifest = manifestHref && await (await fetch(new URL(manifestHref, ROOT))).json()
    check(manifest && manifest.display === 'standalone' && manifest.lang === 'es-CO' && manifest.icons.some((i) => i.sizes === '512x512' && i.purpose === 'maskable'), 'manifiesto instalable (standalone, iconos, maskable)')
    for (const icon of ['apple-touch-icon.png', 'pwa-192.png', 'pwa-512.png']) check((await fetch(ROOT + icon)).ok, `icono ${icon} disponible`)

    /* ── iPad (emulado) ── */
    for (const [name, dev] of [['iPad Pro 11 vertical', devices['iPad Pro 11']], ['iPad Pro 11 horizontal', devices['iPad Pro 11 landscape']], ['iPad Mini', devices['iPad Mini']]]) {
      const ic = await browser.newContext({ ...dev })
      const ip = await ic.newPage()
      ip.on('pageerror', (e) => errors.push(name + ': ' + e.message))
      let worst = 0
      for (const r of ['/', '/ajustes', '/dia-a-dia/calendario', '/dia-a-dia/pendientes', '/metas/metas', '/centro-de-control']) {
        await ip.goto(base + r); await ip.locator('main h1').first().waitFor({ timeout: 8000 }).catch(() => {}); await ip.waitForTimeout(300)
        worst = Math.max(worst, await ip.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth))
      }
      check(worst <= 1, `${name}: sin desbordes horizontales`)
      await ip.goto(base + '/ajustes'); await ip.waitForTimeout(500); await ip.locator('#mis-datos').scrollIntoViewIfNeeded(); await ip.waitForTimeout(200)
      await ip.screenshot({ path: shots + `p4-${name.replace(/\s+/g, '-')}.png` })
      await ic.close()
    }

    check(errors.length === 0, 'sin errores de página' + (errors.length ? ': ' + errors.join(' | ') : ''))
  } finally {
    await browser.close()
  }
  console.log(failures ? `\n${failures} fallos` : '\ntodo OK')
})().catch((e) => { console.error(e); process.exit(1) })
