/*
 * QA bloqueo con PIN: activar, bloquear al recargar, PIN incorrecto, espera tras
 * 5 intentos, re-bloqueo tras estar en segundo plano, cambiar, quitar y
 * «Olvidé mi PIN» (borra los datos de este dispositivo). También revisa noindex.
 */
const { chromium } = require('playwright')
const { readData, putRecord, clearAll } = require('./lib.cjs')

const ROOT = process.env.QA_URL || 'http://localhost:4173/'
const base = ROOT + '#'
let failures = 0
const check = (cond, msg) => { if (!cond) { failures++; process.exitCode = 1 } console.log((cond ? 'OK  ' : 'FAIL') + ' ' + msg) }
const seen = (loc, ms = 5000) => loc.first().waitFor({ timeout: ms }).then(() => true, () => false)

;(async () => {
  const browser = await chromium.launch()
  const errors = []
  try {
    const ctx = await browser.newContext({ viewport: { width: 1024, height: 1366 } })
    const page = await ctx.newPage()
    page.setDefaultTimeout(8000)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    const locked = () => page.getByRole('heading', { name: 'Casita está bloqueada' })
    const enter = async (pin) => { await page.getByLabel('Escribe tu PIN').fill(pin); await page.getByRole('button', { name: 'Entrar' }).click(); await page.waitForTimeout(400) }

    await page.goto(base + '/')
    await clearAll(page)
    await page.reload()
    check(await page.locator('meta[name="robots"][content*="noindex"]').count() === 1, 'index.html pide a los buscadores no indexar (noindex)')
    check(!(await seen(locked(), 1200)), 'sin PIN la app abre directamente')

    // Un dato real para comprobar luego el borrado
    await page.goto(base + '/ajustes')
    await page.getByRole('heading', { name: 'Bloqueo con PIN' }).waitFor()
    check(await seen(page.getByText('Estado: desactivado.')), 'Configuración muestra el PIN desactivado')

    // Validaciones al activar
    await page.getByRole('button', { name: 'Activar PIN' }).click()
    await page.getByLabel('PIN nuevo (4 a 8 números)').fill('12')
    await page.getByLabel('Repite el PIN nuevo').fill('12')
    await page.getByRole('button', { name: 'Guardar PIN' }).click()
    check(await seen(page.getByText('El PIN debe tener entre 4 y 8 números.')), 'rechaza un PIN demasiado corto')
    await page.getByLabel('PIN nuevo (4 a 8 números)').fill('2468')
    await page.getByLabel('Repite el PIN nuevo').fill('2469')
    await page.getByRole('button', { name: 'Guardar PIN' }).click()
    check(await seen(page.getByText('Los dos PIN nuevos no coinciden.')), 'rechaza confirmación distinta')
    await page.getByLabel('Repite el PIN nuevo').fill('2468')
    await page.getByRole('button', { name: 'Guardar PIN' }).click()
    check(await seen(page.getByText('Estado: activado.')), 'PIN activado')
    const stored = await page.evaluate(() => localStorage.getItem('casita-life-os:pin'))
    check(stored && !stored.includes('2468') && /"salt"/.test(stored), 'solo se guarda un resumen con sal, nunca el PIN')

    // Recargar => bloqueada, sin mostrar contenido
    await page.reload()
    check(await seen(locked()), 'al recargar la app queda bloqueada')
    check(await page.getByRole('heading', { name: 'Configuración' }).count() === 0, 'mientras está bloqueada no se ve ningún contenido')
    await enter('1111')
    check(await seen(page.getByText('PIN incorrecto.')), 'PIN incorrecto avisa y no abre')
    await enter('2468')
    check(await seen(page.getByRole('heading', { name: 'Configuración' })), 'PIN correcto abre la app donde estaba')

    // 5 intentos fallidos => espera
    await page.getByRole('button', { name: 'Bloquear ahora' }).click()
    check(await seen(locked()), '«Bloquear ahora» bloquea')
    for (let i = 0; i < 5; i++) await enter('0000')
    check(await seen(page.getByText(/Demasiados intentos\. Espera \d+ segundos\./)), 'tras 5 intentos fallidos pide esperar')
    check(await page.getByLabel('Escribe tu PIN').isDisabled(), 'durante la espera no se puede escribir')

    await page.reload()
    check(await page.getByLabel('Escribe tu PIN').isDisabled(), 'recargar la página no salta la espera')
    await page.evaluate(() => localStorage.removeItem('casita-life-os:pin-tries'))
    // Re-bloqueo tras segundo plano (> 2 min): simulado adelantando el reloj
    await page.reload()
    await enter('2468')
    await page.getByRole('heading', { name: 'Configuración' }).waitFor()
    await page.evaluate(() => {
      const realNow = Date.now
      const set = (h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')) }
      set(true)
      Date.now = () => realNow() + 3 * 60_000
      set(false)
      Date.now = realNow
    })
    check(await seen(locked()), 'vuelve a pedir el PIN tras más de 2 minutos en segundo plano')
    await enter('2468')
    await page.evaluate(() => {
      const set = (h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); document.dispatchEvent(new Event('visibilitychange')) }
      set(true); set(false)
    })
    check(!(await seen(locked(), 800)), 'no se bloquea si vuelves enseguida')

    // Cambiar PIN
    await page.getByRole('button', { name: 'Cambiar PIN' }).click()
    await page.getByLabel('PIN actual').fill('9999')
    await page.getByLabel('PIN nuevo (4 a 8 números)').fill('135790')
    await page.getByLabel('Repite el PIN nuevo').fill('135790')
    await page.getByRole('button', { name: 'Cambiar PIN' }).last().click()
    check(await seen(page.getByText('El PIN actual no es correcto.')), 'cambiar exige el PIN actual correcto')
    await page.getByLabel('PIN actual').fill('2468')
    await page.getByRole('button', { name: 'Cambiar PIN' }).last().click()
    await page.waitForTimeout(500)
    await page.reload()
    await enter('2468')
    check(await seen(page.getByText('PIN incorrecto.')), 'el PIN viejo ya no sirve')
    await enter('135790')
    check(await seen(page.getByRole('heading', { name: 'Configuración' })), 'el PIN nuevo abre la app')

    // Quitar PIN
    await page.getByRole('button', { name: 'Quitar PIN' }).click()
    await page.getByLabel('PIN actual').fill('135790')
    await page.getByRole('button', { name: 'Quitar PIN' }).last().click()
    check(await seen(page.getByText('Estado: desactivado.')), 'PIN quitado')
    await page.reload()
    check(!(await seen(locked(), 1200)), 'sin PIN vuelve a abrir directamente')

    // Olvidé mi PIN: guarda un dato, activa PIN, borra el dispositivo
    await page.goto(base + '/ajustes')
    await page.getByRole('button', { name: 'Activar PIN' }).click()
    await page.getByLabel('PIN nuevo (4 a 8 números)').fill('4321')
    await page.getByLabel('Repite el PIN nuevo').fill('4321')
    await page.getByRole('button', { name: 'Guardar PIN' }).click()
    await page.getByText('Estado: activado.').waitFor()
    const now = new Date().toISOString()
    await putRecord(page, 'tasks', { id: 'pin-qa-task', title: 'Dato antes de olvidar el PIN', status: 'pending', createdAt: now, updatedAt: now })
    check(((await readData(page)).tasks ?? []).some((t) => t.title === 'Dato antes de olvidar el PIN'), 'hay un dato guardado antes de olvidar el PIN')
    await page.reload()
    await page.getByRole('button', { name: 'Olvidé mi PIN' }).click()
    const eraseBtn = page.getByRole('button', { name: 'Borrar los datos de este dispositivo' })
    check(await eraseBtn.isDisabled(), 'borrar exige escribir la palabra de confirmación')
    await page.getByLabel(/Para confirmar, escribe BORRAR/).fill('borrar')
    await eraseBtn.click()
    await page.waitForLoadState('load')
    await page.waitForTimeout(1500)
    check(!(await seen(locked(), 1500)), 'tras borrar, la app abre sin PIN')
    check(!((await readData(page)).tasks ?? []).some((t) => t.title === 'Dato antes de olvidar el PIN'), 'los datos de este dispositivo quedaron borrados')
  } finally {
    check(errors.length === 0, 'sin errores de consola' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''))
    await browser.close()
    console.log(failures ? `PIN: ${failures} fallo(s)` : 'PIN: todo OK')
  }
})()
