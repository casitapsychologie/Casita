import { Outlet, useLocation } from 'react-router-dom'
import { Suspense, useEffect } from 'react'
import { Spinner } from '../ui/Primitives'
import { ErrorBoundary } from '../ErrorBoundary'
import { ConfirmHost } from '../ui/Confirm'
import { Toaster } from '../ui/Toaster'
import { AlarmHost } from '@/features/alarm/AlarmDialog'
import { EditorHost } from '../records/RecordForm'
import { QuickFormHost } from '../records/QuickForm'
import { CycleDialogsHost } from '@/features/cycle/CycleDialogs'
import { MobileNav, MobileTopBar } from './MobileNav'
import { QuickAddHost } from './QuickAdd'
import { SearchHost } from './SearchDialog'
import { Sidebar } from './Sidebar'
import { UpdatePrompt } from './UpdatePrompt'

export function AppShell() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [pathname])

  return (
    <div className="flex min-h-dvh">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-paper">
        Saltar al contenido
      </a>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <MobileTopBar />
        <main id="contenido" className="mx-auto w-full max-w-[76rem] flex-1 px-4 pb-32 pt-5 sm:px-8 lg:px-12 lg:pb-16 lg:pt-10">
          <ErrorBoundary key={pathname}>
            <Suspense fallback={<div className="flex justify-center py-24"><Spinner /></div>}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
      <MobileNav />
      <SearchHost />
      <QuickAddHost />
      <EditorHost />
      <AlarmHost />
      <QuickFormHost />
      <CycleDialogsHost />
      <ConfirmHost />
      <Toaster />
      <UpdatePrompt />
    </div>
  )
}
