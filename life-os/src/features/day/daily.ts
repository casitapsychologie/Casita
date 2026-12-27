import { store, useCollection } from '@/data/store'
import type { DailyPage, DailyPriority } from '@/data/types'

const EMPTY_PRIORITIES: DailyPriority[] = [
  { text: '', done: false },
  { text: '', done: false },
  { text: '', done: false },
]

export function useDailyPage(date: string): DailyPage | undefined {
  return useCollection('dailyPages').find((p) => p.date === date)
}

export function prioritiesOf(page?: DailyPage): DailyPriority[] {
  const p = page?.priorities ?? []
  return [0, 1, 2].map((i) => p[i] ?? EMPTY_PRIORITIES[i])
}

/** Guarda en la página del día; la crea si todavía no existe. */
export async function saveDaily(date: string, patch: Partial<Pick<DailyPage, 'priorities' | 'intention' | 'notes' | 'stickers' | 'placed' | 'photos'>>) {
  const existing = store.getSnapshot().data.dailyPages.find((p) => p.date === date)
  if (existing) await store.update('dailyPages', existing.id, patch)
  else await store.create('dailyPages', { date, priorities: EMPTY_PRIORITIES, ...patch })
}
