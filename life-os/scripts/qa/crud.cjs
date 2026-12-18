const { chromium } = require('playwright')
const base = (process.env.QA_URL || 'http://localhost:4173/') + '#'
// Mis metas tiene página propia (el título despliega los hitos): se prueba en phase3.cjs
const generic = {
 'dia-a-dia/rutinas':'Nueva rutina','metas/aprendizaje':'Nuevo aprendizaje','metas/experiencias':'Nueva experiencia',
 'bienestar/diario':'Nueva entrada','bienestar/emociones':'Nuevo registro emocional','bienestar/salud':'Nuevo registro de salud','bienestar/movimiento':'Nueva sesión',
 'bienestar/alimentacion':'Nuevo menú','bienestar/autocuidado':'Nuevo momento de autocuidado','bienestar/gratitud':'Nueva gratitud',
 'mi-vida/ahorros':'Nueva meta de ahorro','mi-vida/compras':'Nuevo artículo','mi-vida/deseos':'Nuevo deseo','mi-vida/hogar':'Nueva tarea del hogar','mi-vida/familia':'Nueva persona',
 'mi-vida/viajes':'Nuevo viaje','mi-vida/fechas-especiales':'Nueva fecha especial','mundo-interior/tablero-de-suenos':'Nuevo sueño','mundo-interior/biblioteca':'Nuevo libro',
 'mundo-interior/recuerdos':'Nuevo recuerdo','mundo-interior/balance-del-ano':'Nuevo balance','espacio-creativo/notas':'Nueva nota','espacio-creativo/ideas':'Nueva idea',
 'espacio-creativo/listas':'Nueva lista','espacio-creativo/colecciones':'Nueva colección','espacio-creativo/archivo':'Nuevo documento',
}
;(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } })
  const errors = []; p.on('pageerror', e => errors.push('pageerror ' + p.url() + ' ' + e.message)); p.on('console', m => m.type()==='error' && errors.push('console ' + p.url() + ' ' + m.text()))
  p.setDefaultTimeout(8000); const results = []
  for (const [r, btn] of Object.entries(generic)) {
    const name = 'Prueba ' + r.split('/')[1]
    try {
      await p.goto(base + '/' + r); await p.waitForTimeout(200)
      await p.getByRole('button', { name: btn }).first().click()
      const dlg = p.getByRole('dialog')
      // rellenar todos los requeridos
      for (const input of await dlg.locator('[aria-required=true]').all()) {
        if (await input.inputValue()) continue
        const tag = await input.evaluate(e => e.tagName + ':' + (e.type || ''))
        if (tag.startsWith('SELECT')) await input.selectOption({ index: 1 })
        else if (tag.endsWith('number')) await input.fill('1000')
        else await input.fill(name)
      }
      await dlg.getByRole('button', { name: 'Guardar' }).click(); await p.waitForTimeout(200)
      const stillOpen = await p.getByRole('dialog').count()
      const visible = await p.locator('main').getByText(/Prueba|Alegría|Calma|Gratitud|Ilusión/).filter({ visible: true }).first().isVisible().catch(() => false)
      // editar: abrir el registro
      await p.locator('main').locator('li, article').getByText(/Prueba|Alegría/).filter({ visible: true }).first().click(); await p.waitForTimeout(150)
      const editOpen = await p.getByRole('dialog').getByText(/^Editar/).isVisible().catch(() => false)
      // eliminar
      await p.getByRole('dialog').getByRole('button', { name: 'Eliminar' }).click()
      await p.getByRole('dialog').getByRole('button', { name: 'Eliminar' }).last().click(); await p.waitForTimeout(200)
      const gone = !(await p.locator('main').getByText(/Prueba/).first().isVisible().catch(() => false))
      results.push(`${stillOpen ? 'FAIL' : visible && editOpen && gone ? 'OK  ' : 'FAIL'} ${r} create=${!stillOpen && visible} edit=${editOpen} delete=${gone}`)
    } catch (e) { results.push(`ERR  ${r} ${e.message.split('\n')[0]}`); await p.keyboard.press('Escape') }
  }
  if (results.some(r => !r.startsWith('OK')) || errors.length) process.exitCode = 1; console.log(results.join('\n')); console.log('errors:', errors.length ? errors.join('\n') : 'none')
  // enlaces rotos: recorrer todos los <a href> internos
  await p.goto(base + '/'); const hrefs = new Set()
  for (const r of ['/', '/dia-a-dia', '/centro-de-control', '/metas/seguimiento']) { await p.goto(base + r); await p.waitForTimeout(200); for (const h of await p.locator('a[href^="#/"]').evaluateAll(as => as.map(a => a.getAttribute('href')))) hrefs.add(h) }
  let broken = 0
  for (const h of hrefs) { await p.goto((process.env.QA_URL || 'http://localhost:4173/') + h); await p.waitForTimeout(150); if (await p.getByText('Esta página no existe').isVisible().catch(()=>false)) { broken++; console.log('broken', h) } }
  console.log('links checked', hrefs.size, 'broken', broken)
  await b.close()
})()
