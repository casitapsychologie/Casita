import { useEffect, useState } from 'react'
import { Share, SquarePlus } from 'lucide-react'
import { Button } from '@/components/ui/Button'

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
let deferred: PromptEvent | null = null
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e as PromptEvent
  })
}

const standalone = () => window.matchMedia?.('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true

/** Cómo instalar Casita como app (pantalla de inicio). */
export function InstallGuide() {
  const [installed, setInstalled] = useState(standalone())
  const [canPrompt, setCanPrompt] = useState(Boolean(deferred))
  useEffect(() => {
    const t = setInterval(() => setCanPrompt(Boolean(deferred)), 1000)
    const done = () => setInstalled(true)
    window.addEventListener('appinstalled', done)
    return () => {
      clearInterval(t)
      window.removeEventListener('appinstalled', done)
    }
  }, [])

  if (installed) return <p className="text-sm text-ink-soft">Casita ya está abierta como app instalada. Funciona sin conexión y se actualiza sola cuando hay una versión nueva.</p>

  return (
    <div className="flex flex-col gap-3 text-sm leading-relaxed text-ink-soft">
      <ol className="flex flex-col gap-2">
        <li>1. Abre Casita en <span className="text-ink">Safari</span> en tu iPad.</li>
        <li>2. Toca el botón Compartir <Share size={14} className="inline align-[-2px]" /> (arriba a la derecha).</li>
        <li>3. Elige <span className="text-ink">«Agregar a pantalla de inicio»</span> <SquarePlus size={14} className="inline align-[-2px]" /> y confirma con «Agregar».</li>
      </ol>
      <p>Se abrirá a pantalla completa, sin barra del navegador, y funcionará sin internet. Importante: en iPad, la app instalada y Safari guardan sus datos por separado; usa siempre la misma, o activa la sincronización.</p>
      {canPrompt && (
        <Button
          className="self-start"
          variant="secondary"
          onClick={async () => {
            await deferred?.prompt()
            deferred = null
            setCanPrompt(false)
          }}
        >
          Instalar en este dispositivo
        </Button>
      )}
    </div>
  )
}
