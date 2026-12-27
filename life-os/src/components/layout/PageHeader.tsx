import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { Botanical } from '../illustrations/Botanical'

type Crumb = { label: string; to?: string }

export function PageHeader({ eyebrow, title, description, crumbs, actions, botanical = 'branch' }: {
  eyebrow?: string
  title: string
  description?: string
  crumbs?: Crumb[]
  actions?: ReactNode
  botanical?: 'branch' | 'sprig' | 'leaf' | 'bloom' | false
}) {
  return (
    <header className="relative mb-8 overflow-hidden rounded-[1.75rem] bg-[var(--u-bg)] px-6 pb-8 pt-6 sm:px-10 sm:pb-10 sm:pt-8">
      {botanical && <Botanical variant={botanical} className="absolute -right-4 -top-2 h-44 w-44 text-[var(--u-ink)] opacity-30 sm:h-56 sm:w-56" />}
      {crumbs && crumbs.length > 0 && (
        <nav aria-label="Ruta" className="relative mb-6 flex flex-wrap items-center gap-1 text-xs text-ink-soft">
          {crumbs.map((c, i) => (
            <span key={c.label} className="inline-flex items-center gap-1">
              {i > 0 && <ChevronRight size={12} className="opacity-50" />}
              {c.to ? <Link to={c.to} className="hover:text-ink hover:underline">{c.label}</Link> : <span aria-current="page">{c.label}</span>}
            </span>
          ))}
        </nav>
      )}
      <div className="relative flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          {eyebrow && <p className="eyebrow mb-3 !text-[var(--u-ink)]">{eyebrow}</p>}
          <h1 className="font-serif text-[2.6rem] font-normal leading-[1.02] sm:text-[3.6rem]">{title}</h1>
          {description && <p className="mt-3 max-w-lg text-[0.95rem] leading-relaxed text-ink-soft">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  )
}
