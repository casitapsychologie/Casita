import { Star } from 'lucide-react'
import { COLLECTIONS } from '@/config/collections'
import { CASITAS, universeForCollection } from '@/config/universes'
import { PageHeader } from '@/components/layout/PageHeader'
import { UniverseTheme } from '@/components/layout/Theme'
import { openEditor } from '@/components/records/editor'
import { EmptyState } from '@/components/ui/Primitives'
import { favorites } from '@/data/selectors'
import { store, useData } from '@/data/store'

export function FavoritesPage() {
  const data = useData()
  const items = favorites(data)
  return (
    <UniverseTheme casita="nor">
      <PageHeader crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Favoritos' }]} eyebrow="Colección personal" title="Favoritos" description="Todo lo que marcaste con una estrella, de todos tus universos." botanical="bloom" />
      {items.length === 0 ? (
        <EmptyState variant="bloom" title="Aún no tienes favoritos" text="Toca la estrella de cualquier registro (una nota, un libro, un recuerdo) para guardarlo aquí." />
      ) : (
        <ul className="divide-y divide-line border-y border-line">
          {items.map((it) => {
            const u = universeForCollection(it.collection)
            return (
              <li key={`${it.collection}:${it.record.id}`} className="flex items-center gap-3 py-3.5">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: u ? CASITAS[u.casita].ink : '#8f867d' }} />
                <button type="button" className="min-w-0 flex-1 text-left" onClick={() => openEditor({ collection: it.collection, id: it.record.id })}>
                  <span className="block truncate">{it.title}</span>
                  <span className="text-xs text-ink-mute">{COLLECTIONS[it.collection].singular}{u ? ` · ${u.title}` : ''}</span>
                </button>
                <button type="button" aria-label="Quitar de favoritos" onClick={() => void store.toggleFavorite(it.collection, it.record.id)} className="rounded-full p-2 text-[var(--u-ink)] hover:bg-ink/5">
                  <Star size={16} fill="currentColor" />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </UniverseTheme>
  )
}
