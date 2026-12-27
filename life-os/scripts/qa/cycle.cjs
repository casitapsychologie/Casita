/*
 * QA Mi ciclo en el navegador: menú, registrar y corregir menstruaciones,
 * registro diario sin duplicados, persistencia tras recargar, validaciones,
 * integración (Calendario, Mi día, Mi diario, Mis notas, Mi reinicio semanal),
 * preferencias, copia de seguridad (exportar / borrar / importar), que nunca
 * entre en la cola de sincronización y vistas de iPhone y iPad.
 */
const fs = require('node:fs')
const { chromium, devices } = require('playwright')
const { readData, readStore, putRecord, clearAll } = require('./lib.cjs')

const ROOT = process.env.QA_URL || 'http://localhost:4173/'
const base = ROOT + '#'
const shots = process.env.QA_SHOTS || require('node:os').tmpdir() + '/'
const pad = (n) => String(n).padStart(2, '0')
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const add = (s, n) => { const [y, m, d] = s.split('-').map(Number); return iso(new Date(y, m - 1, d + n)) }
const T = iso(new Date())

let failures = 0
const check = (cond, msg) => { if (!cond) { failures++; process.exitCode = 1 } console.log((cond ? 'OK  ' : 'FAIL') + ' ' + msg) }
const seen = (loc, ms = 5000) => loc.first().waitFor({ timeout: ms }).then(() => true, () => false)

;(async () => {
  const browser = await chromium.launch()
  const errors = []
  try {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 }, acceptDownloads: true })
    const page = await ctx.newPage()
    page.setDefaultTimeout(8000)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    const go = async (r) => { await page.goto(base + r); await page.locator('main h1').first().waitFor({ timeout: 8000 }).catch(() => {}); await page.waitForTimeout(300) }
    const dlg = () => page.getByRole('dialog')
    const db = () => readData(page)
    const header = () => page.locator('main header, main section').first()

    await go('/')
    await clearAll(page)
    await page.reload()

    /* ── Menú y página vacía ── */
    await go('/bienestar')
    check(await seen(page.getByRole('link', { name: /Mi ciclo/ })), '«Mi ciclo» aparece en Mi bienestar')
    await go('/bienestar/mi-ciclo')
    check(await seen(page.getByRole('heading', { name: 'Mi ciclo', level: 1 })), 'la página Mi ciclo abre')
    check(await seen(page.getByText('Empecemos a conocer tu ciclo')), 'sin datos muestra cómo empezar')
    check(await seen(page.getByText(/se guardan solo en este dispositivo/)), 'aviso de privacidad visible')
    check(await seen(page.getByText(/No es un método anticonceptivo/)), 'aviso: es una estimación, no anticonceptivo ni diagnóstico')

    /* ── Menstruaciones pasadas (formulario) y validaciones ── */
    await page.getByRole('button', { name: 'Registrar una fecha anterior' }).click()
    await dlg().getByLabel('Primer día').fill(add(T, 3))
    await dlg().getByRole('button', { name: 'Guardar', exact: true }).click()
    check(await seen(dlg().getByText(/no puede estar en el futuro/)), 'rechaza un primer día futuro')
    await dlg().getByLabel('Primer día').fill(add(T, -60))
    await dlg().getByLabel('Último día').fill(add(T, -62))
    await dlg().getByRole('button', { name: 'Guardar', exact: true }).click()
    check(await seen(dlg().getByText(/no puede ser anterior al primero/)), 'rechaza un último día anterior al primero')
    await dlg().getByLabel('Último día').fill(add(T, -56))
    await dlg().getByRole('button', { name: 'Guardar', exact: true }).click()
    await page.waitForTimeout(400)
    await go('/bienestar/mi-ciclo?vista=historial')
    await page.getByRole('button', { name: 'Agregar menstruación' }).click()
    await dlg().getByLabel('Primer día').fill(add(T, -58))
    await dlg().getByRole('button', { name: 'Guardar', exact: true }).click()
    check(await seen(dlg().getByText(/se cruzan con otra menstruación/)), 'rechaza menstruaciones que se cruzan')
    await dlg().getByLabel('Primer día').fill(add(T, -31))
    await dlg().getByLabel('Último día').fill(add(T, -27))
    await dlg().getByRole('button', { name: 'Guardar', exact: true }).click()
    await page.waitForTimeout(400)
    let d = await db()
    check(d.periods.length === 2, 'dos menstruaciones guardadas')
    check(await seen(page.getByText(/ciclo de 29 días/)), 'la duración del ciclo se calcula sola (29 días)')

    /* ── Corregir ── */
    await page.getByRole('button', { name: new RegExp('Corregir la menstruación') }).last().click()
    await dlg().getByLabel('Último día').fill(add(T, -55))
    await dlg().getByRole('button', { name: 'Guardar', exact: true }).click()
    await page.waitForTimeout(400)
    d = await db()
    check(d.periods.find((p) => p.start === add(T, -60))?.end === add(T, -55), 'corregir el último día actualiza el registro')
    check(d.periods.length === 2, 'corregir no duplica')

    /* ── Me llegó hoy / terminó ── */
    await go('/bienestar/mi-ciclo')
    await page.getByRole('button', { name: 'Me llegó hoy' }).first().click()
    await page.waitForTimeout(400)
    check((await db()).periods.some((p) => p.start === T && !p.end), '«Me llegó hoy» registra el primer día')
    check(await seen(page.getByRole('heading', { name: 'Fase menstrual' })), 'resumen: fase menstrual estimada hoy')
    check(await seen(page.getByText('Día 1 de tu ciclo · fase estimada')), 'resumen: día 1 del ciclo')
    check(await seen(page.getByText('Próxima menstruación · estimación')) && await seen(page.getByText(/probablemente entre el/)), 'la próxima menstruación se presenta como estimación con rango')
    check(await page.getByRole('button', { name: 'Me llegó hoy' }).count() === 0, 'con una menstruación en curso ya no ofrece «Me llegó hoy» (no duplica)')
    await page.getByRole('button', { name: 'Mi menstruación terminó hoy' }).first().click()
    await page.waitForTimeout(400)
    check((await db()).periods.find((p) => p.start === T)?.end === T, '«Terminó hoy» registra el último día')

    /* ── Registro diario ── */
    await page.getByRole('button', { name: /Registrar cómo me siento/ }).first().click()
    check(await seen(dlg().getByText('Llena solo lo que quieras. Nada es obligatorio.')), 'el registro diario no obliga a llenar todo')
    await dlg().getByRole('radio', { name: 'Energía: Bueno' }).click()
    await dlg().getByRole('radio', { name: 'Calidad del sueño: Medio' }).click()
    await dlg().getByRole('radio', { name: 'Estado de ánimo: Bajo' }).click()
    await dlg().getByRole('radio', { name: 'Ansiedad: Moderado' }).click()
    await dlg().getByRole('radio', { name: 'Cólicos: Fuerte' }).click()
    await dlg().getByRole('group', { name: 'Sangrado' }).getByRole('button', { name: 'Ligero' }).click()
    await dlg().getByRole('group', { name: 'Digestión' }).getByRole('button', { name: 'Gases' }).click()
    await dlg().getByLabel(/Temperatura basal/).fill('36.45')
    await dlg().getByLabel('Notas personales').fill('Día tranquilo')
    await dlg().getByRole('button', { name: 'Guardar', exact: true }).click()
    await page.waitForTimeout(500)
    d = await db()
    let log = d.cycleDays.filter((x) => x.date === T)
    check(log.length === 1 && log[0].energy === 4 && log[0].sleep === 3 && log[0].mood === 2 && log[0].anxiety === 2 && log[0].cramps === 3, 'registro diario guardado con escalas')
    check(log[0].flow === 'Ligero' && log[0].digestion?.[0] === 'Gases' && log[0].temperature === 36.45 && log[0].notes === 'Día tranquilo', 'sangrado, digestión, temperatura y notas guardados')
    // Editar: quitar energía y cambiar ánimo
    await page.getByRole('button', { name: /Editar mi registro de hoy/ }).click()
    await dlg().getByRole('radio', { name: 'Energía: Bueno' }).click()
    await dlg().getByRole('radio', { name: 'Estado de ánimo: Bueno' }).click()
    await dlg().getByRole('button', { name: 'Guardar', exact: true }).click()
    await page.waitForTimeout(500)
    log = (await db()).cycleDays.filter((x) => x.date === T)
    check(log.length === 1, 'editar el día no crea un registro duplicado')
    check(log[0].energy === undefined && log[0].mood === 4, 'tocar de nuevo un valor lo borra; los cambios se guardan')

    /* ── Persistencia ── */
    await page.reload()
    await page.locator('main h1').first().waitFor()
    await page.waitForTimeout(500)
    check(await seen(page.getByText(/Sueño 3\/5 · Ánimo 4\/5/)), 'tras recargar, el registro de hoy sigue ahí')
    check(await seen(page.getByText('Duración media del ciclo')) && await seen(page.getByText('29 días')), 'tras recargar, los promedios se recalculan (29 días)')

    /* ── Sangrado en un día sin menstruación: sugerencia, sin hacerlo sola ── */
    const lone = add(T, -90)
    await go('/bienestar/mi-ciclo?vista=calendario')
    const before = (await db()).periods.length
    await go('/bienestar/mi-ciclo?vista=calendario')
    for (let i = 0; i < 4 && !(await page.locator(`[data-date="${lone}"]`).count()); i++) await page.getByRole('button', { name: 'Mes anterior' }).click()
    const target = page.locator(`[role=gridcell][data-date="${lone}"]`).first()
    const clicked = (await target.count()) > 0
    if (clicked) await target.click()
    check(clicked, 'el calendario de Mi ciclo permite abrir un día pasado')
    await dlg().getByRole('group', { name: 'Sangrado' }).getByRole('button', { name: 'Moderado' }).click()
    await dlg().getByRole('button', { name: 'Guardar', exact: true }).click()
    await page.waitForTimeout(400)
    check((await db()).periods.length === before, 'registrar sangrado no crea una menstruación por su cuenta')
    const suggest = page.getByRole('button', { name: 'Marcar como primer día' })
    check(await seen(suggest), 'ofrece marcar ese día como primer día')
    await suggest.click()
    await page.waitForTimeout(400)
    check((await db()).periods.some((p) => p.start === lone), 'al aceptar, se registra la menstruación de ese día')

    /* ── Calendario principal ── */
    await go('/dia-a-dia/calendario')
    check(await page.locator('[data-cycle="period"]').count() >= 1, 'Calendario: muestra los días de menstruación registrados')
    check(await page.locator('[data-cycle="predicted"]').count() >= 1 || await page.locator('[data-cycle="ovulation"]').count() >= 1, 'Calendario: muestra estimaciones con otra marca')
    check(await seen(page.getByText('Menstruación estimada (no es una certeza)')), 'Calendario: la leyenda aclara que la estimación no es certeza')
    check(await page.locator('[data-cycle]').first().evaluate((el) => !el.closest('[class*="truncate"]')), 'las marcas del ciclo son distintas de los eventos')

    /* ── Preferencias ── */
    await go('/bienestar/mi-ciclo')
    await page.getByLabel('Mostrar mis menstruaciones en el Calendario').uncheck()
    await go('/dia-a-dia/calendario')
    check(await page.locator('[data-cycle]').count() === 0, 'preferencia: ocultar el ciclo del Calendario funciona')
    await go('/bienestar/mi-ciclo')
    await page.getByLabel('Mostrar mis menstruaciones en el Calendario').check()
    await page.getByLabel(/Mostrar estimaciones/).uncheck()
    await go('/dia-a-dia/calendario')
    check(await page.locator('[data-cycle="period"]').count() >= 1 && await page.locator('[data-cycle="predicted"], [data-cycle="ovulation"]').count() === 0, 'preferencia: sin estimaciones, solo lo registrado')
    await go('/bienestar/mi-ciclo')
    check(!(await seen(page.getByText('Próxima menstruación · estimación'), 800)), 'sin estimaciones, el resumen no muestra la próxima menstruación')
    await page.getByLabel(/Mostrar estimaciones/).check()

    /* ── Mi día ── */
    await go('/dia-a-dia/mi-dia')
    const dayCard = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Mi ciclo' }) })
    check(await seen(dayCard.getByText('Fase menstrual')) && await seen(dayCard.getByText(/Día 1 · estimación/)), 'Mi día: muestra la fase estimada y el día del ciclo')
    await dayCard.getByRole('button', { name: 'Editar cómo me sentí' }).click()
    check(await seen(dlg().getByRole('heading', { name: '¿Cómo te sientes?' })), 'Mi día: abre el mismo registro diario (sin duplicar)')
    await dlg().getByRole('button', { name: 'Cancelar' }).click()

    /* ── Mi diario y Mis notas ── */
    await go('/bienestar/mi-ciclo')
    await page.getByRole('button', { name: 'Escribir en mi diario' }).first().click()
    check(await dlg().getByLabel('Título', { exact: true }).inputValue() === 'Día 1 · fase menstrual', 'Mi diario: la entrada propone el día y la fase')
    await dlg().getByLabel('Escribe').fill('Hoy me sentí con calma')
    await dlg().getByRole('button', { name: /^Guardar/ }).click()
    await page.waitForTimeout(400)
    await page.getByRole('button', { name: 'Guardar una observación' }).click()
    await dlg().getByLabel('Contenido').fill('Más sueño estos días')
    await dlg().getByRole('button', { name: /^Guardar/ }).click()
    await page.waitForTimeout(400)
    d = await db()
    check(d.journal.some((j) => j.title === 'Día 1 · fase menstrual' && j.tags?.includes('ciclo')), 'la reflexión queda en Mi diario con la etiqueta «ciclo»')
    check(d.notes.some((n) => n.tags?.includes('ciclo')), 'la observación queda en Mis notas con la etiqueta «ciclo»')
    await go('/bienestar/mi-ciclo?vista=historial')
    check(await seen(page.getByRole('button', { name: 'Día 1 · fase menstrual' })), 'Historial: muestra la reflexión del diario (un solo registro, visible en ambos lados)')
    check(await seen(page.getByText('Patrones por fase')) && await seen(page.getByText(/coincidencias, no causas/)), 'Historial: patrones por fase sin establecer causas')
    await page.getByRole('tab', { name: 'Últimos 3 ciclos' }).click()
    check(await seen(page.getByText('Duración de cada ciclo')), 'Historial: filtro de 3 / 6 / 12 ciclos')
    await go('/bienestar/diario')
    check(await seen(page.getByText('Día 1 · fase menstrual')), 'la reflexión aparece también en Mi diario')

    /* ── Las fases ── */
    await go('/bienestar/mi-ciclo?vista=fases')
    for (const f of ['menstrual', 'folicular', 'ovulatoria', 'lútea']) check(await seen(page.getByRole('heading', { name: `Fase ${f}` })), `Las fases: ${f}`)
    check(await seen(page.getByText('Tu fase estimada hoy · día 1')), 'Las fases: resalta la fase estimada de hoy')
    check(await seen(page.getByText(/su duración cambia de una persona a otra/)), 'Las fases: aclara que no son universales')

    /* ── Reinicio semanal ── */
    await go('/reinicio-semanal')
    const weekly = page.getByRole('region', { name: 'Bienestar y ciclo de la semana' })
    check(await seen(weekly), 'Reinicio semanal: incluye el resumen de bienestar y ciclo')
    await weekly.getByRole('button', { name: 'Ocultar' }).click()
    check(!(await seen(weekly, 800)), 'Reinicio semanal: se puede ocultar')
    await go('/bienestar/mi-ciclo')
    check(!(await page.getByLabel(/reinicio semanal/).isChecked()), 'la preferencia del reinicio semanal refleja el cambio')
    await page.getByLabel(/reinicio semanal/).check()

    /* ── Nunca entra en la cola de sincronización ── */
    await page.evaluate(() => new Promise((res) => {
      const r = indexedDB.open('casita-life-os-data')
      r.onsuccess = () => { const tx = r.result.transaction('meta', 'readwrite'); tx.objectStore('meta').put({ key: 'sync', value: { userId: 'qa', cursors: {} } }); tx.oncomplete = () => { r.result.close(); res() } }
    }))
    await go('/bienestar/mi-ciclo')
    await page.getByRole('button', { name: /Editar mi registro de hoy/ }).click()
    await dlg().getByRole('radio', { name: 'Energía: Medio' }).click()
    await dlg().getByRole('button', { name: 'Guardar', exact: true }).click()
    await page.waitForTimeout(400)
    await go('/dia-a-dia/pendientes')
    await page.getByRole('button', { name: /Nuevo pendiente|Nueva tarea|Pendiente/ }).first().click()
    await dlg().getByLabel('Pendiente', { exact: true }).fill('Prueba de cola')
    await dlg().getByRole('button', { name: /^Guardar/ }).click()
    await page.waitForTimeout(400)
    const outbox = await readStore(page, 'outbox')
    check(outbox.some((o) => o.collection === 'tasks'), 'con cuenta vinculada, lo demás sí entra en la cola de sincronización')
    check(!outbox.some((o) => ['periods', 'cycleDays'].includes(o.collection)), 'Mi ciclo nunca entra en la cola de sincronización')
    await page.evaluate(() => new Promise((res) => {
      const r = indexedDB.open('casita-life-os-data')
      r.onsuccess = () => { const tx = r.result.transaction(['meta', 'outbox'], 'readwrite'); tx.objectStore('meta').delete('sync'); tx.objectStore('outbox').clear(); tx.oncomplete = () => { r.result.close(); res() } }
    }))

    /* ── Copia de seguridad: exportar, borrar, importar ── */
    d = await db()
    const counts = { periods: d.periods.length, cycleDays: d.cycleDays.length }
    await go('/ajustes')
    const sec = page.locator('#mis-datos')
    check(await seen(sec.getByText(/Mi ciclo:.*nunca salen de este dispositivo/)), 'Privacidad: explica que Mi ciclo no se sincroniza')
    const [dl] = await Promise.all([page.waitForEvent('download'), sec.getByRole('button', { name: 'Exportar mis datos (JSON)' }).click()])
    const file = shots + 'ciclo-copia.json'
    await dl.saveAs(file)
    const backup = JSON.parse(fs.readFileSync(file, 'utf8'))
    check(backup.data.periods?.length === counts.periods && backup.data.cycleDays?.length === counts.cycleDays, 'la copia exportada incluye menstruaciones y registros diarios')
    await sec.getByRole('button', { name: 'Borrar toda mi información' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Borrar todo' }).click()
    await page.waitForTimeout(500)
    check(((await db()).periods?.length ?? 0) === 0, 'borrado completo')
    await sec.locator('input[type=file]').setInputFiles(file)
    await dlg().getByRole('button', { name: 'Combinar' }).click()
    await page.waitForTimeout(600)
    d = await db()
    check(d.periods.length === counts.periods && d.cycleDays.length === counts.cycleDays, 'importar la copia recupera Mi ciclo completo')
    await sec.locator('input[type=file]').setInputFiles(file)
    await dlg().getByRole('button', { name: 'Combinar' }).click()
    await page.waitForTimeout(600)
    d = await db()
    check(d.periods.length === counts.periods && d.cycleDays.length === counts.cycleDays, 'importarla otra vez no duplica')
    await page.reload(); await page.waitForTimeout(500)
    check((await db()).cycleDays.length === counts.cycleDays, 'tras importar y recargar, los datos siguen ahí')

    /* ── iPhone y iPad ── */
    for (const [name, opts] of [['iphone', devices['iPhone 13']], ['ipad', devices['iPad (gen 7)']]]) {
      const c2 = await browser.newContext(opts)
      const p2 = await c2.newPage()
      p2.on('pageerror', (e) => errors.push(`${name}: ${e.message}`))
      await p2.goto(base + '/')
      await clearAll(p2)
      const now = new Date().toISOString()
      for (const [i, n] of [-90, -61, -32, -3].entries()) await putRecord(p2, 'periods', { id: 'p' + i, start: add(T, n), end: i < 3 ? add(T, n + 4) : undefined, createdAt: now, updatedAt: now })
      for (let k = 0; k < 40; k += 3) await putRecord(p2, 'cycleDays', { id: 'd' + k, date: add(T, -k), energy: 1 + (k % 5), sleep: 1 + ((k + 2) % 5), mood: 1 + ((k + 4) % 5), bloating: k % 2, createdAt: now, updatedAt: now })
      await p2.reload()
      for (const v of ['', '?vista=calendario', '?vista=historial', '?vista=fases']) {
        await p2.goto(base + '/bienestar/mi-ciclo' + v); await p2.waitForTimeout(700)
        const overflow = await p2.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
        check(overflow <= 1, `${name}: Mi ciclo ${v.slice(7) || 'resumen'} sin desbordes horizontales`)
        await p2.screenshot({ path: `${shots}ciclo-${name}-${v.slice(7) || 'resumen'}.png`, fullPage: true })
      }
      await p2.goto(base + '/bienestar/mi-ciclo'); await p2.waitForTimeout(500)
      await p2.getByRole('button', { name: /registro de hoy|Registrar cómo me siento/ }).first().click()
      const box = await p2.getByRole('dialog').boundingBox()
      check(box && box.width <= p2.viewportSize().width + 1, `${name}: el registro diario cabe en la pantalla`)
      await c2.close()
    }
  } finally {
    check(errors.length === 0, 'sin errores de consola' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''))
    await browser.close()
    console.log(failures ? `Mi ciclo: ${failures} fallo(s)` : 'Mi ciclo: todo OK')
  }
})()
