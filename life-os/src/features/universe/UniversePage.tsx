import { Link, Navigate, useParams } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { findUniverse, sectionPath } from '@/config/universes'
import { PageHeader } from '@/components/layout/PageHeader'
import { UniverseTheme } from '@/components/layout/Theme'
import { useData } from '@/data/store'
import type { AnyRecord } from '@/data/types'

export function UniversePage() {
  const { universe: slug } = useParams()
  const universe = findUniverse(slug)
  const data = useData()
  if (!universe) return <Navigate to="/no-encontrado" replace />

  return (
    <UniverseTheme casita={universe.casita}>
      <PageHeader
        crumbs={[{ label: 'Inicio', to: '/' }, { label: universe.title }]}
        eyebrow={`Universo ${universe.number}`}
        title={universe.title}
        description={universe.tagline}
        botanical="leaf"
      />
      <ol className="animate-rise divide-y divide-line border-y border-line">
        {universe.sections.map((s, i) => {
          const count = s.collection ? (data[s.collection] as AnyRecord[]).length : undefined
          return (
            <li key={s.slug}>
              <Link to={sectionPath(universe, s)} className="group grid grid-cols-[2.5rem_1fr_auto] items-center gap-4 py-5 sm:grid-cols-[4rem_1fr_8rem_auto] sm:py-6">
                <span className="font-serif text-2xl italic text-[var(--u-ink)] sm:text-3xl">{String(i + 1).padStart(2, '0')}</span>
                <span>
                  <span className="flex items-center gap-2.5">
                    <s.icon size={18} strokeWidth={1.5} className="text-[var(--u-ink)]" />
                    <span className="font-serif text-[1.55rem] leading-tight sm:text-[1.9rem]">{s.title}</span>
                  </span>
                  <span className="mt-1 block text-sm text-ink-soft">{s.description}</span>
                </span>
                <span className="hidden text-right text-xs text-ink-mute sm:block">
                  {count === undefined ? 'Vista de resumen' : count === 0 ? 'Sin registros' : `${count} ${count === 1 ? 'registro' : 'registros'}`}
                </span>
                <ArrowUpRight size={20} className="text-ink-mute transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink" />
              </Link>
            </li>
          )
        })}
      </ol>
    </UniverseTheme>
  )
}
