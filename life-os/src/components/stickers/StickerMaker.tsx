import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { ImagePlus } from 'lucide-react'
import { Dialog } from '@/components/ui/Dialog'
import { Button } from '@/components/ui/Button'
import { store } from '@/data/store'
import { cn } from '@/lib/cn'
import { toast } from '@/lib/toast'
import { customRef } from './custom'

/** Lado del lienzo de trabajo y tamaño final del sticker, en píxeles. */
const STAGE = 640
const OUT = 300
const BORDER = 12

type Shape = 'dedo' | 'corazon' | 'circulo' | 'cuadrado' | 'entera'
type Point = { x: number; y: number }
type View = { zoom: number; dx: number; dy: number }

const SHAPES: { key: Shape; label: string; hint: string }[] = [
  { key: 'dedo', label: 'Recortar con el dedo', hint: 'Dibuja con el dedo el contorno de lo que quieres recortar, dando la vuelta completa.' },
  { key: 'corazon', label: 'Corazón', hint: 'Arrastra la foto para acomodarla dentro del corazón.' },
  { key: 'circulo', label: 'Círculo', hint: 'Arrastra la foto para acomodarla dentro del círculo.' },
  { key: 'cuadrado', label: 'Cuadrado', hint: 'Arrastra la foto para acomodarla dentro del cuadrado.' },
  { key: 'entera', label: 'Foto entera', hint: 'Usa la foto completa. Si ya viene sin fondo, el borde sigue la figura.' },
]

/** Contorno de cada forma sobre el lienzo de trabajo. */
function shapePath(shape: Shape, points: Point[]): Path2D | null {
  const p = new Path2D()
  const c = STAGE / 2
  if (shape === 'circulo') p.arc(c, c, 270, 0, Math.PI * 2)
  else if (shape === 'cuadrado') p.roundRect(60, 60, 520, 520, 70)
  else if (shape === 'corazon') {
    p.moveTo(320, 570)
    p.bezierCurveTo(140, 430, 50, 330, 50, 220)
    p.bezierCurveTo(50, 60, 250, 30, 320, 165)
    p.bezierCurveTo(390, 30, 590, 60, 590, 220)
    p.bezierCurveTo(590, 330, 500, 430, 320, 570)
  } else if (shape === 'dedo') {
    if (points.length < 3) return null
    // Curvas entre los puntos medios: suaviza el temblor del dedo
    const mid = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
    const start = mid(points[points.length - 1], points[0])
    p.moveTo(start.x, start.y)
    points.forEach((q, i) => {
      const m = mid(q, points[(i + 1) % points.length])
      p.quadraticCurveTo(q.x, q.y, m.x, m.y)
    })
  } else return null
  p.closePath()
  return p
}

/** Dónde cae la foto: llena el lienzo en las formas fijas; se ve entera en las demás. */
function photoRect(img: HTMLImageElement, shape: Shape, v: View) {
  const w = img.naturalWidth
  const h = img.naturalHeight
  const free = shape === 'dedo' || shape === 'entera'
  const base = free ? Math.min(STAGE / w, STAGE / h) : Math.max(STAGE / w, STAGE / h)
  const s = base * (free ? 1 : v.zoom)
  return { x: (STAGE - w * s) / 2 + (free ? 0 : v.dx), y: (STAGE - h * s) / 2 + (free ? 0 : v.dy), w: w * s, h: h * s }
}

function boundsOf(points: Point[]) {
  const xs = points.map((p) => p.x)
  const ys = points.map((p) => p.y)
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }
}

const canvasOf = (w: number, h: number) => {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(w))
  canvas.height = Math.max(1, Math.round(h))
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Tu navegador no permite procesar imágenes.')
  return { canvas, ctx }
}

/** Dibuja el sticker final, con su borde blanco, y lo devuelve como imagen. */
function renderSticker(img: HTMLImageElement, shape: Shape, view: View, points: Point[]): string {
  const r = photoRect(img, shape, view)
  const box = shape === 'dedo' ? boundsOf(points) : shape === 'circulo' ? { x: 50, y: 50, w: 540, h: 540 } : shape === 'corazon' ? { x: 50, y: 74, w: 540, h: 496 } : shape === 'cuadrado' ? { x: 60, y: 60, w: 520, h: 520 } : r
  const scale = (OUT - BORDER * 2) / Math.max(box.w, box.h)
  const { canvas, ctx } = canvasOf(box.w * scale + BORDER * 2, box.h * scale + BORDER * 2)
  if (shape === 'entera') {
    const w = r.w * scale
    const h = r.h * scale
    // Silueta blanca repetida en círculo: el borde sigue la figura aunque la foto no tenga fondo
    const sil = canvasOf(w, h)
    sil.ctx.drawImage(img, 0, 0, w, h)
    sil.ctx.globalCompositeOperation = 'source-in'
    sil.ctx.fillStyle = '#ffffff'
    sil.ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2
      ctx.drawImage(sil.canvas, BORDER + Math.cos(a) * (BORDER - 2), BORDER + Math.sin(a) * (BORDER - 2))
    }
    ctx.drawImage(img, BORDER, BORDER, w, h)
  } else {
    const path = shapePath(shape, points)
    if (!path) throw new Error('Falta dibujar el contorno.')
    ctx.translate(BORDER, BORDER)
    ctx.scale(scale, scale)
    ctx.translate(-box.x, -box.y)
    ctx.strokeStyle = '#ffffff'
    ctx.fillStyle = '#ffffff'
    ctx.lineJoin = 'round'
    ctx.lineWidth = ((BORDER - 2) * 2) / scale
    ctx.stroke(path)
    ctx.fill(path)
    ctx.clip(path)
    ctx.drawImage(img, r.x, r.y, r.w, r.h)
  }
  // Safari no crea WebP: en ese caso devuelve PNG, que también conserva la transparencia
  return canvas.toDataURL('image/webp', 0.88)
}

/** Ventana para hacer un sticker con una foto. Todo ocurre en el dispositivo. */
export function StickerMaker({ onClose, onCreated }: { onClose: () => void; onCreated?: (ref: string) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [img, setImg] = useState<HTMLImageElement>()
  const [shape, setShape] = useState<Shape>('dedo')
  const [view, setView] = useState<View>({ zoom: 1, dx: 0, dy: 0 })
  const [points, setPoints] = useState<Point[]>([])
  const [drawing, setDrawing] = useState(false)
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const drag = useRef<{ from: Point; view: View } | null>(null)

  const pick = (file?: File) => {
    if (!file) return
    const url = URL.createObjectURL(file)
    const el = new Image()
    el.onload = () => {
      setImg(el)
      setPoints([])
      setView({ zoom: 1, dx: 0, dy: 0 })
    }
    el.onerror = () => {
      URL.revokeObjectURL(url)
      toast('No pude abrir esa imagen. Prueba con otra foto.', 'error')
    }
    el.src = url
  }
  useEffect(() => () => void (img && URL.revokeObjectURL(img.src)), [img])

  const paint = useCallback(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx || !img) return
    ctx.clearRect(0, 0, STAGE, STAGE)
    const r = photoRect(img, shape, view)
    ctx.drawImage(img, r.x, r.y, r.w, r.h)
    const path = shapePath(shape, points)
    if (!path) return
    if (!drawing) {
      const veil = new Path2D()
      veil.rect(0, 0, STAGE, STAGE)
      veil.addPath(path)
      ctx.fillStyle = 'rgba(251,246,238,0.78)'
      ctx.fill(veil, 'evenodd')
    }
    ctx.lineJoin = 'round'
    ctx.strokeStyle = 'rgba(46,42,39,0.55)'
    ctx.lineWidth = 9
    ctx.stroke(path)
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 6
    ctx.stroke(path)
  }, [img, shape, view, points, drawing])
  useEffect(paint, [paint])

  const at = (e: RPointerEvent): Point => {
    const b = canvas.current!.getBoundingClientRect()
    const lim = (v: number) => Math.min(STAGE, Math.max(0, v))
    return { x: lim(((e.clientX - b.left) / b.width) * STAGE), y: lim(((e.clientY - b.top) / b.height) * STAGE) }
  }
  /** La foto nunca deja huecos dentro de la forma. */
  const keepInside = (v: View): View => {
    if (!img) return v
    const s = Math.max(STAGE / img.naturalWidth, STAGE / img.naturalHeight) * v.zoom
    const mx = (img.naturalWidth * s - STAGE) / 2
    const my = (img.naturalHeight * s - STAGE) / 2
    return { zoom: v.zoom, dx: Math.min(mx, Math.max(-mx, v.dx)), dy: Math.min(my, Math.max(-my, v.dy)) }
  }

  const down = (e: RPointerEvent) => {
    if (!img || shape === 'entera') return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    if (shape === 'dedo') {
      setDrawing(true)
      setPoints([at(e)])
    } else drag.current = { from: at(e), view }
  }
  const move = (e: RPointerEvent) => {
    const p = at(e)
    if (shape === 'dedo' && drawing) {
      setPoints((list) => (Math.hypot(p.x - list[list.length - 1].x, p.y - list[list.length - 1].y) > 7 ? [...list, p] : list))
    } else if (drag.current) {
      const d = drag.current
      setView(keepInside({ zoom: d.view.zoom, dx: d.view.dx + p.x - d.from.x, dy: d.view.dy + p.y - d.from.y }))
    }
  }
  const up = () => {
    drag.current = null
    if (!drawing) return
    setDrawing(false)
    const b = boundsOf(points)
    if (points.length < 8 || b.w < 60 || b.h < 60) {
      setPoints([])
      toast('El contorno quedó muy pequeño. Dale la vuelta completa a la figura.', 'error')
    }
  }

  const ready = Boolean(img) && (shape !== 'dedo' || (points.length > 0 && !drawing))
  const save = async () => {
    if (!img || !ready || saving) return
    setSaving(true)
    try {
      const image = renderSticker(img, shape, view, points)
      const rec = await store.create('customStickers', { title: name.trim() || 'Mi sticker', image })
      toast('Tu sticker quedó guardado en «Mis stickers».', 'success')
      onCreated?.(customRef(rec.id))
      onClose()
    } catch (err) {
      setSaving(false)
      toast(err instanceof Error ? err.message : 'No se pudo crear el sticker.', 'error')
    }
  }

  return (
    <Dialog
      open
      onClose={onClose}
      eyebrow="Mis stickers"
      title="Haz un sticker con tu foto"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button onClick={() => void save()} disabled={!ready || saving}>{saving ? 'Guardando…' : 'Guardar sticker'}</Button>
        </>
      }
    >
      <input ref={input} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-label="Foto para el sticker" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
      {!img ? (
        <button type="button" data-autofocus onClick={() => input.current?.click()} className="flex h-52 w-full flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line-strong text-ink-soft hover:border-ink-soft">
          <ImagePlus size={26} strokeWidth={1.4} />
          Elegir una foto
          <span className="px-6 text-center text-xs text-ink-mute">La foto no sale de tu dispositivo para hacer el sticker.</span>
        </button>
      ) : (
        <div className="flex flex-col gap-4">
          <div role="radiogroup" aria-label="Forma" className="flex flex-wrap gap-1.5">
            {SHAPES.map((s) => (
              <button
                key={s.key}
                type="button"
                role="radio"
                aria-checked={shape === s.key}
                onClick={() => { setShape(s.key); setPoints([]) }}
                className={cn('rounded-full border px-3.5 py-2 text-sm transition', shape === s.key ? 'border-ink bg-ink text-paper' : 'border-line text-ink-soft hover:border-ink-soft')}
              >
                {s.label}
              </button>
            ))}
          </div>
          <p className="text-sm text-ink-soft">{SHAPES.find((s) => s.key === shape)!.hint}</p>
          <canvas
            ref={canvas}
            width={STAGE}
            height={STAGE}
            role="img"
            aria-label="Vista previa de la foto"
            data-sticker-stage
            className={cn('mx-auto aspect-square w-full max-w-[22rem] touch-none select-none rounded-2xl bg-ink/[0.04]', shape === 'dedo' ? 'cursor-crosshair' : shape !== 'entera' && 'cursor-grab')}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
          />
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            {shape !== 'dedo' && shape !== 'entera' && (
              <label className="flex items-center gap-2 text-sm text-ink-soft">
                Acercar
                <input type="range" min={1} max={4} step={0.05} value={view.zoom} onChange={(e) => setView(keepInside({ ...view, zoom: Number(e.target.value) }))} className="w-40 accent-[var(--color-ink)]" />
              </label>
            )}
            {shape === 'dedo' && points.length > 0 && !drawing && <Button size="sm" variant="secondary" onClick={() => setPoints([])}>Volver a dibujar</Button>}
            <Button size="sm" variant="ghost" onClick={() => input.current?.click()}>Cambiar foto</Button>
          </div>
          <label className="flex flex-col gap-1.5 text-[0.8rem] font-medium text-ink-soft">
            Nombre (opcional)
            <input type="text" className="input" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="Mi gato, la playa, mamá…" />
          </label>
        </div>
      )}
    </Dialog>
  )
}
