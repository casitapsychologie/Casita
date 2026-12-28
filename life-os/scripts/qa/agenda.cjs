/*
 * QA de la agenda: botón «Eliminar» visible y que de verdad borra (eventos,
 * pendientes y series), planes de varios días con franja de color en el
 * calendario, validaciones de fechas, stickers del día y del evento,
 * sugerencias del mes, persistencia al recargar y vista de iPad y iPhone.
 * La fecha se fija en el 21 de diciembre de 2026 para que las sugerencias sean estables.
 */
const { chromium, devices } = require('playwright')
const { readData, clearAll } = require('./lib.cjs')

const ROOT = process.env.QA_URL || 'http://localhost:4173/'
const base = ROOT + '#'
const shots = process.env.QA_SHOTS || require('node:os').tmpdir() + '/'
const NOW = new Date(2026, 11, 21, 10, 0, 0)

let failures = 0
const check = (cond, msg) => { if (!cond) { failures++; process.exitCode = 1 } console.log((cond ? 'OK  ' : 'FAIL') + ' ' + msg) }
const seen = (loc, ms = 4000) => loc.first().waitFor({ timeout: ms }).then(() => true, () => false)

async function run(ctx, label, tap) {
  const page = await ctx.newPage()
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  const click = (loc) => (tap ? loc.tap() : loc.click())
  // Se toca la esquina del número del día: el centro puede estar cubierto por una franja
  const pickDay = (d) => { const l = page.locator(`[data-date="${d}"]`); return tap ? l.tap({ position: { x: 12, y: 12 } }) : l.click({ position: { x: 12, y: 12 } }) }
  const go = async (r) => { await page.goto(base + r); await page.locator('main h1').first().waitFor({ timeout: 8000 }).catch(() => {}); await page.waitForTimeout(300) }
  const dlg = () => page.getByRole('dialog').last()
  const db = () => readData(page)
  const newEvent = async (fields) => {
    await click(page.getByRole('button', { name: 'Nuevo evento' }))
    const d = dlg()
    await d.getByLabel('Evento o cita').fill(fields.title)
    await d.getByLabel('Fecha', { exact: true }).fill(fields.date)
    if (fields.endDate) await d.getByLabel('Hasta (último día)').fill(fields.endDate)
    if (fields.repeat) await d.getByLabel('Se repite').selectOption(fields.repeat)
    if (fields.color) await click(d.getByRole('radio', { name: fields.color }))
    if (fields.sticker) {
      await click(d.getByRole('button', { name: 'Elegir sticker' }))
      if (fields.stickerTab) await click(d.getByRole('tab', { name: fields.stickerTab }))
      await click(d.getByRole('button', { name: fields.sticker, exact: true }))
    }
    await click(d.getByRole('button', { name: 'Guardar', exact: true }))
    await page.waitForTimeout(350)
  }

  console.log(`\n— ${label} —`)
  await go('/')
  await clearAll(page)
  await page.reload()

  /* ── Borrar: el botón se ve con su nombre y borra de verdad ── */
  await go('/dia-a-dia/calendario')
  await newEvent({ title: 'Cita equivocada', date: '2026-12-21' })
  check((await db()).events?.length === 1, `${label}: evento creado`)
  await click(page.locator('aside').getByRole('button', { name: /Cita equivocada/ }))
  const del = dlg().getByRole('button', { name: 'Eliminar', exact: true })
  check(await seen(del), `${label}: el editor muestra el botón «Eliminar» con texto`)
  check((await del.innerText()).includes('Eliminar'), `${label}: el botón dice «Eliminar» (no es solo un ícono)`)
  await click(del)
  await click(page.getByRole('dialog').filter({ hasText: '¿Eliminar este registro?' }).getByRole('button', { name: 'Eliminar' }))
  await page.waitForTimeout(400)
  check(!(await db()).events?.length, `${label}: el evento se eliminó`)
  check(!(await page.locator('aside').getByRole('button', { name: /Cita equivocada/ }).count()), `${label}: ya no aparece en el día`)

  // Pendiente creado en Mi día
  await go('/dia-a-dia/mi-dia')
  const quick = page.getByPlaceholder(/pendiente/i).first()
  await quick.fill('Pendiente equivocado')
  await quick.press('Enter')
  await page.waitForTimeout(400)
  check((await db()).tasks?.length === 1, `${label}: pendiente creado`)
  await click(page.getByRole('button', { name: /Pendiente equivocado/ }).first())
  await click(dlg().getByRole('button', { name: 'Eliminar', exact: true }))
  await click(page.getByRole('dialog').filter({ hasText: '¿Eliminar este registro?' }).getByRole('button', { name: 'Eliminar' }))
  await page.waitForTimeout(400)
  check(!(await db()).tasks?.length, `${label}: el pendiente se eliminó`)

  // Serie que se repite: abrir una repetición y borrar la serie
  await go('/dia-a-dia/calendario')
  await newEvent({ title: 'Clase semanal', date: '2026-12-01', repeat: 'semanal' })
  await pickDay('2026-12-15')
  await click(page.locator('aside').getByRole('button', { name: /Clase semanal/ }))
  await click(dlg().getByRole('button', { name: 'Eliminar', exact: true }))
  await click(page.getByRole('dialog').filter({ hasText: '¿Eliminar este registro?' }).getByRole('button', { name: 'Eliminar' }))
  await page.waitForTimeout(400)
  check(!(await db()).events?.length, `${label}: una serie se borra desde cualquiera de sus repeticiones`)
  check(!(await page.locator('[data-date="2026-12-22"]').getAttribute('aria-label')).includes('elemento'), `${label}: la serie desaparece del calendario`)

  /* ── Planes de varios días con color ── */
  await click(page.getByRole('button', { name: 'Nuevo evento' }))
  await dlg().getByLabel('Evento o cita').fill('Al revés')
  await dlg().getByLabel('Fecha', { exact: true }).fill('2026-12-20')
  await dlg().getByLabel('Hasta (último día)').fill('2026-12-18')
  await click(dlg().getByRole('button', { name: 'Guardar', exact: true }))
  check(await seen(dlg().getByText('No puede ser antes de la fecha de inicio.')), `${label}: el último día no puede ser antes del primero`)
  check(!(await db()).events?.length, `${label}: con fechas al revés no se guarda nada`)
  await dlg().getByLabel('Hasta (último día)').fill('2026-12-20')
  await click(dlg().getByRole('button', { name: 'Guardar', exact: true }))
  await page.waitForTimeout(350)
  let ev = (await db()).events?.find((e) => e.title === 'Al revés')
  check(ev && !ev.endDate, `${label}: si el último día es el mismo, queda como evento de un día`)

  await newEvent({ title: 'Vacaciones', date: '2026-12-18', endDate: '2026-12-25', color: 'Amarillo', sticker: 'Vacaciones de playa', stickerTab: 'Estaciones' })
  await newEvent({ title: 'Viaje de fin de semana', date: '2026-12-11', endDate: '2026-12-13', color: 'Coral' })
  ev = (await db()).events?.find((e) => e.title === 'Vacaciones')
  check(ev?.endDate === '2026-12-25' && ev?.color === 'amarillo' && ev?.sticker === 'playa', `${label}: se guardan último día, color y sticker`)
  check((await db()).events?.length === 3, `${label}: un plan de varios días es un solo registro (no se duplica)`)

  const bands = page.locator(`[data-band="${ev.id}"]`)
  check((await bands.count()) === 2, `${label}: las vacaciones se ven como franja en las dos semanas que cubren`)
  const bg = await bands.first().evaluate((el) => getComputedStyle(el).backgroundColor)
  check(bg === 'rgb(251, 231, 161)', `${label}: la franja es amarilla (${bg})`)
  check((await bands.first().innerText()).includes('Vacaciones'), `${label}: la franja dice «Vacaciones»`)
  check(await bands.first().locator('[data-sticker="playa"]').count() === 1, `${label}: la franja lleva su sticker`)
  const b1 = await bands.nth(0).boundingBox()
  const c18 = await page.locator('[data-date="2026-12-18"]').boundingBox()
  const c20 = await page.locator('[data-date="2026-12-20"]').boundingBox()
  check(b1 && Math.abs(b1.x - c18.x) < 8 && Math.abs(b1.x + b1.width - (c20.x + c20.width)) < 8, `${label}: la primera franja va del viernes 18 al domingo 20`)
  const b2 = await bands.nth(1).boundingBox()
  const c21 = await page.locator('[data-date="2026-12-21"]').boundingBox()
  const c25 = await page.locator('[data-date="2026-12-25"]').boundingBox()
  check(b2 && Math.abs(b2.x - c21.x) < 8 && Math.abs(b2.x + b2.width - (c25.x + c25.width)) < 8, `${label}: la segunda franja va del lunes 21 al viernes 25`)
  check((await page.locator('[data-date="2026-12-23"]').getAttribute('aria-label')).includes('1 elementos'), `${label}: cada día cubierto cuenta el plan`)
  check(!(await page.locator('[data-date="2026-12-26"]').getAttribute('aria-label')).includes('elementos'), `${label}: el día siguiente al último queda libre`)
  check((await page.locator('[data-band]').count()) === 3, `${label}: el viaje de fin de semana también es una franja`)

  await pickDay('2026-12-23')
  check(await seen(page.locator('aside').getByText(/día 6 de 8/)), `${label}: el día elegido dice «día 6 de 8»`)
  await click(bands.nth(1))
  check(await seen(dlg().getByText('Editar evento')), `${label}: tocar la franja abre el evento`)
  await click(dlg().getByRole('button', { name: 'Cancelar' }))

  // Semana y día
  await click(page.getByRole('tab', { name: 'Semana' }))
  check(await seen(page.locator('[data-view="semana"]').getByText(/Vacaciones\s*\(6\/8\)/)), `${label}: vista semanal muestra el plan con su día (6/8)`)
  await click(page.getByRole('tab', { name: 'Mes' }))

  // Inicio: un plan de varios días aparece una sola vez en «próximos»
  await go('/')
  const vacHome = await page.locator('main').getByText('Vacaciones', { exact: true }).count()
  check(vacHome === 1, `${label}: en Inicio las vacaciones aparecen una vez, no un día por día (${vacHome})`)

  /* ── Stickers del día ── */
  await go('/dia-a-dia/mi-dia')
  await click(page.getByRole('button', { name: 'Poner stickers' }))
  const pk = dlg()
  check(await seen(pk.getByText(/Se acerca: Nochebuena \(24 de dic\)/)), `${label}: el selector avisa de las fechas que se acercan`)
  check(await pk.getByRole('button', { name: 'Velitas de colores' }).count() === 1 && await pk.getByRole('button', { name: 'Arbolito de Navidad' }).count() === 1, `${label}: «Este mes» sugiere stickers de diciembre`)
  check(!(await pk.getByRole('button', { name: 'Calabaza de Halloween' }).count()), `${label}: «Este mes» no sugiere Halloween en diciembre`)
  await click(pk.getByRole('button', { name: 'Velitas de colores' }))
  await click(pk.getByRole('tab', { name: 'Frases', exact: true }))
  await click(pk.getByRole('button', { name: 'Hoy estoy divina' }))
  await click(pk.getByRole('button', { name: 'Este día está una mierda' }))
  check((await pk.getByRole('button', { name: 'Hoy estoy divina' }).getAttribute('aria-pressed')) === 'true', `${label}: el sticker elegido queda marcado`)
  await click(pk.getByRole('button', { name: 'Este día está una mierda' }))
  await click(pk.getByRole('button', { name: 'Listo' }))
  await page.waitForTimeout(300)
  let pageRec = (await db()).dailyPages?.find((p) => p.date === '2026-12-21')
  check(JSON.stringify(pageRec?.stickers) === JSON.stringify(['velitas', 'frase-divina']), `${label}: se guardan los stickers del día (y se puede quitar uno)`)
  check((await page.locator('[data-day-stickers] [data-sticker]').count()) === 2, `${label}: Mi día muestra los dos stickers`)
  await page.reload()
  await seen(page.locator('[data-day-stickers] [data-sticker]').nth(1))
  check((await page.locator('[data-day-stickers] [data-sticker]').count()) === 2, `${label}: los stickers siguen después de recargar`)

  // Máximo por día
  await click(page.getByRole('button', { name: 'Cambiar stickers' }))
  // Ya hay 2: se intenta poner 19 más
  let added = 0
  for (const t of ['Planes y momentos', 'Fechas que celebramos', 'Estaciones']) {
    await click(dlg().getByRole('tab', { name: t }))
    const free = dlg().getByRole('list', { name: 'Stickers', exact: true }).locator('button[aria-pressed="false"]')
    while (added < 19 && await free.count()) { await click(free.first()); added++; await page.waitForTimeout(40) }
  }
  check(await seen(page.getByText(/Caben hasta 20 stickers por día/)), `${label}: avisa cuando ya hay 20 stickers`)
  pageRec = (await db()).dailyPages?.find((p) => p.date === '2026-12-21')
  check(pageRec?.stickers?.length === 20, `${label}: nunca guarda más de 20`)
  check((await db()).dailyPages?.filter((p) => p.date === '2026-12-21').length === 1, `${label}: una sola página por día (sin duplicados)`)
  await click(dlg().getByRole('button', { name: 'Listo' }))

  // En el calendario
  await go('/dia-a-dia/calendario')
  check((await page.locator('[data-date="2026-12-21"] [data-cell-stickers] [data-sticker]').count()) === 2, `${label}: el día del calendario muestra sus stickers`)
  check((await page.locator('[data-date="2026-12-21"]').getAttribute('aria-label')).includes('stickers: Velitas de colores'), `${label}: los stickers se anuncian al lector de pantalla`)

  // Quitar el sticker de un evento
  await click(page.locator(`[data-band="${ev.id}"]`).first())
  await click(dlg().getByRole('button', { name: /Quitar «Vacaciones de playa»/ }))
  await click(dlg().getByRole('radio', { name: 'Sin color' }))
  await click(dlg().getByRole('button', { name: 'Guardar', exact: true }))
  await page.waitForTimeout(350)
  ev = (await db()).events?.find((e) => e.title === 'Vacaciones')
  check(ev && !ev.sticker && !ev.color, `${label}: se puede quitar el sticker y el color de un evento`)

  await page.screenshot({ path: `${shots}agenda-${label}.png`, fullPage: false })
  check(!errors.length, `${label}: sin errores en consola${errors.length ? ': ' + errors.join(' | ') : ''}`)
  await page.close()
}

;(async () => {
  const browser = await chromium.launch()
  try {
    // Cada dispositivo es un contexto aparte: van a la vez
    await Promise.all([
      ['escritorio', { viewport: { width: 1366, height: 900 } }, false],
      ['iPad', devices['iPad (gen 7)'], true],
      ['iPhone', devices['iPhone 13'], true],
    ].map(async ([label, opts, tap]) => {
      const ctx = await browser.newContext(opts)
      await ctx.clock.setFixedTime(NOW)
      await run(ctx, label, tap)
      await ctx.close()
    }))
  } catch (e) {
    failures++
    process.exitCode = 1
    console.log('FAIL excepción: ' + e.message)
  } finally {
    await browser.close()
  }
  console.log(failures ? `\n${failures} fallos` : '\nAgenda: todo OK')
})()
