// Genera los íconos PNG de la PWA a partir de public/favicon.svg.
// Requiere Playwright instalado (npx playwright install chromium).
const { chromium } = require('playwright')
const { readFileSync } = require('node:fs')
const path = require('node:path')

;(async () => {
  const root = path.join(__dirname, '..', 'public') + path.sep
  const svg = readFileSync(root + 'favicon.svg', 'utf8')
  const browser = await chromium.launch()
  const page = await browser.newPage()
  for (const [name, size, pad] of [['pwa-192.png', 192, 0.12], ['pwa-512.png', 512, 0.16], ['apple-touch-icon.png', 180, 0.12]]) {
    await page.setViewportSize({ width: size, height: size })
    const inner = Math.round(size * (1 - pad * 2))
    await page.setContent(`<body style="margin:0;background:#FBF6EE;display:flex;align-items:center;justify-content:center;height:${size}px">${svg.replace('<svg ', `<svg width="${inner}" height="${inner}" `)}</body>`)
    await page.screenshot({ path: root + name })
  }
  await browser.close()
  console.log('Íconos generados.')
})()
