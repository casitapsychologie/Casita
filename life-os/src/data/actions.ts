import { addDays, formatShortDate, todayISO } from '@/lib/dates'
import { normalize } from '@/lib/text'
import { nextHomeDate } from './selectors'
import { store } from './store'
import type { AnyRecord } from './types'

/**
 * Acciones que conectan módulos. Cada una escribe en un único lugar
 * (la fuente de verdad) y evita duplicados.
 */

/** Ingredientes de las comidas planeadas entre dos fechas (receta + adicionales). */
export function plannedIngredients(from: string, to: string): string[] {
  const data = store.getSnapshot().data
  const out: string[] = []
  for (const m of data.meals as AnyRecord[]) {
    const d = String(m.date ?? '')
    if (d < from || d > to) continue
    const recipe = m.recipeId ? (data.recipes as AnyRecord[]).find((r) => r.id === m.recipeId) : undefined
    for (const line of [...((recipe?.ingredients as string[]) ?? []), ...((m.ingredients as string[]) ?? [])]) {
      const t = String(line).trim()
      if (t) out.push(t)
    }
  }
  return out
}

/**
 * Agrega a la lista de mercado los ingredientes de la semana que aún no están
 * pendientes en ella (sin repetir los que ya están por comprar).
 */
export async function generateShoppingList(weekStart: string): Promise<{ added: number; skipped: number }> {
  const to = addDays(weekStart, 6)
  const pending = new Set((store.getSnapshot().data.shopping as AnyRecord[]).filter((s) => !s.done).map((s) => normalize(s.title)))
  let added = 0
  let skipped = 0
  for (const ing of plannedIngredients(weekStart, to)) {
    const key = normalize(ing)
    if (pending.has(key)) {
      skipped++
      continue
    }
    pending.add(key)
    await store.create('shopping', { title: ing, done: false, store: 'Supermercado', source: `Menú de la semana del ${formatShortDate(weekStart)}` } as never)
    added++
  }
  return { added, skipped }
}

/** Marca una tarea del hogar como hecha: guarda la fecha y calcula la siguiente. */
export async function markHomeDone(id: string, on = todayISO()) {
  const h = store.get('home', id)
  if (!h) return
  const doneDates = Array.from(new Set([...(h.doneDates ?? []), on])).sort()
  await store.update('home', id, { doneDates, next: nextHomeDate(h, on) })
}

/** Deshace la última vez que se marcó como hecha. */
export async function undoHomeDone(id: string, previousNext?: string) {
  const h = store.get('home', id)
  if (!h) return
  await store.update('home', id, { doneDates: (h.doneDates ?? []).slice(0, -1), next: previousNext })
}

/**
 * Registra la compra de un deseo como gasto. Si ya existía un gasto vinculado
 * se actualiza (nunca se crea un segundo).
 */
export async function registerWishPurchase(wishId: string, input: { amount: number; date: string; method?: string; category?: string }) {
  const data = store.getSnapshot().data
  const wish = (data.wishlist as AnyRecord[]).find((w) => w.id === wishId)
  if (!wish) return
  const existing = data.transactions.find((t) => t.wishlistId === wishId)
  const tx = { kind: 'gasto' as const, amount: input.amount, date: input.date, title: String(wish.title), category: input.category || 'Otros', method: input.method, nature: 'Variable', wishlistId: wishId }
  if (existing) await store.update('transactions', existing.id, tx as never)
  else await store.create('transactions', tx as never)
  await store.update('wishlist', wishId, { status: 'comprado', purchasedOn: input.date } as never)
}

/** Aporte o retiro de una meta de ahorro (queda como movimiento en finanzas). */
export async function addSavingMove(savingId: string, input: { kind: 'aporte' | 'retiro'; amount: number; date: string; note?: string }) {
  const s = store.get('savings', savingId)
  if (!s) return
  const isDeposit = input.kind === 'aporte'
  await store.create('transactions', {
    kind: isDeposit ? 'gasto' : 'ingreso',
    amount: input.amount,
    date: input.date,
    title: `${isDeposit ? 'Aporte a' : 'Retiro de'} ${s.title}`,
    category: isDeposit ? 'Ahorro' : 'Retiro de ahorro',
    nature: 'Variable',
    savingId,
    notes: input.note,
  } as never)
}
