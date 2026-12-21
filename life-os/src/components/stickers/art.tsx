import type { ReactNode } from 'react'

/**
 * Biblioteca de stickers de Casita: dibujos originales en SVG (lienzo de 64 × 64).
 * No dependen de internet ni de imágenes externas: funcionan sin conexión.
 */

export type StickerCategory = 'navidad' | 'fiestas' | 'estaciones' | 'planes' | 'frases'

export const STICKER_CATEGORIES: { key: StickerCategory; label: string }[] = [
  { key: 'navidad', label: 'Navidad y Reyes' },
  { key: 'fiestas', label: 'Fechas que celebramos' },
  { key: 'estaciones', label: 'Estaciones' },
  { key: 'planes', label: 'Planes y momentos' },
  { key: 'frases', label: 'Frases' },
]

export type StickerDef = {
  id: string
  label: string
  category: StickerCategory
  /** Meses (1–12) en que se sugiere. Sin meses: se sugiere todo el año. */
  months?: number[]
  /** Día del año en que se celebra (MM-DD), o una función para fechas móviles. */
  day?: string | ((year: number) => string)
  /** Nombre de la celebración, si tiene una fecha concreta. */
  occasion?: string
  art: ReactNode
}

/* ───────── Ayudas de dibujo ───────── */

const INK = '#4A3A30'
const o = { stroke: INK, strokeWidth: 1.6, strokeLinejoin: 'round', strokeLinecap: 'round' } as const

const C = {
  pink: '#F28DB2',
  pinkSoft: '#F6D3DF',
  red: '#E25C5C',
  yellow: '#F6C945',
  orange: '#F08A3C',
  blue: '#7FB3E0',
  blueSoft: '#CFE5F3',
  green: '#6FAE7E',
  mint: '#8BCF9B',
  mintSoft: '#D0ECDB',
  lilac: '#B79CE8',
  lilacSoft: '#E0D9F6',
  cream: '#FFF8EC',
  white: '#FFFFFF',
  brown: '#A97452',
  blush: '#F6B3C4',
}

function starPath(cx: number, cy: number, R: number, r: number, n = 5, rot = -90) {
  const pts: string[] = []
  for (let i = 0; i < n * 2; i++) {
    const rad = i % 2 ? r : R
    const a = ((rot + (i * 180) / n) * Math.PI) / 180
    pts.push(`${(cx + rad * Math.cos(a)).toFixed(2)} ${(cy + rad * Math.sin(a)).toFixed(2)}`)
  }
  return `M${pts.join(' L')} Z`
}

function heartPath(cx: number, cy: number, s: number) {
  return `M${cx} ${cy + s * 0.9} C${cx - s * 1.6} ${cy - s * 0.2} ${cx - s * 0.6} ${cy - s * 1.3} ${cx} ${cy - s * 0.4} C${cx + s * 0.6} ${cy - s * 1.3} ${cx + s * 1.6} ${cy - s * 0.2} ${cx} ${cy + s * 0.9} Z`
}

/** Borde ondulado (flor / roseta) para las frases. */
function scallopPath(cx: number, cy: number, R: number, n = 14) {
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2
    return [cx + R * Math.cos(a), cy + R * Math.sin(a)]
  })
  const r = (Math.PI * R) / n + 0.6
  return `M${pts[0][0].toFixed(2)} ${pts[0][1].toFixed(2)} ${pts
    .map((_, i) => {
      const [x, y] = pts[(i + 1) % n]
      return `A${r.toFixed(2)} ${r.toFixed(2)} 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)}`
    })
    .join(' ')} Z`
}

const Sparkle = ({ x, y, s = 4, fill = C.yellow }: { x: number; y: number; s?: number; fill?: string }) => (
  <path d={starPath(x, y, s, s * 0.32, 4, -90)} fill={fill} {...o} strokeWidth={1.1} />
)

const Heart = ({ x, y, s, fill = C.red }: { x: number; y: number; s: number; fill?: string }) => <path d={heartPath(x, y, s)} fill={fill} {...o} />

const Flame = ({ x, y }: { x: number; y: number }) => (
  <>
    <circle cx={x} cy={y - 5} r={6.5} fill={C.yellow} opacity={0.28} />
    <path d={`M${x} ${y - 11} C${x + 4.5} ${y - 6} ${x + 3.5} ${y - 0.5} ${x} ${y - 0.5} C${x - 3.5} ${y - 0.5} ${x - 4.5} ${y - 6} ${x} ${y - 11} Z`} fill={C.yellow} {...o} strokeWidth={1.2} />
    <path d={`M${x} ${y - 6.5} C${x + 2} ${y - 4} ${x + 1.5} ${y - 2} ${x} ${y - 2} C${x - 1.5} ${y - 2} ${x - 2} ${y - 4} ${x} ${y - 6.5} Z`} fill={C.orange} />
  </>
)

const Face = ({ x, y, s = 1 }: { x: number; y: number; s?: number }) => (
  <>
    <circle cx={x - 3.2 * s} cy={y} r={1.15 * s} fill={INK} />
    <circle cx={x + 3.2 * s} cy={y} r={1.15 * s} fill={INK} />
    <path d={`M${x - 1.8 * s} ${y + 2.4 * s} Q${x} ${y + 4 * s} ${x + 1.8 * s} ${y + 2.4 * s}`} fill="none" {...o} strokeWidth={1.2} />
    <circle cx={x - 5.6 * s} cy={y + 2.4 * s} r={1.5 * s} fill={C.blush} />
    <circle cx={x + 5.6 * s} cy={y + 2.4 * s} r={1.5 * s} fill={C.blush} />
  </>
)

function Candle({ x, h, color }: { x: number; h: number; color: string }) {
  const top = 56 - h
  return (
    <>
      <rect x={x} y={top} width={9} height={h} rx={2} fill={color} {...o} />
      <path d={`M${x + 1} ${top + 7} L${x + 8} ${top + 4} M${x + 1} ${top + 15} L${x + 8} ${top + 12}`} stroke={C.white} strokeWidth={1.6} strokeLinecap="round" opacity={0.7} />
      <path d={`M${x + 4.5} ${top} V${top - 2}`} {...o} strokeWidth={1.2} />
      <Flame x={x + 4.5} y={top - 1.5} />
    </>
  )
}

function Pumpkin({ x, y, r, fill }: { x: number; y: number; r: number; fill: string }) {
  return (
    <>
      <path d={`M${x - 1} ${y - r * 0.75} Q${x - 1.5} ${y - r * 1.15} ${x + 2} ${y - r * 1.3}`} fill="none" stroke={C.green} strokeWidth={2.6} strokeLinecap="round" />
      <ellipse cx={x} cy={y} rx={r} ry={r * 0.8} fill={fill} {...o} />
      <ellipse cx={x} cy={y} rx={r * 0.45} ry={r * 0.8} fill="none" {...o} strokeWidth={1.1} />
    </>
  )
}

function Balloon({ x, y, fill }: { x: number; y: number; fill: string }) {
  return (
    <>
      <path d={`M${x} ${y + 11} Q${x - 3} ${y + 22} 32 58`} fill="none" {...o} strokeWidth={1.1} />
      <ellipse cx={x} cy={y} rx={9} ry={11} fill={fill} {...o} />
      <path d={`M${x - 2} ${y + 13} L${x + 2} ${y + 13} L${x} ${y + 10.5} Z`} fill={fill} {...o} strokeWidth={1.1} />
      <ellipse cx={x - 3.5} cy={y - 4} rx={2} ry={3.2} fill={C.white} opacity={0.65} />
    </>
  )
}

function Tulip({ x, y, fill }: { x: number; y: number; fill: string }) {
  return (
    <>
      <path d={`M${x} ${y + 2} Q${x + 1} ${y + 18} ${x} 58`} fill="none" stroke={C.green} strokeWidth={2.4} strokeLinecap="round" />
      <path d={`M${x} 50 Q${x - 10} 44 ${x - 9} 36 Q${x - 2} 42 ${x} 50 Z`} fill={C.mint} {...o} strokeWidth={1.2} />
      <path d={`M${x - 7} ${y} Q${x - 8} ${y - 10} ${x - 5} ${y - 13} L${x - 2} ${y - 8} L${x} ${y - 14} L${x + 2} ${y - 8} L${x + 5} ${y - 13} Q${x + 8} ${y - 10} ${x + 7} ${y} Q${x} ${y + 5} ${x - 7} ${y} Z`} fill={fill} {...o} />
    </>
  )
}

function Leaf({ x, y, rot, fill }: { x: number; y: number; rot: number; fill: string }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <path d="M0 -13 C9 -8 9 7 0 13 C-9 7 -9 -8 0 -13 Z" fill={fill} {...o} />
      <path d="M0 -10 V15 M0 -2 L4 -6 M0 4 L-4 0" fill="none" {...o} strokeWidth={1.1} />
    </g>
  )
}

function Person({ x, y, skin, hair, shirt, front }: { x: number; y: number; skin: string; hair: string; shirt: string; front?: boolean }) {
  const r = front ? 10.5 : 9.5
  return (
    <>
      <path d={`M${x - r - 2} 60 Q${x - r - 2} ${y + r + 3} ${x} ${y + r + 3} Q${x + r + 2} ${y + r + 3} ${x + r + 2} 60 Z`} fill={shirt} {...o} />
      <circle cx={x} cy={y} r={r} fill={skin} {...o} />
      <path d={`M${x - r} ${y + 1} Q${x - r - 0.5} ${y - r - 1} ${x} ${y - r} Q${x + r + 0.5} ${y - r - 1} ${x + r} ${y + 1} Q${x + 3} ${y - 6} ${x - r} ${y + 1} Z`} fill={hair} {...o} />
      <Face x={x} y={y + 2} s={0.85} />
    </>
  )
}

/* ───────── Frases ───────── */

type PhraseShape = 'scallop' | 'circle' | 'cloud' | 'tag'

const CLOUD = 'M14 50 Q4 50 4 41 Q4 32 13 31 Q13 18 25 16 Q32 8 42 13 Q54 12 56 25 Q62 29 60 39 Q60 50 50 50 Z'

function Phrase({ lines, bg, ink, shape, deco }: { lines: string[]; bg: string; ink: string; shape: PhraseShape; deco?: ReactNode }) {
  const size = lines.length >= 3 ? 10.6 : lines.length === 2 ? (shape === 'tag' ? 13.5 : 12.2) : shape === 'tag' ? 13.5 : 14.5
  const lh = size * 1.08
  const cy = shape === 'cloud' ? (lines.length >= 3 ? 31 : 35) : 32.5
  const first = cy - ((lines.length - 1) * lh) / 2 + size * 0.34
  return (
    <>
      {shape === 'scallop' && <path d={scallopPath(32, 32, 25)} fill={bg} {...o} />}
      {shape === 'circle' && <circle cx={32} cy={32} r={27} fill={bg} {...o} />}
      {shape === 'cloud' && <path d={CLOUD} fill={bg} {...o} />}
      {shape === 'tag' && <rect x={2} y={15} width={60} height={34} rx={14} fill={bg} {...o} />}
      {deco}
      <text x={32} textAnchor="middle" fill={ink} style={{ fontFamily: 'var(--font-serif)', fontStyle: 'italic', fontWeight: 700 }} fontSize={size}>
        {lines.map((l, i) => (
          <tspan key={l} x={32} y={first + i * lh}>{l}</tspan>
        ))}
      </text>
    </>
  )
}

/* ───────── Fechas móviles (Colombia) ───────── */

/** n-ésimo día de la semana (0 = domingo) de un mes; n = -1 para el último. */
function nthWeekday(year: number, month: number, weekday: number, n: number) {
  if (n > 0) {
    const first = new Date(year, month - 1, 1).getDay()
    const day = 1 + ((weekday - first + 7) % 7) + (n - 1) * 7
    return `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  }
  const lastDate = new Date(year, month, 0)
  const day = lastDate.getDate() - ((lastDate.getDay() - weekday + 7) % 7)
  return `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

/* ───────── Biblioteca ───────── */

export const STICKERS: StickerDef[] = [
  // Navidad y Reyes
  {
    id: 'arbolito', label: 'Arbolito de Navidad', category: 'navidad', months: [11, 12], day: '12-24', occasion: 'Nochebuena',
    art: (
      <>
        <rect x={28} y={52} width={8} height={8} rx={1.5} fill={C.brown} {...o} />
        <path d="M32 9 L45 25 H39 L49 38 H42 L54 53 H10 L22 38 H15 L25 25 H19 Z" fill={C.green} {...o} />
        <path d="M22 38 Q32 42 42 38 M25 25 Q32 28 39 25" fill="none" stroke={C.yellow} strokeWidth={1.4} strokeDasharray="1.5 2.5" strokeLinecap="round" />
        <circle cx={27} cy={31} r={2.6} fill={C.red} {...o} strokeWidth={1.1} />
        <circle cx={38} cy={34} r={2.6} fill={C.blue} {...o} strokeWidth={1.1} />
        <circle cx={29} cy={46} r={2.6} fill={C.yellow} {...o} strokeWidth={1.1} />
        <circle cx={43} cy={47} r={2.6} fill={C.red} {...o} strokeWidth={1.1} />
        <circle cx={19} cy={49} r={2.6} fill={C.pink} {...o} strokeWidth={1.1} />
        <path d={starPath(32, 9, 7, 3)} fill={C.yellow} {...o} />
      </>
    ),
  },
  {
    id: 'muneco-nieve', label: 'Muñeco de nieve', category: 'navidad', months: [12, 1, 2],
    art: (
      <>
        <circle cx={32} cy={45} r={14} fill="#F4F8FC" {...o} />
        <circle cx={32} cy={24} r={10} fill="#F4F8FC" {...o} />
        <rect x={25} y={4} width={14} height={11} rx={1.5} fill={INK} />
        <rect x={20.5} y={13} width={23} height={3.2} rx={1.6} fill={INK} />
        <rect x={25} y={10} width={14} height={2.4} fill={C.red} />
        <circle cx={28.3} cy={22.5} r={1.3} fill={INK} />
        <circle cx={35.7} cy={22.5} r={1.3} fill={INK} />
        <path d="M32 25 L40 27 L32 28.4 Z" fill={C.orange} {...o} strokeWidth={1} />
        <circle cx={25.6} cy={27} r={1.7} fill={C.blush} />
        <circle cx={38.4} cy={27} r={1.7} fill={C.blush} />
        <path d="M22 32 Q32 37 42 32 L42 36 Q32 41 22 36 Z" fill={C.red} {...o} />
        <path d="M36 37 L38 47 L42.5 46 L40 36" fill={C.red} {...o} />
        <circle cx={32} cy={44} r={1.5} fill={INK} />
        <circle cx={32} cy={50} r={1.5} fill={INK} />
        <path d="M18 42 L9 36 M12 38 L10 33 M46 42 L55 36 M52 38 L54 33" fill="none" stroke={C.brown} strokeWidth={1.8} strokeLinecap="round" />
      </>
    ),
  },
  {
    id: 'corona-navidad', label: 'Corona de Navidad', category: 'navidad', months: [11, 12],
    art: (
      <>
        <circle cx={32} cy={30} r={19} fill="none" stroke={INK} strokeWidth={13.2} />
        <circle cx={32} cy={30} r={19} fill="none" stroke={C.green} strokeWidth={10} />
        <circle cx={32} cy={30} r={19} fill="none" stroke="#3F7E52" strokeWidth={10} strokeDasharray="2.5 4.5" opacity={0.45} />
        <circle cx={18} cy={21} r={2.5} fill={C.red} {...o} strokeWidth={1.1} />
        <circle cx={44} cy={17} r={2.5} fill={C.red} {...o} strokeWidth={1.1} />
        <circle cx={49} cy={34} r={2.5} fill={C.red} {...o} strokeWidth={1.1} />
        <circle cx={32} cy={11} r={2.5} fill={C.red} {...o} strokeWidth={1.1} />
        <circle cx={14} cy={36} r={2.5} fill={C.red} {...o} strokeWidth={1.1} />
        <path d="M32 50 Q26 58 23 60 M32 50 Q38 58 41 60" fill="none" stroke={C.red} strokeWidth={3} strokeLinecap="round" />
        <path d="M32 49 L21 43 L21 55 Z" fill={C.red} {...o} />
        <path d="M32 49 L43 43 L43 55 Z" fill={C.red} {...o} />
        <circle cx={32} cy={49} r={3.2} fill="#C94444" {...o} />
      </>
    ),
  },
  {
    id: 'velitas', label: 'Velitas de colores', category: 'navidad', months: [12], day: '12-07', occasion: 'Día de las velitas',
    art: (
      <>
        <ellipse cx={32} cy={57} rx={27} ry={3.5} fill={C.cream} {...o} />
        <Candle x={7} h={20} color={C.pink} />
        <Candle x={19} h={30} color={C.blue} />
        <Candle x={31.5} h={25} color={C.mint} />
        <Candle x={44} h={17} color={C.lilac} />
        <Sparkle x={55} y={14} s={4} />
        <Sparkle x={7} y={20} s={3} />
      </>
    ),
  },
  {
    id: 'regalo', label: 'Regalo', category: 'navidad', months: [12],
    art: (
      <>
        <rect x={12} y={29} width={40} height={27} rx={2} fill={C.pink} {...o} />
        <rect x={9} y={21} width={46} height={10} rx={2} fill={C.pinkSoft} {...o} />
        <rect x={28} y={21} width={8} height={35} fill={C.yellow} {...o} />
        <path d="M32 21 C25 8 13 13 21 21 Z" fill={C.yellow} {...o} />
        <path d="M32 21 C39 8 51 13 43 21 Z" fill={C.yellow} {...o} />
        <circle cx={18} cy={44} r={1.4} fill={C.white} />
        <circle cx={45} cy={40} r={1.4} fill={C.white} />
        <circle cx={44} cy={50} r={1.4} fill={C.white} />
      </>
    ),
  },
  {
    id: 'estrella', label: 'Estrella', category: 'navidad', months: [12, 1],
    art: (
      <>
        <path d={starPath(32, 34, 25, 11)} fill={C.yellow} {...o} />
        <Face x={32} y={35} />
        <Sparkle x={55} y={10} s={5} fill={C.blueSoft} />
        <Sparkle x={9} y={12} s={3.5} fill={C.pinkSoft} />
      </>
    ),
  },
  {
    id: 'bunuelos', label: 'Buñuelos y natilla', category: 'navidad', months: [12],
    art: (
      <>
        <ellipse cx={32} cy={50} rx={27} ry={8} fill={C.white} {...o} />
        <rect x={38} y={38} width={16} height={11} rx={2} fill="#E9C58E" {...o} />
        <path d="M38 41 H54" stroke="#C89A5A" strokeWidth={1.2} />
        <circle cx={19} cy={40} r={9} fill="#E0A34E" {...o} />
        <circle cx={31} cy={42} r={9} fill="#E6AE5A" {...o} />
        <circle cx={25} cy={29} r={9} fill="#DA9A44" {...o} />
        <path d="M15 36 q2 -2 4 0 M27 38 q2 -2 4 0 M21 25 q2 -2 4 0" fill="none" stroke={C.cream} strokeWidth={1.4} strokeLinecap="round" />
      </>
    ),
  },
  {
    id: 'brindis', label: 'Brindis de Año Nuevo', category: 'navidad', months: [12, 1], day: '12-31', occasion: 'Fin de año',
    art: (
      <>
        <g transform="translate(23 40) rotate(-16)">
          <path d="M-6 -26 H6 L4.5 -5 Q0 1 -4.5 -5 Z" fill="#FCE9A8" {...o} />
          <path d="M-5.4 -16 H5.4 L4.5 -5 Q0 1 -4.5 -5 Z" fill={C.yellow} opacity={0.75} />
          <path d="M0 -2 V14 M-6 14 H6" fill="none" {...o} />
        </g>
        <g transform="translate(41 40) rotate(16)">
          <path d="M-6 -26 H6 L4.5 -5 Q0 1 -4.5 -5 Z" fill="#FCE9A8" {...o} />
          <path d="M-5.4 -16 H5.4 L4.5 -5 Q0 1 -4.5 -5 Z" fill={C.yellow} opacity={0.75} />
          <path d="M0 -2 V14 M-6 14 H6" fill="none" {...o} />
        </g>
        <Sparkle x={32} y={8} s={5.5} />
        <circle cx={20} cy={8} r={1.6} fill={C.pink} />
        <circle cx={45} cy={6} r={1.6} fill={C.blue} />
        <circle cx={40} cy={13} r={1.2} fill={C.mint} />
      </>
    ),
  },
  {
    id: 'galette', label: 'Galette des rois', category: 'navidad', months: [1], day: '01-06', occasion: 'Día de Reyes',
    art: (
      <>
        <ellipse cx={32} cy={46} rx={26} ry={11} fill="#D99A45" {...o} />
        <ellipse cx={32} cy={42} rx={26} ry={11} fill="#F3C674" {...o} />
        <path d="M14 40 Q22 35 30 41 Q38 47 48 42 M18 46 Q26 41 35 46 M26 35 Q34 32 44 36" fill="none" stroke="#C98A3A" strokeWidth={1.3} strokeLinecap="round" />
        <path d="M21 33 L20 15 L26.5 22 L32 11 L37.5 22 L44 15 L43 33 Q32 36 21 33 Z" fill={C.yellow} {...o} />
        <circle cx={32} cy={27} r={2.2} fill={C.red} {...o} strokeWidth={1} />
        <circle cx={25} cy={28} r={1.6} fill={C.blue} />
        <circle cx={39} cy={28} r={1.6} fill={C.mint} />
      </>
    ),
  },
  {
    id: 'coronita', label: 'Coronita de rey o reina', category: 'navidad', months: [1], day: '01-06', occasion: 'Día de Reyes',
    art: (
      <>
        <path d="M10 46 L7 17 L20 30 L32 10 L44 30 L57 17 L54 46 Z" fill={C.yellow} {...o} />
        <rect x={9} y={44} width={46} height={10} rx={2} fill="#E9B23A" {...o} />
        <circle cx={7} cy={16} r={3} fill={C.pink} {...o} strokeWidth={1.2} />
        <circle cx={32} cy={9} r={3.4} fill={C.red} {...o} strokeWidth={1.2} />
        <circle cx={57} cy={16} r={3} fill={C.blue} {...o} strokeWidth={1.2} />
        <circle cx={20} cy={49} r={2.4} fill={C.red} {...o} strokeWidth={1} />
        <circle cx={32} cy={49} r={2.4} fill={C.mint} {...o} strokeWidth={1} />
        <circle cx={44} cy={49} r={2.4} fill={C.lilac} {...o} strokeWidth={1} />
        <Sparkle x={32} y={32} s={4.5} fill={C.white} />
      </>
    ),
  },

  // Fechas que celebramos (Colombia)
  {
    id: 'antifaz', label: 'Antifaz de carnaval', category: 'fiestas', months: [2],
    art: (
      <>
        <path d="M18 24 Q12 12 15 4 Q23 11 25 23 Z" fill={C.blue} {...o} />
        <path d="M46 24 Q52 12 49 4 Q41 11 39 23 Z" fill={C.pink} {...o} />
        <path d="M27 23 Q26 9 32 2 Q38 9 37 23 Z" fill={C.mint} {...o} />
        <path d="M4 28 Q18 17 32 25 Q46 17 60 28 Q59 48 45 49 Q36 49 32 40 Q28 49 19 49 Q5 48 4 28 Z" fill={C.yellow} {...o} />
        <path d="M12 34 Q19 27 27 35 Q19 42 12 34 Z M52 34 Q45 27 37 35 Q45 42 52 34 Z" fill={INK} />
        <circle cx={32} cy={29} r={2.4} fill={C.red} {...o} strokeWidth={1} />
        <circle cx={9} cy={30} r={1.5} fill={C.red} />
        <circle cx={55} cy={30} r={1.5} fill={C.red} />
        <Sparkle x={54} y={56} s={4} fill={C.lilac} />
      </>
    ),
  },
  {
    id: 'dia-madre', label: 'Día de la Madre', category: 'fiestas', months: [5], day: (y) => nthWeekday(y, 5, 0, 2), occasion: 'Día de la Madre',
    art: (
      <>
        <path d="M22 30 Q14 26 12 18 Q20 20 24 28 Z M42 30 Q50 26 52 18 Q44 20 40 28 Z" fill={C.mint} {...o} strokeWidth={1.2} />
        {[
          [22, 22, C.pink],
          [42, 22, C.lilac],
          [32, 15, C.red],
          [32, 29, C.yellow],
        ].map(([x, y, fill]) => (
          <g key={`${x}-${y}`}>
            {[0, 72, 144, 216, 288].map((a) => (
              <circle key={a} cx={(x as number) + 4.6 * Math.cos((a * Math.PI) / 180)} cy={(y as number) + 4.6 * Math.sin((a * Math.PI) / 180)} r={3.8} fill={fill as string} {...o} strokeWidth={1.1} />
            ))}
            <circle cx={x as number} cy={y as number} r={2.6} fill={C.cream} {...o} strokeWidth={1.1} />
          </g>
        ))}
        <path d="M17 34 H47 L35 60 H29 Z" fill={C.pinkSoft} {...o} />
        <Heart x={32} y={44} s={5} />
      </>
    ),
  },
  {
    id: 'dia-padre', label: 'Día del Padre', category: 'fiestas', months: [6], day: (y) => nthWeekday(y, 6, 0, 3), occasion: 'Día del Padre',
    art: (
      <>
        <path d="M44 27 H50 Q56 27 56 35 Q56 43 48 43 H44" fill="none" stroke={INK} strokeWidth={7} strokeLinecap="round" />
        <path d="M44 27 H50 Q56 27 56 35 Q56 43 48 43 H44" fill="none" stroke={C.blueSoft} strokeWidth={4} strokeLinecap="round" />
        <path d="M11 19 H45 V48 Q45 57 36 57 H20 Q11 57 11 48 Z" fill={C.blueSoft} {...o} />
        <text x={28} y={44} textAnchor="middle" fontSize={10} fontWeight={700} fill="#1C5677" style={{ fontFamily: 'var(--font-sans)' }}>PAPÁ</text>
        <Heart x={28} y={30} s={4} />
        <path d="M21 14 q-3 -4 0 -8 M29 14 q-3 -4 0 -8 M37 14 q-3 -4 0 -8" fill="none" {...o} strokeWidth={1.3} />
      </>
    ),
  },
  {
    id: 'dia-ninos', label: 'Día de los Niños', category: 'fiestas', months: [4], day: (y) => nthWeekday(y, 4, 6, -1), occasion: 'Día de los Niños',
    art: (
      <>
        <Balloon x={19} y={20} fill={C.pink} />
        <Balloon x={45} y={22} fill={C.yellow} />
        <Balloon x={32} y={14} fill={C.blue} />
      </>
    ),
  },
  {
    id: 'cometa', label: 'Cometa de agosto', category: 'fiestas', months: [8],
    art: (
      <>
        <path d="M32 46 C26 52 40 54 33 60" fill="none" {...o} strokeWidth={1.2} />
        <path d="M27 50 l4 1.5 -1 3.5 Z M35 55 l4 -1 -0.5 4 Z" fill={C.red} {...o} strokeWidth={1} />
        <path d="M32 4 L14 24 L32 24 Z" fill={C.pink} {...o} />
        <path d="M32 4 L50 24 L32 24 Z" fill={C.blue} {...o} />
        <path d="M14 24 L32 46 L32 24 Z" fill={C.yellow} {...o} />
        <path d="M50 24 L32 46 L32 24 Z" fill={C.mint} {...o} />
        <Sparkle x={53} y={44} s={3.5} fill={C.white} />
      </>
    ),
  },
  {
    id: 'amor-amistad', label: 'Amor y amistad', category: 'fiestas', months: [9], day: (y) => nthWeekday(y, 9, 6, 3), occasion: 'Amor y amistad',
    art: (
      <>
        <Heart x={24} y={30} s={13} fill={C.pink} />
        <Heart x={41} y={38} s={12} fill={C.red} />
        <Sparkle x={52} y={14} s={4.5} />
        <Sparkle x={10} y={50} s={3.2} fill={C.lilacSoft} />
      </>
    ),
  },
  {
    id: 'amigo-secreto', label: 'Amigo secreto', category: 'fiestas', months: [9, 12],
    art: (
      <>
        <rect x={12} y={29} width={40} height={27} rx={2} fill={C.lilac} {...o} />
        <rect x={9} y={21} width={46} height={10} rx={2} fill={C.lilacSoft} {...o} />
        <path d="M32 21 C25 8 13 13 21 21 Z M32 21 C39 8 51 13 43 21 Z" fill={C.pink} {...o} />
        <text x={32} y={51} textAnchor="middle" fontSize={22} fontWeight={700} fill={C.white} stroke={INK} strokeWidth={1.2} style={{ fontFamily: 'var(--font-serif)' }}>?</text>
      </>
    ),
  },
  {
    id: 'cumpleanos', label: 'Cumpleaños', category: 'fiestas',
    art: (
      <>
        <ellipse cx={32} cy={56} rx={26} ry={4} fill={C.cream} {...o} />
        <rect x={12} y={33} width={40} height={22} rx={3} fill={C.pinkSoft} {...o} />
        <path d="M12 37 Q12 33 16 33 H48 Q52 33 52 37 Q48 43 44 37 Q40 43 36 37 Q32 43 28 37 Q24 43 20 37 Q16 43 12 37 Z" fill={C.white} {...o} />
        <rect x={29.5} y={19} width={5} height={14} rx={1.2} fill={C.blue} {...o} />
        <Flame x={32} y={19} />
        <path d="M18 47 l2 -1 M26 50 l2 1 M38 47 l2 1 M45 50 l2 -1" stroke={C.red} strokeWidth={1.6} strokeLinecap="round" />
      </>
    ),
  },
  {
    id: 'calabaza', label: 'Calabaza de Halloween', category: 'fiestas', months: [10], day: '10-31', occasion: 'Halloween',
    art: (
      <>
        <path d="M30 21 Q30 12 37 9 L39 12.5 Q34 15 34.5 21 Z" fill={C.green} {...o} />
        <ellipse cx={32} cy={38} rx={25} ry={19} fill={C.orange} {...o} />
        <ellipse cx={32} cy={38} rx={12} ry={19} fill="none" {...o} strokeWidth={1.1} />
        <path d="M21 33 L25 28 L29 33 Z M35 33 L39 28 L43 33 Z" fill={INK} />
        <path d="M20 42 Q32 52 44 42 L41 43 L38 46 L35 44 L32 47 L29 44 L26 46 L23 43 Z" fill={INK} />
      </>
    ),
  },
  {
    id: 'fantasmita', label: 'Fantasmita', category: 'fiestas', months: [10],
    art: (
      <>
        <path d="M14 56 V30 Q14 9 32 9 Q50 9 50 30 V56 L44 51 L38 56 L32 51 L26 56 L20 51 Z" fill={C.white} {...o} />
        <ellipse cx={26} cy={29} rx={2.2} ry={3} fill={INK} />
        <ellipse cx={38} cy={29} rx={2.2} ry={3} fill={INK} />
        <ellipse cx={32} cy={37} rx={2.2} ry={2.6} fill={INK} />
        <circle cx={21} cy={34} r={2} fill={C.blush} />
        <circle cx={43} cy={34} r={2} fill={C.blush} />
        <Sparkle x={55} y={12} s={3.5} fill={C.lilacSoft} />
      </>
    ),
  },

  // Estaciones
  {
    id: 'sol', label: 'Sol de verano', category: 'estaciones', months: [6, 7, 8],
    art: (
      <>
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * Math.PI * 2
          return <path key={i} d={`M${32 + 18 * Math.cos(a)} ${32 + 18 * Math.sin(a)} L${32 + 26 * Math.cos(a)} ${32 + 26 * Math.sin(a)}`} stroke="#F0A830" strokeWidth={3.4} strokeLinecap="round" />
        })}
        <circle cx={32} cy={32} r={14} fill={C.yellow} {...o} />
        <Face x={32} y={32} />
      </>
    ),
  },
  {
    id: 'playa', label: 'Vacaciones de playa', category: 'estaciones', months: [6, 7, 8, 12, 1],
    art: (
      <>
        <ellipse cx={32} cy={56} rx={27} ry={5} fill="#F3D9A4" {...o} />
        <path d="M32 10 V55" stroke={INK} strokeWidth={2.2} strokeLinecap="round" />
        <path d="M32 9 Q14 12 7 30 Q13.5 26 20 30 Q24 16 32 9 Z" fill={C.pink} {...o} />
        <path d="M32 9 Q24 16 20 30 Q26 26 32 30 Q38 26 44 30 Q40 16 32 9 Z" fill={C.white} {...o} />
        <path d="M32 9 Q50 12 57 30 Q50.5 26 44 30 Q40 16 32 9 Z" fill={C.pink} {...o} />
        <path d={starPath(14, 50, 4.5, 2)} fill={C.orange} {...o} strokeWidth={1} />
      </>
    ),
  },
  {
    id: 'flores', label: 'Flores de primavera', category: 'estaciones', months: [3, 4, 5],
    art: (
      <>
        <Tulip x={17} y={30} fill={C.pink} />
        <Tulip x={47} y={32} fill={C.lilac} />
        <Tulip x={32} y={21} fill={C.red} />
        <path d="M6 58 H58" stroke={C.green} strokeWidth={2.2} strokeLinecap="round" />
      </>
    ),
  },
  {
    id: 'hojitas', label: 'Hojitas de otoño', category: 'estaciones', months: [9, 10, 11],
    art: (
      <>
        <Leaf x={20} y={20} rot={-30} fill="#E39B3C" />
        <Leaf x={44} y={28} rot={35} fill="#C9553A" />
        <Leaf x={25} y={46} rot={70} fill="#E8C24A" />
      </>
    ),
  },
  {
    id: 'calabacitas', label: 'Calabacitas', category: 'estaciones', months: [10, 11],
    art: (
      <>
        <Pumpkin x={32} y={27} r={10} fill="#F3C674" />
        <Pumpkin x={19} y={43} r={13} fill={C.orange} />
        <Pumpkin x={45} y={45} r={11} fill="#EFE6D6" />
      </>
    ),
  },
  {
    id: 'copo', label: 'Copo de nieve', category: 'estaciones', months: [12, 1, 2],
    art: (
      <>
        <circle cx={32} cy={32} r={27} fill="#E8F2FA" {...o} />
        {Array.from({ length: 6 }, (_, i) => (
          <g key={i} transform={`rotate(${i * 60} 32 32)`}>
            <path d="M32 32 V11 M32 18 L27 13 M32 18 L37 13 M32 25 L28 21 M32 25 L36 21" fill="none" stroke="#3C82B8" strokeWidth={2.2} strokeLinecap="round" />
          </g>
        ))}
        <circle cx={32} cy={32} r={3} fill={C.white} stroke="#3C82B8" strokeWidth={1.6} />
      </>
    ),
  },
  {
    id: 'lluvia', label: 'Día de lluvia', category: 'estaciones', months: [4, 5, 10, 11],
    art: (
      <>
        <path d="M16 38 Q7 38 7 30 Q7 22 16 21 Q18 11 29 11 Q39 11 42 19 Q55 18 56 29 Q56 38 47 38 Z" fill="#EEF3F8" {...o} />
        {[
          [19, 47],
          [32, 52],
          [45, 47],
        ].map(([x, y]) => (
          <path key={x} d={`M${x} ${y - 6} C${x + 3.5} ${y - 1} ${x + 3.5} ${y + 3} ${x} ${y + 3} C${x - 3.5} ${y + 3} ${x - 3.5} ${y - 1} ${x} ${y - 6} Z`} fill={C.blue} {...o} strokeWidth={1.1} />
        ))}
        <Face x={31} y={27} s={0.9} />
      </>
    ),
  },
  {
    id: 'arcoiris', label: 'Arcoíris', category: 'estaciones',
    art: (
      <>
        {[
          [24, C.red],
          [19, C.yellow],
          [14, C.mint],
          [9, C.blue],
        ].map(([r, color]) => (
          <path key={r as number} d={`M${32 - (r as number)} 44 A${r} ${r} 0 0 1 ${32 + (r as number)} 44`} fill="none" stroke={color as string} strokeWidth={5.2} />
        ))}
        <path d="M5 46 A4.5 4.5 0 0 1 10 40 A5.5 5.5 0 0 1 20 42 A4 4 0 0 1 20 50 H8 A4 4 0 0 1 5 46 Z" fill={C.white} {...o} />
        <path d="M44 46 A4.5 4.5 0 0 1 49 40 A5.5 5.5 0 0 1 59 42 A4 4 0 0 1 59 50 H47 A4 4 0 0 1 44 46 Z" fill={C.white} {...o} />
      </>
    ),
  },

  {
    id: 'mariposa', label: 'Mariposa', category: 'estaciones', months: [3, 4],
    art: (
      <>
        <path d="M31 30 C24 8 5 8 7 23 C8 33 21 36 31 34 Z" fill={C.lilac} {...o} />
        <path d="M33 30 C40 8 59 8 57 23 C56 33 43 36 33 34 Z" fill={C.lilac} {...o} />
        <path d="M31 34 C18 34 11 43 16 51 C22 58 31 49 31 38 Z" fill={C.pink} {...o} />
        <path d="M33 34 C46 34 53 43 48 51 C42 58 33 49 33 38 Z" fill={C.pink} {...o} />
        <circle cx={18} cy={23} r={4} fill={C.yellow} {...o} strokeWidth={1.1} />
        <circle cx={46} cy={23} r={4} fill={C.yellow} {...o} strokeWidth={1.1} />
        <circle cx={22} cy={46} r={2.6} fill={C.pinkSoft} />
        <circle cx={42} cy={46} r={2.6} fill={C.pinkSoft} />
        <path d="M31 22 Q28 13 23 11 M33 22 Q36 13 41 11" fill="none" {...o} strokeWidth={1.3} />
        <rect x={29.6} y={21} width={4.8} height={30} rx={2.4} fill={INK} />
      </>
    ),
  },
  {
    id: 'helado', label: 'Helado', category: 'estaciones', months: [6, 7, 8],
    art: (
      <>
        <path d="M20 34 H44 L32 61 Z" fill="#E9C58E" {...o} />
        <path d="M25 35 L36 52 M32 35 L39 45 M39 35 L28 52 M32 35 L25 45" fill="none" stroke="#C89A5A" strokeWidth={1.2} />
        <circle cx={24} cy={27} r={10} fill={C.pink} {...o} />
        <circle cx={40} cy={27} r={10} fill={C.mint} {...o} />
        <circle cx={32} cy={17} r={10.5} fill={C.cream} {...o} />
        <circle cx={32} cy={6} r={3.4} fill={C.red} {...o} strokeWidth={1.2} />
        <path d="M27 15 l2 1.4 M35 13 l1.4 2 M31 21 l2.4 0 M21 28 l2 1.4 M42 28 l1.4 -2" stroke={C.lilac} strokeWidth={1.7} strokeLinecap="round" />
      </>
    ),
  },

  // Planes y momentos
  {
    id: 'amigas', label: 'Reunión con amigas', category: 'planes',
    art: (
      <>
        <Person x={14} y={34} skin="#F3D2B5" hair="#6B4A32" shirt={C.pink} />
        <Person x={50} y={34} skin="#E9BC94" hair="#E3B04B" shirt={C.lilac} />
        <Person x={32} y={27} skin="#C98F65" hair="#2F2520" shirt={C.mint} front />
        <Heart x={32} y={9} s={3.5} />
      </>
    ),
  },
  {
    id: 'viaje', label: 'Viaje', category: 'planes',
    art: (
      <>
        <path d="M5 54 q7 -8 15 -5 q6 2 10 -4" fill="none" {...o} strokeDasharray="2 3.4" />
        <g transform="rotate(-22 32 32)">
          <path d="M30 30 L22 12 H28 L42 30 Z" fill={C.blue} {...o} />
          <path d="M30 38 L22 56 H28 L42 38 Z" fill={C.blue} {...o} />
          <path d="M14 30 L9 21 H14 L21 30 Z" fill={C.pink} {...o} />
          <path d="M10 34 Q10 29 18 29 H48 Q60 29 60 34 Q60 39 48 39 H18 Q10 39 10 34 Z" fill={C.white} {...o} />
          <circle cx={30} cy={33} r={1.4} fill={C.blue} />
          <circle cx={36} cy={33} r={1.4} fill={C.blue} />
          <circle cx={42} cy={33} r={1.4} fill={C.blue} />
          <path d="M51 31 Q56 31 57 34 H51 Z" fill={C.blue} {...o} strokeWidth={1} />
        </g>
      </>
    ),
  },
  {
    id: 'maleta', label: 'Maleta lista', category: 'planes',
    art: (
      <>
        <path d="M24 21 V14 Q24 11 27 11 H37 Q40 11 40 14 V21" fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
        <rect x={10} y={20} width={44} height={33} rx={6} fill={C.orange} {...o} />
        <path d="M21 20 V53 M43 20 V53" stroke="#C8682A" strokeWidth={3} />
        <circle cx={18} cy={56} r={3} fill={INK} />
        <circle cx={46} cy={56} r={3} fill={INK} />
        <circle cx={32} cy={32} r={5} fill={C.yellow} {...o} strokeWidth={1.2} />
        <Heart x={31} y={45} s={3.2} fill={C.pinkSoft} />
        <rect x={45.5} y={38} width={6} height={8} rx={1} fill={C.blueSoft} {...o} strokeWidth={1} transform="rotate(12 48 42)" />
      </>
    ),
  },
  {
    id: 'cafe', label: 'Tacita de café', category: 'planes',
    art: (
      <>
        <ellipse cx={32} cy={54} rx={23} ry={5} fill={C.white} {...o} />
        <path d="M45 30 Q56 30 54 38 Q52 45 44 44" fill="none" stroke={INK} strokeWidth={6.2} strokeLinecap="round" />
        <path d="M45 30 Q56 30 54 38 Q52 45 44 44" fill="none" stroke={C.pinkSoft} strokeWidth={3} strokeLinecap="round" />
        <path d="M13 26 H47 V39 Q47 52 30 52 Q13 52 13 39 Z" fill={C.pinkSoft} {...o} />
        <ellipse cx={30} cy={26} rx={17} ry={4} fill="#8A5A3C" {...o} />
        <path d="M24 18 q-3 -4 0 -8" fill="none" {...o} strokeWidth={1.3} />
        <Heart x={34} y={13} s={3.6} fill={C.pink} />
        <Heart x={30} y={40} s={3.2} fill={C.white} />
      </>
    ),
  },
  {
    id: 'te', label: 'Tacita de té', category: 'planes',
    art: (
      <>
        <ellipse cx={32} cy={53} rx={25} ry={5} fill={C.white} {...o} />
        <path d="M49 33 Q58 33 56 40 Q54 46 47 44" fill="none" stroke={INK} strokeWidth={6.2} strokeLinecap="round" />
        <path d="M49 33 Q58 33 56 40 Q54 46 47 44" fill="none" stroke={C.mintSoft} strokeWidth={3} strokeLinecap="round" />
        <path d="M10 31 H50 Q50 51 30 51 Q10 51 10 31 Z" fill={C.mintSoft} {...o} />
        <ellipse cx={30} cy={31} rx={20} ry={4} fill="#E2B85A" {...o} />
        <path d="M24 31 Q20 22 13 17" fill="none" {...o} strokeWidth={1.1} />
        <rect x={7} y={10} width={10} height={9} rx={1.5} fill={C.yellow} {...o} strokeWidth={1.2} />
        <path d="M12 12.5 Q14.5 14.5 12 17 Q9.5 14.5 12 12.5 Z" fill={C.green} />
        <path d="M33 22 q-3 -4 0 -8 M41 22 q-3 -4 0 -8" fill="none" {...o} strokeWidth={1.3} />
        <path d="M21 42 q2 2 4 0 q2 2 4 0" fill="none" stroke={C.green} strokeWidth={1.3} strokeLinecap="round" />
      </>
    ),
  },
  {
    id: 'libro', label: 'Leer un libro', category: 'planes',
    art: (
      <>
        <path d="M5 18 V54 Q19 50 32 56 Q45 50 59 54 V18 Q45 14 32 20 Q19 14 5 18 Z" fill={C.lilac} {...o} />
        <path d="M32 18 Q20 11 8 15 V50 Q20 46 32 52 Z" fill={C.cream} {...o} />
        <path d="M32 18 Q44 11 56 15 V50 Q44 46 32 52 Z" fill={C.cream} {...o} />
        <path d="M13 23 Q20 21 27 24 M13 30 Q20 28 27 31 M13 37 Q20 35 27 38 M37 24 Q44 21 51 23 M37 31 Q44 28 51 30" fill="none" stroke="#C9BBA8" strokeWidth={1.3} strokeLinecap="round" />
        <Heart x={44} y={39} s={3.6} fill={C.pink} />
      </>
    ),
  },
  {
    id: 'descanso', label: 'Descanso', category: 'planes',
    art: (
      <>
        <path d="M38 7 A25 25 0 1 0 57 43 A20 20 0 1 1 38 7 Z" fill={C.yellow} {...o} />
        <path d="M23 33 q3 2.5 6 0" fill="none" {...o} />
        <circle cx={19} cy={38} r={2} fill={C.blush} />
        <text x={46} y={23} fontSize={9} fontWeight={700} fill="#4A3990" style={{ fontFamily: 'var(--font-sans)' }}>z</text>
        <text x={52} y={14} fontSize={7} fontWeight={700} fill="#4A3990" style={{ fontFamily: 'var(--font-sans)' }}>z</text>
        <Sparkle x={52} y={52} s={3.5} />
      </>
    ),
  },
  {
    id: 'palomitas', label: 'Plan de cine', category: 'planes',
    art: (
      <>
        {[
          [18, 24],
          [26, 18],
          [35, 20],
          [43, 17],
          [48, 25],
          [30, 11],
          [39, 10],
        ].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={6.2} fill="#FFF3D6" {...o} strokeWidth={1.3} />
        ))}
        <path d="M13 26 H51 L45 58 H19 Z" fill={C.white} {...o} />
        <path d="M21 26 L24 58 H30 L29 26 Z M35 26 L34 58 H40 L43 26 Z" fill={C.red} />
        <path d="M13 26 H51 L45 58 H19 Z" fill="none" {...o} />
      </>
    ),
  },
  {
    id: 'corazon', label: 'Corazón', category: 'planes',
    art: (
      <>
        <Heart x={32} y={34} s={19} fill={C.red} />
        <path d="M17 24 Q19 18 25 19" fill="none" stroke={C.white} strokeWidth={2.4} strokeLinecap="round" opacity={0.75} />
        <Sparkle x={53} y={12} s={4.5} />
      </>
    ),
  },

  // Frases
  {
    id: 'frase-perfecta', label: 'Hoy estoy perfecta', category: 'frases',
    art: <Phrase lines={['Hoy estoy', 'perfecta']} bg={C.pinkSoft} ink="#882B50" shape="scallop" deco={<Sparkle x={51} y={11} s={5} />} />,
  },
  {
    id: 'frase-divina', label: 'Hoy estoy divina', category: 'frases',
    art: (
      <Phrase
        lines={['Hoy estoy', 'divina']}
        bg={C.lilacSoft}
        ink="#4A3990"
        shape="circle"
        deco={<path d="M24 14 L23 5 L28 9 L32 3 L36 9 L41 5 L40 14 Z" fill={C.yellow} {...o} strokeWidth={1.2} />}
      />
    ),
  },
  {
    id: 'frase-mierda', label: 'Este día está una mierda', category: 'frases',
    art: (
      <Phrase
        lines={['Este día', 'está una', 'mierda']}
        bg="#E4E7EB"
        ink="#3B4450"
        shape="cloud"
        deco={<path d="M48 50 L44 57 H48 L45 63" fill="none" stroke="#E9B23A" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />}
      />
    ),
  },
  {
    id: 'frase-logre', label: '¡Lo logré!', category: 'frases',
    art: <Phrase lines={['¡Lo logré!']} bg={C.mintSoft} ink="#1F5E3C" shape="tag" deco={<Sparkle x={56} y={15} s={5} />} />,
  },
  {
    id: 'frase-descanso', label: 'Día de descanso', category: 'frases',
    art: <Phrase lines={['Día de', 'descanso']} bg={C.blueSoft} ink="#1C5677" shape="circle" />,
  },
  {
    id: 'frase-paso', label: 'Paso a paso', category: 'frases',
    art: <Phrase lines={['Paso', 'a paso']} bg="#F9D7C2" ink="#873A10" shape="tag" />,
  },
  {
    id: 'frase-gracias', label: 'Gracias', category: 'frases',
    art: <Phrase lines={['Gracias']} bg="#FBE7A1" ink="#664A00" shape="scallop" deco={<Heart x={51} y={12} s={4} fill={C.pink} />} />,
  },
  {
    id: 'frase-orgullo', label: '¡Qué orgullo!', category: 'frases',
    art: <Phrase lines={['¡Qué', 'orgullo!']} bg="#F7CFCB" ink="#8E2B22" shape="scallop" />,
  },
  {
    id: 'frase-respira', label: 'Respira', category: 'frases',
    art: <Phrase lines={['Respira']} bg={C.mintSoft} ink="#1F5E3C" shape="cloud" />,
  },
  {
    id: 'frase-pijama', label: 'Día de pijama', category: 'frases',
    art: <Phrase lines={['Día de', 'pijama']} bg={C.lilacSoft} ink="#4A3990" shape="tag" />,
  },
  {
    id: 'frase-merezco', label: 'Me lo merezco', category: 'frases',
    art: <Phrase lines={['Me lo', 'merezco']} bg={C.pinkSoft} ink="#882B50" shape="circle" deco={<Sparkle x={52} y={10} s={4.5} />} />,
  },
]

export const STICKER_MAP: Record<string, StickerDef> = Object.fromEntries(STICKERS.map((s) => [s.id, s]))

/** Fecha (MM-DD) de la celebración de un sticker en un año dado. */
export function stickerDay(s: StickerDef, year: number): string | undefined {
  return typeof s.day === 'function' ? s.day(year) : s.day
}
