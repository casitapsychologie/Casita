/*
 * QA Fase 5: módulos avanzados. Prueba CRUD real, persistencia tras recargar,
 * relaciones entre módulos (sin duplicados) y vistas de celular y iPad.
 */
const { chromium, devices } = require('playwright')
const { randomUUID: uid } = require('node:crypto')
const { readData, seedLegacy, clearAll } = require('./lib.cjs')

const ROOT = process.env.QA_URL || 'http://localhost:4173/'
const base = ROOT + '#'
const shots = process.env.QA_SHOTS || require('node:os').tmpdir() + '/'
const pad = (n) => String(n).padStart(2, '0')
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); return iso(new Date(y, m - 1, d + n)) }
const T = iso(new Date())
const MONDAY = addDays(T, -((new Date().getDay() + 6) % 7))

let failures = 0
const check = (cond, msg) => { if (!cond) { failures++; process.exitCode = 1 } console.log((cond ? 'OK  ' : 'FAIL') + ' ' + msg) }
const seen = (loc, ms = 5000) => loc.first().waitFor({ timeout: ms }).then(() => true, () => false)

;(async () => {
  const browser = await chromium.launch()
  const errors = []
  try {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } })
    const page = await ctx.newPage()
    page.setDefaultTimeout(8000)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
    const go = async (r) => { await page.goto(base + r); await page.locator('main h1').first().waitFor({ timeout: 8000 }).catch(() => {}); await page.waitForTimeout(250) }
    const dlg = () => page.getByRole('dialog')
    const save = async () => { await dlg().getByRole('button', { name: /^Guardar/ }).click(); await page.waitForTimeout(350) }
    const db = () => readData(page)

    await go('/')
    await clearAll(page)
    const now = new Date().toISOString()
    const meta = { createdAt: now, updatedAt: now }
    const ids = { habit: uid(), goal: uid(), saving: uid(), wish: uid(), home: uid(), trip: uid(), special: uid(), board: uid(), dream: uid(), book: uid(), coll: uid(), oldMood: uid(), pastAppt: uid() }
    await seedLegacy(page, {
      habits: [{ id: ids.habit, title: 'Moverme', frequency: 'diario', log: [], ...meta }],
      goals: [{ id: ids.goal, title: 'Correr 10K', status: 'en curso', horizon: 'anual', milestones: [{ id: uid(), text: 'Correr 5K', done: true }, { id: uid(), text: 'Correr 8K', done: false }], ...meta }],
      savings: [{ id: ids.saving, title: 'Fondo de emergencia', target: 1000000, current: 100000, ...meta }],
      wishlist: [{ id: ids.wish, title: 'Lámpara de lectura', price: 120000, category: 'Hogar', ...meta }],
      home: [{ id: ids.home, title: 'Limpiar la nevera', room: 'Cocina', kind: 'Limpieza', frequency: 'Semanal', next: addDays(T, -1), ...meta }],
      trips: [{ id: ids.trip, title: 'Salento', status: 'Planeando', budget: 800000, start: addDays(T, 20), end: addDays(T, 23), packing: [{ id: uid(), text: 'Botas', done: false }, { id: uid(), text: 'Impermeable', done: false }], itinerary: [{ id: uid(), text: 'Valle del Cocora', day: addDays(T, 21) }], ...meta }],
      specialDates: [{ id: ids.special, title: 'Aniversario', date: addDays(T, 3), kind: 'Aniversario', yearly: false, remindDays: 7, ...meta }],
      boards: [{ id: ids.board, title: 'Mi 2027', color: 'Valö', ...meta }],
      dreams: [{ id: ids.dream, title: 'Cruzar la meta', kind: 'Frase', area: 'Salud', goalId: ids.goal, boardId: ids.board, ...meta }],
      books: [{ id: ids.book, title: 'Cien años de soledad', author: 'García Márquez', status: 'Leyendo', pages: 471, ...meta }],
      moods: [{ id: ids.oldMood, date: addDays(T, -2), emotion: 'Calma', intensity: 3, ...meta }],
      health: [{ id: ids.pastAppt, title: 'Control odontológico', kind: 'Control', status: 'Programada', date: addDays(T, -3), ...meta }],
      budgets: [{ id: uid(), category: 'Total del mes', amount: 500000, ...meta }, { id: uid(), category: 'Mercado', amount: 100000, ...meta }],
    })
    const d0 = await db()
    check(d0.moods?.find((m) => m.id === ids.oldMood)?.intensity === 6, 'migración: intensidad 1–5 antigua pasa a la escala 1–10 (3 → 6)')

    /* ── Emociones ── */
    await go('/bienestar/emociones')
    await page.getByRole('button', { name: 'Registrar cómo me siento' }).click()
    await dlg().getByLabel('Emoción principal').selectOption('Alegría')
    await dlg().locator('input[type=range]').fill('8')
    await dlg().getByRole('group', { name: 'También sentí' }).getByRole('button', { name: 'Gratitud' }).click()
    await dlg().getByLabel(/Comentario/).fill('Día de sol')
    await save()
    const mood = (await db()).moods.find((m) => m.emotion === 'Alegría')
    check(mood && mood.intensity === 8 && mood.emotions?.includes('Gratitud') && mood.date === T, 'emoción guardada con intensidad 8/10, emociones y fecha de hoy')
    check(await seen(page.getByRole('button', { name: new RegExp(`Alegría, intensidad 8 de 10`) })), 'el calendario emocional muestra el día con su emoción')
    check(await seen(page.getByText('Evolución de la intensidad')), 'gráfico de evolución de la intensidad')

    /* ── Salud ── */
    await go('/bienestar/salud')
    check(await seen(page.getByText(/no hace diagnósticos ni da recomendaciones médicas/)), 'salud: aviso de que no hay diagnósticos ni recomendaciones')
    await page.getByRole('button', { name: 'Cita o control' }).click()
    await dlg().getByLabel('Registro').fill('Cita con dermatología')
    await dlg().getByLabel('Fecha', { exact: true }).fill(addDays(T, 5))
    await dlg().getByLabel('Hora').fill('09:30')
    await save()
    check(await seen(page.locator('section', { hasText: 'Próximas citas' }).getByText('Cita con dermatología')), 'la cita aparece en «Próximas citas y controles»')
    await page.locator('li', { hasText: 'Control odontológico' }).getByRole('button', { name: 'Realizada' }).click(); await page.waitForTimeout(300)
    check((await db()).health.find((h) => h.id === ids.pastAppt)?.status === 'Realizada', 'una cita pasada se marca como realizada')
    await go('/dia-a-dia/calendario')
    await page.goto(base + '/dia-a-dia/mi-dia')
    // La cita a 5 días se ve en el calendario del mes o de la semana siguiente; comprobamos el selector de agenda con Mi día de esa fecha
    await page.getByLabel('Elegir fecha').fill(addDays(T, 5)); await page.waitForTimeout(300)
    check(await seen(page.getByText('Cita con dermatología')), 'la cita aparece en la agenda de Mi día de esa fecha')

    /* ── Movimiento → hábito ── */
    await go('/bienestar/movimiento')
    await page.getByRole('button', { name: 'Registrar actividad' }).click()
    await dlg().getByLabel('Actividad').fill('Caminata al parque')
    await dlg().getByLabel('Duración (minutos)').fill('40')
    await dlg().getByLabel('Cuenta para el hábito').selectOption({ label: 'Moverme' })
    await save()
    const d1 = await db()
    check(d1.workouts?.some((w) => w.title === 'Caminata al parque' && w.minutes === 40), 'actividad guardada')
    check(d1.habits.find((h) => h.id === ids.habit)?.log.includes(T), 'la actividad marca el hábito vinculado como cumplido hoy')
    await page.getByRole('tab', { name: 'Por mes' }).click()
    check(await seen(page.getByText('Minutos activos por mes')), 'estadísticas mensuales de movimiento')

    /* ── Alimentación: receta → plan → lista de mercado ── */
    await go('/bienestar/alimentacion')
    await page.getByRole('button', { name: 'Receta' }).first().click()
    await dlg().getByLabel('Receta').fill('Arepas de queso')
    await dlg().getByLabel('Ingredientes').fill('Harina de maíz\nQueso campesino\nMantequilla')
    await save()
    await page.getByRole('button', { name: new RegExp(`Planear almuerzo del`) }).first().click()
    await dlg().getByLabel('Receta').selectOption({ label: 'Arepas de queso' })
    await dlg().getByLabel('Ingredientes adicionales').fill('Aguacate\nqueso campesino')
    await save()
    const meal = (await db()).meals?.[0]
    check(meal && meal.meal === 'Almuerzo' && meal.date === MONDAY && !meal.title, 'comida planeada con receta, sin repetir el nombre del plato')
    check(await seen(page.locator('td').getByRole('button', { name: 'Arepas de queso' })), 'el plan semanal muestra el plato con el nombre de la receta')
    await page.getByRole('button', { name: 'Generar lista de mercado' }).click()
    await page.getByRole('alertdialog').or(page.getByRole('dialog')).getByRole('button', { name: 'Generar lista' }).click(); await page.waitForTimeout(500)
    let shop = (await db()).shopping ?? []
    check(shop.length === 4 && shop.every((s) => /Menú de la semana/.test(s.source)), 'lista de mercado generada: 4 artículos (sin repetir «queso campesino»), con su origen')
    await page.getByRole('button', { name: 'Generar lista de mercado' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Generar lista' }).click(); await page.waitForTimeout(500)
    shop = (await db()).shopping ?? []
    check(shop.length === 4, 'generar de nuevo no duplica artículos pendientes')
    await go('/mi-vida/compras')
    check(await seen(page.getByText('Harina de maíz')), 'los artículos aparecen en Mi lista de mercado')

    /* ── Gratitud y autocuidado ── */
    await go('/bienestar/gratitud')
    await page.getByRole('button', { name: 'Momento positivo' }).click()
    await dlg().getByLabel(/Hoy agradezco/).fill('Un café con mi hermana')
    await save()
    check((await db()).gratitude?.[0]?.kind === 'Momento positivo', 'momento positivo guardado con su tipo')
    check(await seen(page.getByText('Momentos positivos este mes')), 'estadísticas de gratitud')

    /* ── Finanzas: presupuesto global, alertas, año ── */
    await go('/mi-vida/finanzas')
    await page.getByRole('button', { name: 'Gasto', exact: true }).click()
    await dlg().getByLabel('Valor (COP)').fill('130000')
    await dlg().getByLabel('Concepto').fill('Mercado grande')
    await dlg().getByLabel('Categoría').selectOption('Mercado')
    await dlg().getByLabel('Fijo o variable').selectOption('Variable')
    await save()
    check(await seen(page.getByText(/Superaste Mercado por/)), 'alerta visual al superar el presupuesto de una categoría')
    check(await seen(page.getByText('Presupuesto global')), 'presupuesto global con lo previsto, lo gastado y lo que queda')
    await page.getByRole('tab', { name: 'Año' }).click()
    check(await seen(page.getByText(`Mes a mes en ${T.slice(0, 4)}`)), 'vista anual del balance')

    /* ── Ahorros: aportes y retiros ── */
    await go('/mi-vida/ahorros')
    await page.getByRole('button', { name: 'Aporte' }).click()
    await dlg().getByLabel('Valor (COP)').fill('50000'); await save()
    await page.getByRole('button', { name: 'Retiro' }).click()
    await dlg().getByLabel('Valor (COP)').fill('20000'); await save()
    const d2 = await db()
    const moves = d2.transactions.filter((t) => t.savingId === ids.saving)
    check(moves.length === 2 && moves.some((t) => t.kind === 'gasto' && t.category === 'Ahorro' && t.amount === 50000) && moves.some((t) => t.kind === 'ingreso' && t.category === 'Retiro de ahorro'), 'aporte y retiro quedan como movimientos de finanzas vinculados a la meta')
    check(d2.savings.find((s) => s.id === ids.saving)?.current === 100000, 'el ahorro inicial no se modifica (sin duplicar el dinero)')
    check(await seen(page.getByText(/130\.000 de \$\s?1\.000\.000/)), 'el avance suma inicial + aportes − retiros (130.000)')
    await page.getByRole('button', { name: /Ver historial/ }).click()
    check(await seen(page.getByText('Evolución del ahorro')), 'gráfico de evolución del ahorro')

    /* ── Deseos → gasto sin duplicar ── */
    await go('/mi-vida/deseos')
    await page.getByRole('button', { name: 'Lo compré' }).click()
    await dlg().getByLabel('Valor pagado (COP)').fill('110000'); await save()
    let d3 = await db()
    check(d3.wishlist.find((w) => w.id === ids.wish)?.status === 'comprado' && d3.transactions.filter((t) => t.wishlistId === ids.wish).length === 1, 'la compra cambia el deseo a comprado y crea un único gasto')
    await page.getByRole('tab', { name: /Historial de compras/ }).click()
    await page.locator('li', { hasText: 'Lámpara de lectura' }).first().click()
    await dlg().getByRole('button', { name: 'Editar gasto de la compra' }).click(); await page.waitForTimeout(200)
    await dlg().getByLabel('Valor pagado (COP)').fill('115000'); await save()
    d3 = await db()
    const wishTx = d3.transactions.filter((t) => t.wishlistId === ids.wish)
    check(wishTx.length === 1 && wishTx[0].amount === 115000, 'editar la compra actualiza el mismo gasto (no lo duplica)')
    await go('/mi-vida/finanzas')
    check(await seen(page.getByText('Compra de la lista de deseos')), 'el gasto de la compra aparece en finanzas con su vínculo')

    /* ── Hogar → pendientes y Mi día ── */
    await go('/dia-a-dia/pendientes')
    check(await seen(page.getByText('Limpiar la nevera')), 'la tarea del hogar atrasada aparece en Mis pendientes')
    await go('/dia-a-dia/mi-dia')
    check(await seen(page.getByText('Limpiar la nevera')), 'la tarea del hogar aparece en Mi día')
    await page.getByRole('button', { name: '«Limpiar la nevera»' }).or(page.getByRole('button', { name: 'Marcar «Limpiar la nevera» como hecha' })).first().click(); await page.waitForTimeout(400)
    const home = (await db()).home.find((h) => h.id === ids.home)
    check(home.doneDates?.includes(T) && home.next === addDays(T, 7), 'marcarla como hecha guarda la fecha y la reprograma a la semana siguiente')
    await go('/mi-vida/hogar')
    await page.getByRole('tab', { name: 'Calendario' }).click()
    check(await seen(page.getByRole('button', { name: /Hecha: Limpiar la nevera/ })), 'el calendario del hogar muestra lo hecho')

    /* ── Fechas especiales y familia ── */
    await go('/mi-vida/fechas-especiales')
    check(await seen(page.locator('section', { hasText: 'Se acercan' }).getByText('Aniversario')), 'aviso anticipado de la fecha especial (dentro de los días elegidos)')
    await page.locator('li', { hasText: 'Aniversario' }).last().getByRole('button', { name: 'Regalo' }).click()
    await dlg().getByLabel('Regalo').fill('Cena sorpresa'); await save()
    check((await db()).gifts?.[0]?.specialDateId === ids.special, 'idea de regalo vinculada a la fecha especial')
    await go('/dia-a-dia/mi-dia')
    check(await seen(page.getByText('Se acercan')), 'Mi día muestra las fechas que se acercan')
    await go('/mi-vida/familia')
    await page.getByRole('tab', { name: /Planes y eventos/ }).click()
    await page.getByRole('button', { name: 'Plan familiar' }).first().click()
    await dlg().getByLabel('Plan o acontecimiento').fill('Almuerzo donde la abuela')
    await dlg().getByLabel('Fecha', { exact: true }).fill(addDays(T, 2))
    await save()
    check((await db()).familyEvents?.[0]?.title === 'Almuerzo donde la abuela', 'plan familiar guardado')
    check(await seen(page.locator('section', { hasText: 'Próximos 60 días' }).getByText('Almuerzo donde la abuela')), 'el plan aparece en los próximos 60 días')

    /* ── Viajes: detalle, reservas, equipaje, gastos ── */
    await go('/mi-vida/viajes')
    await page.getByRole('button', { name: 'Abrir el viaje Salento' }).click(); await page.waitForTimeout(300)
    check(await seen(page.getByText('Valle del Cocora')), 'detalle del viaje con itinerario por día')
    await page.getByRole('tab', { name: 'Equipaje y documentos' }).click()
    await page.getByRole('checkbox', { name: 'Marcar «Botas»' }).click(); await page.waitForTimeout(300)
    check((await db()).trips.find((t) => t.id === ids.trip).packing.find((p) => p.text === 'Botas').done === true, 'marcar equipaje se guarda')
    await page.getByRole('tab', { name: /Reservas/ }).click()
    await page.getByRole('button', { name: 'Reserva' }).click()
    await dlg().getByLabel('Nombre').fill('Hostal La Serrana'); await dlg().getByLabel('Código de reserva').fill('ABC123'); await save()
    await page.getByRole('tab', { name: /Gastos/ }).click()
    await page.getByRole('button', { name: 'Gasto del viaje' }).click()
    await dlg().getByLabel('Valor (COP)').fill('300000'); await dlg().getByLabel('Concepto').fill('Hostal 3 noches'); await save()
    const d4 = await db()
    const tripTx = d4.transactions.filter((t) => t.tripId === ids.trip)
    check(d4.bookings?.[0]?.tripId === ids.trip && tripTx.length === 1 && tripTx[0].category === 'Viajes', 'reserva y gasto quedan vinculados al viaje (un solo movimiento)')
    check(await seen(page.getByText(/Quedan \$\s?500\.000/)), 'presupuesto previsto vs. gasto real del viaje')
    await go('/mi-vida/finanzas')
    check(await seen(page.getByText('Viaje: Salento')), 'el gasto del viaje aparece en finanzas (mismo registro)')

    /* ── Tablero de sueños ── */
    await go('/mundo-interior/tablero-de-suenos')
    check(await seen(page.getByText(/Meta: Correr 10K · 50%/)), 'el sueño muestra el avance real de la meta vinculada (50%)')
    const card = page.locator('[data-dream]').first()
    const box = await card.boundingBox()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down(); await page.mouse.move(box.x + box.width / 2 + 200, box.y + box.height / 2 + 80, { steps: 8 }); await page.mouse.up()
    await page.waitForTimeout(400)
    let dream = (await db()).dreams.find((d) => d.id === ids.dream)
    check(typeof dream.x === 'number' && dream.x > 2, 'arrastrar un elemento guarda su nueva posición')
    await card.focus(); await page.keyboard.press('Shift+ArrowRight'); await page.waitForTimeout(300)
    const w1 = (await db()).dreams.find((d) => d.id === ids.dream).w
    check(w1 > (dream.w ?? 22) - 0.01 && w1 !== undefined, 'con el teclado también se cambia el tamaño')
    await page.reload(); await page.waitForTimeout(500)
    dream = (await db()).dreams.find((d) => d.id === ids.dream)
    check(dream.x > 2, 'la posición se conserva al recargar')

    /* ── Rueda de la vida configurable ── */
    await go('/mundo-interior/rueda-de-la-vida')
    await page.getByRole('button', { name: 'Hacer mi primera evaluación' }).click()
    await dlg().getByLabel('Nombre del área 6').fill('Finanzas personales')
    await dlg().getByRole('button', { name: 'Comentario sobre Salud' }).click()
    await dlg().getByRole('textbox', { name: 'Comentario sobre Salud' }).fill('Duermo mejor')
    await dlg().getByRole('button', { name: 'Guardar' }).click(); await page.waitForTimeout(400)
    const wheel = (await db()).lifeWheel?.[0]
    check(wheel?.areas?.[5] === 'Finanzas personales' && wheel.comments?.Salud === 'Duermo mejor' && wheel.scores['Finanzas personales'] === 5, 'evaluación con área renombrada y comentario por área')
    await page.getByRole('button', { name: 'Nueva evaluación' }).click()
    check((await dlg().getByLabel('Nombre del área 6').inputValue()) === 'Finanzas personales', 'la siguiente evaluación usa las áreas configuradas')
    await dlg().getByLabel('Fecha').fill(addDays(T, 1)); await dlg().getByRole('button', { name: 'Guardar' }).click(); await page.waitForTimeout(400)
    check(await seen(page.getByText('Tu evolución')), 'historial de evolución con dos evaluaciones')

    /* ── Biblioteca ── */
    await go('/mundo-interior/biblioteca')
    await page.getByRole('button', { name: 'Lo terminé' }).click(); await page.waitForTimeout(300)
    const book = (await db()).books.find((b) => b.id === ids.book)
    check(book.status === 'Terminado' && book.finishedOn === T, 'terminar un libro guarda la fecha')
    check(await seen(page.getByText('471')), 'las estadísticas de lectura cuentan las páginas del libro terminado')

    /* ── Recuerdos ── */
    await go('/mundo-interior/recuerdos')
    await page.getByRole('button', { name: 'Recuerdo' }).first().click()
    await dlg().getByLabel('Recuerdo').fill('Grado de mi hermano'); await dlg().getByLabel('Categoría').selectOption('Familiar'); await save()
    check(await seen(page.getByText('Grado de mi hermano')), 'recuerdo en la línea de tiempo')

    /* ── Balance del año (datos de otros módulos) ── */
    await go('/metas/metas')
    await page.goto(base + '/mundo-interior/balance-del-ano'); await page.waitForTimeout(400)
    check(await seen(page.locator('section', { hasText: 'Libros terminados' }).getByText('Cien años de soledad')), 'el balance del año toma los libros terminados')
    check(await seen(page.locator('section', { hasText: 'Momentos importantes' }).getByText('Grado de mi hermano')), 'el balance del año toma los recuerdos')
    await page.getByRole('button', { name: 'Escribir mis reflexiones' }).click()
    await dlg().getByLabel('La palabra que definió mi año').fill('Raíces'); await save()
    check(await seen(page.getByText('Raíces')), 'reflexión del año guardada y mostrada')
    await page.getByRole('button', { name: 'Editar mis reflexiones' }).click(); await save()
    check((await db()).yearReviews.filter((r) => r.title === T.slice(0, 4)).length === 1, 'editar la reflexión no crea un segundo balance del mismo año')

    /* ── Futuro yo ── */
    await go('/mundo-interior/futuro-yo')
    await page.getByRole('button', { name: 'Reflexión' }).first().click()
    await dlg().getByLabel('Título').fill('La vida que quiero'); await dlg().getByLabel(/Querida yo/).fill('Una casa con luz'); await save()
    await page.getByRole('tab', { name: /Reflexiones/ }).click()
    check(await seen(page.getByText('Una casa con luz')), 'las reflexiones se leen sin sello')

    /* ── Colecciones con elementos ── */
    await go('/espacio-creativo/colecciones')
    await page.getByRole('button', { name: 'Colección' }).first().click()
    await dlg().getByLabel('Colección', { exact: true }).fill('Películas por ver'); await save()
    await page.getByRole('button', { name: 'Abrir la colección Películas por ver' }).click(); await page.waitForTimeout(300)
    await page.getByRole('button', { name: 'Nuevo elemento' }).first().click()
    await dlg().getByLabel('Nombre').fill('La strada'); await save()
    let d5 = await db()
    const coll = d5.collections.find((c) => c.title === 'Películas por ver')
    check(d5.collectionItems?.[0]?.collectionId === coll.id, 'elemento guardado dentro de la colección')
    await page.getByRole('button', { name: 'Editar colección' }).click()
    await dlg().getByRole('button', { name: 'Archivar' }).click(); await page.waitForTimeout(300)
    check((await db()).collections.find((c) => c.id === coll.id).status === 'archivada', 'archivar una colección')
    await page.getByRole('button', { name: 'Editar colección' }).click()
    await dlg().getByRole('button', { name: 'Eliminar' }).click()
    check(await seen(page.getByText('También se eliminarán los elementos de esta colección.')), 'la confirmación avisa que se borran sus elementos')
    await page.getByRole('dialog').last().getByRole('button', { name: 'Eliminar' }).click(); await page.waitForTimeout(500)
    d5 = await db()
    check(!(d5.collections ?? []).some((c) => c.id === coll.id) && !(d5.collectionItems ?? []).length, 'eliminar una colección elimina sus elementos (sin huérfanos)')
    await page.getByRole('button', { name: 'Colección' }).first().click()
    await dlg().getByLabel('Colección', { exact: true }).fill('Lugares por conocer'); await save()
    await page.getByRole('button', { name: 'Abrir la colección Lugares por conocer' }).click(); await page.waitForTimeout(300)
    await page.getByRole('button', { name: 'Nuevo elemento' }).first().click()
    await dlg().getByLabel('Nombre').fill('Barichara'); await save()

    /* ── Persistencia tras reabrir ── */
    const before = await db()
    const page2 = await ctx.newPage()
    await page.close()
    await page2.goto(base + '/mi-vida/viajes'); await page2.waitForTimeout(600)
    const after = await readData(page2)
    const keys = ['moods', 'health', 'workouts', 'recipes', 'meals', 'shopping', 'transactions', 'wishlist', 'home', 'gifts', 'familyEvents', 'bookings', 'dreams', 'lifeWheel', 'books', 'memories', 'yearReviews', 'futureLetters', 'collections', 'collectionItems']
    check(keys.every((k) => (after[k]?.length ?? 0) === (before[k]?.length ?? 0) && (after[k]?.length ?? 0) > 0), 'todos los datos de la fase 5 siguen ahí al reabrir la app')

    // Borrar el viaje elimina sus reservas y conserva el gasto sin vínculo
    await page2.getByRole('button', { name: 'Abrir el viaje Salento' }).click(); await page2.waitForTimeout(300)
    await page2.getByRole('button', { name: 'Editar viaje' }).click()
    await page2.getByRole('dialog').getByRole('button', { name: 'Eliminar' }).click()
    await page2.getByRole('dialog').last().getByRole('button', { name: 'Eliminar' }).click(); await page2.waitForTimeout(600)
    const d6 = await readData(page2)
    check(!(d6.bookings ?? []).length && d6.transactions.some((t) => t.title === 'Hostal 3 noches' && !t.tripId), 'eliminar un viaje borra sus reservas y conserva el gasto, sin vínculo')
    page2.on('pageerror', (e) => errors.push(e.message))

    /* ── Celular e iPad ── */
    const routes = ['/bienestar/emociones', '/bienestar/salud', '/bienestar/movimiento', '/bienestar/alimentacion', '/bienestar/autocuidado', '/bienestar/gratitud', '/mi-vida/finanzas', '/mi-vida/ahorros', '/mi-vida/deseos', '/mi-vida/hogar', '/mi-vida/familia', '/mi-vida/fechas-especiales', '/mi-vida/viajes', '/mundo-interior/tablero-de-suenos', '/mundo-interior/rueda-de-la-vida', '/mundo-interior/biblioteca', '/mundo-interior/recuerdos', '/mundo-interior/balance-del-ano', '/mundo-interior/futuro-yo', '/espacio-creativo/colecciones']
    for (const [name, opts] of [['celular', devices['iPhone 13']], ['iPad', devices['iPad (gen 7)']], ['iPad horizontal', devices['iPad (gen 7) landscape']]]) {
      const c = await browser.newContext({ ...opts })
      const p = await c.newPage()
      p.on('pageerror', (e) => errors.push(`${name}: ${e.message}`))
      await p.goto(base + '/'); await p.waitForTimeout(300)
      await seedLegacy(p, after)
      let bad = []
      for (const r of routes) {
        await p.goto(base + r); await p.locator('main h1').first().waitFor({ timeout: 8000 }).catch(() => {}); await p.waitForTimeout(250)
        const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
        if (over > 1) bad.push(`${r} (+${over}px)`)
        if (name !== 'iPad horizontal' && ['/bienestar/alimentacion', '/mundo-interior/tablero-de-suenos', '/mi-vida/finanzas', '/mundo-interior/rueda-de-la-vida'].includes(r)) await p.screenshot({ path: `${shots}p5_${name === 'celular' ? 'm' : 't'}${r.replace(/\//g, '_')}.png`, fullPage: true })
      }
      check(!bad.length, `${name}: ${routes.length} páginas sin desborde horizontal${bad.length ? ' — ' + bad.join(', ') : ''}`)
      await c.close()
    }
  } catch (e) {
    failures++
    process.exitCode = 1
    console.log('FAIL excepción: ' + e.message.split('\n')[0])
  } finally {
    const real = errors.filter((e) => !/Failed to load resource|net::ERR/.test(e))
    check(!real.length, 'sin errores de JavaScript' + (real.length ? ': ' + real.slice(0, 3).join(' | ') : ''))
    await browser.close()
    console.log(failures ? `\n${failures} fallo(s)` : '\nFase 5: todo OK')
  }
})()
