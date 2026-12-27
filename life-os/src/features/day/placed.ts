import type { DailyPage, PlacedSticker } from '@/data/types'
import { newId } from '@/lib/id'
import { toast } from '@/lib/toast'
import { saveDaily } from './daily'

export const MAX_DAY_STICKERS = 20
export const MIN_W = 44
export const MAX_W = 280
export const DEFAULT_W = 104

/**
 * Stickers de un día con su lugar. `stickers` manda sobre qué hay y `placed`
 * dice dónde: así un día guardado antes de poder pegarlos se ve igual que siempre.
 */
export function placedOf(page?: DailyPage): PlacedSticker[] {
  const ids = page?.stickers ?? []
  const placed = (page?.placed ?? []).filter((p) => ids.includes(p.s))
  const missing = ids.filter((s) => !placed.some((p) => p.s === s)).map((s) => ({ k: s, s }))
  return [...placed, ...missing]
}

export function savePlaced(date: string, placed: PlacedSticker[]): Promise<void> {
  return saveDaily(date, { placed, stickers: Array.from(new Set(placed.map((p) => p.s))) }).catch(() => undefined)
}

export function fits(list: PlacedSticker[]): boolean {
  if (list.length < MAX_DAY_STICKERS) return true
  toast(`Caben hasta ${MAX_DAY_STICKERS} stickers por día. Quita uno para poner otro.`, 'error')
  return false
}

/** En el selector: tocar uno que no está lo pone en la bandeja; tocar uno puesto lo quita. */
export function toggleSticker(date: string, list: PlacedSticker[], id: string) {
  if (list.some((p) => p.s === id)) return void savePlaced(date, list.filter((p) => p.s !== id))
  if (fits(list)) void savePlaced(date, [...list, { k: newId(), s: id }])
}
