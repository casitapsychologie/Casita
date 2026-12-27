/*
 * QA Mi ciclo · cálculos. Ejecuta las funciones puras de cycleMath.ts con
 * muchos escenarios (ciclos regulares, irregulares, cortos, largos, retrasos,
 * menstruación en curso, ovulación observada, datos faltantes y validaciones).
 * Uso: node --experimental-strip-types scripts/qa/cycle-math.mjs
 */
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const here = path.dirname(fileURLToPath(import.meta.url))
const m = await import(path.join(here, '../../src/features/cycle/cycleMath.ts'))

let failures = 0
const check = (cond, msg) => { if (!cond) { failures++; process.exitCode = 1 } console.log((cond ? 'OK  ' : 'FAIL') + ' ' + msg) }
const P = (start, end) => ({ start, end })

// Fechas
check(m.dayDiff('2026-02-27', '2026-03-01') === 2, 'dayDiff cruza febrero (2026 no es bisiesto)')
check(m.dayDiff('2028-02-28', '2028-03-01') === 2, 'dayDiff con año bisiesto')
check(m.addDaysISO('2026-12-30', 3) === '2027-01-02', 'addDays cruza el año')

// 1. Sin registros
check(m.cycleNow([], [], '2026-12-20') === null, 'sin menstruaciones no hay estimación')
check(m.dayInfo('2026-01-01', [P('2026-02-01')]) === null, 'fecha anterior al primer registro: sin fase')

// 2. Una sola menstruación: usa referencia general
{
  const now = m.cycleNow([P('2026-12-01', '2026-12-05')], [], '2026-12-10')
  check(now.stats.usingReference && now.stats.cycleForEstimates === 28, 'un solo registro → referencia general de 28 días')
  check(now.cycleDay === 10 && now.phase === 'folicular', 'día 10 → folicular')
  check(now.nextStart === '2026-12-29', 'próxima estimada = inicio + 28')
  check(now.nextRange[0] === '2026-12-26' && now.nextRange[1] === '2027-01-01', 'con pocos ciclos la ventana es ±3 días')
  check(now.stats.avgPeriod === 5, 'duración de la menstruación calculada (5 días)')
}

// 3. Ciclos regulares de 28 días
const regular = [P('2026-08-03', '2026-08-07'), P('2026-08-31', '2026-09-04'), P('2026-09-28', '2026-10-02'), P('2026-10-26', '2026-10-30')]
{
  const s = m.cycleStats(regular)
  check(s.cycleCount === 3 && s.avgCycle === 28 && s.variation === 0, 'regulares: 3 ciclos, media 28, variación 0')
  const phases = {}
  for (const [d, want] of [['2026-10-26', 'menstrual'], ['2026-10-30', 'menstrual'], ['2026-10-31', 'folicular'], ['2026-11-07', 'ovulatoria'], ['2026-11-08', 'ovulatoria'], ['2026-11-09', 'ovulatoria'], ['2026-11-10', 'lutea'], ['2026-11-22', 'lutea']]) {
    phases[d] = m.cycleNow(regular, [], d).phase
    check(phases[d] === want, `regular: ${d} → ${want}`)
  }
  const now = m.cycleNow(regular, [], '2026-11-01')
  check(now.ovulationDate === '2026-11-08' && now.ovulationSource === 'estimada', 'ovulación estimada 14 días antes de la próxima (día 14)')
  check(now.nextStart === '2026-11-23' && now.daysUntilNext === 22, 'próxima menstruación 23 nov, en 22 días')
}

// 4. Ciclos irregulares: media, mínimo, máximo y ventana más amplia
{
  const irr = [P('2026-01-01', '2026-01-05'), P('2026-01-27'), P('2026-03-01'), P('2026-03-30'), P('2026-04-24')]
  const s = m.cycleStats(irr)
  // 26, 33, 29, 25 → media 28,25 → 28
  check(s.avgCycle === 28 && s.minCycle === 25 && s.maxCycle === 33 && s.variation === 8, 'irregulares: media 28, de 25 a 33, variación 8')
  const now = m.cycleNow(irr, [], '2026-05-01')
  check(now.nextRange[0] === '2026-05-18' && now.nextRange[1] === '2026-05-26', 'irregulares: ventana ±4 días alrededor del 22 may')
}

// 5. Ventana de promedio: solo los últimos 6 ciclos
{
  const ps = []
  let d = '2025-01-01'
  for (const len of [40, 40, 40, 30, 30, 30, 30, 30, 30]) { ps.push(P(d)); d = m.addDaysISO(d, len) }
  ps.push(P(d))
  const s = m.cycleStats(ps)
  check(s.cycleCount === 9 && s.usedCycles === 6 && s.avgCycle === 30, 'promedio con los últimos 6 ciclos (30), no con todos')
  check(m.cycleStats(ps, 3).avgCycle === 30 && m.cycleStats(ps, 12).avgCycle === 33, 'ventanas de 3 y 12 ciclos')
}

// 6. Ciclos poco plausibles se excluyen del promedio
{
  const ps = [P('2026-01-01'), P('2026-01-29'), P('2026-04-30'), P('2026-05-28')] // 28, 91, 28
  const s = m.cycleStats(ps)
  check(s.excludedCycles === 1 && s.avgCycle === 28, 'un ciclo de 91 días (registro faltante) no altera el promedio')
}

// 7. Ciclos cortos (21) y largos (35)
{
  const short = [P('2026-01-01', '2026-01-04'), P('2026-01-22', '2026-01-25'), P('2026-02-12', '2026-02-15')]
  const now = m.cycleNow(short, [], '2026-02-18')
  check(now.stats.avgCycle === 21 && now.ovulationDate === '2026-02-18', 'ciclo de 21: ovulación estimada el día 7')
  check(now.phase === 'ovulatoria', 'ciclo de 21: día 7 → ovulatoria')
  const long = [P('2026-01-01', '2026-01-06'), P('2026-02-05', '2026-02-10'), P('2026-03-12', '2026-03-17')]
  const n2 = m.cycleNow(long, [], '2026-03-30')
  check(n2.stats.avgCycle === 35 && n2.ovulationDate === '2026-04-01' && n2.phase === 'folicular', 'ciclo de 35: ovulación estimada el día 21, día 19 → folicular')
}

// 8. Retraso: la estimación ya pasó
{
  const now = m.cycleNow(regular, [], '2026-11-27')
  check(now.late && now.daysUntilNext === -4 && now.cycleDay === 33 && now.phase === 'lutea', 'retraso de 4 días: se indica, sigue en lútea (día 33)')
}

// 9. Menstruación en curso sin último día
{
  const ps = [...regular, P('2026-11-23')]
  const now = m.cycleNow(ps, [], '2026-11-25')
  check(now.periodOpen && now.phase === 'menstrual' && now.cycleDay === 3, 'menstruación sin último día: en curso, día 3')
  check(m.cycleNow(ps, [], '2026-11-30').phase === 'folicular', 'pasada la duración habitual, deja de contarse como menstrual')
}

// 10. Ovulación observada: prueba positiva y temperatura basal
{
  const lh = [{ date: '2026-11-12', ovulation: ['Prueba de ovulación positiva'] }]
  const now = m.cycleNow(regular, lh, '2026-11-14')
  check(now.ovulationSource === 'lh' && now.ovulationDate === '2026-11-13', 'prueba positiva el 12 → ovulación el 13 (observada)')
  check(now.phase === 'ovulatoria', 'con ovulación observada el 13, el 14 es ovulatoria')
  check(m.cycleNow(regular, lh, '2026-11-08').phase === 'folicular', 'y el 8 (antes estimado como ovulatorio) pasa a folicular')

  const temps = [36.3, 36.4, 36.3, 36.35, 36.4, 36.3, 36.6, 36.65, 36.7].map((t, i) => ({ date: m.addDaysISO('2026-11-02', i), temperature: t }))
  const sign = m.observedOvulation(temps, '2026-10-26', '2026-11-22')
  check(sign?.source === 'temperatura' && sign.date === '2026-11-07', 'subida de temperatura «3 sobre 6» → ovulación el día anterior')
  const flat = temps.map((t) => ({ ...t, temperature: 36.4 }))
  check(m.observedOvulation(flat, '2026-10-26', '2026-11-22') === null, 'sin subida de temperatura no se inventa ovulación')
  const small = temps.map((t, i) => ({ ...t, temperature: i < 6 ? 36.4 : 36.5 }))
  check(m.observedOvulation(small, '2026-10-26', '2026-11-22') === null, 'una subida menor a 0,2 °C no cuenta')
}

// 11. Fase de días pasados usa la duración real de ese ciclo
{
  const ps = [P('2026-01-01', '2026-01-05'), P('2026-02-04', '2026-02-08'), P('2026-03-01')] // 34, 25
  const info = m.dayInfo('2026-01-19', ps)
  check(info.cycleLengthKnown && info.cycleLength === 34 && info.ovulationDate === '2026-01-20', 'ciclo pasado de 34: ovulación estimada el día 20')
}

// 12. Validación
{
  const today = '2026-12-20'
  check(m.validatePeriod(regular, P('2026-12-21'), today)?.includes('futuro'), 'no se registra un primer día futuro')
  check(m.validatePeriod(regular, P('2026-12-10', '2026-12-08'), today)?.includes('anterior'), 'último día anterior al primero: rechazado')
  check(m.validatePeriod(regular, P('2026-10-28', '2026-11-01'), today)?.includes('cruzan'), 'menstruaciones que se cruzan: rechazado')
  check(m.validatePeriod([{ id: 'a', ...P('2026-12-15') }], P('2026-12-18'), today)?.includes('aún no tiene último día'), 'no se duplica una menstruación en curso')
  check(m.validatePeriod([{ id: 'a', ...P('2026-12-15') }], { id: 'a', start: '2026-12-15', end: '2026-12-19' }, today) === null, 'editar la misma menstruación no choca consigo misma')
  check(m.validatePeriod(regular, { start: '2026-10-28', end: '' }, today)?.includes('cruzan'), 'un último día vacío no evita el control de cruces')
  check(m.validatePeriod(regular, P('2026-11-23', '2026-11-27'), today) === null, 'una menstruación nueva válida pasa')
}

// 13. Marcas de calendario
{
  const marks = m.calendarMarks(regular, [], '2026-10-20', '2026-12-31', '2026-11-01')
  check(marks.get('2026-10-26') === 'period' && marks.get('2026-10-30') === 'period' && marks.get('2026-10-31') !== 'period', 'días registrados marcados como menstruación')
  check(marks.get('2026-11-23') === 'predicted' && marks.get('2026-11-27') === 'predicted', 'próxima menstruación marcada como estimada')
  check(marks.get('2026-11-08') === 'ovulation' && marks.get('2026-12-06') === 'ovulation', 'ovulación estimada en el ciclo actual y el siguiente')
  check(!marks.has('2026-10-20') || marks.get('2026-10-20') !== 'predicted', 'no hay predicciones en el pasado registrado')
  const late = m.calendarMarks(regular, [], '2026-11-01', '2026-12-31', '2026-11-28')
  check(late.get('2026-11-23') !== 'predicted' && late.get('2026-12-21') === 'predicted', 'con retraso, no se pinta la predicción vencida, sí la siguiente')
}

console.log(failures ? `Mi ciclo (cálculos): ${failures} fallo(s)` : 'Mi ciclo (cálculos): todo OK')
