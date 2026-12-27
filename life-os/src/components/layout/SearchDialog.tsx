import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Search } from 'lucide-react'
import { COLLECTIONS } from '@/config/collections'
import { CASITAS, TRANSVERSAL, UNIVERSES, sectionPath, universeForCollection } from '@/config/universes'
import { searchAll } from '@/data/selectors'
import { useData } from '@/data/store'
import { matches, excerpt } from '@/lib/text'
import { Dialog } from '../ui/Dialog'
import { openEditor } from '../records/editor'

let isOpen = false
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())
export function openSearch() {
  isOpen = true
  emit()
}
function close() {
  isOpen = false
  emit()
}

const PAGES = [
  ...UNIVERSES.flatMap((u) => [
    { title: u.title, hint: `Universo ${u.number}`, path: `/${u.slug}`, casita: u.casita },
    ...u.sections.map((s) => ({ title: s.title, hint: u.title, path: sectionPath(u, s), casita: u.casita })),
  ]),
  ...TRANSVERSAL.map((t) => ({ title: t.title, hint: 'Revisión', path: t.path, casita: 'nor' as const })),
  { title: 'Favoritos', hint: 'Página', path: '/favoritos', casita: 'nor' as const },
  { title: 'Configuración', hint: 'Página', path: '/ajustes', casita: 'nor' as const },
]

/** Búsqueda global en páginas y en todos los registros. Atajo: Ctrl/⌘ + K. */
export function SearchHost() {
  const open = useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => isOpen,
  )
  const [q, setQ] = useState('')
  const data = useData()
  const navigate = useNavigate()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        openSearch()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!open) setQ('')
  }, [open])

  const pages = useMemo(() => (q.trim() ? PAGES.filter((p) => matches(p.title, q)).slice(0, 6) : []), [q])
  const results = useMemo(() => searchAll(data, q, 40), [data, q])

  const go = (path?: string) => {
    close()
    if (path) navigate(path)
  }

  return (
    <Dialog open={open} onClose={close} title="Buscar" eyebrow="Búsqueda global" size="lg">
      <label className="relative block">
        <span className="sr-only">Buscar en Casita</span>
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-ink-mute" />
        <input
          className="input h-12 rounded-full pl-11 text-base"
          placeholder="Busca pendientes, notas, personas, páginas…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              if (pages[0]) go(pages[0].path)
              else if (results[0]) {
                go(results[0].path)
                if (results[0].collection !== 'reviews') openEditor({ collection: results[0].collection, id: results[0].record.id })
              }
            }
          }}
        />
      </label>

      {q.trim().length < 2 ? (
        <p className="mt-6 text-center text-sm text-ink-mute">Escribe al menos dos letras. No importa si usas tildes o mayúsculas.</p>
      ) : pages.length === 0 && results.length === 0 ? (
        <p className="mt-6 text-center text-sm text-ink-mute">No encontramos nada con «{q}».</p>
      ) : (
        <div className="mt-5 flex flex-col gap-6">
          {pages.length > 0 && (
            <section>
              <p className="eyebrow mb-2">Páginas</p>
              <ul>
                {pages.map((p) => (
                  <li key={p.path}>
                    <button type="button" onClick={() => go(p.path)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-cream">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ background: CASITAS[p.casita].ink }} />
                      <span className="flex-1">{p.title}</span>
                      <span className="text-xs text-ink-mute">{p.hint}</span>
                      <ArrowRight size={14} className="text-ink-mute" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {results.length > 0 && (
            <section>
              <p className="eyebrow mb-2">Registros</p>
              <ul>
                {results.map((r) => {
                  const u = universeForCollection(r.collection)
                  return (
                    <li key={`${r.collection}:${r.record.id}`}>
                      <button
                        type="button"
                        onClick={() => {
                          go(r.path)
                          if (r.collection !== 'reviews') openEditor({ collection: r.collection, id: r.record.id })
                        }}
                        className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-cream"
                      >
                        <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: u ? CASITAS[u.casita].ink : '#8f867d' }} />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate">{r.title}</span>
                          {r.snippet && <span className="block truncate text-xs text-ink-mute">{excerpt(r.snippet, 90)}</span>}
                        </span>
                        <span className="shrink-0 text-xs text-ink-mute">{COLLECTIONS[r.collection].singular}</span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}
        </div>
      )}
    </Dialog>
  )
}
