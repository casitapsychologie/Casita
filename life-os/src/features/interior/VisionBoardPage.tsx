import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as RPointerEvent } from 'react'
import { Move, Pencil, Plus, Settings2 } from 'lucide-react'
import type { Section, Universe } from '@/config/universes'
import { CASITAS } from '@/config/universes'
import { DREAM_AREAS } from '@/config/collections'
import { SectionLayout } from '@/components/layout/SectionLayout'
import { openEditor } from '@/components/records/editor'
import { CollectionBrowser } from '@/components/records/RecordViews'
import { Button } from '@/components/ui/Button'
import { EmptyState, Progress } from '@/components/ui/Primitives'
import { Tabs } from '@/components/ui/Tabs'
import { usePhotoUrl } from '@/data/photos'
import { goalProgress } from '@/data/selectors'
import { store, useData } from '@/data/store'
import type { AnyRecord, Board, DataState, Dream } from '@/data/types'
import { cn } from '@/lib/cn'

type PageProps = { universe: Universe; section: Section }
type Layout = { x: number; y: number; w: number; h: number; z: number }

const BOARD_BG: Record<string, string> = {
  Ango: CASITAS.ango.color, Soï: CASITAS.soi.color, Valö: CASITAS.valo.color, Fräy: CASITAS.fray.color, Nör: CASITAS.nor.color, Lië: CASITAS.lie.color, Papel: '#fffdf9',
}
const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

/** Posición inicial para elementos que aún no se han movido: una cuadrícula ordenada. */
function defaultLayout(i: number, d: Dream): Layout {
  const col = i % 4
  const row = Math.floor(i / 4)
  const isText = d.kind === 'Frase' || d.kind === 'Texto'
  return { x: 2 + col * 24.5, y: 3 + row * 30, w: 22, h: isText ? 18 : 26, z: i + 1 }
}
const layoutOf = (d: Dream, i: number): Layout => (d.x !== undefined && d.y !== undefined ? { x: d.x, y: d.y, w: d.w ?? 22, h: d.h ?? 26, z: d.z ?? 1 } : defaultLayout(i, d))

export function VisionBoardPage({ universe, section }: PageProps) {
  const data = useData()
  const boards = data.boards as Board[]
  const dreams = data.dreams as Dream[]
  const [boardId, setBoardId] = useState<string>()
  // En celular los elementos del tablero quedan muy pequeños: se abre en lista y el tablero sigue a un toque
  const [view, setView] = useState<'tablero' | 'lista'>(() => (typeof window !== 'undefined' && window.matchMedia('(max-width: 639px)').matches ? 'lista' : 'tablero'))
  const [area, setArea] = useState('')
  const board = boards.find((b) => b.id === boardId) ?? boards[0]
  // Los sueños sin tablero (de antes de existir los tableros) se muestran en el primero
  const onBoard = dreams.filter((d) => (board ? d.boardId === board.id || (!d.boardId && board.id === boards[0]?.id) : true))

  const newBoard = () => openEditor({ collection: 'boards' })
  const addDream = (kind: 'Imagen' | 'Frase' | 'Texto') => openEditor({ collection: 'dreams', initial: { kind, boardId: board?.id, area: area || undefined } })

  return (
    <SectionLayout
      universe={universe}
      section={section}
      actions={
        <>
          <Button variant="secondary" icon={<Plus size={16} />} onClick={newBoard}>Tablero</Button>
          <Button icon={<Plus size={16} />} onClick={() => addDream('Imagen')}>Sueño</Button>
        </>
      }
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {boards.length > 0 ? (
          <Tabs label="Tableros" value={board?.id ?? ''} onChange={setBoardId} options={boards.map((b) => [b.id, b.title] as const)} />
        ) : (
          dreams.length > 0 && <p className="text-sm text-ink-soft">Tus sueños están en un tablero sin nombre. <button type="button" className="underline underline-offset-4" onClick={newBoard}>Crea un tablero</button> para organizarlos.</p>
        )}
        {board && <Button size="sm" variant="ghost" icon={<Settings2 size={14} />} onClick={() => openEditor({ collection: 'boards', id: board.id })}>Editar tablero</Button>}
        <span className="ml-auto" />
        <select aria-label="Resaltar categoría" className="input h-9 w-auto rounded-full py-0 pr-8 text-sm" value={area} onChange={(e) => setArea(e.target.value)}>
          <option value="">Todas las categorías</option>
          {DREAM_AREAS.map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
        <Tabs label="Vista" value={view} onChange={setView} options={[['tablero', 'Tablero'], ['lista', 'Lista']] as const} />
      </div>
      {board?.description && <p className="mb-4 max-w-2xl font-serif text-lg italic text-ink-soft">{board.description}</p>}

      {view === 'tablero' ? (
        onBoard.length ? (
          <>
            <BoardCanvas dreams={onBoard} data={data} background={BOARD_BG[board?.color ?? 'Nör'] ?? BOARD_BG.Nör} highlight={area} />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button size="sm" variant="ghost" icon={<Plus size={14} />} onClick={() => addDream('Imagen')}>Imagen</Button>
              <Button size="sm" variant="ghost" icon={<Plus size={14} />} onClick={() => addDream('Frase')}>Frase</Button>
              <Button size="sm" variant="ghost" icon={<Plus size={14} />} onClick={() => addDream('Texto')}>Texto</Button>
              <p className="ml-auto text-xs text-ink-mute">Arrastra para mover, usa la esquina para cambiar el tamaño. Con teclado: flechas para mover, Mayús + flechas para el tamaño. Se guarda solo.</p>
            </div>
          </>
        ) : (
          <EmptyState
            variant="bloom"
            title={board ? `«${board.title}» está vacío` : 'Tu tablero de sueños'}
            text="Sube fotos de tu dispositivo, escribe frases y textos, y acomódalos libremente. Vincula cada sueño con una meta para ver su avance."
            action={<Button icon={<Plus size={16} />} onClick={() => addDream('Imagen')}>Agregar mi primer sueño</Button>}
          />
        )
      ) : (
        <CollectionBrowser key={board?.id} collection="dreams" items={onBoard.filter((d) => !area || d.area === area) as AnyRecord[]} newInitial={{ boardId: board?.id }} />
      )}
    </SectionLayout>
  )
}

function BoardCanvas({ dreams, data, background, highlight }: { dreams: Dream[]; data: DataState; background: string; highlight: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [live, setLive] = useState<Record<string, Layout>>({})
  const drag = useRef<{ id: string; mode: 'move' | 'resize'; startX: number; startY: number; base: Layout; moved: boolean } | null>(null)
  const layouts = useMemo(() => Object.fromEntries(dreams.map((d, i) => [d.id, live[d.id] ?? layoutOf(d, i)])), [dreams, live])
  const topZ = Math.max(1, ...Object.values(layouts).map((l) => l.z))
  // Alto del lienzo según el elemento más bajo, para que siempre haya espacio
  const height = Math.max(100, ...Object.values(layouts).map((l) => l.y + l.h + 4))

  const save = (id: string, l: Layout) => {
    void store.update('dreams', id, { x: Math.round(l.x * 10) / 10, y: Math.round(l.y * 10) / 10, w: Math.round(l.w * 10) / 10, h: Math.round(l.h * 10) / 10, z: l.z })
  }
  const start = (e: RPointerEvent, id: string, mode: 'move' | 'resize') => {
    if (e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    drag.current = { id, mode, startX: e.clientX, startY: e.clientY, base: { ...layouts[id], z: topZ + (layouts[id].z === topZ ? 0 : 1) }, moved: false }
  }
  const move = (e: RPointerEvent) => {
    const d = drag.current
    const box = ref.current?.getBoundingClientRect()
    if (!d || !box) return
    const dx = ((e.clientX - d.startX) / box.width) * 100
    const dy = ((e.clientY - d.startY) / box.width) * 100 // alto en % del ancho: el lienzo crece hacia abajo
    if (Math.abs(dx) + Math.abs(dy) > 0.3) d.moved = true
    const b = d.base
    const next = d.mode === 'move' ? { ...b, x: clamp(b.x + dx, 0, 100 - b.w), y: clamp(b.y + dy, 0, 400) } : { ...b, w: clamp(b.w + dx, 10, 100 - b.x), h: clamp(b.h + dy, 8, 120) }
    setLive((s) => ({ ...s, [d.id]: next }))
  }
  const end = () => {
    const d = drag.current
    drag.current = null
    if (!d) return
    if (!d.moved) {
      setLive((s) => (delete s[d.id], { ...s }))
      return
    }
    const l = live[d.id]
    if (l) save(d.id, l)
  }
  const onKey = (e: KeyboardEvent, id: string) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (!step) {
      if (e.key === 'Enter') openEditor({ collection: 'dreams', id })
      return
    }
    e.preventDefault()
    const b = layouts[id]
    const next = e.shiftKey ? { ...b, w: clamp(b.w + step[0], 10, 100 - b.x), h: clamp(b.h + step[1], 8, 120) } : { ...b, x: clamp(b.x + step[0], 0, 100 - b.w), y: clamp(b.y + step[1], 0, 400) }
    setLive((s) => ({ ...s, [id]: next }))
    save(id, next)
  }

  return (
    <div
      ref={ref}
      className="relative w-full touch-none overflow-hidden rounded-[var(--radius-card)] border border-line"
      style={{ background, paddingBottom: `${height}%` }}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      data-vision-board
    >
      {dreams.map((d) => {
        const l = layouts[d.id]
        const dim = highlight && d.area !== highlight
        return (
          <div
            key={d.id}
            role="group"
            tabIndex={0}
            aria-label={`${d.kind ?? 'Sueño'}: ${d.title}. Flechas para mover, Mayús más flechas para cambiar el tamaño, Enter para editar.`}
            data-dream={d.id}
            className={cn('group absolute select-none rounded-2xl shadow-[0_10px_30px_-18px_rgba(46,42,39,.45)] outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-ink/50', dim && 'opacity-25')}
            style={{ left: `${l.x}%`, top: `${(l.y / height) * 100}%`, width: `${l.w}%`, height: `${(l.h / height) * 100}%`, zIndex: l.z }}
            onKeyDown={(e) => onKey(e, d.id)}
          >
            <div className="absolute inset-0 cursor-grab overflow-hidden rounded-2xl active:cursor-grabbing" onPointerDown={(e) => start(e, d.id, 'move')} onDoubleClick={() => openEditor({ collection: 'dreams', id: d.id })}>
              <DreamContent d={d} data={data} />
            </div>
            <button type="button" aria-label={`Editar «${d.title}»`} className="absolute right-1.5 top-1.5 rounded-full bg-paper/90 p-1.5 text-ink-soft opacity-0 shadow transition group-hover:opacity-100 group-focus-within:opacity-100 max-md:opacity-100" onClick={() => openEditor({ collection: 'dreams', id: d.id })} onPointerDown={(e) => e.stopPropagation()}>
              <Pencil size={13} />
            </button>
            <span aria-hidden className="absolute bottom-1 right-1 flex h-5 w-5 cursor-nwse-resize items-center justify-center rounded-full bg-paper/90 text-ink-mute opacity-0 shadow transition group-hover:opacity-100 max-md:opacity-100" onPointerDown={(e) => start(e, d.id, 'resize')}>
              <Move size={11} className="rotate-45" />
            </span>
          </div>
        )
      })}
    </div>
  )
}

function DreamContent({ d, data }: { d: Dream; data: DataState }) {
  const { url } = usePhotoUrl((d as AnyRecord).photoId as string | undefined)
  const goal = d.goalId ? data.goals.find((g) => g.id === d.goalId) : undefined
  const progress = goal ? goalProgress(goal) : undefined
  const footer = (
    <>
      {d.area && <span className="text-[0.62rem] uppercase tracking-[0.14em] opacity-70">{d.area}</span>}
      {goal && progress && (
        <span className="mt-1 block">
          <span className="block truncate text-[0.68rem]">Meta: {goal.title} · {progress.pct}%</span>
          <Progress value={progress.pct} label={`Avance de la meta ${goal.title}`} className="mt-0.5 h-1" />
        </span>
      )}
    </>
  )
  if (d.kind === 'Frase' || d.kind === 'Texto' || !url) {
    return (
      <div className={cn('flex h-full flex-col justify-between bg-paper/95 p-3', d.kind === 'Frase' && 'items-center justify-center text-center')}>
        <p className={cn(d.kind === 'Frase' || !d.kind ? 'font-serif text-[clamp(0.9rem,1.8vw,1.6rem)] italic leading-tight' : 'text-[clamp(0.7rem,1.1vw,0.95rem)] leading-snug', 'line-clamp-[8]')}>
          {d.title}
          {d.kind === 'Texto' && d.notes ? <span className="mt-1 block text-ink-soft">{d.notes}</span> : null}
        </p>
        <div className="w-full">{footer}</div>
      </div>
    )
  }
  return (
    <div className="relative h-full w-full">
      <img src={url} alt={d.title} className="pointer-events-none h-full w-full object-cover" draggable={false} />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/70 to-transparent p-2.5 text-paper">
        <p className="truncate font-serif text-sm">{d.title}</p>
        {footer}
      </div>
    </div>
  )
}
