import type { ComponentType } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { findSection, type Section, type Universe } from '@/config/universes'
import { SectionLayout } from '@/components/layout/SectionLayout'
import { CollectionBrowser } from '@/components/records/RecordViews'
import { CalendarPage } from '../day/CalendarPage'
import { DayPage } from '../day/DayPage'
import { HabitsPage } from '../day/HabitsPage'
import { RoutinesPage } from '../day/RoutinesPage'
import { TasksPage } from '../day/TasksPage'
import { FinancePage, SavingsPage, WishlistPage } from '../finance/FinancePage'
import { ListsPage, ProjectsPage, TrackingPage } from '../goals/GoalsPages'
import { GoalsPage } from '../goals/GoalsPage'
import { FutureSelfPage, LifeWheelPage } from '../interior/InteriorPages'
import { LibraryPage, MemoriesPage, YearBalancePage } from '../interior/LibraryMemoriesPages'
import { VisionBoardPage } from '../interior/VisionBoardPage'
import { FamilyPage, HomeTasksPage, SpecialDatesPage } from '../life/HomeFamilyPages'
import { TripsPage } from '../life/TripsPage'
import { CollectionsPage } from '../creative/CollectionsPage'
import { GratitudePage, HealthPage, MealsPage, MoodsPage, MovementPage, SelfcarePage } from '../wellbeing/WellbeingPages'

type PageProps = { universe: Universe; section: Section }

/** Páginas especializadas. Las demás secciones usan el motor genérico de registros. */
import { CyclePage } from '../cycle/CyclePage'

const CUSTOM: Record<string, ComponentType<PageProps>> = {
  'dia-a-dia/mi-dia': DayPage,
  'dia-a-dia/calendario': CalendarPage,
  'dia-a-dia/pendientes': TasksPage,
  'dia-a-dia/habitos': HabitsPage,
  'dia-a-dia/rutinas': RoutinesPage,
  'metas/metas': GoalsPage,
  'metas/proyectos': ProjectsPage,
  'metas/seguimiento': TrackingPage,
  'bienestar/mi-ciclo': CyclePage,
  'bienestar/emociones': MoodsPage,
  'bienestar/movimiento': MovementPage,
  'bienestar/salud': HealthPage,
  'bienestar/alimentacion': MealsPage,
  'bienestar/autocuidado': SelfcarePage,
  'bienestar/gratitud': GratitudePage,
  'mi-vida/finanzas': FinancePage,
  'mi-vida/ahorros': SavingsPage,
  'mi-vida/deseos': WishlistPage,
  'mi-vida/hogar': HomeTasksPage,
  'mi-vida/familia': FamilyPage,
  'mi-vida/viajes': TripsPage,
  'mi-vida/fechas-especiales': SpecialDatesPage,
  'mundo-interior/tablero-de-suenos': VisionBoardPage,
  'mundo-interior/rueda-de-la-vida': LifeWheelPage,
  'mundo-interior/biblioteca': LibraryPage,
  'mundo-interior/recuerdos': MemoriesPage,
  'mundo-interior/balance-del-ano': YearBalancePage,
  'mundo-interior/futuro-yo': FutureSelfPage,
  'espacio-creativo/listas': ListsPage,
  'espacio-creativo/colecciones': CollectionsPage,
}

export function SectionPage() {
  const params = useParams()
  const { universe, section } = findSection(params.universe, params.section)
  if (!universe || !section) return <Navigate to="/no-encontrado" replace />

  const Custom = CUSTOM[`${universe.slug}/${section.slug}`]
  if (Custom) return <Custom key={section.slug} universe={universe} section={section} />

  if (!section.collection) return <Navigate to={`/${universe.slug}`} replace />
  return (
    <SectionLayout key={section.slug} universe={universe} section={section}>
      <CollectionBrowser collection={section.collection} />
    </SectionLayout>
  )
}
