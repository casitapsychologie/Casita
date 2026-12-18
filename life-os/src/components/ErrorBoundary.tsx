import { Component, type ErrorInfo, type ReactNode } from 'react'

type State = { error?: Error }

/** Captura errores de renderizado y ofrece recuperarse sin perder datos. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = {}

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  private onNavigate = () => {
    if (this.state.error) this.setState({ error: undefined })
  }

  componentDidMount() {
    window.addEventListener('hashchange', this.onNavigate)
  }

  componentWillUnmount() {
    window.removeEventListener('hashchange', this.onNavigate)
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Casita Life OS:', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="flex min-h-[60dvh] flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="font-serif text-4xl italic">Algo no salió bien</h1>
        <p className="max-w-md text-sm text-ink-soft">Tu información sigue guardada. Puedes volver a intentarlo; si el problema persiste, exporta una copia desde Configuración.</p>
        <pre className="max-w-md overflow-auto rounded-xl bg-paper p-3 text-left text-xs text-ink-mute">{this.state.error.message}</pre>
        <button className="rounded-full bg-ink px-5 py-2.5 text-sm text-paper" onClick={() => { window.location.hash = '#/'; window.location.reload() }}>
          Volver al inicio
        </button>
      </div>
    )
  }
}
