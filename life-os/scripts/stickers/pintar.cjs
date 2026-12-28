/*
 * Pinta la biblioteca de stickers en acuarela y la guarda en src/assets/stickers.
 * Cada dibujo se arma aquí con formas propias (lienzo de 120 × 120) y un filtro
 * que imita el pigmento: borde irregular, textura de papel y color acumulado en
 * la orilla. Se guardan como imagen porque ese filtro sería lento en un iPad.
 * La segunda tanda de dibujos está en pack2.cjs.
 *
 *   node scripts/stickers/pintar.cjs          pinta todos
 *   node scripts/stickers/pintar.cjs cafe te  pinta algunos
 *   HOJA=/ruta/hoja.png node …                además guarda una hoja de muestra
 */
const { chromium } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')

const OUT = process.env.SALIDA || path.join(__dirname, '../../src/assets/stickers')
/** Tamaño final en píxeles: 440 para la app; TAM=1200 para los paquetes que se venden. */
const TAM = Number(process.env.TAM) || 440
const FONT = path.join(__dirname, '../../node_modules/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-600-italic.woff2')
const P = {
  tinta: '#4a4038', terra: '#cc6f4b', rosa: '#e5a199', palo: '#f2cbc0', vino: '#96394a', oliva: '#87986a', pino: '#456b57', salvia: '#a9c1a0',
  oro: '#dba445', trigo: '#f0cd8a', crema: '#fbeed8', azul: '#7c9fc0', noche: '#476488', marino: '#2b4360', cielo: '#b7d3e6', arena: '#e4c79f', cafe: '#6f4d3a', lila: '#b19ac2', durazno: '#f0ab84', uva: '#83659b',
}

/* ── Pinceles ── */
let seed = 0
const fino = () => `filter="url(#q${seed++ % 8})"`
const brush = () => `filter="url(#p${seed++ % 8})"`
/** Mancha: se mezcla con lo de abajo como el pigmento transparente. */
const w = (c, d, o = 0.8) => `<path d="${d}" fill="${P[c]}" opacity="${o}" ${brush()} class="m"/>`
/** Mancha que tapa lo de abajo (detalles claros o encima de otro color). */
const t = (c, d, o = 1) => `<path d="${d}" fill="${P[c]}" opacity="${o}" ${brush()}/>`
/** Pincelada. */
const s = (c, d, a = 2, o = 0.85) => `<path d="${d}" fill="none" stroke="${P[c]}" stroke-width="${a}" stroke-linecap="round" stroke-linejoin="round" opacity="${o}" ${fino()}/>`
const oval = (x, y, rx, ry = rx) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`
const caja = (x, y, an, al, r = 2) => `M${x + r} ${y}h${an - 2 * r}q${r} 0 ${r} ${r}v${al - 2 * r}q0 ${r} ${-r} ${r}h${-(an - 2 * r)}q${-r} 0 ${-r} ${-r}v${-(al - 2 * r)}q0 ${-r} ${r} ${-r}Z`
const g = (tr, x) => `<g transform="${tr}">${x}</g>`
const rot = (a, x, y, d) => g(`rotate(${a} ${x} ${y})`, d)
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('')
const polar = (x, y, r, a) => [x + r * Math.cos((a * Math.PI) / 180), y + r * Math.sin((a * Math.PI) / 180)]

const hoja = (x, y, l, a, c = 'oliva', o = 0.75, gordo = 1) => g(`translate(${x} ${y}) rotate(${a})`, w(c, `M0 0C${l * 0.25} ${-l * 0.3 * gordo} ${l * 0.7} ${-l * 0.26 * gordo} ${l} 0C${l * 0.7} ${l * 0.22 * gordo} ${l * 0.3} ${l * 0.24 * gordo} 0 0Z`, o))
/** Ramita recta con hojas a los lados. */
const rama = (x, y, l, a, c = 'oliva', n = 4, h = 13) =>
  g(`translate(${x} ${y}) rotate(${a})`, s(c, `M0 0Q${l / 2} -2 ${l} 0`, 1.3) + rep(n, (i) => hoja((l * (i + 0.7)) / n, 0, h * (1 - i * 0.09), -42, c) + hoja((l * (i + 0.45)) / n, 0, h * (1 - i * 0.09), 42, i % 2 ? c : 'salvia')) + hoja(l, 0, h * 0.8, 0, c))
const flor = (x, y, r, c, n = 5, giro = 0) => rep(n, (i) => g(`translate(${x} ${y}) rotate(${giro + (i * 360) / n})`, w(c, `M0 0C${r * 0.5} ${-r * 0.62} ${r * 1.02} ${-r * 0.5} ${r} 0C${r * 1.02} ${r * 0.5} ${r * 0.5} ${r * 0.62} 0 0Z`, 0.7))) + t('oro', oval(x, y, r * 0.2)) + t('cafe', oval(x + r * 0.05, y + r * 0.05, r * 0.09), 0.8)
const baya = (x, y, r = 3.4, c = 'vino') => (r > 3 ? t : tf)(c, oval(x, y, r), 0.95)
const llama = (x, y) => w('trigo', oval(x, y - 9, 11, 13), 0.3) + t('oro', `M${x} ${y}c-6 -5 -4 -12 1 -19c5 7 6 14 -1 19z`) + t('terra', `M${x} ${y - 1}c-3 -3 -2 -6 .4 -9c2.500 3.500 3 6.500 -.4 9z`, 0.8)
const vapor = (x, y) => s('arena', `M${x} ${y}c-7 -7 6 -10 0 -19M${x + 13} ${y}c-7 -7 6 -10 0 -19`, 2.6, 0.75)
const corazon = (x, y, k) => `M${x} ${y + 15 * k}C${x - 26 * k} ${y - 2 * k} ${x - 20 * k} ${y - 21 * k} ${x - 8 * k} ${y - 18 * k}C${x - 3 * k} ${y - 17 * k} ${x} ${y - 13 * k} ${x} ${y - 9 * k}C${x} ${y - 13 * k} ${x + 4 * k} ${y - 18 * k} ${x + 10 * k} ${y - 17.500 * k}C${x + 21 * k} ${y - 16 * k} ${x + 24 * k} ${y - 1 * k} ${x} ${y + 15 * k}Z`
const calabaza = (x, y, r, c, c2) =>
  s('oliva', `M${x} ${y - r * 0.68}q-1 ${-r * 0.32} ${r * 0.24} ${-r * 0.42}`, r * 0.15, 0.95) +
  [-0.62, 0.62, -0.32, 0.32, 0].map((k, i) => w(i % 2 ? c : c2, oval(x + r * k, y, r * (0.44 - Math.abs(k) * 0.1), r * (0.76 - Math.abs(k) * 0.13)), 0.72)).join('')
const tf = (c, d, o = 1) => `<path d="${d}" fill="${P[c]}" opacity="${o}" ${fino()}/>`
const estrellita = (x, y, r, c = 'oro') => tf(c, `M${x} ${y - r}Q${x + r * 0.12} ${y - r * 0.12} ${x + r} ${y}Q${x + r * 0.12} ${y + r * 0.12} ${x} ${y + r}Q${x - r * 0.12} ${y + r * 0.12} ${x - r} ${y}Q${x - r * 0.12} ${y - r * 0.12} ${x} ${y - r}Z`, 0.95)
const copa = (x, y, c) => w('cielo', `M${x - 13} ${y}C${x - 15} ${y + 20} ${x - 9} ${y + 29} ${x} ${y + 29}C${x + 9} ${y + 29} ${x + 15} ${y + 20} ${x + 13} ${y}Z`, 0.5) + t(c, `M${x - 13.6} ${y + 11}Q${x} ${y + 14} ${x + 13.6} ${y + 11}C${x + 13} ${y + 22} ${x + 8} ${y + 28} ${x} ${y + 28}C${x - 8} ${y + 28} ${x - 13} ${y + 22} ${x - 13.6} ${y + 11}Z`, 0.9) + s('azul', `M${x} ${y + 29}V${y + 53}M${x - 10} ${y + 55}Q${x} ${y + 52} ${x + 10} ${y + 55}`, 2, 0.8)
const flauta = (x, y) => w('cielo', `M${x - 9} ${y}L${x - 7} ${y + 36}Q${x} ${y + 46} ${x + 7} ${y + 36}L${x + 9} ${y}Z`, 0.55) + t('trigo', `M${x - 8.400} ${y + 11}Q${x} ${y + 13} ${x + 8.400} ${y + 11}L${x + 6.700} ${y + 35}Q${x} ${y + 44} ${x - 6.700} ${y + 35}Z`, 0.95) + s('azul', `M${x} ${y + 38}V${y + 66}M${x - 9} ${y + 68}Q${x} ${y + 65} ${x + 9} ${y + 68}`, 2, 0.8) + rep(4, (i) => t('crema', oval(x + [-3, 2, -1, 3][i], y + 17 + i * 6, 1.2)))
const tulipan = (x, y, k, c, a = 0) => g(`translate(${x} ${y}) rotate(${a}) scale(${k})`, w(c, 'M0 0C-13 -2 -14 -16 -10 -28C-6 -23 -3 -20 0 -19C3 -20 6 -23 10 -28C14 -16 13 -2 0 0Z', 0.72) + w(c, 'M0 -1C-7 -8 -6 -22 0 -31C6 -22 7 -8 0 -1Z', 0.6))

/* ── Los dibujos ── */
const pinos = () => rep(8, (i) => { const y = 24 + i * 10.500, l = 13 + i * 4.600; return hoja(60, y, l, 26, 'pino', 0.62) + hoja(60, y, l, 154, 'pino', 0.62) + hoja(60, y + 3, l * 0.86, 44, 'oliva', 0.6) + hoja(60, y + 3, l * 0.86, 136, 'oliva', 0.6) })
const taza = (c, l) => w(c, 'M29 48c0 28 8 42 27 42s27 -14 27 -42z', 0.78) + w(c, 'M58 50h25c0 26 -8 40 -27 40z', 0.4) + s(c, 'M82 56c17 -5 17 19 -5 20', 4.5) + t('crema', oval(56, 48, 27, 7)) + t(l, oval(56, 49, 22.500, 5), 0.95) + w(c, oval(56, 95, 38, 6), 0.6)

const D = {
  arbolito: () => w('cafe', caja(56.500, 98, 7, 14, 1), 0.9) + pinos() + [[48, 58], [72, 68], [40, 82], [66, 44], [82, 92], [57, 78], [52, 96], [70, 86]].map(([x, y], i) => baya(x, y, 3.2, ['oro', 'terra', 'vino'][i % 3])).join('') + estrellita(60, 17, 10),
  'muneco-nieve': () => w('cielo', oval(60, 86, 27, 24), 0.62) + w('azul', 'M60 110a27 24 0 0 0 26 -30c-3 16 -18 25 -40 25z', 0.35) + w('cielo', oval(60, 49, 18, 17), 0.6) + s('cafe', 'M36 76L17 62M22 66l-1 -8M84 76L103 60M98 64l2 -8', 2) + t('noche', 'M46 34h28l-2 -19h-24zM39 33.500h42v4h-42z', 0.95) + t('vino', 'M47.500 29h25l.4 5h-25.800z') + t('vino', 'M42 61q18 9 36 0l1 7q-18 9 -38 0zM68 67l8 22l-9 2l-5 -22z', 0.95) + t('terra', 'M60 48l15 4l-15 2.500z') + [[53.500, 44], [65, 44], [57, 84], [57, 94]].map(([x, y]) => baya(x, y, 1.9, 'tinta')).join(''),
  'corona-navidad': () => rep(22, (i) => { const a = i * (360 / 22), [x, y] = polar(60, 58, 33, a); return hoja(x, y, 20, a + 62, i % 3 ? 'pino' : 'salvia', 0.72) + hoja(x, y, 16, a + 118, i % 2 ? 'oliva' : 'pino', 0.66) }) + rep(7, (i) => { const [x, y] = polar(60, 58, 34, i * 51 + 15); return baya(x, y, 3.2) + baya(x + 5, y + 3, 2.6, 'terra') }) + t('vino', 'M60 91c-9 -11 -24 -10 -22 0c1 9 14 7 22 1c8 6 21 8 22 -1c2 -10 -13 -11 -22 0zM58 93l-11 20l8 -3l7 -16zM62 93l11 20l-8 -3l-6 -16z', 0.95),
  velitas: () => w('rosa', caja(33, 46, 14, 54), 0.85) + w('trigo', caja(53, 34, 14, 66), 0.85) + w('vino', caja(73, 54, 14, 46), 0.8) + w('terra', 'M41 48h6v52h-6z', 0.3) + w('oro', 'M61 36h6v64h-6z', 0.35) + llama(40, 42) + llama(60, 30) + llama(80, 50) + rama(60, 101, 34, 3, 'oliva', 4, 13) + rama(60, 101, 34, 177, 'pino', 4, 13),
  regalo: () => w('terra', caja(24, 48, 72, 56), 0.8) + w('vino', caja(20, 40, 80, 14), 0.55) + w('vino', 'M70 54h26v50h-26z', 0.18) + t('crema', 'M55 40h10v64h-10z', 0.95) + t('arena', 'M60 40C45 20 28 24 34 34C38 40 50 41 60 40C70 41 84 40 87 33C91 22 74 21 60 40Z', 0.98) + s('cafe', 'M58 39C48 30 40 28 37 31M62 39C72 30 80 28 84 31', 1.5, 0.9) + rama(62, 41, 25, -50, 'pino', 3, 12) + rama(58, 41, 21, -122, 'oliva', 3, 11) + baya(60, 38, 3.4) + baya(66, 35, 2.8),
  estrella: () => rep(8, (i) => g(`rotate(${i * 45} 60 60)`, w(i % 2 ? 'trigo' : 'oro', `M60 60L${i % 2 ? 54 : 52} 50L60 ${i % 2 ? 30 : 8}L${i % 2 ? 66 : 68} 50Z`, 0.85) + w('terra', `M60 60L60 ${i % 2 ? 30 : 8}L${i % 2 ? 66 : 68} 50Z`, 0.22))) + estrellita(98, 24, 7) + estrellita(22, 92, 6) + baya(94, 95, 1.8, 'oro') + baya(26, 25, 1.8, 'oro'),
  bunuelos: () => w('azul', 'M14 84h92q-6 20 -46 20t-46 -20z', 0.7) + w('cielo', oval(60, 84, 46, 8), 0.8) + [[38, 74, 16], [82, 74, 16], [60, 76, 17], [49, 52, 15.500], [72, 52, 15.500], [60, 32, 14.500]].map(([x, y, r]) => t('trigo', oval(x, y, r), 0.98) + w('oro', oval(x, y, r), 0.6) + w('cafe', `M${x - r * 0.9} ${y + r * 0.3}Q${x} ${y + r * 0.7} ${x + r * 0.95} ${y - r * 0.1}Q${x + r * 0.7} ${y + r} ${x} ${y + r}Q${x - r * 0.7} ${y + r} ${x - r * 0.9} ${y + r * 0.3}Z`, 0.3) + s('crema', `M${x - r * 0.5} ${y - r * 0.4}q${r * 0.2} ${-r * 0.3} ${r * 0.5} ${-r * 0.3}`, 2, 0.8)).join(''),
  brindis: () => rot(14, 42, 60, flauta(44, 30)) + rot(-14, 78, 60, flauta(76, 30)) + estrellita(60, 14, 8) + estrellita(40, 13, 4.500) + estrellita(80, 12, 5) + baya(51, 7, 1.5, 'oro') + baya(70, 6, 1.5, 'oro'),
  galette: () => w('oro', oval(60, 62, 46, 43), 0.85) + w('terra', 'M60 19A46 43 0 1 0 60 105A46 43 0 1 0 60 19ZM60 27A38 35 0 1 1 60 97A38 35 0 1 1 60 27Z', 0.5) + rep(12, (i) => g(`rotate(${i * 30} 60 62)`, s('cafe', 'M60 60Q75 52 74 31', 1.6, 0.6))) + rep(16, (i) => { const [x, y] = polar(60, 62, 41, i * 22.500); return s('cafe', `M${x} ${y}L${x + (x - 60) * 0.06} ${y + (y - 62) * 0.06}`, 1.6, 0.5) }) + t('oro', 'M46 66l-4 -20l10 8l8 -13l8 13l10 -8l-4 20z', 0.98) + t('vino', 'M46 63h28v5h-28z', 0.9),
  coronita: () => w('oro', 'M26 88L16 42L38 60L60 26L82 60L104 42L94 88Z', 0.9) + w('terra', 'M60 26L82 60L104 42L94 88H60Z', 0.22) + w('terra', caja(25, 86, 70, 11), 0.65) + [[16, 38], [60, 21], [104, 38]].map(([x, y]) => baya(x, y, 5)).join('') + [[42, 91], [78, 91]].map(([x, y]) => baya(x, y, 3, 'noche')).join('') + baya(60, 91, 3.6) + s('crema', 'M34 78Q60 84 86 78', 1.6, 0.8),
  antifaz: () => [[-34, 'noche'], [-14, 'terra'], [8, 'oro'], [28, 'pino']].map(([a, c]) => rot(a, 82, 54, w(c, 'M82 56C70 40 74 16 86 4C94 20 94 42 82 56Z', 0.72) + s('crema', 'M82 54Q82 30 86 12', 1, 0.8))).join('') + s('oro', 'M96 66L104 114', 3, 0.95) + `<g mask="url(#ojos)">${t('vino', 'M8 54C24 42 46 46 57 56C68 46 92 42 108 52C110 78 94 92 78 88C68 86 63 76 58 74C53 76 48 86 38 88C22 92 6 78 8 54Z', 0.95)}${w('noche', 'M58 74C63 76 68 86 78 88C94 92 110 78 108 52C104 74 80 80 58 62Z', 0.35)}</g>` + s('oro', 'M18 69Q31 56 47 71Q32 82 18 69ZM69 71Q85 56 98 68Q84 82 69 71Z', 1.8, 0.95) + estrellita(58, 57, 6),
  'dia-madre': () => rama(56, 66, 36, -118, 'oliva', 3, 14) + rama(64, 66, 38, -58, 'pino', 3, 14) + rama(60, 62, 40, -90, 'salvia', 3, 13) + flor(42, 40, 17, 'rosa') + flor(78, 42, 16, 'durazno', 5, 20) + flor(60, 28, 16, 'vino', 5, 10) + flor(60, 54, 18, 'palo', 6) + w('arena', 'M34 64Q60 78 86 64L68 104Q60 108 52 104Z', 0.9) + w('cafe', 'M60 71Q74 71 86 64L68 104Q64 106 60 106Z', 0.2) + t('vino', 'M60 86C50 74 36 78 38 86C39 94 52 93 60 88C68 93 81 94 82 86C84 78 70 74 60 86ZM58 88l-9 18l7 -2l6 -15zM62 88l9 18l-7 -2l-5 -15z', 0.95),
  'dia-padre': () => w('cafe', 'M34 70C30 40 36 24 48 27C54 29 60 34 66 28C78 21 88 36 88 70Z', 0.78) + w('tinta', 'M66 28C78 21 88 36 88 70H64Z', 0.22) + t('noche', 'M33 60Q61 70 88 60L88.500 73Q61 82 33 73Z', 0.95) + w('cafe', 'M8 76C20 66 30 70 61 74C92 70 102 64 113 72C108 88 86 92 61 92C34 92 14 90 8 76Z', 0.88) + hoja(80, 66, 20, -72, 'terra', 0.9, 0.7) + hoja(82, 66, 15, -48, 'oro', 0.9, 0.7),
  'dia-ninos': () => w('crema', 'M60 14L60 66L28 66Z', 1) + w('durazno', 'M60 14L60 66L92 66Z', 0.75) + w('azul', 'M10 62L60 66L40 92L28 92Z', 0.75) + w('azul', 'M110 62L60 66L80 92L92 92Z', 0.6) + w('noche', 'M60 66L40 92H80Z', 0.55) + s('cielo', 'M8 98q9 -7 17 0t17 0t17 0t17 0t17 0t17 0', 3.4) + s('azul', 'M24 107q9 -6 17 0t17 0t17 0t17 0', 2.6, 0.7) + s('vino', 'M60 14V5', 1.6) + t('vino', 'M60 4l13 4l-13 5z'),
  cometa: () => w('terra', 'M66 6L40 44L66 46Z', 0.8) + w('oro', 'M66 6L96 40L66 46Z', 0.8) + w('azul', 'M40 44L66 46L62 82Z', 0.8) + w('vino', 'M96 40L66 46L62 82Z', 0.65) + s('crema', 'M66 6L62 82M40 44L96 40', 1.3, 0.95) + s('tinta', 'M62 82C48 92 68 100 52 106C42 110 34 102 20 114', 1.3, 0.8) + [[56, 90, 20, 'oro'], [57, 102, -30, 'terra'], [36, 107, 10, 'azul']].map(([x, y, a, c]) => rot(a, x, y, t(c, `M${x} ${y}l-8 -5v10zM${x} ${y}l8 -5v10z`, 0.95))).join(''),
  'amor-amistad': () => rot(-12, 46, 54, w('vino', corazon(45, 56, 1.6), 0.72)) + rot(12, 74, 62, w('rosa', corazon(77, 66, 1.45), 0.85)) + rama(28, 97, 34, -8, 'oliva', 4, 11),
  'amigo-secreto': () => w('crema', caja(14, 34, 92, 62, 3), 1) + w('arena', 'M14 95L50 62M106 95L70 62L60 70L50 62L14 95Z', 0.5) + w('arena', 'M15 35H105L62 72Q60 73 58 72Z', 0.9) + rama(20, 91, 26, -28, 'oliva', 3, 10) + t('vino', 'M60 55c6 -2 9 1 11 4c4 2 4 7 2 10c0 5 -4 8 -8 8c-4 3 -9 2 -11 -1c-5 -1 -7 -5 -6 -9c-1 -5 2 -9 6 -10z', 0.98) + t('rosa', corazon(60.500, 67, 0.32), 0.95),
  cumpleanos: () => w('azul', 'M12 102h96q-4 7 -48 7t-48 -7z', 0.65) + w('rosa', caja(24, 62, 72, 41, 4), 0.85) + w('vino', 'M72 64h20q4 0 4 4v31q0 4 -4 4h-20z', 0.15) + t('crema', 'M22 66Q22 54 34 54H86Q98 54 98 66Q98 76 91 76Q86 76 85 70Q83 82 76 82Q69 82 68 72Q66 78 60 78Q54 78 52 71Q50 86 43 86Q36 86 35 72Q33 77 28 77Q22 76 22 66Z') + w('arena', 'M34 54H86Q98 54 98 66Q60 58 22 66Q22 54 34 54Z', 0.4) + [[42, 'terra'], [60, 'oliva'], [78, 'noche']].map(([x, c]) => w(c, `M${x - 2.500} 34h5v21h-5z`, 0.9) + g(`translate(${x} 33) scale(.8) translate(${-x} -33)`, llama(x, 33))).join('') + baya(32, 93, 2.6) + baya(46, 95, 2.6, 'oro') + baya(60, 93, 2.6) + baya(74, 95, 2.6, 'oro') + baya(88, 93, 2.6),
  calabaza: () => w('trigo', oval(72, 42, 32), 0.8) + s('tinta', 'M4 74Q24 66 34 44Q38 30 32 14M30 54Q18 48 14 36M36 34Q46 28 48 16', 1.9, 0.75) + calabaza(60, 80, 38, 'terra', 'durazno') + [[84, 28, 0.9], [58, 24, 0.7]].map(([x, y, k]) => g(`translate(${x} ${y}) scale(${k})`, t('noche', 'M0 0C-2 -5 -4 -4 -4 -7C-6 -4 -12 -8 -18 -3C-13 -3 -12 0 -11 3C-8 0 -5 1 0 7C5 1 8 0 11 3C12 0 13 -3 18 -3C12 -8 6 -4 4 -7C4 -4 2 -5 0 0Z', 0.95))).join(''),
  fantasmita: () => w('cielo', 'M30 104C36 84 30 60 36 40C41 20 52 12 62 12C76 12 86 24 88 44C90 66 88 84 98 100C90 108 84 98 77 102C70 108 66 98 59 103C52 109 47 99 42 104C37 109 32 108 30 104Z', 0.7) + w('azul', 'M62 12C76 12 86 24 88 44C90 66 88 84 98 100C90 108 84 98 77 102C80 74 80 40 62 12Z', 0.4) + s('azul', 'M46 54Q42 80 45 98M60 62Q58 82 60 98M72 58Q74 80 71 98', 1.6, 0.55) + t('tinta', oval(54, 38, 3, 4.600), 0.9) + t('tinta', oval(70, 38, 3, 4.600), 0.9) + hoja(24, 22, 12, -30, 'terra') + hoja(100, 40, 13, 60, 'oro') + estrellita(104, 18, 6),
  sol: () => rep(16, (i) => g(`rotate(${i * 22.500} 60 60)`, w(i % 2 ? 'trigo' : 'oro', i % 2 ? 'M57.600 31L60 18L62.400 31Z' : 'M57 30L60 7L63.500 30Z', 0.95))) + w('oro', oval(60, 60, 25), 0.9) + w('terra', 'M82 48A25 25 0 1 1 42 78C64 82 78 68 82 48Z', 0.35),
  playa: () => w('oro', oval(100, 66, 12), 0.9) + w('azul', 'M8 74Q34 66 60 73T112 72V92H8Z', 0.6) + s('crema', 'M18 82q10 -5 20 0t20 0', 2, 0.9) + w('arena', 'M6 94Q50 78 114 90Q112 108 60 109Q12 109 6 94Z', 0.95) + s('cafe', 'M68 94L52 34', 3, 0.95) + rot(-15, 52, 34, w('terra', 'M10 46C12 18 32 6 52 6C72 6 92 18 94 46Q86 40 76 46Q64 39 52 46Q40 39 28 46Q18 40 10 46Z', 0.85) + t('crema', 'M28 46Q34 16 52 6Q44 20 42 42.500Q34 42 28 46ZM76 46Q70 16 52 6Q60 20 62 42.500Q70 42 76 46Z', 0.95)) + estrellita(92, 99, 5, 'terra'),
  flores: () => s('oliva', 'M60 112Q58 80 60 52M58 112Q44 84 34 62M62 112Q78 84 88 58', 2.2) + hoja(58, 100, 36, -128, 'oliva', 0.75, 0.8) + hoja(62, 100, 36, -48, 'pino', 0.65, 0.8) + tulipan(60, 54, 1.45, 'terra') + tulipan(33, 64, 1.2, 'rosa', -16) + tulipan(89, 60, 1.2, 'oro', 16),
  hojitas: () => rot(-24, 44, 60, w('terra', 'M44 104C40 96 30 96 24 88C30 86 28 80 18 74C26 72 24 64 16 56C26 58 28 50 26 40C34 46 40 38 44 20C48 38 54 46 62 40C60 50 62 58 72 56C64 64 62 72 70 74C60 80 58 86 64 88C58 96 48 96 44 104Z', 0.82) + s('cafe', 'M44 114V34M44 88L30 80M44 88L58 80M44 70L28 62M44 70L60 62', 1.3, 0.6)) + g('translate(86 100) rotate(-70)', w('oro', 'M0 0C6 -22 30 -26 52 0C30 20 8 18 0 0Z', 0.88) + s('cafe', 'M-10 2L46 0M14 1L22 -11M26 0L33 -10M16 1L24 10M28 0L34 8', 1.2, 0.6)) + hoja(62, 106, 26, -18, 'vino', 0.8, 1.1) + baya(98, 34, 3) + baya(104, 41, 3, 'terra'),
  calabacitas: () => calabaza(38, 66, 29, 'terra', 'durazno') + calabaza(85, 72, 23, 'trigo', 'crema') + calabaza(62, 92, 19, 'oliva', 'salvia') + hoja(40, 38, 22, -24, 'pino') + rama(94, 100, 18, 0, 'oliva', 2, 9),
  copo: () => rep(6, (i) => g(`rotate(${i * 60} 60 60)`, s(i % 2 ? 'azul' : 'noche', 'M60 60V12M60 24L50 15M60 24L70 15M60 38L46 27M60 38L74 27', 3.1, 0.8))) + rep(6, (i) => { const [x, y] = polar(60, 60, 26, i * 60); return baya(x, y, 2.2, 'cielo') }) + w('cielo', oval(60, 60, 8), 0.8),
  lluvia: () => s('cafe', 'M60 22V96Q60 108 70 108Q79 108 79 98', 3.2, 0.95) + w('noche', 'M10 62C12 32 34 18 60 18C86 18 108 32 110 62Q100 54 90 61Q75 52 60 60Q45 52 30 61Q20 54 10 62Z', 0.72) + w('azul', 'M30 61C32 40 44 24 60 18C76 24 88 40 90 61Q75 52 60 60Q45 52 30 61Z', 0.5) + s('noche', 'M60 18V10', 2.6) + [[26, 80], [42, 92], [94, 80], [98, 100], [22, 102], [44, 72]].map(([x, y], i) => t(i % 2 ? 'azul' : 'cielo', `M${x} ${y - 7}C${x + 5} ${y} ${x + 4} ${y + 5} ${x} ${y + 5}C${x - 4} ${y + 5} ${x - 5} ${y} ${x} ${y - 7}Z`, 0.95)).join(''),
  arcoiris: () => ['vino', 'terra', 'oro', 'salvia', 'azul'].map((c, i) => s(c, `M${15 + i * 8.500} 90V78A${45 - i * 8.500} ${45 - i * 8.500} 0 0 1 ${105 - i * 8.500} 78V90`, 7.200, 0.78)).join('') + rama(8, 95, 38, 2, 'oliva', 4, 11) + rama(112, 95, 38, 178, 'pino', 4, 11),
  mariposa: () => rep(2, (i) => g(i ? 'translate(120 0) scale(-1 1)' : 'translate(0 0)', w('terra', 'M58 58C48 30 22 14 10 22C4 38 18 62 58 62Z', 0.72) + w('oro', 'M56 57C46 42 30 28 20 30C18 42 32 56 56 60Z', 0.6) + w('vino', 'M58 63C36 62 20 72 22 88C30 102 52 94 58 68Z', 0.68) + w('palo', 'M55 67C42 68 32 74 32 84C38 90 50 84 55 70Z', 0.7) + baya(18, 27, 2.4, 'crema') + baya(14, 36, 1.9, 'crema') + s('tinta', 'M59 48Q54 34 46 28', 1.3))) + t('tinta', 'M60 46C64 52 63 80 60 94C57 80 56 52 60 46Z', 0.9),
  helado: () => w('oro', 'M36 58H84L60 114Z', 0.85) + s('cafe', 'M44 60L68 96M56 60L75 84M76 60L52 96M64 60L45 82', 1.3, 0.55) + w('rosa', 'M32 56C28 40 40 28 52 30C64 32 72 44 70 58Q64 66 58 59Q50 68 44 60Q36 66 32 56Z', 0.85) + w('salvia', 'M52 56C52 40 62 30 74 32C88 34 92 48 87 58Q80 65 74 59Q66 67 60 60Q54 63 52 56Z', 0.85) + w('crema', 'M42 34C40 18 50 8 61 8C74 8 81 20 78 34Q70 42 62 35Q50 43 42 34Z', 1) + w('arena', 'M61 8C74 8 81 20 78 34Q72 40 66 37Q72 22 61 8Z', 0.5) + baya(60, 7, 4.500) + hoja(64, 6, 14, -38, 'oliva'),
  amigas: () => copa(30, 40, 'vino') + copa(90, 40, 'durazno') + copa(60, 24, 'rosa') + rama(60, 104, 34, 4, 'oliva', 4, 11) + rama(60, 104, 34, 176, 'pino', 4, 11),
  viaje: () => s('arena', 'M8 104C26 110 44 104 46 90C48 76 30 74 30 86C30 96 46 92 58 80', 2.200, 0.95) + g('translate(66 52) rotate(45)', w('noche', 'M0 -48C6 -44 7 -34 7 -24V-10L46 12V20L7 9V30L18 39V45L0 40L-18 45V39L-7 30V9L-46 20V12L-7 -10V-24C-7 -34 -6 -44 0 -48Z', 0.72) + w('terra', 'M7 -10L46 12V20L7 9ZM-7 -10L-46 12V20L-7 9Z', 0.42)) + w('cielo', 'M6 40Q6 30 16 31Q20 20 31 25Q42 24 42 34Q46 42 36 42H14Q6 43 6 40Z', 0.55),
  maleta: () => s('cafe', 'M46 42V32Q46 28 50 28H70Q74 28 74 32V42', 4.500, 0.95) + w('terra', caja(18, 42, 84, 60, 7), 0.82) + w('vino', 'M18 74h84v21q0 7 -7 7h-70q-7 0 -7 -7z', 0.25) + t('cafe', 'M34 42h8v60h-8zM78 42h8v60h-8z', 0.95) + t('oro', 'M33 64h10v7h-10zM77 64h10v7h-10z') + s('crema', 'M23 52h8M46 52H74M89 52h8', 1.2, 0.7) + rama(46, 93, 22, -34, 'crema', 3, 9),
  cafe: () => taza('azul', 'cafe') + vapor(50, 36) + t('cafe', 'M20 104c5 -7 14 -4 12 2c-3 6 -13 5 -12 -2z', 0.95) + s('crema', 'M22 105q5 -3 9 0', 1) + t('cafe', 'M98 86c7 -2 11 6 6 10c-7 2 -11 -6 -6 -10z', 0.95) + s('crema', 'M99 88q1 4 5 6', 1),
  te: () => taza('salvia', 'oro') + vapor(50, 36) + s('tinta', 'M40 50C36 60 38 66 36 72', 1.2, 0.8) + t('crema', 'M30 72h12v15h-12z') + t('oliva', corazon(36, 80, 0.2)) + rama(76, 104, 24, -6, 'oliva', 3, 11) + flor(28, 102, 9, 'palo', 6),
  libro: () => w('vino', 'M8 38Q34 26 60 40Q86 26 112 38V98Q86 88 60 101Q34 88 8 98Z', 0.75) + t('crema', 'M13 33Q38 24 60 37V95Q38 82 13 91Z') + t('crema', 'M107 33Q82 24 60 37V95Q82 82 107 91Z') + w('arena', 'M60 37V95Q52 88 44 86V32Q54 33 60 37ZM60 37V95Q68 88 76 86V32Q66 33 60 37Z', 0.55) + s('arena', 'M21 44Q34 40 48 47M21 54Q34 50 48 57M21 64Q34 60 48 67M21 74Q34 70 44 75', 1.7, 0.95) + rama(72, 78, 34, -48, 'oliva', 4, 11) + t('terra', 'M58 37h5v74l-2.500 -5l-2.500 5z', 0.95),
  descanso: () => w('trigo', 'M72 12A44 44 0 1 0 104 82A38 38 0 0 1 72 12Z', 0.95) + estrellita(84, 40, 9) + estrellita(100, 58, 5) + estrellita(102, 22, 6) + t('cielo', 'M26 104Q22 94 34 93Q38 82 52 87Q62 80 70 90Q84 88 82 99Q82 106 74 106H34Q26 107 26 104Z', 1),
  palomitas: () => [[36, 40], [50, 32], [66, 30], [82, 38], [44, 48], [60, 44], [75, 48], [58, 20]].map(([x, y], i) => t(i % 2 ? 'crema' : 'trigo', `M${x - 9} ${y + 2}C${x - 13} ${y - 6} ${x - 5} ${y - 11} ${x - 1} ${y - 7}C${x + 4} ${y - 13} ${x + 12} ${y - 7} ${x + 8} ${y - 1}C${x + 13} ${y + 6} ${x + 4} ${y + 11} ${x} ${y + 7}C${x - 5} ${y + 11} ${x - 12} ${y + 8} ${x - 9} ${y + 2}Z`) + s('oro', `M${x - 4} ${y}q3 -4 7 -1`, 1.4, 0.7)).join('') + t('crema', 'M26 50H94L85 110H35Z') + w('vino', 'M26 50H39L44 110H35ZM52 50H67L65 110H54ZM80 50H94L85 110H76Z', 0.82) + w('arena', 'M60 50H94L85 110H60Z', 0.3),
  corazon: () => w('vino', corazon(60, 66, 2.300), 0.72) + w('terra', corazon(60, 66, 2.300), 0.4) + s('palo', 'M27 46Q28 34 38 33', 3.4, 0.8),
}

/* ── Frases: mancha de color, letra en cursiva y un detalle botánico ── */
const gotas = (c, k = 0) => (k ? [[10, 18, 2.6], [15, 11, 1.4], [109, 104, 2.4], [103, 110, 1.3]] : [[14, 30, 2.4], [8, 37, 1.3], [106, 92, 2.4], [112, 85, 1.3]]).map(([x, y, r]) => tf(c, oval(x, y, r), 0.8)).join('')
const nube = (c, o = 0.62) => w(c, 'M8 62C6 38 30 26 60 28C92 26 114 40 113 62C112 86 88 94 58 93C28 94 9 84 8 62Z', o) + g('translate(60 60) rotate(5) scale(.95 .9) translate(-60 -60)', w(c, 'M8 62C6 38 30 26 60 28C92 26 114 40 113 62C112 86 88 94 58 93C28 94 9 84 8 62Z', o * 0.35)) + gotas(c)
const redonda = (c, o = 0.62) => w(c, oval(60, 60, 50), o) + w(c, oval(62, 62, 45, 44), o * 0.35) + gotas(c, 1)
const trazo = (c, o = 0.65) => w(c, 'M4 50C20 38 60 44 116 36C112 48 118 62 112 80C80 78 40 90 8 84C12 72 2 62 4 50Z', o)
const letra = (lines, y, size, c = 'vino', lead = size * 0.86) => lines.map((l, i) => `<text x="60" y="${y + i * lead}" font-size="${size}" fill="${P[c]}">${l}</text>`).join('')
Object.assign(D, {
  'frase-perfecta': () => nube('palo', 0.85) + letra(['Hoy estoy', 'perfecta'], 58, 25) + flor(100, 34, 11, 'terra'),
  'frase-divina': () => redonda('rosa', 0.6) + letra(['Hoy', 'estoy', 'divina'], 44, 28) + estrellita(98, 22, 9) + estrellita(20, 96, 6),
  'frase-mierda': () => nube('azul', 0.62) + letra(['Este día está', 'una mierda'], 58, 20, 'marino', 20) + s('noche', 'M34 100l-3 9M50 101l-3 9M66 101l-3 9M82 100l-3 9', 1.9, 0.7),
  'frase-logre': () => trazo('trigo', 0.95) + letra(['¡Lo logré!'], 70, 29, 'cafe') + rama(20, 98, 36, 4, 'oliva', 4, 11) + rama(100, 98, 36, 176, 'pino', 4, 11),
  'frase-descanso': () => redonda('cielo', 0.85) + letra(['Día de', 'descanso'], 62, 26, 'marino') + g('translate(46 12) scale(.26)', t('oro', 'M72 12A44 44 0 1 0 104 82A38 38 0 0 1 72 12Z')),
  'frase-paso': () => nube('salvia', 0.75) + letra(['Paso', 'a paso'], 54, 28, 'pino') + rama(18, 104, 40, -8, 'pino', 4, 11),
  'frase-gracias': () => rep(16, (i) => { const a = i * 22.500, [x, y] = polar(60, 60, 44, a); return hoja(x, y, 17, a + 66, i % 2 ? 'oliva' : 'salvia') }) + flor(24, 86, 13, 'rosa') + flor(38, 98, 10, 'durazno') + letra(['Gracias'], 68, 27, 'pino'),
  'frase-orgullo': () => redonda('durazno', 0.7) + letra(['¡Qué', 'orgullo!'], 59, 28, 'vino') + estrellita(60, 23, 8) + estrellita(78, 27, 4.500) + estrellita(42, 27, 4.500),
  'frase-respira': () => trazo('cielo', 0.85) + letra(['Respira'], 71, 32, 'marino') + s('azul', 'M22 96q12 -9 24 0t24 0t24 0', 2, 0.7),
  'frase-pijama': () => nube('lila', 0.6) + letra(['Día de', 'pijama'], 58, 27, 'marino') + estrellita(24, 32, 7) + estrellita(98, 90, 6) + estrellita(36, 24, 4),
  'frase-merezco': () => redonda('palo', 0.85) + letra(['Me lo', 'merezco'], 52, 27) + rama(60, 96, 24, -20, 'oliva', 3, 9) + rama(60, 96, 24, 200, 'oliva', 3, 9) + t('vino', corazon(60, 96, 0.32)),
})

Object.assign(D, require('./pack2.cjs')({ w, t, s, g, rot, rep, polar, oval, caja, hoja, rama, flor, baya, corazon, estrellita, llama, vapor, nube, redonda, trazo, P }))

/** Filtros de pigmento: ocho variantes para que ninguna mancha se repita igual. */
const base = (i, id, dis, resto) => `
  <filter id="${id}${i}" filterUnits="userSpaceOnUse" x="-60" y="-60" width="240" height="240" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".032" numOctaves="2" seed="${i * 7 + 3}" result="n"/>
    <feDisplacementMap in="SourceGraphic" in2="n" scale="${dis}" xChannelSelector="R" yChannelSelector="G" result="d0"/>
    <feTurbulence type="fractalNoise" baseFrequency=".22" numOctaves="2" seed="${i * 5 + 2}" result="n2"/>
    <feDisplacementMap in="d0" in2="n2" scale=".8" xChannelSelector="G" yChannelSelector="R" result="d"/>
    <feTurbulence type="fractalNoise" baseFrequency=".03 .042" numOctaves="5" seed="${i * 11 + 5}" result="t1"/>
    <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1.3 0 0 0 1.52" result="agua"/>
    <feColorMatrix in="t1" values="0 1.2 0 0 -.1  0 .5 0 0 .25  0 -1 0 0 1  0 0 0 0 1" result="tono"/>
    <feComposite in="d" in2="tono" operator="arithmetic" k2="1" k3=".17" k4="-.085" result="v0"/>
    <feComposite in="v0" in2="d" operator="in" result="v"/>
    <feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="3" seed="${i * 3 + 1}"/>
    <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 -.55 0 0 1.24" result="grano"/>
    <feComposite in="v" in2="agua" operator="in"/><feComposite in2="grano" operator="in" result="lavado"/>
    <feColorMatrix in="v" values=".8 0 0 0 0  0 .7 0 0 0  0 0 .74 0 0  0 0 0 1 0" result="osc"/>
    <feGaussianBlur in="d" stdDeviation=".6" result="b"/>
    <feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 2 -.85" result="dentro"/>
    <feComposite in="osc" in2="dentro" operator="out"/><feComponentTransfer result="orilla"><feFuncA type="linear" slope="${id === 'p' ? 0.7 : 0.3}"/></feComponentTransfer>
    ${resto}
  </filter>`
const filtros = rep(8, (i) => base(i, 'q', 1.8, `<feMerge><feMergeNode in="lavado"/><feMergeNode in="orilla"/></feMerge>`) + base(i, 'p', 2.6, `
    <feOffset in="d" dx="-2.4" dy="-3"/><feGaussianBlur stdDeviation="2.8" result="lu"/>
    <feComposite in="osc" in2="lu" operator="out"/><feComponentTransfer result="sombra"><feFuncA type="linear" slope=".6"/></feComponentTransfer>
    <feOffset in="d" dx="2.4" dy="3"/><feGaussianBlur stdDeviation="2.4" result="lb"/>
    <feFlood flood-color="#fff8ea" flood-opacity=".5"/><feComposite in2="d" operator="in"/><feComposite in2="lb" operator="out" result="brillo"/>
    <feMerge><feMergeNode in="lavado"/><feMergeNode in="sombra"/><feMergeNode in="brillo"/><feMergeNode in="orilla"/></feMerge>`))

;(async () => {
  const only = process.argv.slice(2)
  const ids = Object.keys(D).filter((id) => !only.length || only.includes(id))
  fs.mkdirSync(OUT, { recursive: true })
  const browser = await chromium.launch()
  const page = await browser.newPage({ viewport: { width: 640, height: 640 }, deviceScaleFactor: 2 })
  const font = fs.readFileSync(FONT).toString('base64')
  await page.setContent(`<style>@font-face{font-family:Letra;src:url(data:font/woff2;base64,${font})}body{margin:0;background:transparent}svg{position:absolute;inset:0;isolation:isolate}.m{mix-blend-mode:multiply}text{font-family:Letra;font-style:italic;text-anchor:middle}</style><p style="font-family:Letra">.</p><div id="z"></div>`)
  await page.evaluate(() => document.fonts.ready)
  let total = 0
  const made = []
  for (const id of ids) {
    seed = [...id].reduce((a, c) => a + c.charCodeAt(0), 0)
    await page.evaluate((h) => {
      document.getElementById('z').innerHTML = h
      // La letra de la segunda tanda se agranda hasta llenar su espacio
      for (const el of document.querySelectorAll('.fit')) {
        const b = el.getBBox(), d = el.dataset
        const k = Math.min(d.w / b.width, d.h / b.height)
        el.setAttribute('transform', `translate(${d.x - k * (b.x + b.width / 2)} ${d.y - k * (b.y + b.height / 2)}) scale(${k})`)
      }
    }, `<svg width="640" height="640" viewBox="-4 -4 128 128"><defs>${filtros}<mask id="ojos"><path d="M0 0H120V120H0Z" fill="#fff"/><path d="M18 69Q31 56 47 71Q32 82 18 69ZM69 71Q85 56 98 68Q84 82 69 71Z" fill="#000"/></mask></defs>${D[id]()}</svg>`)
    await page.locator('p').evaluate((el) => (el.style.display = 'none'))
    const png = (await page.screenshot({ omitBackground: true })).toString('base64')
    const url = await page.evaluate(async ([b64, TAM]) => {
      const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode()
      const cv = document.createElement('canvas'); cv.width = cv.height = 1280
      const c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(img, 0, 0)
      const im = c.getImageData(0, 0, 1280, 1280), p = im.data
      let x0 = 1280, y0 = 1280, x1 = 0, y1 = 0
      for (let i = 0; i < p.length; i += 4) {
        const a = p[i + 3] / 255
        if (a < 0.02) { p[i + 3] = 0; continue }
        // Papel claro bajo la pintura: así no se transparenta lo que está escrito debajo
        const q = Math.max(a, Math.min(1, a * 2.6))
        for (let k = 0; k < 3; k++) p[i + k] = (p[i + k] * a + [255, 253, 249][k] * (q - a)) / q
        p[i + 3] = q * 255
        const x = (i / 4) % 1280, y = Math.floor(i / 4 / 1280)
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y
      }
      c.putImageData(im, 0, 0)
      // Recortado y centrado: todos llenan igual su cuadro
      const out = document.createElement('canvas'); out.width = out.height = TAM
      const k = (TAM * 0.964) / Math.max(x1 - x0, y1 - y0), W = (x1 - x0) * k, H = (y1 - y0) * k
      const o = out.getContext('2d'); o.imageSmoothingQuality = 'high'
      o.drawImage(cv, x0, y0, x1 - x0, y1 - y0, (TAM - W) / 2, (TAM - H) / 2, W, H)
      return out.toDataURL('image/webp', 0.92)
    }, [png, TAM])
    const buf = Buffer.from(url.split(',')[1], 'base64')
    fs.writeFileSync(path.join(OUT, `${id}.webp`), buf)
    total += buf.length
    made.push([id, url])
  }
  console.log(`${made.length} stickers, ${Math.round(total / 1024)} KB`)
  if (process.env.HOJA) {
    await page.setViewportSize({ width: 1500, height: 900 })
    await page.setContent(`<body style="margin:0;padding:20px;background:#fffdf9;font:13px sans-serif;display:grid;grid-template-columns:repeat(7,1fr);align-content:start;gap:14px;text-align:center">${made.map(([id, u]) => `<div><img src="${u}" width="180"><br>${id}</div>`).join('')}`)
    await page.waitForTimeout(300)
    await page.screenshot({ path: process.env.HOJA, fullPage: true })
  }
  await browser.close()
})()
