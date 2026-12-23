import { store, useCollection } from '@/data/store'
import type { CustomSticker, DailyPage } from '@/data/types'

/** Los stickers propios se guardan como `mio:<id del registro>`. */
const PREFIX = 'mio:'
export const isCustom = (id: string) => id.startsWith(PREFIX)
export const customRef = (recordId: string) => PREFIX + recordId

export function useCustomSticker(id: string): CustomSticker | undefined {
  return useCollection('customStickers').find((c) => customRef(c.id) === id)
}

export function customTitle(id: string): string | undefined {
  return store.get('customStickers', id.slice(PREFIX.length))?.title
}

/** Días y eventos donde está puesto un sticker. */
function usesOf(ref: string) {
  const { dailyPages, events } = store.getSnapshot().data
  return { pages: dailyPages.filter((p) => p.stickers?.includes(ref)), events: events.filter((e) => e.sticker === ref) }
}

export function countUses(ref: string): number {
  const u = usesOf(ref)
  return u.pages.length + u.events.length
}

/** Borra un sticker propio y lo despega de los días y eventos donde estaba. */
export async function removeCustomSticker(recordId: string): Promise<void> {
  const ref = customRef(recordId)
  const uses = usesOf(ref)
  for (const p of uses.pages) {
    const patch: Partial<DailyPage> = { stickers: p.stickers?.filter((s) => s !== ref), placed: p.placed?.filter((x) => x.s !== ref) }
    await store.update('dailyPages', p.id, patch)
  }
  for (const e of uses.events) await store.update('events', e.id, { sticker: undefined })
  await store.remove('customStickers', recordId)
}
