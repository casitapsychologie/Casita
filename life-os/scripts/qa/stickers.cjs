/*
 * QA de la decoración: pegar stickers en Mi día (tocar, arrastrar, agrandar,
 * girar, duplicar, quitar, teclado), stickers propios hechos con una foto,
 * guirnalda del mes y «Mi álbum del mes». En iPad y iPhone se arrastra con
 * toques reales (no con el ratón). Fecha fija: 21 de diciembre de 2026.
 */
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { readData, clearAll, putRecord } = require('./lib.cjs')

const ROOT = process.env.QA_URL || 'http://localhost:4173/'
const base = ROOT + '#'
const NOW = new Date(2026, 11, 21, 10, 0, 0)
const TODAY = '2026-12-21'

let failures = 0
const check = (cond, msg) => { if (!cond) { failures++; process.exitCode = 1 } console.log((cond ? 'OK  ' : 'FAIL') + ' ' + msg) }
const seen = (loc, ms = 4000) => loc.first().waitFor({ timeout: ms }).then(() => true, () => false)
const until = async (fn, ms = 4000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await fn()) return true; await new Promise((r) => setTimeout(r, 60)) } return false }

async function run(ctx, label, touch, photo) {
  const page = await ctx.newPage()
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  const cdp = touch ? await ctx.newCDPSession(page) : null
  const ok = (cond, msg) => check(cond, `${label}: ${msg}`)
  // Con la máquina muy cargada, el navegador emulado a veces recibe el toque y no genera el clic
  // (llegan pointerdown y pointerup, pero no click). Solo en ese caso se repite, y se avisa.
  await page.addInitScript(() => { window.__clicks = 0; window.addEventListener('click', () => window.__clicks++, true) })
  const click = async (loc) => {
    if (!touch) return loc.click()
    const clicks = () => page.evaluate(() => window.__clicks)
    const n = await clicks()
    await loc.tap()
    if (await until(async () => (await clicks()) !== n, 1000)) return
    console.log(`     (${label}: el emulador no generó el clic; se repite el toque)`)
    await loc.tap()
  }
  const go = async (r) => { await page.goto(base + r); await page.locator('main h1').first().waitFor(); await page.waitForTimeout(300) }
  const dlg = () => page.getByRole('dialog').last()
  const day = async () => (await readData(page)).dailyPages?.find((p) => p.date === TODAY)
  const btn = (name) => page.getByRole('button', { name, exact: true })
  const bar = page.getByRole('toolbar', { name: 'Decorar la página' })
  const mid = async (loc) => { const b = await loc.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2] }
  /** Arrastra por una lista de puntos: con un dedo de verdad en iPad/iPhone, con el ratón en escritorio. */
  const drag = async (pts) => {
    const path = pts.slice(1).flatMap((p, i) => [0.25, 0.5, 0.75, 1].map((t) => [pts[i][0] + (p[0] - pts[i][0]) * t, pts[i][1] + (p[1] - pts[i][1]) * t]))
    if (cdp) {
      const send = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1] }] : [] })
      await send('touchStart', pts[0])
      for (const p of path) await send('touchMove', p)
      await send('touchEnd')
    } else {
      await page.mouse.move(...pts[0]); await page.mouse.down()
      for (const p of path) await page.mouse.move(...p)
      await page.mouse.up()
    }
    await page.waitForTimeout(250)
  }

  await go('/')
  await clearAll(page)
  await page.reload()

  /* ── Guirnalda del mes ── */
  ok(await seen(page.locator('[data-garland="12"] [data-sticker="velitas"]')), 'en diciembre Inicio lleva la guirnalda con velitas')
  await go('/dia-a-dia/calendario')
  ok(await seen(page.locator('[data-garland="12"]')), 'el calendario lleva la guirnalda de diciembre')
  await click(page.getByRole('button', { name: /^(Mes )?siguiente/i }).first())
  ok(await seen(page.locator('[data-garland="1"]')), 'al pasar a enero cambia la guirnalda')
  await go('/ajustes')
  await page.getByLabel('Mostrar la guirnalda del mes').uncheck()
  await go('/')
  ok((await page.locator('[data-garland]').count()) === 0, 'la guirnalda se puede apagar')
  await page.reload(); await page.locator('main h1').first().waitFor()
  ok((await page.locator('[data-garland]').count()) === 0, 'y sigue apagada al recargar')
  await go('/ajustes')
  await page.getByLabel('Mostrar la guirnalda del mes').check()

  /* ── Un día guardado antes de poder pegar stickers ── */
  const t = NOW.toISOString()
  await putRecord(page, 'dailyPages', { id: 'dddddddd-0000-4000-8000-000000000001', date: TODAY, priorities: [{ text: 'Llamar a mamá', done: false }, { text: '', done: false }, { text: '', done: false }], stickers: ['velitas', 'arbolito'], createdAt: t, updatedAt: t })
  await go('/dia-a-dia/mi-dia'); await page.reload(); await page.waitForTimeout(500)
  ok((await page.locator('[data-tray]').count()) === 2 && (await page.locator('[data-placed]').count()) === 0, 'los días de antes conservan sus stickers en la bandeja')

  /* ── Pegar, mover, agrandar y girar ── */
  await click(btn('Decorar la página'))
  ok(await seen(bar), 'se abre la barra para decorar')
  if (touch) ok(!(await page.getByRole('navigation', { name: 'Navegación rápida' }).isVisible()), 'la barra no se cruza con la navegación')
  await page.locator('[data-tray]').first().scrollIntoViewIfNeeded()
  await click(page.locator('[data-tray]').first())
  ok(await until(async () => (await day()).placed?.some((p) => p.s === 'velitas' && p.a)), 'tocar un sticker de la bandeja lo pega en la página')
  await page.locator('[data-tray]').first().evaluate((el) => el.scrollIntoView({ block: 'start' }))
  await page.evaluate(() => window.scrollBy(0, -160))
  await page.waitForTimeout(150)
  const from = await mid(page.locator('[data-tray]').first())
  const vw = page.viewportSize()
  await drag([from, [vw.width * 0.55, vw.height * 0.55]])
  const tree = page.locator('[data-placed="arbolito"]')
  ok(await until(async () => (await day()).placed?.some((p) => p.s === 'arbolito' && p.a)), 'arrastrar desde la bandeja lo pega donde se suelta')
  let c = await mid(tree)
  ok(Math.abs(c[0] - vw.width * 0.55) < 5 && Math.abs(c[1] - vw.height * 0.55) < 5, `queda justo donde se soltó (${c.map(Math.round)})`)
  await drag([c, [c[0] - 60, c[1] - 50]])
  const c2 = await mid(tree)
  ok(Math.abs(c2[0] - c[0] + 60) < 5 && Math.abs(c2[1] - c[1] + 50) < 5, 'se puede mover después de pegado')
  const of = async (s) => (await day()).placed.find((p) => p.s === s)
  const before = await of('arbolito')
  const h = await mid(page.locator('[data-handle]'))
  await drag([h, [h[0] + 45, h[1] + 10]])
  const after = await of('arbolito')
  ok(after.w > before.w + 10 && after.r !== before.r, `la esquina lo agranda y lo gira (${before.w}→${after.w} px, ${after.r}°)`)
  await click(btn('Más pequeño'))
  ok(await until(async () => (await of('arbolito')).w < after.w), 'botón «Más pequeño»')
  await click(btn('Girar a la derecha'))
  ok(await until(async () => (await of('arbolito')).r === (after.r + 15) % 360), 'botón «Girar a la derecha»')
  await click(btn('Duplicar'))
  ok(await until(async () => (await day()).placed.filter((p) => p.s === 'arbolito').length === 2), 'botón «Duplicar»')
  await click(bar.getByRole('button', { name: 'Quitar' }))
  ok(await until(async () => (await day()).placed.filter((p) => p.s === 'arbolito').length === 1), 'botón «Quitar» quita solo la copia')
  ok((await day()).stickers.includes('arbolito'), 'el original sigue en el día')
  if (!touch) {
    const y0 = (await of('arbolito')).x
    await tree.focus(); await page.keyboard.press('ArrowRight')
    ok(await until(async () => (await of('arbolito')).x > y0), 'con el teclado también se mueve')
  }
  // Desde aquí mismo se agregan más, ya pegados
  await click(btn('Más stickers'))
  await click(dlg().getByRole('tab', { name: 'Frases', exact: true }))
  await click(dlg().getByRole('button', { name: 'Hoy estoy divina' }))
  await click(dlg().getByRole('button', { name: 'Listo' }))
  ok(await until(async () => Boolean((await of('frase-divina'))?.a)), '«Más stickers» los pega de una vez')
  await click(bar.getByRole('button', { name: 'Listo' }))

  const saved = JSON.stringify((await day()).placed)
  await page.reload(); await page.waitForTimeout(600)
  ok((await page.locator('[data-placed]').count()) === 3 && JSON.stringify((await day()).placed) === saved, 'todo sigue en su lugar al recargar')
  ok((await day()).priorities[0].text === 'Llamar a mamá', 'decorar no toca lo escrito en el día')
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'la página no se desborda a los lados')

  // La biblioteca completa se ve (ninguna imagen rota) y queda guardada para usarse sin internet
  await click(btn('Cambiar stickers'))
  const library = new Set(), broken = []
  for (const tab of ['Fiesta y Año Nuevo', 'Psico', 'Quehaceres', 'Frases en francés', 'Psy en francés', 'Colombia', 'Dichos colombianos', 'Frases', 'Humor negro', 'Música y carretera', 'Plata', 'Francia', 'Planes y momentos', 'Estaciones', 'Fechas que celebramos', 'Navidad y Reyes']) {
    await click(dlg().getByRole('tab', { name: tab, exact: true }))
    const imgs = dlg().locator('img[data-sticker]')
    // Las imágenes cargan al acercarse; aquí se piden todas de una vez
    await imgs.evaluateAll((l) => l.forEach((i) => (i.loading = 'eager')))
    await until(() => imgs.evaluateAll((l) => l.length > 0 && l.every((i) => i.complete)))
    for (const i of await imgs.evaluateAll((l) => l.map((x) => ({ id: x.dataset.sticker, ok: x.naturalWidth > 0 })))) { library.add(i.id); if (!i.ok) broken.push(i.id) }
  }
  ok(library.size === 395 && !broken.length, `se ven los ${library.size} stickers de la biblioteca` + (broken.length ? ': faltan ' + broken : ''))
  // Buscador: por nombre (sin tildes) y por categoría
  const search = dlg().getByLabel('Buscar un sticker')
  ok(!(await search.evaluate((el) => el === document.activeElement)), 'al abrir no salta el teclado')
  await search.fill('sombrero vueltiao')
  ok((await dlg().locator('img[data-sticker]').count()) === 1, 'el buscador encuentra por nombre')
  await search.fill('musica')
  ok((await dlg().locator('img[data-sticker]').count()) === 14, 'y por categoría, sin importar las tildes')
  await search.fill('zzz')
  ok(await seen(dlg().getByText('No hay stickers con «zzz».')), 'si no hay resultados lo dice')
  await search.fill('marranito')
  await click(dlg().getByRole('button', { name: 'Marranito alcancía' }))
  ok(await until(async () => (await day()).stickers.includes('marranito')), 'un sticker nuevo se pone desde el buscador')
  await click(dlg().getByRole('button', { name: 'Marranito alcancía' }))
  ok(await until(async () => !(await day()).stickers.includes('marranito')), 'y se quita tocándolo otra vez')
  await search.fill('')
  const sw = await page.request.get(ROOT + 'sw.js').then((r) => r.text())
  ok((sw.match(/\.webp/g) || []).length === 395, 'los 395 quedan disponibles sin conexión')
  await click(dlg().getByRole('button', { name: 'Listo' }))

  // Fuera del modo decorar, un sticker encima de un campo no estorba
  const field = page.locator('[data-card="prioridades"] input').first()
  const rec = await day()
  await putRecord(page, 'dailyPages', { ...rec, placed: rec.placed.map((p) => (p.s === 'velitas' ? { ...p, a: 'prioridades', x: 0.35, y: 95, w: 170 } : p)) })
  await page.reload(); await page.waitForTimeout(500)
  await field.scrollIntoViewIfNeeded()
  const f = await field.boundingBox(), v = await page.locator('[data-placed="velitas"]').boundingBox()
  const hit = [Math.max(f.x, v.x) + 12, f.y + f.height / 2]
  ok(hit[0] < v.x + v.width && hit[1] > v.y && hit[1] < v.y + v.height, 'el sticker de prueba está sobre el campo')
  await (touch ? page.touchscreen.tap(...hit) : page.mouse.click(...hit))
  ok(await field.evaluate((el) => el === document.activeElement), 'se puede escribir aunque haya un sticker encima')

  /* ── Stickers propios ── */
  const openMine = async () => { await click(btn('Cambiar stickers')); await click(dlg().getByRole('tab', { name: 'Mis stickers' })) }
  await openMine()
  await click(btn('Crear con una foto'))
  await page.getByLabel('Foto para el sticker').setInputFiles(photo)
  const stage = page.locator('[data-sticker-stage]')
  ok(await seen(stage), 'se abre la foto para recortar')
  await page.waitForTimeout(300)
  await click(dlg().getByRole('radio', { name: 'Recortar con el dedo' }))
  await stage.scrollIntoViewIfNeeded()
  const s = await stage.boundingBox()
  await drag([[0.3, 0.3], [0.7, 0.3], [0.72, 0.6], [0.5, 0.75], [0.28, 0.6], [0.3, 0.32]].map(([x, y]) => [s.x + x * s.width, s.y + y * s.height]))
  ok(await seen(btn('Volver a dibujar')), 'el contorno se dibuja con el dedo')
  await dlg().getByLabel('Nombre (opcional)').fill('Mi gato')
  await click(btn('Guardar sticker'))
  ok(await until(async () => (await readData(page)).customStickers?.length === 1), 'el sticker propio se guarda')
  await click(btn('Crear con una foto'))
  await page.getByLabel('Foto para el sticker').setInputFiles(photo)
  await page.waitForTimeout(300)
  for (const n of ['Círculo', 'Cuadrado', 'Foto entera', 'Corazón']) await click(dlg().getByRole('radio', { name: n }))
  await dlg().getByLabel('Nombre (opcional)').fill('Corazón de gato')
  await click(btn('Guardar sticker'))
  ok(await until(async () => (await readData(page)).customStickers?.length === 2), 'también con forma de corazón')
  const own = (await readData(page)).customStickers
  const facts = await page.evaluate((list) => Promise.all(list.map(async ({ image }) => {
    const img = new Image(); img.src = image; await img.decode()
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height
    const g = cv.getContext('2d'); g.drawImage(img, 0, 0)
    const a = (x, y) => g.getImageData(Math.floor(x * (img.width - 1)), Math.floor(y * (img.height - 1)), 1, 1).data[3]
    return { size: Math.max(img.width, img.height), corner: a(0, 0.99), center: a(0.5, 0.5), kb: Math.round(image.length / 1024) }
  })), own)
  ok(facts.every((x) => x.corner === 0 && x.center === 255 && x.size <= 320 && x.kb < 250), `recortados, con fondo transparente y livianos (${facts.map((x) => x.kb + ' KB').join(', ')})`)
  // Escape cierra solo la ventana de arriba
  await click(btn('Crear con una foto'))
  await page.waitForTimeout(150)
  await page.keyboard.press('Escape'); await page.waitForTimeout(200)
  ok((await page.getByRole('dialog').count()) === 1, 'Escape cierra el creador y deja abierto el selector')
  await click(btn('Mi gato'))
  await click(dlg().getByRole('button', { name: 'Listo' }))
  const ref = 'mio:' + own.find((o) => o.title === 'Mi gato').id
  ok(await until(async () => (await day()).stickers.includes(ref)), 'el sticker propio se pone en el día')

  // En un evento
  await go('/dia-a-dia/calendario')
  await click(page.getByRole('button', { name: 'Nuevo evento' }))
  await dlg().getByLabel('Evento o cita').fill('Veterinario')
  await click(dlg().getByRole('button', { name: 'Elegir sticker' }))
  await click(dlg().getByRole('tab', { name: 'Mis stickers' }))
  await click(dlg().getByRole('button', { name: 'Mi gato', exact: true }))
  await click(dlg().getByRole('button', { name: 'Guardar', exact: true }))
  ok(await until(async () => (await readData(page)).events?.[0]?.sticker === ref), 'el sticker propio se usa en un evento')

  // Copia de seguridad: lleva los stickers propios y su lugar
  await go('/ajustes')
  const sec = page.locator('#mis-datos')
  const [dl] = await Promise.all([page.waitForEvent('download'), click(sec.getByRole('button', { name: 'Exportar mis datos (JSON)' }))])
  const file = await dl.path()
  const backup = JSON.parse(fs.readFileSync(file, 'utf8'))
  ok(backup.data.customStickers.length === 2 && backup.data.customStickers.every((x) => x.image.startsWith('data:image/')), 'la copia incluye los stickers propios con su imagen')
  await clearAll(page)
  await go('/ajustes')
  await sec.locator('input[type=file]').setInputFiles({ name: 'copia.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) })
  await click(dlg().getByRole('button', { name: 'Combinar' }))
  ok(await until(async () => (await readData(page)).customStickers?.length === 2 && (await day())?.placed?.length === backup.data.dailyPages[0].placed.length), 'al importar la copia vuelven los stickers y su lugar')

  /* ── Mi álbum del mes ── */
  const put = (col, id, r) => putRecord(page, col, { id: `eeeeeeee-0000-4000-8000-0000000000${id}`, createdAt: t, updatedAt: t, ...r })
  await put('wins', '01', { date: '2026-12-05', title: 'Terminé el informe' })
  await put('wins', '02', { date: '2026-11-05', title: 'Victoria de noviembre' })
  await put('moods', '03', { date: '2026-12-06', emotion: 'Alegría', intensity: 6, scale: 10, emotions: [] })
  await put('gratitude', '04', { date: '2026-12-07', title: 'Las velitas en familia', kind: 'Gratitud' })
  await put('symptoms', '05', { date: '2026-12-08', title: 'Migraña secreta' })
  await put('periods', '06', { start: '2026-12-09' })
  await put('cycleDays', '07', { date: '2026-12-09', flow: 'Ligero', notes: 'Nota íntima' })
  await go('/mundo-interior/recuerdos'); await page.reload(); await page.waitForTimeout(400)
  await click(page.getByRole('button', { name: /Nuevo recuerdo/ }).first())
  await dlg().locator('input[type=text]').first().fill('Tarde en el jardín')
  await dlg().locator('input[type=file]').setInputFiles(photo)
  await dlg().locator('img').first().waitFor()
  await click(dlg().getByRole('button', { name: 'Guardar' }))
  await go('/balance-mensual')
  await click(page.getByRole('link', { name: 'Ver mi álbum del mes' }))
  ok(await seen(page.locator('[data-album="2026-12"]')), 'el balance mensual lleva al álbum')
  ok(await seen(page.getByRole('img', { name: 'Tarde en el jardín' })), 'el álbum muestra la foto del recuerdo')
  const text = await page.locator('main').innerText()
  ok(/Terminé el informe/.test(text) && /Alegría/.test(text) && /Las velitas en familia/.test(text) && /Mi gato/.test(text), 'reúne victorias, ánimo, gratitud y stickers')
  ok(!/Migraña secreta|Nota íntima|Ligero|Victoria de noviembre/.test(text), 'no muestra nada de salud, de Mi ciclo ni de otro mes')
  ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'el álbum cabe en la pantalla')
  await go('/album-del-mes?mes=2026-10')
  ok(await seen(page.getByText('Este mes todavía está en blanco')) && await seen(page.locator('[data-garland="10"]')), 'un mes sin nada lo dice con claridad')

  /* ── Eliminar un sticker propio ── */
  await go('/dia-a-dia/mi-dia')
  await openMine()
  await click(btn('Eliminar el sticker Mi gato'))
  await click(dlg().getByRole('button', { name: 'Eliminar', exact: true }))
  ok(await until(async () => (await readData(page)).customStickers?.length === 1), 'se elimina el sticker propio')
  const d = await readData(page)
  ok(!d.dailyPages.some((p) => p.stickers.includes(ref) || p.placed?.some((x) => x.s === ref)) && !d.events[0].sticker, 'y se despega del día y del evento')
  ok(d.events.length === 1 && d.dailyPages.length === 1, 'sin borrar el día ni el evento')
  ok(errors.length === 0, 'sin errores en consola' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''))
}

;(async () => {
  const browser = await chromium.launch()
  try {
    // Foto de prueba: un dibujo hecho aquí mismo
    const g = await browser.newPage({ viewport: { width: 640, height: 480 } })
    await g.setContent('<body style="margin:0;background:#9cc7e8"><svg width="640" height="480"><circle cx="320" cy="240" r="120" fill="#d98a4a"/><circle cx="280" cy="220" r="14"/><circle cx="360" cy="220" r="14"/></svg>')
    const photo = { name: 'gato.png', mimeType: 'image/png', buffer: await g.screenshot() }
    await g.close()
    await Promise.all([
      ['escritorio', { viewport: { width: 1366, height: 900 } }, false],
      ['iPad', devices['iPad (gen 7)'], true],
      ['iPhone', devices['iPhone 13'], true],
    ].map(async ([label, opts, touch]) => {
      const ctx = await browser.newContext({ ...opts, acceptDownloads: true })
      await ctx.clock.setFixedTime(NOW)
      try { await run(ctx, label, touch, photo) } catch (e) { check(false, `${label}: excepción: ${e.message.slice(0, 600)}`) }
      await ctx.close()
    }))
  } finally {
    await browser.close()
  }
  console.log(failures ? `\n${failures} fallos` : '\nStickers: todo OK')
})()
