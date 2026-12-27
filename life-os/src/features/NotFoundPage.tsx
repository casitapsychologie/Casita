import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/Primitives'

export function NotFoundPage() {
  return (
    <EmptyState
      variant="leaf"
      title="Esta página no existe"
      text="Puede que el enlace haya cambiado. Vuelve al inicio o usa la búsqueda."
      action={<ButtonLink to="/" variant="primary">Volver al inicio</ButtonLink>}
    />
  )
}
