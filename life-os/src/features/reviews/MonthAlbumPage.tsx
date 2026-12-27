import { useMemo, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { MonthGarland } from '@/components/decor/MonthGarland'
import { decorOf } from '@/components/decor/months'
import { PageHeader } from '@/components/layout/PageHeader'
import { UniverseTheme } from '@/components/layout/Theme'
import { openEditor } from '@/components/records/editor'
import { Sticker, stickerLabel } from '@/components/stickers/Sticker'
import { ButtonLink } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/Primitives'
import { monthLabel, PeriodNav } from '@/components/ui/Tabs'
import { usePhotoUrl } from '@/data/photos'
import { useData } from '@/data/store'
import type { AnyRecord, CollectionKey, DataState } from '@/data/types'
import { cn } from '@/lib/cn'
import { formatDayMonth, formatLongDate, monthGrid, monthKey, todayISO } from '@/lib/dates'
import { plural } from '@/lib/format'

/** De dónde salen las fotos del álbum y con qué fecha. Las de salud nunca se muestran aquí. */
const PHOTO_SOURCES: [CollectionKey, string][] = [['memories', 'date'], ['experiences', 'doneOn'], ['familyEvents', 'date'], ['trips', 'start']]

type AlbumPhoto = { id: string; photoId: string; /** Sin colección: es una foto puesta en el Calendario. */ collection?: CollectionKey; title: string; date: string }

function albumOf(data: DataState, month: string) {
  const inMonth = (d: unknown): d is string => typeof d === 'string' && d.startsWith(month)
  const dateOf = (r: object) => String((r as { date?: unknown }).date)
  const byDate = (a: object, b: object) => dateOf(a).localeCompare(dateOf(b))
  const stickers = new Map(data.dailyPages.filter((p) => inMonth(p.date) && p.stickers?.length).map((p) => [p.date, p.stickers!]))
  const favorites = Object.entries([...stickers.values()].flat().reduce<Record<string, number>>((acc, s) => ({ ...acc, [s]: (acc[s] ?? 0) + 1 }), {}))
    .filter(([id]) => stickerLabel(id))
    .sort((a, b) => b[1] - a[1])
  const moods = data.moods.filter((m) => inMonth(m.date))
  const emotions = Object.entries(moods.reduce<Record<string, number>>((acc, m) => ({ ...acc, [m.emotion]: (acc[m.emotion] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1])
  const fromRecords = PHOTO_SOURCES.flatMap(([collection, field]): AlbumPhoto[] =>
    (data[collection] as AnyRecord[])
      .filter((r) => r.photoId && inMonth(r[field]))
      .map((r) => ({ id: r.id, photoId: r.photoId!, collection, title: String(r.title ?? ''), date: String(r[field]) })),
  )
  const fromCalendar = data.dailyPages
    .filter((p) => inMonth(p.date))
    .flatMap((p): AlbumPhoto[] => (p.photos ?? []).map((photoId) => ({ id: photoId, photoId, title: 'Foto del día', date: p.date })))
  const photos = [...fromRecords, ...fromCalendar].sort(byDate)
  return {
    stickers,
    favorites,
    moods,
    emotions,
    photos,
    wins: data.wins.filter((w) => inMonth(w.date)).sort(byDate),
    gratitude: data.gratitude.filter((g) => inMonth(g.date) && g.title).sort(byDate),
  }
}

export function MonthAlbumPage() {
  const data = useData()
  const [params, setParams] = useSearchParams()
  const asked = params.get('mes') ?? ''
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(asked) ? asked : monthKey(todayISO())
  const [year, m] = month.split('-').map(Number)
  const decor = decorOf(m)
  const a = useMemo(() => albumOf(data, month), [data, month])
  const stickerCount = [...a.stickers.values()].reduce((s, l) => s + l.length, 0)
  const empty = !stickerCount && !a.moods.length && !a.wins.length && !a.photos.length && !a.gratitude.length
  const facts = [
    stickerCount && plural(stickerCount, 'sticker', 'stickers'),
    a.wins.length && plural(a.wins.length, 'pequeña victoria', 'pequeñas victorias'),
    a.photos.length && plural(a.photos.length, 'foto', 'fotos'),
    a.gratitude.length && plural(a.gratitude.length, 'gratitud', 'gratitudes'),
  ].filter(Boolean) as string[]

  return (
    <UniverseTheme casita="fray">
      <PageHeader
        crumbs={[{ label: 'Inicio', to: '/' }, { label: 'Mi álbum del mes' }]}
        eyebrow="Revisión"
        title="Mi álbum del mes"
        description="Tus stickers, tu ánimo, tus victorias y tus fotos, en una sola página."
        botanical="bloom"
        actions={<ButtonLink to="/balance-mensual">Mi balance mensual</ButtonLink>}
      />
      <PeriodNav value={month} onChange={(v) => setParams({ mes: v }, { replace: true })} className="mb-5" />

      <section data-album={month} className="mb-6 overflow-hidden rounded-[1.75rem] px-5 pb-8 pt-3 sm:px-10" style={{ background: decor.bg, color: decor.ink }}>
        <MonthGarland month={m} always />
        <p className="mt-4 text-center font-serif text-lg italic">{decor.phrase}</p>
        <h2 className="text-center font-serif text-[2.8rem] leading-none sm:text-[4.2rem]">{monthLabel(month)}</h2>
        {facts.length > 0 && <p className="mt-4 text-center text-sm">{facts.join(' · ')}</p>}
      </section>

      {empty ? (
        <EmptyState
          variant="bloom"
          title="Este mes todavía está en blanco"
          text="Pon stickers en tus días, anota una pequeña victoria o guarda un recuerdo con foto, y aparecerán aquí solos."
          action={<ButtonLink to="/dia-a-dia/mi-dia">Ir a Mi día</ButtonLink>}
        />
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-5">
          {stickerCount > 0 && (
            <Card title="Mis días en stickers" className="lg:col-span-3">
              <div className="grid grid-cols-7 gap-1 text-center text-[0.65rem] uppercase tracking-[0.1em] text-ink-mute" aria-hidden>
                {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => <span key={i}>{d}</span>)}
              </div>
              <ul className="mt-1 grid grid-cols-7 gap-1">
                {monthGrid(year, m - 1).flat().map((d) => {
                  const list = d.startsWith(month) ? (a.stickers.get(d) ?? []) : []
                  return d.startsWith(month) ? (
                    <li key={d} className={cn('relative flex aspect-square items-center justify-center rounded-xl', list.length ? 'bg-cream' : 'border border-line/70')} aria-label={list.length ? `${formatLongDate(d)}: ${list.map(stickerLabel).filter(Boolean).join(', ')}` : undefined}>
                      <span className="absolute left-1.5 top-1 text-[0.62rem] text-ink-mute">{Number(d.slice(8))}</span>
                      {list.slice(0, 3).map((id, i) => (
                        <span key={id} className="absolute flex h-[62%] w-[62%] items-center justify-center" style={{ transform: list.length === 1 ? 'translateY(8%)' : `translate(${[-18, 20, 0][i]}%, ${[2, 14, -12][i]}%) scale(.82) rotate(${[-7, 7, 2][i]}deg)` }}>
                          <Sticker id={id} decorative className="h-full w-full" />
                        </span>
                      ))}
                    </li>
                  ) : (
                    <li key={d} aria-hidden />
                  )
                })}
              </ul>
            </Card>
          )}

          <div className={cn('flex flex-col gap-5', stickerCount > 0 ? 'lg:col-span-2' : 'lg:col-span-5')}>
            {a.favorites.length > 0 && (
              <Card title="Los que más usé">
                <ul className="flex flex-wrap gap-x-5 gap-y-3">
                  {a.favorites.slice(0, 4).map(([id, n]) => (
                    <li key={id} className="flex w-20 flex-col items-center text-center text-xs text-ink-soft">
                      <Sticker id={id} size={64} decorative />
                      <span className="mt-1 leading-tight">{stickerLabel(id)}</span>
                      <span className="text-ink-mute">{plural(n, 'día', 'días')}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
            {a.emotions.length > 0 && (
              <Card title="Cómo me sentí" link={{ to: '/bienestar/emociones', label: 'Mis emociones' }}>
                <ul className="flex flex-col gap-2.5">
                  {a.emotions.slice(0, 6).map(([emotion, n]) => (
                    <li key={emotion} className="grid grid-cols-[6.5rem_1fr_3.5rem] items-center gap-3 text-sm">
                      <span>{emotion}</span>
                      <span className="h-3 overflow-hidden rounded-full bg-ink/[0.05]" aria-hidden>
                        <span className="block h-full rounded-full" style={{ width: `${(n / a.emotions[0][1]) * 100}%`, background: decor.string }} />
                      </span>
                      <span className="text-right text-xs text-ink-mute">{plural(n, 'vez', 'veces')}</span>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </div>

          {a.photos.length > 0 && (
            <Card title="Fotos del mes" className="lg:col-span-5">
              <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {a.photos.map((p, i) => <Polaroid key={(p.collection ?? 'dia') + p.id} photo={p} tilt={[-1.6, 1.2, -0.8, 1.8][i % 4]} />)}
              </ul>
            </Card>
          )}

          {a.wins.length > 0 && (
            <Card title="Mis pequeñas victorias" className={a.gratitude.length ? 'lg:col-span-3' : 'lg:col-span-5'}>
              <DatedList items={a.wins.map((w) => ({ id: w.id, date: w.date, text: w.title }))} />
            </Card>
          )}
          {a.gratitude.length > 0 && (
            <Card title="Lo que agradecí" className={a.wins.length ? 'lg:col-span-2' : 'lg:col-span-5'}>
              <DatedList items={a.gratitude.map((g) => ({ id: g.id, date: String(g.date), text: String(g.title) }))} />
            </Card>
          )}
        </div>
      )}
      <p className="mt-6 text-xs text-ink-mute">Todo sale de lo que ya registraste. Las fotos son las del Calendario y las de tus recuerdos, experiencias, planes familiares y viajes; nada de Mi salud ni de Mi ciclo aparece aquí.</p>
    </UniverseTheme>
  )
}

function Card({ title, link, className, children }: { title: string; link?: { to: string; label: string }; className?: string; children: ReactNode }) {
  return (
    <section className={cn('card p-5 sm:p-6', className)}>
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h3 className="font-serif text-[1.5rem] leading-tight">{title}</h3>
        {link && <Link to={link.to} className="text-xs text-ink-soft hover:text-ink">{link.label}</Link>}
      </div>
      {children}
    </section>
  )
}

function DatedList({ items }: { items: { id: string; date: string; text: string }[] }) {
  return (
    <ul className="flex flex-col">
      {items.map((it) => (
        <li key={it.id} className="flex gap-4 border-b border-line py-2.5 last:border-0">
          <span className="w-14 shrink-0 pt-0.5 text-xs text-ink-mute">{formatDayMonth(it.date)}</span>
          <span className="min-w-0 text-[0.95rem] leading-snug">{it.text}</span>
        </li>
      ))}
    </ul>
  )
}

function Polaroid({ photo, tilt }: { photo: AlbumPhoto; tilt: number }) {
  const { url } = usePhotoUrl(photo.photoId)
  const { collection } = photo
  if (!url) return null
  const frame = 'block w-full rounded-md border border-line bg-white p-2 pb-3 text-left shadow-[var(--shadow-soft)]'
  const body = (
    <>
      <img src={url} alt={photo.title} className="aspect-square w-full rounded-sm object-cover" />
      <span className="mt-2 block truncate font-serif text-base leading-tight">{photo.title}</span>
      <span className="text-xs text-ink-mute">{formatDayMonth(photo.date)}</span>
    </>
  )
  return (
    <li style={{ transform: `rotate(${tilt}deg)` }}>
      {collection ? (
        <button type="button" onClick={() => openEditor({ collection, id: photo.id })} className={cn(frame, 'transition hover:shadow-[var(--shadow-lift)]')}>{body}</button>
      ) : (
        <div className={frame}>{body}</div>
      )}
    </li>
  )
}
