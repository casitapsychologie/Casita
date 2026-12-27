/*
 * Corre todas las pruebas de interfaz, tres a la vez (cada una abre su propio
 * navegador con datos aparte). Muestra la salida de cada una al terminar y
 * falla si alguna falla. Para correr solo algunas: node scripts/qa/all.cjs agenda stickers
 */
const { spawn } = require('node:child_process')
const path = require('node:path')

// Las más largas primero, para repartir mejor el tiempo
const ALL = ['agenda', 'stickers', 'fotos', 'alarma', 'copia', 'phase5', 'phase4', 'cycle', 'phase3', 'routes', 'crud', 'flows', 'pin', 'regress', 'focus', 'cycle-math']
const wanted = process.argv.slice(2)
const queue = ALL.filter((n) => !wanted.length || wanted.includes(n))
const results = []

const runOne = (name) => new Promise((resolve) => {
  const math = name === 'cycle-math'
  const args = math ? ['--experimental-strip-types', '--no-warnings', path.join(__dirname, 'cycle-math.mjs')] : [path.join(__dirname, `${name}.cjs`)]
  const start = Date.now()
  let out = ''
  const child = spawn(process.execPath, args, { env: process.env })
  child.stdout.on('data', (d) => (out += d))
  child.stderr.on('data', (d) => (out += d))
  child.on('close', (code) => {
    const secs = Math.round((Date.now() - start) / 1000)
    console.log(`\n════ ${name} (${secs} s, código ${code}) ════\n${out}`)
    results.push({ name, secs, code })
    resolve()
  })
})

;(async () => {
  await Promise.all([0, 1, 2].map(async () => { while (queue.length) await runOne(queue.shift()) }))
  const bad = results.filter((r) => r.code !== 0)
  console.log('\n' + results.map((r) => `${r.code ? 'FALLÓ' : 'ok   '} ${r.name} ${r.secs} s`).join('\n'))
  console.log(bad.length ? `\n${bad.length} pruebas con fallos` : '\nTodas las pruebas pasaron')
  process.exitCode = bad.length ? 1 : 0
})()
