const { chromium } = require('playwright')
const base = (process.env.QA_URL || 'http://localhost:4173/') + '#'
const routes = ['/', '/centro-de-control', '/reinicio-semanal', '/balance-mensual', '/album-del-mes', '/cierre-de-ano', '/favoritos', '/ajustes', '/ruta-falsa', '/dia-a-dia/inexistente']
const universes = {
 'dia-a-dia': ['mi-dia','calendario','pendientes','habitos','rutinas'],
 'metas': ['metas','proyectos','aprendizaje','seguimiento','experiencias'],
 'bienestar': ['diario','emociones','salud','movimiento','alimentacion','autocuidado','gratitud'],
 'mi-vida': ['finanzas','ahorros','compras','deseos','hogar','familia','viajes','fechas-especiales'],
 'mundo-interior': ['tablero-de-suenos','rueda-de-la-vida','biblioteca','recuerdos','balance-del-ano','futuro-yo'],
 'espacio-creativo': ['notas','ideas','listas','colecciones','archivo'],
}
for (const [u, ss] of Object.entries(universes)) { routes.push('/'+u); for (const s of ss) routes.push(`/${u}/${s}`) }
;(async () => {
  const browser = await chromium.launch()
  for (const vp of [{ name: 'desk', width: 1440, height: 900 }, { name: 'mobile', width: 390, height: 844 }]) {
    const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } })
    const errors = []
    page.on('pageerror', (e) => errors.push(`${page.url()} pageerror ${e.message}`))
    page.on('console', (m) => m.type() === 'error' && errors.push(`${page.url()} console ${m.text()}`))
    let bad = 0
    for (const r of routes) {
      await page.goto(base + r)
      await page.waitForTimeout(250)
      const h1 = await page.locator('main h1, main h3').first().textContent().catch(() => null)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)
      if (!h1 || overflow) { bad++; console.log(vp.name, r, 'h1=', h1, 'overflow=', overflow) }
    }
    if (bad || errors.length) process.exitCode = 1; console.log(vp.name, 'routes', routes.length, 'bad', bad)
    console.log(errors.slice(0, 20).join('\n') || 'no errors')
    await page.close()
  }
  await browser.close()
})()
