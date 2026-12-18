import type { ReactNode } from 'react'
import type { Section, Universe } from '@/config/universes'
import { PageHeader } from './PageHeader'
import { UniverseTheme } from './Theme'

const BOTANICALS = ['branch', 'sprig', 'leaf', 'bloom'] as const

export function SectionLayout({ universe, section, actions, children }: { universe: Universe; section: Section; actions?: ReactNode; children: ReactNode }) {
  const idx = universe.sections.indexOf(section)
  return (
    <UniverseTheme casita={universe.casita}>
      <PageHeader
        crumbs={[{ label: 'Inicio', to: '/' }, { label: universe.title, to: `/${universe.slug}` }, { label: section.title }]}
        eyebrow={`${universe.number} · ${universe.title}`}
        title={section.title}
        description={section.description}
        actions={actions}
        botanical={BOTANICALS[idx % BOTANICALS.length]}
      />
      <div className="animate-rise">{children}</div>
    </UniverseTheme>
  )
}
