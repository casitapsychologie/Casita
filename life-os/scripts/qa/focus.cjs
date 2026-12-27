const { chromium } = require('playwright')
;(async () => { const b = await chromium.launch(); const m = await b.newPage({ viewport: { width: 390, height: 844 } })
  await m.goto((process.env.QA_URL || 'http://localhost:4173/') + '#/'); await m.getByRole('button', { name: 'Abrir menú' }).click(); await m.waitForTimeout(300)
  let inside = true; for (let i = 0; i < 40; i++) { await m.keyboard.press('Tab'); inside = inside && await m.evaluate(() => !!document.activeElement.closest('[aria-label="Menú"]')) }
  if (!inside) process.exitCode = 1; console.log((inside ? 'OK  ' : 'FAIL') + ' el foco queda dentro del menú móvil')
  await m.keyboard.press('Escape'); await m.waitForTimeout(200)
  console.log(((await m.getByRole('dialog', { name: 'Menú' }).count()) === 0 ? 'OK  ' : 'FAIL') + ' Escape cierra el menú'); await b.close() })()
