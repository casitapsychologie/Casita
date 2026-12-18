import { useSearchParams } from 'react-router-dom'
import { ArrowLeft, Pencil, Plus } from 'lucide-react'
import type { Section, Universe } from '@/config/universes'
import { SectionLayout } from '@/components/layout/SectionLayout'
import { openEditor } from '@/components/records/editor'
import { CollectionBrowser } from '@/components/records/RecordViews'
import { Button } from '@/components/ui/Button'
import { Tag } from '@/components/ui/Primitives'
import { usePhotoUrl } from '@/data/photos'
import { useData } from '@/data/store'
import type { AnyRecord } from '@/data/types'
import { plural } from '@/lib/format'

type PageProps = { universe: Universe; section: Section }

function CollectionRow({ c, count, onOpen }: { c: AnyRecord; count: number; onOpen: () => void }) {
  const { url } = usePhotoUrl(c.photoId as string | undefined)
  return (
    <li className="py-3">
      <button type="button" className="flex w-full items-center gap-4 text-left" onClick={onOpen} aria-label={`Abrir la colección ${c.title}`}>
        {url ? (
          <img src={url} alt="" className="h-16 w-16 shrink-0 rounded-xl object-cover" loading="lazy" />
        ) : (
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[var(--u-bg)] font-serif text-2xl italic text-[var(--u-ink)]">{String(c.title).slice(0, 1)}</span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-serif text-xl">{String(c.title)}</span>
          <span className="text-xs text-ink-mute">{[c.kind, plural(count, 'elemento', 'elementos')].filter(Boolean).join(' · ')}</span>
        </span>
        {c.status === 'archivada' && <Tag>Archivada</Tag>}
      </button>
    </li>
  )
}

export function CollectionsPage({ universe, section }: PageProps) {
  const data = useData()
  const [params, setParams] = useSearchParams()
  const items = data.collectionItems as AnyRecord[]
  const current = (data.collections as AnyRecord[]).find((c) => c.id === params.get('coleccion'))
  const countFor = (id: string) => items.filter((i) => i.collectionId === id).length
  const show = (id?: string) => {
    setParams(id ? { coleccion: id } : {})
    window.scrollTo({ top: 0 })
  }

  if (current) {
    const own = items.filter((i) => i.collectionId === current.id)
    const done = own.filter((i) => i.done).length
    return (
      <SectionLayout
        universe={universe}
        section={{ ...section, title: String(current.title), description: String(current.notes || `${current.kind ?? 'Colección'} · ${plural(own.length, 'elemento', 'elementos')}${own.length ? ` · ${done} vistos, probados o visitados` : ''}`) }}
        actions={
          <>
            <Button variant="ghost" icon={<ArrowLeft size={16} />} onClick={() => show()}>Todas las colecciones</Button>
            <Button variant="secondary" icon={<Pencil size={16} />} onClick={() => openEditor({ collection: 'collections', id: current.id })}>Editar colección</Button>
          </>
        }
      >
        {Array.isArray(current.items) && current.items.length > 0 && (
          <section className="card mb-6 p-5">
            <p className="eyebrow mb-2">Notas rápidas</p>
            <ul className="list-inside list-disc text-sm text-ink-soft">{(current.items as string[]).map((t, i) => <li key={i}>{t}</li>)}</ul>
          </section>
        )}
        <CollectionBrowser key={current.id} collection="collectionItems" items={own} newInitial={{ collectionId: current.id }} />
      </SectionLayout>
    )
  }

  return (
    <SectionLayout universe={universe} section={section} actions={<Button icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'collections' })}>Colección</Button>}>
      <CollectionBrowser collection="collections" renderItem={(c) => <CollectionRow key={c.id} c={c} count={countFor(c.id)} onOpen={() => show(c.id)} />} />
    </SectionLayout>
  )
}
