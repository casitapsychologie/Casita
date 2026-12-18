const { chromium } = require('playwright')
const base = (process.env.QA_URL || 'http://localhost:4173/') + '#'
const shots = require('node:os').tmpdir() + '/'
const today = new Date(); const iso = (d) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
const T = iso(today)
const check = (cond, msg) => { if (!cond) process.exitCode = 1; console.log((cond ? 'OK  ' : 'FAIL') + ' ' + msg) }
;(async () => {
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  await page.goto(base + '/')
  await page.screenshot({ path: shots + 'home-empty.png', fullPage: true })

  // Nombre
  await page.goto(base + '/ajustes')
  await page.getByPlaceholder('Tu nombre').fill('Laura')
  await page.getByRole('button', { name: 'Guardar', exact: true }).click()

  // Proyecto
  await page.goto(base + '/metas/proyectos')
  await page.getByRole('button', { name: 'Nuevo proyecto' }).first().click()
  await page.getByRole('dialog').getByLabel(new RegExp('^'+'Proyecto'.replace(/[()]/g,'\\$&')+'( \\*)?$')).fill('Renovar la terraza')
  await page.getByRole('dialog').getByRole('button', { name: 'Guardar' }).click()
  await page.waitForTimeout(200)
  // Validación: guardar vacío
  await page.getByRole('button', { name: 'Nuevo proyecto' }).first().click()
  await page.getByRole('dialog').getByRole('button', { name: 'Guardar' }).click()
  check(await page.getByText('Este campo es obligatorio.').isVisible(), 'validación de campo obligatorio')
  await page.keyboard.press('Escape')

  // Tarea vinculada al proyecto con fecha de hoy, vía + Añadir
  await page.getByRole('button', { name: 'Añadir' }).first().click()
  await page.getByRole('dialog').getByRole('button', { name: 'Pendiente' }).first().click()
  await page.getByRole('dialog').getByLabel(new RegExp('^'+'Pendiente'.replace(/[()]/g,'\\$&')+'( \\*)?$')).fill('Comprar macetas')
  await page.getByRole('dialog').getByLabel(new RegExp('^'+'Fecha límite'.replace(/[()]/g,'\\$&')+'( \\*)?$')).fill(T)
  await page.getByRole('dialog').getByLabel(new RegExp('^'+'Prioridad'.replace(/[()]/g,'\\$&')+'( \\*)?$')).selectOption('alta')
  await page.getByRole('dialog').getByLabel(new RegExp('^'+'Proyecto'.replace(/[()]/g,'\\$&')+'( \\*)?$')).selectOption({ label: 'Renovar la terraza' })
  await page.getByRole('dialog').getByRole('button', { name: 'Guardar' }).click()
  await page.waitForTimeout(200)

  await page.goto(base + '/dia-a-dia/pendientes')
  check(await page.getByText('Comprar macetas').isVisible(), 'tarea aparece en Mis pendientes (Hoy)')
  await page.goto(base + '/dia-a-dia/mi-dia')
  check(await page.getByText('Comprar macetas').isVisible(), 'tarea aparece en Mi día')
  await page.goto(base + '/metas/proyectos')
  check(await page.getByText('0/1 pendientes').isVisible(), 'proyecto cuenta 0/1')

  // Completar desde Mi día
  await page.goto(base + '/dia-a-dia/mi-dia')
  await page.getByRole('checkbox', { name: 'Marcar como hecho' }).first().click()
  await page.goto(base + '/metas/proyectos')
  check(await page.getByText('1/1 pendientes').isVisible(), 'completar en Mi día actualiza el proyecto')

  // Evento importante → calendario, centro de control, inicio
  const fut = new Date(); fut.setDate(fut.getDate() + 3)
  await page.goto(base + '/dia-a-dia/calendario')
  await page.getByRole('button', { name: 'Nuevo evento' }).click()
  await page.getByRole('dialog').getByLabel(new RegExp('^'+'Evento o cita'.replace(/[()]/g,'\\$&')+'( \\*)?$')).fill('Cita con la dermatóloga')
  await page.getByRole('dialog').getByLabel(new RegExp('^'+'Fecha'.replace(/[()]/g,'\\$&')+'( \\*)?$')).fill(iso(fut))
  await page.getByRole('dialog').getByLabel(new RegExp('^'+'Hora de inicio'.replace(/[()]/g,'\\$&')+'( \\*)?$')).fill('10:30')
  await page.getByText('Marcar como importante').click()
  await page.getByRole('dialog').getByRole('button', { name: 'Guardar' }).click()
  await page.waitForTimeout(200)
  check((await page.getByText('Cita con la dermatóloga').count()) > 0, 'evento en calendario')
  await page.goto(base + '/centro-de-control'); await page.getByRole('heading', { name: 'Mi centro de control' }).waitFor()
  check((await page.getByText('Cita con la dermatóloga').count()) > 0, 'evento en centro de control')

  // Presupuesto + gasto
  await page.goto(base + '/mi-vida/finanzas')
  await page.getByRole('button', { name: 'Categoría' }).click()
  await page.getByRole('dialog').getByLabel(new RegExp('^'+'Categoría'.replace(/[()]/g,'\\$&')+'( \\*)?$')).selectOption('Mercado')
  await page.getByRole('dialog').getByLabel(new RegExp('^'+'Tope mensual (COP)'.replace(/[()]/g,'\\$&')+'( \\*)?$')).fill('800000')
  await page.getByRole('dialog').getByLabel(new RegExp('^'+'Nombre (opcional)'.replace(/[()]/g,'\\$&')+'( \\*)?$')).fill('Mercado del mes')
  await page.getByRole('dialog').getByRole('button', { name: 'Guardar' }).click()
  await page.waitForTimeout(200)
  await page.getByRole('button', { name: 'Gasto', exact: true }).click()
  await page.getByRole('dialog').getByLabel(new RegExp('^'+'Valor (COP)'.replace(/[()]/g,'\\$&')+'( \\*)?$')).fill('250000')
  await page.getByRole('dialog').getByLabel(new RegExp('^'+'Concepto'.replace(/[()]/g,'\\$&')+'( \\*)?$')).fill('Mercado de la semana')
  await page.getByRole('dialog').getByLabel(new RegExp('^'+'Categoría'.replace(/[()]/g,'\\$&')+'( \\*)?$')).selectOption('Mercado')
  await page.getByRole('dialog').getByRole('button', { name: 'Guardar' }).click()
  await page.waitForTimeout(300)
  const body = await page.locator('main').textContent()
  check(/250\.000/.test(body) && /800\.000/.test(body), 'gasto actualiza presupuesto')
  await page.goto(base + '/balance-mensual'); await page.getByRole('heading', { name: 'Mi balance mensual' }).waitFor()
  check(/250\.000/.test(await page.locator('main').textContent()), 'gasto en balance mensual')

  // Hábito
  await page.goto(base + '/dia-a-dia/habitos')
  await page.getByRole('button', { name: 'Nuevo hábito' }).first().click()
  await page.getByRole('dialog').getByLabel(new RegExp('^'+'Hábito'.replace(/[()]/g,'\\$&')+'( \\*)?$')).fill('Tomar agua')
  await page.getByRole('dialog').getByRole('button', { name: 'Guardar' }).click()
  await page.goto(base + '/')
  await page.getByRole('checkbox', { name: /Tomar agua/ }).click()
  // Prioridad e intención
  await page.getByRole('textbox', { name: 'Prioridad 1' }).fill('Terminar la propuesta')
  await page.getByRole('textbox', { name: 'Prioridad 1' }).press('Enter')
  await page.getByRole('textbox', { name: 'Intención del día' }).fill('Ir despacio y con presencia')
  await page.getByRole('textbox', { name: 'Intención del día' }).press('Enter')
  await page.waitForTimeout(200)

  // Búsqueda global
  await page.keyboard.press('Control+k')
  await page.getByPlaceholder(/Busca pendientes/).fill('dermatologa')
  check(await page.getByRole('dialog').getByText('Cita con la dermatóloga').isVisible(), 'búsqueda sin tildes')
  await page.keyboard.press('Escape')

  // Persistencia
  await page.reload()
  await page.waitForTimeout(400)
  check(await page.getByText('Laura').first().isVisible(), 'nombre persiste')
  check((await page.getByRole('textbox', { name: 'Prioridad 1' }).inputValue()) === 'Terminar la propuesta', 'prioridad persiste')
  check(await page.getByText('Cita con la dermatóloga').first().isVisible(), 'próximo evento importante en inicio')
  await page.screenshot({ path: shots + 'home-desk.png', fullPage: true })
  await page.goto(base + '/mi-vida/finanzas'); await page.waitForTimeout(500)
  await page.screenshot({ path: shots + 'finance.png', fullPage: true })
  await page.goto(base + '/dia-a-dia/calendario'); await page.waitForTimeout(300)
  await page.screenshot({ path: shots + 'calendar.png' })
  await page.goto(base + '/bienestar/diario'); await page.waitForTimeout(300)
  await page.screenshot({ path: shots + 'empty-section.png' })

  // Móvil
  const m = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })
  await m.goto(base + '/'); await m.waitForTimeout(400)
  await m.screenshot({ path: shots + 'home-mobile.png' })
  await m.getByRole('button', { name: 'Abrir menú' }).click()
  await m.waitForTimeout(300)
  await m.screenshot({ path: shots + 'menu-mobile.png' })
  await m.getByRole('dialog', { name: 'Menú' }).getByRole('link', { name: /Mi bienestar/ }).click()
  await m.waitForTimeout(300)
  check(m.url().endsWith('/bienestar'), 'menú móvil navega a universo')
  await m.goto(base + '/dia-a-dia/habitos'); await m.waitForTimeout(300)
  await m.screenshot({ path: shots + 'habits-mobile.png' })

  console.log('errors:', errors.length ? errors.join('\n') : 'none')
  await browser.close()
})()
