import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent as RPointerEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Check, Copy, Layers, Minus, Plus, RotateCcw, RotateCw, Smile, Trash2 } from 'lucide-react'
import { Button, IconButton } from '@/components/ui/Button'
import { Sticker, StickerPicker, stickerLabel } from '@/components/stickers/Sticker'
import type { PlacedSticker } from '@/data/types'
import { cn } from '@/lib/cn'
import { formatLongDate } from '@/lib/dates'
import { newId } from '@/lib/id'
import { useDailyPage } from './daily'
import { DEFAULT_W, fits, MAX_W, MIN_W, placedOf, savePlaced, toggleSticker } from './placed'

type Box = { x: number; y: number; w: number; h: number }
type Boxes = { root: Box; cards: Record<string, Box> }
/** Centro, ancho y giro en píxeles de la hoja. */
type Spot = { cx: number; cy: number; w: number; r: number }

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))
const round = (v: number, d = 1) => Math.round(v * d) / d
const FALLBACK = 'intencion'
const MARGIN = 26

function measure(root: HTMLElement): Boxes {
  const o = root.getBoundingClientRect()
  const cards: Record<string, Box> = {}
  for (const el of root.querySelectorAll<HTMLElement>('[data-card]')) {
    const b = el.getBoundingClientRect()
    if (b.width) cards[el.dataset.card!] = { x: b.left - o.left, y: b.top - o.top, w: b.width, h: b.height }
  }
  return { root: { x: 0, y: 0, w: o.width, h: o.height }, cards }
}

/** En pantallas angostas el sticker se achica, sin cambiar el tamaño guardado. */
const shownWidth = (w: number, root: Box) => Math.min(w, root.w * 0.42)

function spotOf(p: PlacedSticker, boxes: Boxes): Spot | null {
  // Si su tarjeta hoy no está (p. ej. «Se acercan»), se ve en la de arriba y no se pierde
  const card = boxes.cards[p.a ?? ''] ?? boxes.cards[FALLBACK]
  if (!p.a || !card) return null
  const w = shownWidth(p.w ?? DEFAULT_W, boxes.root)
  const edge = w / 2 - 10
  return {
    cx: clamp(card.x + (p.x ?? 0.5) * card.w, edge, boxes.root.w - edge),
    cy: card.y + clamp(p.y ?? 40, -MARGIN, card.h + MARGIN),
    w,
    r: p.r ?? 0,
  }
}

/** Convierte un punto de la hoja en un lugar dentro de la tarjeta más cercana. */
function anchorAt(cx: number, cy: number, boxes: Boxes): Pick<PlacedSticker, 'a' | 'x' | 'y'> {
  let best = FALLBACK
  let dist = Infinity
  for (const [key, b] of Object.entries(boxes.cards)) {
    const d = Math.hypot(Math.max(b.x - cx, 0, cx - b.x - b.w), Math.max(b.y - cy, 0, cy - b.y - b.h))
    if (d < dist) [best, dist] = [key, d]
  }
  const b = boxes.cards[best]
  return { a: best, x: round(clamp((cx - b.x) / b.w, 0, 1), 1000), y: Math.round(clamp(cy - b.y, -MARGIN, b.h + MARGIN)) }
}

type Drag = { k: string; mode: 'move' | 'turn'; px: number; py: number; spot: Spot; moved: boolean }

/**
 * Hoja de Mi día con stickers pegados encima. Fuera del modo decorar no
 * estorban (los toques pasan a la página); dentro, se arrastran, se agrandan y
 * se giran, y la página de abajo queda quieta para no abrir nada por error.
 */
export function StickerSheet({ date, decorating, onDone, children }: { date: string; decorating: boolean; onDone: () => void; children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null)
  const items = placedOf(useDailyPage(date))
  const [boxes, setBoxes] = useState<Boxes>()
  const [selected, setSelected] = useState<string>()
  const [live, setLive] = useState<{ k: string; spot: Spot }>()
  const [picking, setPicking] = useState(false)
  const drag = useRef<Drag | null>(null)
  const pointer = useRef({ x: 0, y: 0 })

  const remeasure = useCallback(() => {
    if (!root.current) return
    const next = measure(root.current)
    setBoxes((prev) => (prev && JSON.stringify(prev) === JSON.stringify(next) ? prev : next))
  }, [])
  // Tras cada cambio de contenido y cuando cambia el tamaño de la hoja o de una tarjeta
  useLayoutEffect(remeasure)
  useEffect(() => {
    if (!root.current) return
    const seen = new ResizeObserver(remeasure)
    seen.observe(root.current)
    for (const el of root.current.querySelectorAll('[data-card]')) seen.observe(el)
    return () => seen.disconnect()
  }, [remeasure, date, decorating])

  useEffect(() => {
    if (!decorating) setSelected(undefined)
  }, [decorating])
  useEffect(() => {
    setSelected(undefined)
    setLive(undefined)
  }, [date])

  const current = items.find((p) => p.k === selected)
  const patch = (k: string, change: Partial<PlacedSticker>) => void savePlaced(date, items.map((p) => (p.k === k ? { ...p, ...change } : p)))

  /* ── Arrastrar, agrandar y girar ── */
  const follow = useCallback(() => {
    const d = drag.current
    const o = root.current?.getBoundingClientRect()
    if (!d || !o) return
    const { x, y } = { x: pointer.current.x - o.left, y: pointer.current.y - o.top }
    if (d.mode === 'move') {
      const edge = d.spot.w / 2 - 10
      setLive({ k: d.k, spot: { ...d.spot, cx: clamp(d.spot.cx + x - d.px, edge, o.width - edge), cy: clamp(d.spot.cy + y - d.py, 0, o.height) } })
    } else {
      const from = Math.atan2(d.py - d.spot.cy, d.px - d.spot.cx)
      const to = Math.atan2(y - d.spot.cy, x - d.spot.cx)
      const grow = Math.hypot(x - d.spot.cx, y - d.spot.cy) / Math.max(12, Math.hypot(d.px - d.spot.cx, d.py - d.spot.cy))
      setLive({ k: d.k, spot: { ...d.spot, w: clamp(d.spot.w * grow, MIN_W, MAX_W), r: d.spot.r + ((to - from) * 180) / Math.PI } })
    }
  }, [])

  const begin = (e: RPointerEvent, k: string, spot: Spot, mode: Drag['mode']) => {
    if (!decorating || e.button !== 0 || drag.current) return
    e.preventDefault()
    e.stopPropagation()
    const o = root.current!.getBoundingClientRect()
    pointer.current = { x: e.clientX, y: e.clientY }
    drag.current = { k, mode, px: e.clientX - o.left, py: e.clientY - o.top, spot, moved: false }
    setSelected(k)
    const id = e.pointerId
    // Cerca del borde de la pantalla la hoja se desplaza sola, para llevarlo más lejos
    let frame = requestAnimationFrame(function scroll() {
      const { y } = pointer.current
      const step = y < 90 ? -9 : y > window.innerHeight - 150 ? 9 : 0
      if (step && drag.current?.moved && mode === 'move') {
        window.scrollBy(0, step)
        follow()
      }
      frame = requestAnimationFrame(scroll)
    })
    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== id || !drag.current) return
      if (!drag.current.moved && Math.hypot(ev.clientX - pointer.current.x, ev.clientY - pointer.current.y) < 4) return
      drag.current.moved = true
      pointer.current = { x: ev.clientX, y: ev.clientY }
      follow()
    }
    const onEnd = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return
      cancelAnimationFrame(frame)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onEnd)
      window.removeEventListener('pointercancel', onEnd)
      const d = drag.current
      drag.current = null
      if (d?.moved && ev.type === 'pointerup') setLive((l) => (l ? { ...l, k: `${l.k}#fin` } : l))
      else setLive(undefined)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onEnd)
    window.addEventListener('pointercancel', onEnd)
  }

  // Al soltar: se guarda el lugar final
  useEffect(() => {
    if (!live?.k.endsWith('#fin') || !boxes) return
    const k = live.k.slice(0, -4)
    const p = items.find((i) => i.k === k)
    setLive(undefined)
    if (!p) return
    const before = shownWidth(p.w ?? DEFAULT_W, boxes.root)
    patch(k, {
      ...anchorAt(live.spot.cx, live.spot.cy, boxes),
      // Si en esta pantalla se veía reducido y no se cambió el tamaño, se respeta el guardado
      w: Math.abs(live.spot.w - before) < 1 ? (p.w ?? DEFAULT_W) : Math.round(live.spot.w),
      r: Math.round(((live.spot.r % 360) + 360) % 360),
    })
  })

  // Tomar un sticker de la bandeja y llevarlo a la hoja
  const fromTray = (e: RPointerEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-tray]')
    if (!decorating || !el || !root.current) return
    const o = root.current.getBoundingClientRect()
    const b = el.getBoundingClientRect()
    const w = shownWidth(DEFAULT_W, measure(root.current).root)
    begin(e, el.dataset.tray!, { cx: b.left - o.left + b.width / 2, cy: b.top - o.top + b.height / 2, w, r: 0 }, 'move')
  }
  const placeHere = (p: PlacedSticker) => {
    // Con un toque (sin arrastrar) se pega en el centro de lo que se está viendo
    if (!boxes || !root.current) return
    const o = root.current.getBoundingClientRect()
    patch(p.k, { ...anchorAt(o.width / 2, clamp(window.innerHeight * 0.42 - o.top, 30, o.height - 30), boxes), w: p.w ?? DEFAULT_W, r: p.r ?? 0 })
    setSelected(p.k)
  }

  /** Desde el modo decorar, el sticker nuevo se pega a la vista (la bandeja puede estar muy arriba). */
  const pick = (id: string) => {
    if (!boxes || !root.current || items.some((p) => p.s === id)) return toggleSticker(date, items, id)
    if (!fits(items)) return
    const o = root.current.getBoundingClientRect()
    const n = items.length % 5
    const spot = anchorAt(o.width / 2 + (n - 2) * 46, clamp(window.innerHeight * 0.4 - o.top + (n % 2) * 40, 30, o.height - 30), boxes)
    const p = { k: newId(), s: id, w: DEFAULT_W, r: [-6, 5, 0, -4, 8][n], ...spot }
    void savePlaced(date, [...items, p])
    setSelected(p.k)
  }

  const onKey = (e: KeyboardEvent, p: PlacedSticker, spot: Spot) => {
    const step = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key]
    if (step && boxes) {
      e.preventDefault()
      patch(p.k, anchorAt(spot.cx + step[0], spot.cy + step[1], boxes))
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault()
      remove(p.k)
    }
  }
  const remove = (k: string) => {
    void savePlaced(date, items.filter((p) => p.k !== k))
    setSelected(undefined)
  }
  const resize = (by: number) => current && patch(current.k, { w: Math.round(clamp((current.w ?? DEFAULT_W) * by, MIN_W, MAX_W)) })
  const turn = (by: number) => current && patch(current.k, { r: ((current.r ?? 0) + by + 360) % 360 })
  const toFront = () => current && void savePlaced(date, [...items.filter((p) => p.k !== current.k), current])
  const duplicate = () => {
    if (!current || !fits(items)) return
    const copy = { ...current, k: newId(), x: clamp((current.x ?? 0.5) + 0.08, 0, 1), y: (current.y ?? 40) + 18 }
    void savePlaced(date, [...items, copy])
    setSelected(copy.k)
  }

  const liveKey = live?.k.replace('#fin', '')
  const tray = items.filter((p) => !p.a)

  return (
    <div ref={root} className="relative" data-sheet={decorating ? 'decorar' : 'normal'}>
      <div
        className={cn(decorating && 'pointer-events-none select-none [&_[data-tray]]:pointer-events-auto [&_[data-tray]]:cursor-grab [&_[data-tray]]:touch-none [&_[data-tray]]:relative [&_[data-tray]]:z-[21]')}
        onPointerDown={fromTray}
        onClick={(e) => {
          const k = decorating && (e.target as HTMLElement).closest<HTMLElement>('[data-tray]')?.dataset.tray
          const p = k ? items.find((i) => i.k === k) : undefined
          if (p && !p.a && !live) placeHere(p)
        }}
      >
        {children}
      </div>

      <div className="pointer-events-none absolute inset-0 z-20" data-sticker-layer>
        {boxes &&
          items.map((p) => {
            const spot = liveKey === p.k ? live!.spot : spotOf(p, boxes)
            if (!spot) return null
            const on = decorating && selected === p.k
            return (
              <div
                key={p.k}
                data-placed={p.s}
                {...(decorating
                  ? {
                      role: 'button',
                      tabIndex: 0,
                      'aria-label': `${stickerLabel(p.s)}. Flechas para mover, Suprimir para quitar.`,
                      'aria-pressed': on,
                      onFocus: () => setSelected(p.k),
                      onKeyDown: (e: KeyboardEvent) => onKey(e, p, spot),
                      onPointerDown: (e: RPointerEvent) => begin(e, p.k, spot, 'move'),
                    }
                  : {})}
                className={cn('absolute outline-none', decorating && 'pointer-events-auto cursor-grab touch-none active:cursor-grabbing', on && 'z-10 rounded-xl ring-2 ring-ink/60 ring-offset-2')}
                style={{ left: spot.cx - spot.w / 2, top: spot.cy - spot.w / 2, width: spot.w, height: spot.w, transform: `rotate(${spot.r}deg)` }}
              >
                <Sticker id={p.s} size={spot.w} decorative={decorating} className="pointer-events-none" />
                {on && (
                  <span
                    aria-hidden
                    data-handle
                    onPointerDown={(e) => begin(e, p.k, spot, 'turn')}
                    className="absolute -bottom-5 -right-5 flex h-10 w-10 cursor-nwse-resize touch-none items-center justify-center rounded-full border border-line-strong bg-paper text-ink shadow-[var(--shadow-lift)]"
                  >
                    <RotateCw size={16} />
                  </span>
                )}
              </div>
            )
          })}
      </div>

      {decorating &&
        createPortal(
          <div role="toolbar" aria-label="Decorar la página" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/97 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3 shadow-[var(--shadow-lift)] backdrop-blur">
            <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-center gap-x-1 gap-y-2">
              {current?.a ? (
                <>
                  <IconButton label="Más pequeño" onClick={() => resize(1 / 1.2)}><Minus size={18} /></IconButton>
                  <IconButton label="Más grande" onClick={() => resize(1.2)}><Plus size={18} /></IconButton>
                  <IconButton label="Girar a la izquierda" onClick={() => turn(-15)}><RotateCcw size={18} /></IconButton>
                  <IconButton label="Girar a la derecha" onClick={() => turn(15)}><RotateCw size={18} /></IconButton>
                  <IconButton label="Poner encima" onClick={toFront}><Layers size={18} /></IconButton>
                  <IconButton label="Duplicar" onClick={duplicate}><Copy size={18} /></IconButton>
                  <Button size="sm" variant="ghost" className="text-danger hover:text-danger" icon={<Trash2 size={15} />} onClick={() => remove(current.k)}>Quitar</Button>
                </>
              ) : (
                <p className="px-2 text-sm text-ink-soft">
                  {tray.length ? 'Arrastra un sticker de la bandeja a donde quieras.' : items.length ? 'Toca un sticker para moverlo, agrandarlo o girarlo.' : 'Pon tu primer sticker.'}
                </p>
              )}
              <span className="hidden flex-1 sm:block" />
              <Button size="sm" variant="secondary" icon={<Smile size={15} />} onClick={() => setPicking(true)}>Más stickers</Button>
              <Button size="sm" icon={<Check size={15} />} onClick={onDone}>Listo</Button>
            </div>
          </div>,
          document.body,
        )}
      <StickerPicker
        open={picking}
        onClose={() => setPicking(false)}
        date={date}
        title={`Stickers · ${formatLongDate(date)}`}
        selected={items.map((p) => p.s)}
        onToggle={pick}
      />
    </div>
  )
}
