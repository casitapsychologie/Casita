import { lazy, useEffect, type ReactNode } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { CasitaMark } from './components/illustrations/CasitaLogo'
import { Button } from './components/ui/Button'
import { Spinner } from './components/ui/Primitives'
import { LocalAdapter } from './data/adapters/local'
import { IndexedDBAdapter } from './data/adapters/indexeddb'
import { store, useStoreSnapshot } from './data/store'
import { useSyncController } from './data/sync/controller'
import { PasswordRecoveryDialog } from './features/auth/PasswordRecoveryDialog'
import { LockGate } from './features/lock/LockGate'
import { HomePage } from './features/home/HomePage'
import { NotFoundPage } from './features/NotFoundPage'
import { UniversePage } from './features/universe/UniversePage'

// Carga diferida: cada grupo de páginas se descarga solo cuando se visita.
const SectionPage = lazy(() => import('./features/universe/SectionPage').then((m) => ({ default: m.SectionPage })))
const SettingsPage = lazy(() => import('./features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })))
const FavoritesPage = lazy(() => import('./features/favorites/FavoritesPage').then((m) => ({ default: m.FavoritesPage })))
const reviews = () => import('./features/reviews/ReviewPages')
const ControlCenterPage = lazy(() => reviews().then((m) => ({ default: m.ControlCenterPage })))
const WeeklyResetPage = lazy(() => reviews().then((m) => ({ default: m.WeeklyResetPage })))
const MonthlyBalancePage = lazy(() => reviews().then((m) => ({ default: m.MonthlyBalancePage })))
const MonthAlbumPage = lazy(() => import('./features/reviews/MonthAlbumPage').then((m) => ({ default: m.MonthAlbumPage })))
const YearClosePage = lazy(() => reviews().then((m) => ({ default: m.YearClosePage })))

function Splash({ children }: { children?: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
      <CasitaMark className="h-14 w-14" />
      {children ?? <Spinner />}
    </div>
  )
}

/**
 * Modo local por defecto: los datos viven en IndexedDB de este dispositivo,
 * sin cuenta ni conexión. Si IndexedDB no está disponible (p. ej. algunos
 * modos privados), se usa localStorage como respaldo.
 */
async function openLocalAdapter() {
  try {
    return await IndexedDBAdapter.open()
  } catch (err) {
    console.warn('IndexedDB no disponible; se usa almacenamiento básico.', err)
    return new LocalAdapter()
  }
}

function DataGate({ children }: { children: ReactNode }) {
  const { status, error } = useStoreSnapshot()
  useSyncController()

  useEffect(() => {
    void openLocalAdapter().then((adapter) => store.connect(adapter))
  }, [])

  if (status === 'error') {
    return (
      <Splash>
        <p className="max-w-sm text-sm text-ink-soft">{error}</p>
        <Button onClick={() => window.location.reload()}>Reintentar</Button>
      </Splash>
    )
  }
  if (status !== 'ready') return <Splash />
  return (
    <>
      {children}
      <PasswordRecoveryDialog />
    </>
  )
}

export default function App() {
  return (
    <LockGate>
      <HashRouter>
        <DataGate>
          <Routes>
            <Route element={<AppShell />}>
              <Route index element={<HomePage />} />
              <Route path="centro-de-control" element={<ControlCenterPage />} />
              <Route path="reinicio-semanal" element={<WeeklyResetPage />} />
              <Route path="balance-mensual" element={<MonthlyBalancePage />} />
              <Route path="album-del-mes" element={<MonthAlbumPage />} />
              <Route path="cierre-de-ano" element={<YearClosePage />} />
              <Route path="favoritos" element={<FavoritesPage />} />
              <Route path="ajustes" element={<SettingsPage />} />
              <Route path="no-encontrado" element={<NotFoundPage />} />
              <Route path=":universe" element={<UniversePage />} />
              <Route path=":universe/:section" element={<SectionPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </DataGate>
      </HashRouter>
    </LockGate>
  )
}
