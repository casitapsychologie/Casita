export type ToastKind = 'info' | 'success' | 'error'
export type Toast = { id: number; kind: ToastKind; message: string; action?: { label: string; run: () => void } }

type Listener = (toasts: Toast[]) => void

let toasts: Toast[] = []
let seq = 0
const listeners = new Set<Listener>()

function emit() {
  listeners.forEach((l) => l(toasts))
}

export function toast(message: string, kind: ToastKind = 'info', action?: Toast['action']) {
  const t: Toast = { id: ++seq, kind, message, action }
  toasts = [...toasts, t].slice(-3)
  emit()
  setTimeout(() => dismissToast(t.id), kind === 'error' || action ? 8000 : 4000)
}

export function dismissToast(id: number) {
  toasts = toasts.filter((t) => t.id !== id)
  emit()
}

export function subscribeToasts(l: Listener) {
  listeners.add(l)
  l(toasts)
  return () => {
    listeners.delete(l)
  }
}
