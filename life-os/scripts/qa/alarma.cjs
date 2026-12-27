/*
 * QA de «Poner alarma»: aparece al crear y al abrir eventos, pendientes y citas;
 * arma un archivo iCalendar correcto; no ofrece alarmas que ya pasaron.
 * Que el Calendario del iPad lo reciba solo se puede comprobar en un iPad real.
 */
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { readData, clearAll } = require('./lib.cjs')
const base = (process.env.QA_URL || 'http://localhost:4173/') + '#'
const shots = process.env.QA_SHOTS || require('node:os').tmpdir() + '/'
let failures = 0
const check = (cond, msg) => { if (!cond) { failures++; process.exitCode = 1 } console.log((cond ? 'OK  ' : 'FAIL') + ' ' + msg) }
const unfold = (s) => s.replace(/\r\n /g, '')

async function run(ctx, label, tap, apple) {
  const page = await ctx.newPage()
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  const ok = (c, m) => check(c, `${label}: ${m}`)
  const click = (l) => (tap ? l.tap() : l.click())
  const go = async (r) => { await page.goto(base + r); await page.locator('main h1').first().waitFor(); await page.waitForTimeout(250) }
  const dlg = () => page.getByRole('dialog').last()
  const save = async () => { await click(dlg().getByRole('button', { name: 'Guardar', exact: true })); await page.getByRole('dialog').waitFor({ state: 'detached' }) }
  const alarmBtn = () => click(page.getByRole('button', { name: 'Poner alarma' }).last())
  const ics = async () => {
    if (apple) {
      const href = await dlg().getByRole('link', { name: 'Abrir en Safari' }).getAttribute('href')
      return unfold(Buffer.from(href.split('#')[1], 'base64url').toString('utf8'))
    }
    const wait = page.waitForEvent('download')
    await click(dlg().getByRole('button', { name: 'Descargar para mi calendario' }))
    const d = await wait
    if (!d.suggestedFilename().endsWith('.ics')) return ''
    return unfold(fs.readFileSync(await d.path(), 'utf8'))
  }
  const newEvent = async (f) => {
    await click(page.getByRole('button', { name: 'Nuevo evento', exact: true }))
    await dlg().getByLabel('Evento o cita').fill(f.title); await dlg().getByLabel('Fecha', { exact: true }).fill(f.date)
    if (f.time) await dlg().getByLabel('Hora de inicio').fill(f.time)
    if (f.place) await dlg().getByLabel('Lugar').fill(f.place)
    if (f.repeat) await dlg().getByLabel('Se repite').selectOption(f.repeat)
    await save()
  }

  await go('/'); await clearAll(page)
  await go('/dia-a-dia/calendario')
  await newEvent({ title: 'Cita, con la dermatóloga', date: '2026-12-23', time: '15:00', place: 'Clínica; piso 3' })
  await alarmBtn()
  ok(await dlg().getByText('Te avisa el miércoles, 23 de diciembre de 2026, 2:30').isVisible(), 'al crear un evento ofrece la alarma y dice cuándo sonará')
  await page.screenshot({ path: `${shots}alarma-${label}.png` })
  ok(await page.evaluate(() => document.activeElement?.tagName) === 'BUTTON', 'el teclado no salta solo al abrirla')
  let c = await ics()
  ok(c.includes('DTSTART:20261223T150000\r\n') && c.includes('DTEND:20261223T160000\r\n') && c.includes('TRIGGER:-PT30M\r\n'), 'el archivo lleva hora de inicio, fin y aviso')
  ok(c.includes('SUMMARY:Cita\\, con la dermatóloga\r\n') && c.includes('LOCATION:Clínica\\; piso 3\r\n'), 'tildes, comas y puntos y comas bien escritos')
  await click(dlg().getByRole('radio', { name: '1 día antes' }))
  await dlg().getByLabel('Lo que dirá el aviso').fill('Cita')
  c = await ics()
  ok(c.includes('TRIGGER:-PT1440M\r\n') && c.includes('SUMMARY:Cita\r\n') && !c.includes('dermat'), 'cambia el momento y el texto (más discreto si se quiere)')
  if (apple) {
    await page.evaluate(() => { navigator.canShare = () => true; navigator.share = async (d) => { window.__shared = [d.files[0].name, d.files[0].type, await d.files[0].text()] } })
    await click(dlg().getByRole('button', { name: 'Compartir archivo' }))
    await page.waitForFunction(() => window.__shared)
    const s = await page.evaluate(() => window.__shared)
    ok(s[0] === 'alarma-casita.ics' && s[1] === 'text/calendar' && unfold(s[2]).includes('SUMMARY:Cita\r\n'), 'también se puede compartir el archivo')
    // La página que se abre en Safari
    await page.evaluate(() => { navigator.clipboard.writeText = async (t) => { window.__copied = t } })
    await click(dlg().getByRole('button', { name: 'Copiar enlace' }))
    await page.waitForFunction(() => window.__copied)
    const url = await page.evaluate(() => window.__copied)
    const href = await dlg().getByRole('link', { name: 'Abrir en Safari' }).getAttribute('href')
    ok(href.replace(/^x-safari-/, '') === url && url.startsWith(base.slice(0, -1) + 'alarma.html#'), 'el botón y el enlace copiado llevan a la misma página')
    const tab = await ctx.newPage()
    const sent = []
    tab.on('request', (r) => sent.push(r.url()))
    tab.on('pageerror', (e) => errors.push(e.message))
    await tab.goto(url)
    ok(await tab.getByRole('heading', { name: 'Cita', exact: true }).isVisible(), 'la página muestra qué alarma es')
    ok(!tab.url().includes('#'), 'el nombre de la cita no queda en el historial')
    const wait = tab.waitForEvent('download')
    await click(tab.getByRole('button', { name: 'Añadir al Calendario' }))
    ok(unfold(fs.readFileSync(await (await wait).path(), 'utf8')) === c, 'el botón entrega la misma alarma al dispositivo')
    ok(sent.every((u) => u.startsWith('blob:') || u.split('#')[0] === url.split('#')[0]), 'no se envía nada a ningún otro lado')
    await tab.screenshot({ path: `${shots}alarma-safari-${label}.png` })
    await tab.goto('about:blank'); await tab.goto(url.split('#')[0])
    ok(await tab.getByText('Este enlace no trae una alarma').isVisible(), 'sin alarma lo dice y no muestra el botón')
    await tab.close()
  }
  await click(dlg().getByRole('button', { name: 'Cerrar' }).last())

  // Aviso que ya pasó (son las 10:00 del 21)
  await newEvent({ title: 'Café', date: '2026-12-21', time: '10:20' })
  await alarmBtn()
  ok(await dlg().getByText('Ese momento ya pasó').isVisible() && (await dlg().getByText(/Abrir en Safari|Descargar para/).count()) === 0, 'no deja poner un aviso que ya pasó')
  await click(dlg().getByRole('radio', { name: '10 min antes' }))
  ok((await ics()).includes('TRIGGER:-PT10M'), 'con un aviso más cercano sí')
  await click(dlg().getByRole('button', { name: 'Cerrar' }).last())

  // Serie mensual el 31, de todo el día
  await newEvent({ title: 'Pagar arriendo', date: '2026-12-31', repeat: 'mensual' })
  await alarmBtn()
  await click(dlg().getByRole('radio', { name: 'Un día antes' })); await dlg().getByLabel('A las').fill('18:30')
  ok(await dlg().getByText('Te avisa cada vez, empezando el miércoles, 30 de diciembre de 2026, 6:30').isVisible(), 'en una serie dice que avisa cada vez')
  c = await ics()
  ok(c.includes('DTSTART;VALUE=DATE:20261231\r\n') && c.includes('RRULE:FREQ=MONTHLY;BYMONTHDAY=28,29,30,31;BYSETPOS=-1\r\n') && c.includes('TRIGGER:-PT330M\r\n'), 'serie de todo el día con su repetición y su hora')
  await click(dlg().getByRole('button', { name: 'Cerrar' }).last())

  // Pasado: no ofrece alarma
  await newEvent({ title: 'Ya fue', date: '2026-12-10' })
  await page.getByText('Evento guardado.').last().waitFor()
  await page.locator('[role=gridcell][data-date="2026-12-10"]')[tap ? 'tap' : 'click']({ position: { x: 12, y: 12 } })
  await click(page.locator('aside').getByRole('button', { name: /Ya fue/ }).first())
  ok((await dlg().getByRole('button', { name: 'Eliminar' }).count()) === 1 && (await dlg().getByRole('button', { name: 'Poner alarma' }).count()) === 0, 'algo que ya pasó no ofrece alarma')
  await click(dlg().getByRole('button', { name: 'Cancelar' }))

  // Desde un evento guardado
  await page.locator('[role=gridcell][data-date="2026-12-23"]')[tap ? 'tap' : 'click']({ position: { x: 12, y: 12 } })
  await click(page.locator('aside').getByRole('button', { name: /dermatóloga/ }).first())
  await click(dlg().getByRole('button', { name: 'Poner alarma' }))
  ok((await ics()).includes('DTSTART:20261223T150000'), 'también desde un evento que ya existía')
  await page.keyboard.press('Escape'); await page.waitForTimeout(100)
  ok((await page.getByRole('dialog').count()) === 1, 'al cerrar la alarma se vuelve al evento')
  await click(dlg().getByRole('button', { name: 'Cancelar' }))

  // Pendiente
  await go('/dia-a-dia/pendientes')
  await click(page.getByRole('button', { name: /Nuevo pendiente/ }).first())
  await dlg().getByLabel('Pendiente', { exact: true }).fill('Llamar al banco'); await dlg().getByLabel('Fecha límite').fill('2026-12-22')
  await save(); await alarmBtn()
  ok((await ics()).includes('TRIGGER:PT540M\r\n'), 'un pendiente avisa ese día a las 9')
  await click(dlg().getByRole('button', { name: 'Cerrar' }).last())
  // Cita de salud; un medicamento no lleva alarma
  await go('/bienestar/salud')
  for (const [title, kind] of [['Control anual', 'Control'], ['Vitamina D', 'Medicamento']]) {
    await click(page.getByRole('button', { name: /Nuev[oa] (registro|cita)/ }).first())
    await dlg().getByLabel('Tipo').selectOption(kind)
    await dlg().getByLabel('Registro', { exact: true }).fill(title); await dlg().getByLabel('Fecha', { exact: true }).fill('2026-12-29')
    if (kind === 'Control') await dlg().getByLabel('Hora', { exact: true }).fill('08:00')
    await save()
    const last = page.getByText('Registro de salud guardado.').last(); await last.waitFor()
    if (kind === 'Control') {
      await alarmBtn(); c = await ics()
      ok(c.includes('DTSTART:20261229T080000') && c.includes('SUMMARY:Control anual'), 'una cita de salud también')
      await click(dlg().getByRole('button', { name: 'Cerrar' }).last())
      await page.getByRole('button', { name: 'Poner alarma' }).waitFor({ state: 'detached', timeout: 10000 })
    } else ok((await page.getByRole('button', { name: 'Poner alarma' }).count()) === 0, 'un medicamento registrado no la ofrece')
  }
  ok(!JSON.stringify(await readData(page)).includes('alarma'), 'no guarda en Casita una alarma que no puede comprobar')
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'nada se sale de la pantalla')
  ok(!errors.length, `sin errores en consola${errors.length ? ': ' + errors.join(' | ') : ''}`)
}

;(async () => {
  const browser = await chromium.launch()
  await Promise.all([
    ['escritorio', { viewport: { width: 1366, height: 900 } }, false, false],
    ['iPad', devices['iPad (gen 7)'], true, true],
    ['iPhone', devices['iPhone 13'], true, true],
  ].map(async ([label, opts, tap, apple]) => {
    const ctx = await browser.newContext({ ...opts, acceptDownloads: true })
    await ctx.clock.setFixedTime(new Date(2026, 11, 21, 10))
    await run(ctx, label, tap, apple).catch((e) => check(false, `${label}: excepción ${e.message}`))
    await ctx.close()
  }))
  await browser.close()
  console.log(failures ? `\n${failures} fallos` : '\nAlarma: todo OK')
})()
