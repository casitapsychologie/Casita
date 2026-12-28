/* QA de la Fase 3: funcionalidad central y conexiones entre módulos. */
const { chromium } = require('playwright')
const { readData, seedLegacy, clearAll } = require('./lib.cjs')
const ROOT = process.env.QA_URL || 'http://localhost:4173/'
const base = ROOT + '#'
const shots = process.env.QA_SHOTS || require('node:os').tmpdir() + '/'

const pad = (n) => String(n).padStart(2, '0')
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); return iso(new Date(y, m - 1, d + n)) }
const addMonths = (s, n) => { const [y, m, d] = s.split('-').map(Number); const t = new Date(y, m - 1 + n, 1); const last = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(); t.setDate(Math.min(d, last)); return iso(t) }
const T = iso(new Date())
const WEEKDAYS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']
const todayName = WEEKDAYS[(new Date().getDay() + 6) % 7]

let failures = 0
const check = (cond, msg) => { if (!cond) { failures++; process.exitCode = 1 } console.log((cond ? 'OK  ' : 'FAIL') + ' ' + msg) }

;(async () => {
  const browser = await chromium.launch()
  try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } })
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))

  const go = async (r) => { await page.goto(base + r); await page.locator('main h1').first().waitFor({ timeout: 8000 }).catch(() => {}); await page.waitForTimeout(250) }
  const db = () => readData(page)
  const dlg = () => page.getByRole('dialog')
  const field = (label) => dlg().getByLabel(new RegExp('^' + label.replace(/[()?¿.]/g, '\\$&') + '( \\*)?$'))
  const save = async () => { await dlg().getByRole('button', { name: 'Guardar' }).click(); await page.waitForTimeout(250) }
  const main = () => page.locator('main')
  const row = (text) => main().locator('li').filter({ hasText: text }).last()

  /* ── A. Migración de datos de versiones anteriores ── */
  await go('/')
  const now = new Date().toISOString()
  const meta = { createdAt: now, updatedAt: now }
  await seedLegacy(page, {
    lists: [{ id: 'l1', title: 'Maleta', items: ['Pasaporte', 'Cargador'], checked: ['Pasaporte'], ...meta }],
    routines: [{ id: 'r1', title: 'Mañana tranquila', moment: 'Mañana', steps: ['Agua', 'Estirar'], ...meta }],
    goals: [{ id: 'g1', title: 'Correr 10K', status: 'Lograda', progress: 100, ...meta }],
    ideas: [{ id: 'i1', title: 'Podcast', stage: 'Explorando', ...meta }],
    habits: [{ id: 'h1', title: 'Leer', frequency: 'semanal', target: 3, log: [], ...meta }],
    learning: [{ id: 'a1', title: 'Francés', kind: 'Idioma', status: 'En curso', ...meta }],
    tasks: [{ id: 't1', title: 'Tarea antigua', done: true, ...meta }],
  })
  await go('/espacio-creativo/listas')
  check((await row('Pasaporte').getByRole('checkbox').getAttribute('aria-checked')) === 'true', 'migración: elemento marcado de lista antigua')
  await row('Cargador').getByRole('checkbox').click(); await page.waitForTimeout(200)
  const migrated = await db()
  check(migrated.lists[0].items.every((i) => typeof i === 'object' && i.id && i.text) && !('checked' in migrated.lists[0]), 'migración: la lista se guarda con el modelo nuevo al editarla')
  await go('/dia-a-dia/rutinas')
  check(await main().getByText('Estirar').isVisible(), 'migración: pasos de rutina antigua')
  await go('/metas/metas')
  check((await main().getByLabel('Estado de Correr 10K').inputValue()) === 'alcanzada', 'migración: «Lograda» pasa a «alcanzada»')
  await go('/espacio-creativo/ideas')
  check(await main().locator('article, li').filter({ hasText: 'Podcast' }).getByText('En desarrollo').first().isVisible(), 'migración: etapa de idea pasa a estado')
  await go('/dia-a-dia/habitos')
  check(await main().getByText('Todos los días').first().isVisible(), 'migración: hábito semanal pasa a diario')
  await go('/metas/aprendizaje')
  check(await main().getByText('Idioma').first().isVisible(), 'migración: tipo de aprendizaje pasa a categoría')
  await go('/dia-a-dia/pendientes'); await page.getByRole('tab', { name: /Completados/ }).click()
  check(await main().getByText('Tarea antigua').isVisible(), 'migración: tarea hecha tiene estado «completada»')
  await clearAll(page)

  /* ── B. Pendientes: CRUD, recurrencia, atrasos, filtros y orden ── */
  await go('/dia-a-dia/pendientes')
  const newTask = async (v) => {
    await page.getByRole('button', { name: 'Nuevo pendiente' }).first().click()
    await field('Pendiente').fill(v.title)
    if (v.date !== undefined) await field('Fecha límite').fill(v.date)
    if (v.priority) await field('Prioridad').selectOption(v.priority)
    if (v.category) await field('Categoría').selectOption(v.category)
    if (v.status) await field('Estado').selectOption(v.status)
    if (v.repeat) await field('Se repite').selectOption({ label: v.repeat })
    await save()
  }
  await newTask({ title: 'Pagar arriendo', date: T, priority: 'alta', category: 'Finanzas', repeat: 'Cada mes' })
  await newTask({ title: 'Llamar al banco', date: addDays(T, -1), priority: 'baja', category: 'Trabajo' })
  await newTask({ title: 'Revisar correo', date: '', category: 'Trabajo', status: 'en curso' })
  await page.getByRole('tab', { name: /^Hoy/ }).click()
  check(await row('Pagar arriendo').isVisible(), 'pendiente con fecha de hoy en la pestaña Hoy')
  await page.getByRole('tab', { name: /Atrasados/ }).click()
  check(await row('Llamar al banco').getByText('Atrasado').isVisible(), 'pendiente vencido marcado como «Atrasado»')
  await page.getByRole('tab', { name: /^Todos/ }).click()
  await page.getByLabel('Filtrar por categoría').selectOption('Trabajo')
  check((await main().locator('ul li').filter({ hasText: /Llamar al banco|Revisar correo|Pagar arriendo/ }).count()) === 2, 'filtro por categoría')
  await page.getByLabel('Filtrar por prioridad').selectOption('baja')
  check((await main().locator('ul li').filter({ hasText: /Llamar al banco|Revisar correo/ }).count()) === 1, 'filtro por prioridad')
  await page.getByRole('button', { name: 'Quitar filtros' }).click()
  await page.getByLabel('Filtrar por estado').selectOption('en curso')
  check(await row('Revisar correo').isVisible() && !(await row('Llamar al banco').isVisible().catch(() => false)), 'filtro por estado')
  await page.getByRole('button', { name: 'Quitar filtros' }).click()
  await page.getByLabel('Filtrar por fecha').fill(addDays(T, -1))
  check(await row('Llamar al banco').isVisible() && !(await row('Pagar arriendo').isVisible().catch(() => false)), 'filtro por fecha')
  await page.getByRole('button', { name: 'Quitar filtros' }).click()
  await page.getByLabel('Ordenar').selectOption('title')
  const order = await main().locator('ul li').filter({ hasText: /Llamar al banco|Revisar correo|Pagar arriendo/ }).allInnerTexts()
  check(order[0].includes('Llamar') && order[1].includes('Pagar') && order[2].includes('Revisar'), 'ordenar por título')
  await page.getByRole('tab', { name: /^Hoy/ }).click()
  await row('Pagar arriendo').getByRole('checkbox').click(); await page.waitForTimeout(300)
  let d = await db(); let rent = d.tasks.find((t) => t.title === 'Pagar arriendo')
  check(rent.date === addMonths(T, 1) && rent.history.includes(T) && !rent.done, `tarea recurrente: al completarla pasa a ${addMonths(T, 1)} y guarda el historial`)
  check(await page.getByText(/Se repite: la próxima/).isVisible(), 'aviso de la siguiente repetición')
  check(d.tasks.filter((t) => t.title === 'Pagar arriendo').length === 1, 'la recurrencia no duplica registros')
  await page.getByRole('tab', { name: /Atrasados/ }).click()
  await row('Llamar al banco').getByRole('checkbox').click(); await page.waitForTimeout(300)
  d = await db(); const bank = d.tasks.find((t) => t.title === 'Llamar al banco')
  check(bank.status === 'completada' && bank.done && bank.doneAt, 'completar sincroniza estado, «done» y fecha de cierre')
  await go('/dia-a-dia/calendario')
  await page.getByRole('button', { name: 'Mes siguiente' }).click()
  check(await main().getByText('Pagar arriendo').first().isVisible(), 'la tarea recurrente aparece en el calendario el mes siguiente')

  /* ── C. Calendario: evento recurrente y vistas ── */
  await go('/dia-a-dia/calendario')
  await page.getByRole('button', { name: 'Nuevo evento' }).first().click()
  await field('Evento o cita').fill('Clase de yoga')
  await field('Fecha').fill(T)
  await field('Hora de inicio').fill('18:00')
  await field('Categoría').selectOption('Salud')
  await field('Se repite').selectOption({ label: 'Cada semana' })
  check(await field('Hasta').isVisible(), 'campo «Hasta» aparece solo si se repite')
  await field('Hasta').fill(addDays(T, 14))
  await save()
  await page.getByRole('tab', { name: 'Semana' }).click()
  const wk = main().locator('[data-view=semana]')
  check(await wk.getByText('Clase de yoga').isVisible(), 'vista semanal muestra el evento')
  await page.getByRole('button', { name: 'Semana siguiente' }).click()
  check(await wk.getByText('Clase de yoga').isVisible(), 'el evento se repite la semana siguiente')
  await page.getByRole('button', { name: 'Semana siguiente' }).click(); await page.getByRole('button', { name: 'Semana siguiente' }).click()
  check(!(await wk.getByText('Clase de yoga').isVisible().catch(() => false)), 'la repetición termina en la fecha «Hasta»')
  await page.getByRole('button', { name: 'Hoy' }).click()
  await page.getByRole('tab', { name: 'Día' }).click()
  check(await main().locator('[data-view=dia]').getByText('Clase de yoga').isVisible(), 'vista diaria muestra el evento en su hora')
  await page.getByRole('tab', { name: 'Mes' }).click()
  const yoga = () => main().getByRole('gridcell').filter({ hasText: 'Clase de yoga' }).count()
  let reps = await yoga()
  // A fin de mes la repetición ya cae en la hoja siguiente
  if (reps === 1) { await page.getByRole('button', { name: /^(Mes )?siguiente/i }).first().click(); await page.waitForTimeout(300); reps += await yoga(); await page.getByRole('button', { name: 'Hoy' }).click() }
  check(reps >= 2, 'vista mensual muestra las repeticiones')
  d = await db(); check(d.events.length === 1, 'un solo registro para todas las repeticiones')
  await go('/centro-de-control')
  check(await main().getByText('Clase de yoga').first().isVisible(), 'el evento aparece en el centro de control')

  /* ── D. Hábitos con días específicos, rachas y estadísticas ── */
  await go('/dia-a-dia/habitos')
  await page.getByRole('button', { name: 'Nuevo hábito' }).first().click()
  await field('Hábito').fill('Meditar')
  check(!(await dlg().getByRole('group', { name: 'Días de la semana' }).isVisible().catch(() => false)), 'días de la semana ocultos con frecuencia diaria')
  await field('Frecuencia').selectOption({ label: 'Algunos días de la semana' })
  await dlg().getByRole('button', { name: todayName, exact: true }).click()
  await save()
  await go('/dia-a-dia/mi-dia')
  const habitsBlock = main().locator('section').filter({ has: page.getByRole('heading', { name: 'Hábitos' }) })
  check(await habitsBlock.getByText('Meditar').isVisible(), 'el hábito aparece en Mi día el día programado')
  await habitsBlock.getByRole('checkbox').first().click(); await page.waitForTimeout(250)
  await page.getByRole('button', { name: 'Día siguiente' }).click()
  check(await habitsBlock.getByText('Día libre').isVisible(), 'no aparece un día no programado')
  await go('/dia-a-dia/habitos')
  const stats = main().locator('[data-habit-stats]').filter({ hasText: 'Meditar' })
  check((await stats.locator('dd').nth(0).innerText()) === '100%' && (await stats.locator('dd').nth(2).innerText()) === '1', 'estadística semanal 100 % y racha 1')
  check(await main().getByText('Esta semana').isVisible() && await main().getByText('Este mes').isVisible(), 'resumen semanal y mensual')

  /* ── E. Rutinas con pasos ordenables y seguimiento ── */
  await go('/dia-a-dia/rutinas')
  await page.getByRole('button', { name: 'Nueva rutina' }).first().click()
  await field('Nombre de la rutina').fill('Rutina de noche')
  await field('Momento').selectOption('Noche')
  for (const s of ['Apagar pantallas', 'Leer', 'Dormir']) { await field('Pasos').fill(s); await field('Pasos').press('Enter') }
  await dlg().getByRole('button', { name: 'Bajar' }).first().click()
  await save()
  const card = main().locator('article').filter({ hasText: 'Rutina de noche' })
  const steps = await card.locator('ol li').allInnerTexts()
  check(steps[0].includes('Leer') && steps[1].includes('Apagar pantallas'), 'los pasos se reordenan')
  for (const s of ['Leer', 'Apagar pantallas', 'Dormir']) await card.getByRole('checkbox', { name: new RegExp(s) }).click()
  await page.waitForTimeout(250)
  check(await card.getByText('Completa', { exact: true }).isVisible(), 'rutina completa al marcar todos los pasos')
  await page.reload(); await page.waitForTimeout(300)
  check(await main().locator('article').filter({ hasText: 'Rutina de noche' }).getByText('Completa', { exact: true }).waitFor({ timeout: 5000 }).then(() => true, () => false), 'el seguimiento persiste al recargar')
  await go('/dia-a-dia/mi-dia')
  check(await main().locator('section').filter({ has: page.getByRole('heading', { name: 'Rutinas' }) }).getByText('Completa').isVisible(), 'rutina completa visible en Mi día')

  /* ── F. Metas con hitos: el avance se calcula solo ── */
  await go('/metas/metas')
  await page.getByRole('button', { name: 'Nueva meta' }).first().click()
  await field('Meta').fill('Aprender a nadar')
  await field('Horizonte').selectOption('trimestral')
  for (const s of ['Inscribirme', 'Primera clase']) { await field('Hitos').fill(s); await field('Hitos').press('Enter') }
  await save()
  await page.getByRole('tab', { name: /Trimestrales/ }).click()
  const goal = main().locator('[data-goal]').filter({ hasText: 'Aprender a nadar' })
  check((await goal.locator('[data-goal-pct]').innerText()) === '0%', 'meta nueva en 0 %')
  await goal.getByRole('button', { name: /Aprender a nadar/ }).first().click()
  await goal.getByRole('checkbox', { name: /Inscribirme/ }).click(); await page.waitForTimeout(250)
  check((await goal.locator('[data-goal-pct]').innerText()) === '50%' && (await goal.getByLabel('Estado de Aprender a nadar').inputValue()) === 'en curso', 'hito alcanzado: 50 % y estado «en curso»')
  await goal.getByRole('checkbox', { name: /Primera clase/ }).click(); await page.waitForTimeout(250)
  check((await goal.locator('[data-goal-pct]').innerText()) === '100%' && (await goal.getByLabel('Estado de Aprender a nadar').inputValue()) === 'alcanzada', 'todos los hitos: 100 % y meta «alcanzada»')

  /* ── G. Proyectos: avance automático por tareas ── */
  await go('/metas/proyectos')
  await page.getByRole('button', { name: 'Nuevo proyecto' }).first().click()
  await field('Proyecto').fill('Mudanza')
  await field('Tipo').selectOption('Familiar')
  await field('Meta relacionada').selectOption({ label: 'Aprender a nadar' })
  await field('Presupuesto (COP, opcional)').fill('2000000')
  await field('Objetivos').fill('Cambiar de barrio\nAhorrar en transporte')
  await save()
  await main().getByRole('button', { name: /Mudanza/ }).first().click()
  for (const s of ['Empacar libros', 'Contratar camión']) { await page.getByLabel('Nuevo pendiente').fill(s); await page.getByLabel('Nuevo pendiente').press('Enter'); await page.waitForTimeout(150) }
  await row('Empacar libros').getByRole('checkbox').click(); await page.waitForTimeout(250)
  check(await main().getByText('1/2 pendientes').isVisible(), 'tarea completada actualiza el avance del proyecto (1/2)')
  check(await main().getByText('Ahorrar en transporte').isVisible() && await main().getByText(/Presupuesto/).first().isVisible(), 'objetivos y presupuesto visibles')
  await go('/dia-a-dia/pendientes'); await page.getByRole('tab', { name: /^Todos/ }).click()
  check(await row('Contratar camión').getByText('Mudanza').isVisible(), 'tarea del proyecto aparece en Mis pendientes con su proyecto')
  d = await db(); check(d.tasks.filter((t) => t.title === 'Contratar camión').length === 1, 'sin duplicados entre páginas')

  /* ── H. Notas: vínculo, archivo y búsqueda ── */
  await go('/espacio-creativo/notas')
  await page.getByRole('button', { name: 'Nueva nota' }).first().click()
  await field('Título').fill('Cajas por habitación')
  await field('Contenido').fill('Sala: 4 cajas')
  await field('Proyecto').selectOption({ label: 'Mudanza' })
  await save()
  await go('/metas/proyectos'); await main().getByRole('button', { name: /Mudanza/ }).first().click()
  check(await main().getByText('Cajas por habitación').isVisible(), 'la nota vinculada aparece en el proyecto')
  await go('/espacio-creativo/notas')
  await main().getByText('Cajas por habitación').click()
  await dlg().getByRole('button', { name: 'Archivar' }).click(); await page.waitForTimeout(250)
  check(!(await main().getByText('Cajas por habitación').isVisible().catch(() => false)), 'nota archivada sale de la lista')
  await page.getByRole('button', { name: 'Ver archivadas' }).click()
  check(await main().getByText('Cajas por habitación').isVisible(), '«Ver archivadas» la muestra')
  await main().getByText('Cajas por habitación').click()
  await dlg().getByRole('button', { name: 'Restaurar' }).click(); await page.waitForTimeout(250)
  await page.getByRole('button', { name: 'Ver activas' }).click()
  await main().getByPlaceholder('Buscar…').fill('caja')
  check(await main().getByText('Cajas por habitación').isVisible(), 'nota restaurada y encontrada con la búsqueda')

  /* ── I. Ideas: convertir en proyecto o meta ── */
  await go('/espacio-creativo/ideas')
  for (const t of ['Tienda de plantas', 'Correr una media maratón']) {
    await page.getByRole('button', { name: 'Nueva idea' }).first().click()
    await field('Idea').fill(t); await field('Categoría').selectOption(t.startsWith('Tienda') ? 'Negocio' : 'Personal'); await save()
  }
  await main().getByText('Tienda de plantas').click()
  await dlg().getByRole('button', { name: 'Convertir en proyecto' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Convertir' }).last().click(); await page.waitForTimeout(400)
  check(await dlg().getByText('Editar proyecto').isVisible(), 'al convertir se abre el proyecto nuevo')
  await page.keyboard.press('Escape'); await page.waitForTimeout(150)
  await main().getByText('Correr una media maratón').click()
  await dlg().getByRole('button', { name: 'Convertir en meta' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Convertir' }).last().click(); await page.waitForTimeout(400)
  await page.keyboard.press('Escape')
  d = await db()
  const idea = d.ideas.find((i) => i.title === 'Tienda de plantas'); const proj = d.projects.find((p) => p.title === 'Tienda de plantas')
  const idea2 = d.ideas.find((i) => i.title === 'Correr una media maratón'); const goal2 = d.goals.find((g) => g.title === 'Correr una media maratón')
  check(proj && idea.projectId === proj.id && idea.status === 'en desarrollo', 'idea → proyecto: creado, vinculado y en desarrollo')
  check(goal2 && idea2.goalId === goal2.id, 'idea → meta: creada y vinculada')

  /* ── J. Listas reutilizables ── */
  await go('/espacio-creativo/listas')
  await page.getByRole('button', { name: 'Nueva lista' }).first().click()
  await field('Nombre de la lista').fill('Mercado')
  for (const s of ['Leche', 'Pan']) { await field('Elementos').fill(s); await field('Elementos').press('Enter') }
  await dlg().getByText('Lista reutilizable').click()
  await save()
  const list = main().locator('[data-list]').filter({ hasText: 'Mercado' }).first()
  await list.getByRole('checkbox', { name: /Leche/ }).click(); await page.waitForTimeout(200)
  check(await list.getByText('1/2').isVisible(), 'marcar elemento de lista')
  await list.getByRole('button', { name: 'Reiniciar marcas' }).click(); await page.waitForTimeout(200)
  check(await list.getByText('0/2').isVisible(), 'reiniciar marcas para reutilizar')
  await list.getByLabel('Añadir elemento').fill('Huevos'); await list.getByLabel('Añadir elemento').press('Enter'); await page.waitForTimeout(200)
  check(await list.getByText('0/3').isVisible(), 'añadir elemento en línea')
  await list.getByRole('button', { name: 'Duplicar lista' }).click(); await page.waitForTimeout(250)
  check(await main().getByText('Mercado (copia)').isVisible(), 'duplicar lista')

  /* ── K. Pequeñas victorias e intención ── */
  await go('/dia-a-dia/mi-dia')
  await page.getByLabel('Intención del día').first().fill('Hoy elijo la calma'); await page.getByLabel('Intención del día').first().press('Enter')
  await page.getByLabel('Nueva pequeña victoria').fill('Terminé el informe'); await page.getByLabel('Nueva pequeña victoria').press('Enter'); await page.waitForTimeout(250)
  await page.reload(); await page.waitForTimeout(300)
  check(await main().getByText('Terminé el informe').waitFor({ timeout: 5000 }).then(() => true, () => false), 'la victoria persiste al recargar')
  await go('/centro-de-control')
  check(await main().getByText('Terminé el informe').isVisible() && await main().getByText('Hoy elijo la calma').isVisible(), 'victorias e intención en el centro de control')
  check(await main().getByText('Mudanza').first().isVisible(), 'proyectos en curso en el centro de control')
  await go('/')
  check(await main().getByText('Terminé el informe').isVisible(), 'victorias en el inicio')
  await go('/reinicio-semanal')
  check(await main().getByText('Pequeñas victorias').isVisible(), 'victorias en el reinicio semanal')

  /* ── L. Aprendizaje ── */
  await go('/metas/aprendizaje')
  await page.getByRole('button', { name: 'Nuevo aprendizaje' }).first().click()
  await field('¿Qué estás aprendiendo?').fill('Inglés B2'); await field('Tipo').selectOption('Idioma'); await save()
  await page.getByLabel('Filtrar por tipo').selectOption('Idioma')
  check(await main().getByText('Inglés B2').isVisible(), 'aprendizaje por tipo')

  /* ── M. Búsqueda global en elementos de lista ── */
  await go('/')
  await page.keyboard.press('Control+k'); await page.waitForTimeout(200)
  await page.getByRole('dialog').getByRole('combobox').or(page.getByRole('dialog').getByRole('searchbox')).or(page.getByRole('dialog').locator('input')).first().fill('huevos'); await page.waitForTimeout(250)
  check(await page.getByRole('dialog').getByText('Mercado').first().isVisible(), 'la búsqueda global encuentra elementos de listas')
  await page.keyboard.press('Escape')

  /* ── N. Móvil: páginas nuevas sin desbordes ── */
  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })
  mobile.on('pageerror', (e) => errors.push(e.message))
  await mobile.goto(base + '/'); await mobile.waitForTimeout(400); await seedLegacy(mobile, await db())
  for (const r of ['/dia-a-dia/mi-dia', '/dia-a-dia/calendario', '/dia-a-dia/pendientes', '/dia-a-dia/habitos', '/dia-a-dia/rutinas', '/metas/metas', '/metas/proyectos', '/espacio-creativo/listas', '/centro-de-control']) {
    await mobile.goto(base + r); await mobile.locator('main h1').first().waitFor({ timeout: 8000 }).catch(() => {}); await mobile.waitForTimeout(300)
    const over = await mobile.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    check(over <= 1, `móvil ${r} sin desborde horizontal`)
    await mobile.screenshot({ path: shots + 'm' + r.replace(/\//g, '_') + '.png', fullPage: true })
  }
  await mobile.goto(base + '/dia-a-dia/calendario'); await mobile.getByRole('tab', { name: 'Semana' }).click(); await mobile.waitForTimeout(200)
  check(await mobile.locator('[data-view=semana]').isVisible(), 'móvil: vista semanal')
  await mobile.screenshot({ path: shots + 'm_calendario_semana.png', fullPage: true })
  for (const r of ['/dia-a-dia/mi-dia', '/metas/metas', '/dia-a-dia/habitos', '/dia-a-dia/rutinas', '/centro-de-control']) {
    await go(r); await page.screenshot({ path: shots + 'd' + r.replace(/\//g, '_') + '.png', fullPage: true })
  }

  console.log('errores de consola:', errors.length ? errors.join('\n') : 'ninguno')
  if (errors.length) process.exitCode = 1
  console.log(failures ? `${failures} fallos` : 'todo OK')
  } catch (e) { console.error('ERROR', e.message.split('\n').slice(0, 3).join(' ')); process.exitCode = 1 } finally { await browser.close() }
})().catch((e) => { console.error(e); process.exitCode = 1 })
