/*
 * QA de la copia de seguridad con fotos: exportar, perderlo todo, importar y
 * comprobar que las fotos vuelven idénticas byte a byte. También: compartir en
 * iPad, copias sin fotos, incompletas, dañadas, falta de espacio y borrado.
 */
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { readData, clearAll } = require('./lib.cjs')
const base = (process.env.QA_URL || 'http://localhost:4173/') + '#'
const shots = process.env.QA_SHOTS || require('node:os').tmpdir() + '/'
let failures = 0
const check = (cond, msg) => { if (!cond) { failures++; process.exitCode = 1 } console.log((cond ? 'OK  ' : 'FAIL') + ' ' + msg) }

const makePhotos = (page) => page.evaluate(() => [1, 2, 3, 4].map((n) => {
  const c = document.createElement('canvas'); c.width = 1200; c.height = 800
  const x = c.getContext('2d'); const d = x.createImageData(1200, 800)
  for (let i = 0; i < d.data.length; i += 4) { d.data[i] = (i / 4800) % 255; d.data[i + 1] = (i * n) % 251; d.data[i + 2] = n * 60; d.data[i + 3] = 255 }
  x.putImageData(d, 0, 0); return c.toDataURL('image/jpeg', 0.8).split(',')[1]
})).then((l) => l.map((b, i) => ({ name: `f${i}.jpg`, mimeType: 'image/jpeg', buffer: Buffer.from(b, 'base64') })))

/** Huella de cada foto guardada (sin miniaturas). */
const prints = (page) => page.evaluate(() => new Promise((res, rej) => {
  const r = indexedDB.open('casita-life-os'); r.onupgradeneeded = () => r.result.createObjectStore('photos'); r.onerror = () => rej(r.error)
  r.onsuccess = () => {
    const db = r.result
    const s = db.transaction('photos').objectStore('photos'); const k = s.getAllKeys(); const v = s.getAll()
    v.onsuccess = async () => {
      const out = {}
      for (let i = 0; i < k.result.length; i++) if (!k.result[i].includes('@')) out[k.result[i]] = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await v.result[i].arrayBuffer()))).join()
      db.close(); res(out)
    }
  }
}))
/** Como un iPad nuevo: ni registros ni fotos. */
async function newDevice(page) {
  await page.evaluate(() => new Promise((res) => { const r = indexedDB.open('casita-life-os'); r.onupgradeneeded = () => r.result.createObjectStore('photos'); r.onsuccess = () => { const db = r.result; const t = db.transaction('photos', 'readwrite'); t.objectStore('photos').clear(); t.oncomplete = () => { db.close(); res() } } }))
  await clearAll(page)
}

async function run(ctx, label, tap, ipad) {
  const page = await ctx.newPage()
  page.setDefaultTimeout(10000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  const ok = (c, m) => check(c, `${label}: ${m}`)
  const click = (l) => (tap ? l.tap() : l.click())
  const until = async (fn, ms = 10000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await fn()) return true; await page.waitForTimeout(80) } return false }
  const go = async (r) => { await page.goto(base + r); await page.locator('main h1').first().waitFor(); await page.waitForTimeout(250) }
  const dlg = () => page.getByRole('dialog').last()
  const sec = page.locator('#mis-datos')
  const says = (t) => page.getByText(t).last().waitFor().then(() => true, () => false)
  const same = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort())
  const load = async (content, name = 'copia.json') => sec.locator('input[type=file]').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(content) })
  const importIt = async (content, how = 'Combinar') => {
    await load(content); await click(dlg().getByRole('button', { name: how }))
    if (how !== 'Combinar') await click(page.getByRole('dialog').last().getByRole('button', { name: 'Reemplazar', exact: true }))
    await page.getByRole('dialog').first().waitFor({ state: 'detached' })
  }

  await go('/'); await newDevice(page)
  const pics = await makePhotos(page)
  // Portada, dos fotos del calendario y un recuerdo
  await go('/')
  await page.locator('main input[type=file]').first().setInputFiles(pics[0])
  await until(async () => Object.keys(await prints(page)).length === 1)
  await go('/dia-a-dia/calendario')
  await page.locator('[data-day-photos] input[type=file]').setInputFiles([pics[1], pics[2]])
  await until(async () => (await readData(page)).dailyPages?.[0]?.photos?.length === 2)
  await go('/mundo-interior/recuerdos')
  await click(page.getByRole('button', { name: /Nuevo recuerdo/ }).first())
  await dlg().locator('input[type=text]').first().fill('Paseo')
  await dlg().locator('input[type=file]').setInputFiles(pics[3])
  await dlg().locator('img').first().waitFor()
  await click(dlg().getByRole('button', { name: 'Guardar', exact: true })); await page.getByRole('dialog').waitFor({ state: 'detached' })
  const before = await prints(page)
  const data = await readData(page)
  ok(Object.keys(before).length === 4, 'preparado: portada, calendario y recuerdo (4 fotos)')

  // Exportar
  await go('/ajustes')
  let text
  if (ipad) {
    await page.evaluate(() => {
      window.__mode = 'cancel'
      navigator.canShare = () => true
      navigator.share = async (d) => { if (!navigator.userActivation.isActive) throw new DOMException('x', 'NotAllowedError'); if (window.__mode === 'cancel') throw new DOMException('x', 'AbortError'); window.__shared = [d.files[0].name, d.files[0].type, await d.files[0].text()] }
    })
    await click(sec.getByRole('button', { name: 'Exportar mis datos (JSON)' }))
    ok(await says(/Lleva todos tus registros y 4 fotos/), 'dice cuántas fotos lleva y cuánto pesa')
    await page.waitForTimeout(400); await page.screenshot({ path: `${shots}copia-${label}.png` })
    await click(dlg().getByRole('button', { name: 'Guardar copia' })); await page.waitForTimeout(300)
    ok(await sec.getByText('Última copia exportada: nunca').count() === 1 && await dlg().isVisible(), 'si se cancela al guardar, no dice que hay copia')
    await page.evaluate(() => { window.__mode = 'ok' })
    await click(dlg().getByRole('button', { name: 'Guardar copia' }))
    await page.waitForFunction(() => window.__shared)
    const s = await page.evaluate(() => window.__shared)
    ok(/^casita-life-os-.*\.json$/.test(s[0]) && s[1] === 'application/json', 'se guarda con la ventana de compartir del iPad')
    text = s[2]
  } else {
    const [d] = await Promise.all([page.waitForEvent('download'), click(sec.getByRole('button', { name: 'Exportar mis datos (JSON)' }))])
    text = fs.readFileSync(await d.path(), 'utf8')
    ok(await says(/Copia descargada con 4 fotos/), 'dice cuántas fotos lleva y cuánto pesa')
  }
  ok(await says(/Última copia exportada: hace un momento/), 'registra la fecha de la copia')
  const json = JSON.parse(text)
  ok(Object.keys(json.photos).length === 4 && json.version === 2 && json.data.memories.length === 1, 'el archivo es un JSON normal con registros y fotos')

  // iPad nuevo
  await newDevice(page); await go('/ajustes')
  ok(!Object.keys(await prints(page)).length, 'dispositivo vacío, sin fotos')
  await load(text)
  ok(await dlg().getByText(/registros y 4 fotos/).waitFor().then(() => true, () => false), 'antes de importar muestra lo que trae')
  await click(dlg().getByRole('button', { name: 'Combinar' }))
  ok(await says(/4 fotos recuperadas/), 'avisa cuántas fotos volvieron')
  ok(same(before, await prints(page)), 'las 4 fotos vuelven idénticas')
  ok((await readData(page)).memories[0].photoId === data.memories[0].photoId, 'y cada una en su registro')
  await go('/dia-a-dia/calendario')
  ok(await until(async () => (await page.locator('[data-cell-photos] img').count()) >= 1), 'se ven en el calendario')
  await go('/'); ok(await until(async () => page.locator('main img[src^="blob:"]').first().evaluate((e) => e.naturalWidth > 0).catch(() => false)), 'la portada también vuelve')

  // Repetir no duplica
  await go('/ajustes'); await importIt(text)
  ok(same(before, await prints(page)) && (await readData(page)).memories.length === 1, 'importarla otra vez no duplica nada')

  // Otras formas de archivo
  await newDevice(page); await go('/ajustes'); await importIt(JSON.stringify(json, null, 2))
  ok(same(before, await prints(page)), 'también lee la copia si otro programa la reformatea')
  await newDevice(page); await go('/ajustes')
  const { photos: _p, coverPhotoId: _c, ...old } = json
  await load(JSON.stringify(old, null, 2))
  ok(await says(/Es una copia sin fotos/), 'una copia anterior, sin fotos, lo avisa')
  await click(dlg().getByRole('button', { name: 'Combinar' })); await page.getByRole('dialog').waitFor({ state: 'detached' })
  ok((await readData(page)).memories.length === 1, 'y se importa igual')
  await load(text.slice(0, text.length * 0.6))
  ok(await says('La copia está incompleta: el archivo no terminó de guardarse.'), 'rechaza un archivo cortado')
  await newDevice(page); await go('/ajustes')
  const badId = data.memories[0].photoId
  await importIt(text.replace(new RegExp(`("${badId}":"data:image/jpeg;base64,)[^"]+`), '$1%%%'))
  ok(await says(/3 fotos recuperadas. 1 foto dañada/) && Object.keys(await prints(page)).length === 3, 'una foto dañada no impide recuperar las demás')

  // Sin espacio: no deja nada a medias
  await newDevice(page); await go('/ajustes')
  await page.evaluate(() => { const put = IDBObjectStore.prototype.put; let n = 0; IDBObjectStore.prototype.put = function (...a) { if (this.name === 'photos' && ++n > 2) throw new DOMException('lleno', 'QuotaExceededError'); return put.apply(this, a) } })
  await load(text); await click(dlg().getByRole('button', { name: 'Combinar' }))
  ok(await says(/No se pudo importar la copia/), 'si no hay espacio lo dice')
  ok(!Object.keys(await prints(page)).length && !(await readData(page)).memories?.length, 'y no deja la copia a medias')

  // Reemplazar quita lo que la copia no usa; borrar todo borra las fotos
  await page.reload(); await go('/dia-a-dia/calendario')
  await page.locator('[data-day-photos] input[type=file]').setInputFiles([pics[0]])
  await until(async () => Object.keys(await prints(page)).length === 1)
  await go('/ajustes'); await importIt(text, 'Reemplazar todo')
  ok(await until(async () => same(before, await prints(page))), 'reemplazar deja exactamente las fotos de la copia')
  await click(sec.getByRole('button', { name: 'Borrar toda mi información' }))
  await click(dlg().getByRole('button', { name: 'Borrar todo' }))
  ok(await until(async () => Object.keys(await prints(page)).length === 1), 'borrar todo también borra las fotos de los registros (queda la portada)')
  ok(!errors.length, `sin errores en consola${errors.length ? ': ' + errors.join(' | ') : ''}`)
}

;(async () => {
  const browser = await chromium.launch()
  await Promise.all([
    ['escritorio', { viewport: { width: 1366, height: 900 } }, false, false],
    ['iPad', devices['iPad (gen 7)'], true, true],
  ].map(async ([label, opts, tap, ipad]) => {
    const ctx = await browser.newContext({ ...opts, acceptDownloads: true })
    await run(ctx, label, tap, ipad).catch((e) => check(false, `${label}: excepción ${e.message}`))
    await ctx.close()
  }))
  await browser.close()
  console.log(failures ? `\n${failures} fallos` : '\nCopia: todo OK')
})()
