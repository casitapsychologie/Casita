/*
 * QA de las fotos del calendario: agregar varias, miniaturas en las vistas de
 * mes y semana, abrir en grande, límite por día, quitar (y que se borre el
 * archivo), persistencia, convivencia con stickers y franjas, y álbum del mes.
 */
const { chromium, devices } = require('playwright')
const { readData, clearAll } = require('./lib.cjs')

const ROOT = process.env.QA_URL || 'http://localhost:4173/'
const base = ROOT + '#'
const shots = process.env.QA_SHOTS || require('node:os').tmpdir() + '/'
let failures = 0
const check = (cond, msg) => { if (!cond) { failures++; process.exitCode = 1 } console.log((cond ? 'OK  ' : 'FAIL') + ' ' + msg) }

/** Fotos de prueba: paisajes dibujados, grandes como los de un teléfono. */
async function makePhotos(browser) {
  const page = await browser.newPage()
  const urls = await page.evaluate(() => [[3000, 2000], [2000, 3000], [1200, 1200], [900, 600], [600, 900], [800, 800], [700, 500]].map(([w, h], i) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h
    const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, `hsl(${200 + i * 25} 60% 75%)`); g.addColorStop(1, `hsl(${20 + i * 30} 70% 75%)`)
    x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff3c4'; x.beginPath(); x.arc(w * 0.65, h * 0.3, w * 0.1, 0, 7); x.fill()
    x.fillStyle = `hsl(${100 + i * 20} 25% 40%)`; x.beginPath(); x.moveTo(0, h); x.lineTo(w * 0.35, h * 0.45); x.lineTo(w * 0.6, h * 0.8); x.lineTo(w * 0.8, h * 0.6); x.lineTo(w, h); x.fill()
    return c.toDataURL('image/jpeg', 0.8)
  }))
  await page.close()
  return urls.map((u, i) => ({ name: `foto${i}.jpg`, mimeType: 'image/jpeg', buffer: Buffer.from(u.split(',')[1], 'base64') }))
}

const photoKeys = (page) => page.evaluate(() => new Promise((res, rej) => {
  const r = indexedDB.open('casita-life-os')
  r.onerror = () => rej(r.error)
  r.onsuccess = () => {
    const db = r.result
    if (!db.objectStoreNames.contains('photos')) { db.close(); return res([]) }
    const q = db.transaction('photos').objectStore('photos').getAllKeys(); q.onsuccess = () => { db.close(); res(q.result) }
  }
}))

async function run(ctx, label, tap, photos) {
  const page = await ctx.newPage()
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  const ok = (c, m) => check(c, `${label}: ${m}`)
  const click = (l) => (tap ? l.tap() : l.click())
  const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await fn()) return true; await page.waitForTimeout(80) } return false }
  const go = async (r) => { await page.goto(base + r); await page.locator('main h1').first().waitFor() ; await page.waitForTimeout(250) }
  const cell = (d) => page.locator(`[role=gridcell][data-date="${d}"]`)
  const pick = (d) => (tap ? cell(d).tap({ position: { x: 12, y: 12 } }) : cell(d).click({ position: { x: 12, y: 12 } }))
  const tray = page.locator('[data-day-photos]')
  const add = (files) => tray.locator('input[type=file]').setInputFiles(files)
  const day = async (d) => (await readData(page)).dailyPages?.filter((p) => p.date === d) ?? []
  const loaded = (l) => l.evaluateAll((els) => els.length > 0 && els.every((e) => e.complete && e.naturalWidth > 0))

  await go('/'); await clearAll(page)
  await go('/dia-a-dia/calendario')
  await pick('2026-12-15')
  // El botón abre de verdad el selector de fotos
  const chooser = page.waitForEvent('filechooser')
  await click(tray.getByRole('button', { name: 'Poner fotos' }))
  const fc = await chooser
  ok(fc.isMultiple(), '«Poner fotos» abre la galería y deja escoger varias')
  await fc.setFiles([photos[0]])
  ok(await until(async () => (await day('2026-12-15'))[0]?.photos?.length === 1), 'la foto queda guardada en su día')
  const mini = cell('2026-12-15').locator('[data-cell-photos] img')
  ok(await until(async () => (await mini.count()) === 1 && loaded(mini)), 'la foto chiquita se ve en la casilla del día')
  ok((await mini.first().evaluate((e) => Math.max(e.naturalWidth, e.naturalHeight))) === 320, 'la casilla usa la miniatura liviana, no la foto grande')
  const box = await cell('2026-12-15').boundingBox(), mb = await mini.first().boundingBox()
  ok(mb.x >= box.x && mb.x + mb.width <= box.x + box.width + 1 && mb.y + mb.height <= box.y + box.height + 1, 'la miniatura cabe dentro de la casilla')
  ok((await cell('2026-12-15').getAttribute('aria-label')).includes('1 foto'), 'el lector de pantalla anuncia la foto')

  await add([photos[1], photos[2]])
  ok(await until(async () => (await day('2026-12-15'))[0]?.photos?.length === 3), 'se agregan varias a la vez sin perder la anterior')
  ok(await cell('2026-12-15').locator('[data-cell-photos]').getByText(label === 'iPhone' ? '+2' : '+1', { exact: true }).isVisible(), 'la casilla dice cuántas más hay')

  const badge = await cell('2026-12-15').locator('[data-cell-photos]').getByText(label === 'iPhone' ? '+2' : '+1', { exact: true }).boundingBox()
  ok(badge.x + badge.width <= box.x + box.width, 'el «+» no se sale de la casilla')

  // Límite
  await add(photos.slice(3))
  ok(await page.getByText('Caben hasta 6 fotos por día.').first().waitFor().then(() => true, () => false), 'avisa al pasar de 6')
  ok(await until(async () => (await day('2026-12-15'))[0]?.photos?.length === 6), 'guarda las que caben (6)')
  ok((await day('2026-12-15')).length === 1, 'una sola página por día (sin duplicados)')
  ok(await until(async () => (await tray.getByRole('button', { name: /fotos|Guardando/ }).count()) === 0), 'con 6 fotos ya no ofrece agregar más')

  // Ver en grande y quitar
  await click(tray.getByRole('button', { name: 'Ver foto 1 de 6' }))
  const dlg = page.getByRole('dialog').first()
  const big = dlg.locator('img')
  ok(await until(async () => (await big.count()) === 1 && loaded(big)), 'se abre en grande')
  ok((await big.evaluate((e) => e.naturalWidth)) === 1600, 'en grande usa la foto de buena calidad')
  await click(dlg.getByRole('button', { name: 'Foto siguiente' }))
  ok(await dlg.getByText('Foto 2 de 6').isVisible(), 'pasa a la siguiente')
  await until(() => loaded(big))
  await page.screenshot({ path: `${shots}fotos-grande-${label}.png` })
  const gone = (await day('2026-12-15'))[0].photos[1]
  await click(dlg.getByRole('button', { name: 'Quitar foto' }))
  await click(page.getByRole('dialog').last().getByRole('button', { name: 'Cancelar' }))
  ok((await day('2026-12-15'))[0].photos.length === 6, 'cancelar no borra nada')
  await click(dlg.getByRole('button', { name: 'Quitar foto' }))
  await click(page.getByRole('dialog').last().getByRole('button', { name: 'Quitar foto' }))
  ok(await until(async () => (await day('2026-12-15'))[0].photos.length === 5), 'quitar borra solo esa foto')
  ok(await until(async () => !(await photoKeys(page)).some((k) => k.startsWith(gone))), 'el archivo y su miniatura también se borran del dispositivo')
  ok((await page.getByRole('dialog').count()) === 0, 'el visor se cierra al quitarla')

  // Un archivo que no es imagen
  await pick('2026-12-16')
  await add([{ name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('hola') }])
  ok(await page.getByText('El archivo debe ser una imagen.').first().waitFor().then(() => true, () => false), 'rechaza lo que no es una foto')
  ok(!(await day('2026-12-16')).length, 'y no crea nada')

  // Con franja, eventos y stickers en el mismo día
  const mk = async (title, date, end) => {
    await click(page.getByRole('button', { name: 'Nuevo evento', exact: true }))
    const d = page.getByRole('dialog').last()
    await d.getByLabel('Evento o cita').fill(title); await d.getByLabel('Fecha', { exact: true }).fill(date)
    if (end) await d.getByLabel('Hasta (último día)').fill(end)
    await click(d.getByRole('button', { name: 'Guardar', exact: true })); await d.waitFor({ state: 'detached' })
  }
  await mk('Paseo a la playa', '2026-12-22', '2026-12-24')
  await mk('Almuerzo', '2026-12-23')
  await pick('2026-12-23')
  await add([photos[0], photos[1]])
  ok(await until(async () => (await day('2026-12-23'))[0]?.photos?.length === 2), 'fotos en un día con planes')
  await click(page.locator('[data-day-stickers]').getByRole('button', { name: 'Poner stickers' }))
  await click(page.getByRole('dialog').last().getByRole('button', { name: 'Las doce uvas' }))
  await click(page.getByRole('dialog').last().getByRole('button', { name: 'Listo' }))
  ok(await until(async () => { const [p] = await day('2026-12-23'); return p?.stickers?.length === 1 && p.photos.length === 2 }), 'stickers y fotos conviven en el mismo día')
  const m2 = cell('2026-12-23').locator('[data-cell-photos] img').first()
  await until(() => loaded(m2))
  const pb = await m2.boundingBox(), sb = await cell('2026-12-23').locator('[data-cell-stickers] [data-sticker]').first().boundingBox(), bb = await page.locator('[data-band]').first().boundingBox()
  const apart = (a, b) => a.x + a.width <= b.x + 2 || b.x + b.width <= a.x + 2 || a.y + a.height <= b.y + 2 || b.y + b.height <= a.y + 2
  ok(apart(pb, sb) && apart(pb, bb), 'la foto no tapa ni el sticker ni la franja')

  // Persistencia y otras vistas
  await page.reload(); await page.locator('main h1').first().waitFor()
  ok(await until(async () => (await mini.count()) >= 1 && loaded(mini)), 'siguen ahí al volver a abrir')
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${shots}fotos-mes-${label}.png`, fullPage: true })
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'nada se sale de la pantalla')
  await pick('2026-12-23')
  await click(page.getByRole('tab', { name: 'Semana' }))
  const wk = page.locator('[data-view=semana] [data-cell-photos] img')
  ok(await until(async () => (await wk.count()) === 2 && loaded(wk.first().locator('xpath=.'))), 'también se ven en la vista de semana')
  await click(page.getByRole('tab', { name: 'Día' }))
  ok((await tray.getByRole('button', { name: /Ver foto/ }).count()) === 2, 'y en la vista de día')

  await go('/album-del-mes?mes=2026-12')
  ok(await until(async () => (await page.locator('main img[alt="Foto del día"]').count()) === 7), 'entran al álbum del mes')
  ok(!errors.length, `sin errores en consola${errors.length ? ': ' + errors.join(' | ') : ''}`)
  await page.close()
}

;(async () => {
  const browser = await chromium.launch()
  try {
    const photos = await makePhotos(browser)
    const all = await Promise.allSettled([
      ['escritorio', { viewport: { width: 1366, height: 900 } }, false],
      ['iPad', devices['iPad (gen 7)'], true],
      ['iPhone', devices['iPhone 13'], true],
    ].map(async ([label, opts, tap]) => {
      const ctx = await browser.newContext(opts)
      await ctx.clock.setFixedTime(new Date(2026, 11, 21, 10))
      await run(ctx, label, tap, photos).catch((e) => check(false, `${label}: excepción ${e.message}`))
      await ctx.close()
    }))
    for (const r of all) if (r.status === 'rejected') check(false, String(r.reason))
  } finally {
    await browser.close()
  }
  console.log(failures ? `\n${failures} fallos` : '\nFotos: todo OK')
})()
