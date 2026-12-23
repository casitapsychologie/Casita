import { EXPENSE_CATEGORIES } from '@/config/collections'
import { addSavingMove, markHomeDone, registerWishPurchase, undoHomeDone } from '@/data/actions'
import { store } from '@/data/store'
import type { AnyRecord } from '@/data/types'
import { formatShortDate, todayISO } from '@/lib/dates'
import { formatMoney } from '@/lib/format'
import { toast } from '@/lib/toast'
import { openQuickForm } from './QuickForm'

const METHODS = ['Efectivo', 'Débito', 'Crédito', 'Transferencia', 'Nequi / Daviplata']

/** «Lo compré»: pide valor real, fecha y medio, y lo registra como gasto (uno solo por deseo). */
export function openWishPurchase(wish: AnyRecord) {
  const existing = store.getSnapshot().data.transactions.find((t) => t.wishlistId === wish.id)
  const category = EXPENSE_CATEGORIES.includes(String(wish.category)) ? String(wish.category) : 'Otros'
  openQuickForm({
    title: existing ? 'Editar el gasto de la compra' : `Registrar la compra`,
    eyebrow: String(wish.title),
    intro: 'Quedará como gasto en tus finanzas y descontará del presupuesto. Si ya existe, se actualiza: nunca se duplica.',
    submitLabel: 'Guardar compra',
    fields: [
      { key: 'amount', label: 'Valor pagado (COP)', type: 'money', required: true, half: true, min: 0 },
      { key: 'date', label: 'Fecha', type: 'date', required: true, half: true },
      { key: 'category', label: 'Categoría del gasto', type: 'select', options: EXPENSE_CATEGORIES, half: true },
      { key: 'method', label: 'Medio de pago', type: 'select', options: METHODS, half: true },
    ],
    initial: {
      amount: existing?.amount ?? wish.price,
      date: existing?.date ?? (wish.purchasedOn as string | undefined) ?? todayISO(),
      category: existing?.category ?? category,
      method: existing?.method,
    },
    onSubmit: async (v) => {
      await registerWishPurchase(wish.id, { amount: Number(v.amount), date: String(v.date), category: v.category as string | undefined, method: v.method as string | undefined })
      toast(`Compra registrada: ${formatMoney(Number(v.amount))} en tus gastos.`, 'success')
    },
  })
}

/** Aporte o retiro de una meta de ahorro. */
export function openSavingMove(saving: AnyRecord, kind: 'aporte' | 'retiro') {
  openQuickForm({
    title: kind === 'aporte' ? 'Nuevo aporte' : 'Nuevo retiro',
    eyebrow: String(saving.title),
    intro: kind === 'aporte' ? 'Se suma a la meta y queda en tus finanzas como gasto de la categoría «Ahorro».' : 'Se resta de la meta y queda en tus finanzas como ingreso «Retiro de ahorro».',
    submitLabel: kind === 'aporte' ? 'Guardar aporte' : 'Guardar retiro',
    fields: [
      { key: 'amount', label: 'Valor (COP)', type: 'money', required: true, half: true, min: 1 },
      { key: 'date', label: 'Fecha', type: 'date', required: true, half: true },
      { key: 'note', label: 'Nota', type: 'text' },
    ],
    initial: { date: todayISO() },
    onSubmit: async (v) => {
      await addSavingMove(saving.id, { kind, amount: Number(v.amount), date: String(v.date), note: v.note as string | undefined })
      toast(kind === 'aporte' ? 'Aporte guardado.' : 'Retiro guardado.', 'success')
    },
  })
}

/** Marca una tarea del hogar como hecha, con opción de deshacer. */
export async function completeHomeTask(task: AnyRecord) {
  const previousNext = task.next as string | undefined
  await markHomeDone(task.id)
  const updated = store.get('home', task.id)
  toast(updated?.next ? `¡Hecha! Te toca de nuevo el ${formatShortDate(updated.next)}.` : '¡Hecha!', 'success', {
    label: 'Deshacer',
    run: () => void undoHomeDone(task.id, previousNext),
  })
}
