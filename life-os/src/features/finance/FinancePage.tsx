import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Section, Universe } from '@/config/universes'
import { ChartFrame, SERIES, axisProps, tooltipStyle } from '@/components/charts/ChartFrame'
import { SectionLayout } from '@/components/layout/SectionLayout'
import { openEditor } from '@/components/records/editor'
import { CollectionBrowser } from '@/components/records/RecordViews'
import { Button, IconButton } from '@/components/ui/Button'
import { EmptyState, Progress, SectionTitle, Stat } from '@/components/ui/Primitives'
import { financeTrend, monthFinance } from '@/data/selectors'
import { useData } from '@/data/store'
import type { AnyRecord } from '@/data/types'
import { cn } from '@/lib/cn'
import { formatMonthYear, monthKey, todayISO } from '@/lib/dates'
import { formatMoney } from '@/lib/format'

const shortMoney = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)} M` : n >= 1000 ? `${Math.round(n / 1000)} mil` : String(n))
const monthLabel = (key: string) => formatMonthYear(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1)

export function FinancePage({ universe, section }: { universe: Universe; section: Section }) {
  const data = useData()
  const [month, setMonth] = useState(monthKey(todayISO()))
  const f = useMemo(() => monthFinance(data, month), [data, month])
  const trend = useMemo(() => financeTrend(data, 6, `${month}-01`), [data, month])
  const shift = (n: number) => {
    const d = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1 + n, 1)
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }
  const categories = [...f.byCategory.entries()].sort((a, b) => b[1] - a[1])
  const trendRows = trend.map((t) => ({ ...t, label: monthLabel(t.month).slice(0, 3) }))
  const hasTrend = trend.some((t) => t.ingresos || t.gastos)

  return (
    <SectionLayout
      universe={universe}
      section={section}
      actions={
        <>
          <Button variant="secondary" icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'transactions', initial: { kind: 'ingreso', date: todayISO() } })}>Ingreso</Button>
          <Button icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'transactions', initial: { kind: 'gasto', date: todayISO() } })}>Gasto</Button>
        </>
      }
    >
      <div className="mb-6 flex items-center gap-1">
        <IconButton label="Mes anterior" onClick={() => shift(-1)}><ChevronLeft size={18} /></IconButton>
        <h2 className="min-w-48 text-center font-serif text-[1.7rem]">{monthLabel(month)}</h2>
        <IconButton label="Mes siguiente" onClick={() => shift(1)}><ChevronRight size={18} /></IconButton>
      </div>

      <section className="card mb-6 grid grid-cols-2 gap-6 p-6 sm:grid-cols-4">
        <Stat label="Ingresos" value={formatMoney(f.income)} />
        <Stat label="Gastos" value={formatMoney(f.expense)} />
        <Stat label="Balance" value={<span className={cn(f.balance < 0 && 'text-danger')}>{formatMoney(f.balance)}</span>} />
        <Stat
          label="Presupuesto usado"
          value={f.budgetTotal ? `${Math.round((f.budgets.reduce((s, b) => s + b.spent, 0) / f.budgetTotal) * 100)}%` : '—'}
          hint={f.budgetTotal ? `de ${formatMoney(f.budgetTotal)}` : 'Sin presupuesto definido'}
        />
      </section>

      <div className="mb-8 grid gap-5 lg:grid-cols-2">
        {hasTrend ? (
          <ChartFrame
            title="Últimos seis meses"
            legend={[{ label: 'Ingresos', color: SERIES.ingresos }, { label: 'Gastos', color: SERIES.gastos }]}
            table={{ headers: ['Mes', 'Ingresos', 'Gastos'], rows: trend.map((t) => [monthLabel(t.month), formatMoney(t.ingresos), formatMoney(t.gastos)]) }}
          >
            <ResponsiveContainer>
              <BarChart data={trendRows} barGap={2} margin={{ left: -8, right: 4, top: 4 }}>
                <CartesianGrid vertical={false} stroke="#e9e1d6" strokeDasharray="2 4" />
                <XAxis dataKey="label" {...axisProps} />
                <YAxis {...axisProps} tickFormatter={shortMoney} width={56} />
                <Tooltip {...tooltipStyle} formatter={(v) => formatMoney(Number(v))} />
                <Bar dataKey="ingresos" name="Ingresos" fill={SERIES.ingresos} radius={[4, 4, 0, 0]} maxBarSize={18} animationDuration={450} />
                <Bar dataKey="gastos" name="Gastos" fill={SERIES.gastos} radius={[4, 4, 0, 0]} maxBarSize={18} animationDuration={450} />
              </BarChart>
            </ResponsiveContainer>
          </ChartFrame>
        ) : (
          <div className="card"><EmptyState compact title="Sin movimientos aún" text="Cuando registres ingresos y gastos verás aquí su evolución." /></div>
        )}

        <section className="card p-5 sm:p-6">
          <SectionTitle
            title="Presupuesto del mes"
            className="!mb-3"
            action={<Button size="sm" variant="ghost" icon={<Plus size={14} />} onClick={() => openEditor({ collection: 'budgets' })}>Categoría</Button>}
          />
          {f.budgets.length ? (
            <ul className="flex flex-col gap-4">
              {f.budgets.map((b) => (
                <li key={b.id}>
                  <button type="button" className="w-full text-left" onClick={() => openEditor({ collection: 'budgets', id: b.id })}>
                    <span className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
                      <span>{b.category}</span>
                      <span className={cn('text-xs', b.remaining < 0 ? 'text-danger' : 'text-ink-mute')}>
                        {formatMoney(b.spent)} de {formatMoney(Number(b.amount))}
                      </span>
                    </span>
                    <Progress value={b.pct} label={`Presupuesto de ${b.category}`} className={b.pct > 100 ? '[&>div]:!bg-danger' : ''} />
                    {b.remaining < 0 && <span className="mt-1 block text-xs text-danger">Te pasaste por {formatMoney(-b.remaining)}</span>}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState compact title="Sin presupuesto definido" text="Define un tope mensual por categoría; cada gasto lo irá descontando." />
          )}
          {categories.length > 0 && (
            <>
              <div className="rule my-5" />
              <p className="eyebrow mb-2">Gastos por categoría</p>
              <ul className="flex flex-col gap-1.5 text-sm">
                {categories.map(([cat, amount]) => (
                  <li key={cat} className="flex items-center gap-3">
                    <span className="w-28 truncate text-ink-soft">{cat}</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-line">
                      <span className="block h-full rounded-full" style={{ width: `${(amount / categories[0][1]) * 100}%`, background: SERIES.gastos }} />
                    </span>
                    <span className="w-28 text-right text-xs">{formatMoney(amount)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      <SectionTitle eyebrow={monthLabel(month)} title="Movimientos" />
      <CollectionBrowser
        collection="transactions"
        items={f.tx as AnyRecord[]}
        newInitial={{ kind: 'gasto', date: month === monthKey(todayISO()) ? todayISO() : `${month}-01` }}
        renderItem={(r) => (
          <li key={r.id} className="flex items-center gap-3 py-3">
            <button type="button" onClick={() => openEditor({ collection: 'transactions', id: r.id })} className="flex min-w-0 flex-1 items-center gap-3 text-left">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: r.kind === 'ingreso' ? SERIES.ingresos : SERIES.gastos }} />
              <span className="min-w-0 flex-1">
                <span className="block truncate">{String(r.title)}</span>
                <span className="text-xs text-ink-mute">{[r.category, r.method].filter(Boolean).join(' · ')}</span>
              </span>
              <span className={cn('font-serif text-lg', r.kind === 'ingreso' ? 'text-soi-ink' : 'text-ink')}>
                {r.kind === 'ingreso' ? '+' : '−'}{formatMoney(Number(r.amount))}
              </span>
            </button>
          </li>
        )}
      />
    </SectionLayout>
  )
}

export function SavingsPage({ universe, section }: { universe: Universe; section: Section }) {
  const data = useData()
  const total = data.savings.reduce((s, x) => s + Number(x.current || 0), 0)
  const target = data.savings.reduce((s, x) => s + Number(x.target || 0), 0)
  return (
    <SectionLayout universe={universe} section={section}>
      {data.savings.length > 0 && (
        <section className="card mb-6 grid grid-cols-2 gap-6 p-6 sm:grid-cols-3">
          <Stat label="Ahorrado" value={formatMoney(total)} />
          <Stat label="Meta total" value={formatMoney(target)} />
          <Stat label="Avance" value={target ? `${Math.round((total / target) * 100)}%` : '—'} />
        </section>
      )}
      <CollectionBrowser
        collection="savings"
        renderItem={(r) => {
          const pct = Number(r.target) ? (Number(r.current || 0) / Number(r.target)) * 100 : 0
          return (
            <li key={r.id} className="py-4">
              <button type="button" className="w-full text-left" onClick={() => openEditor({ collection: 'savings', id: r.id })}>
                <span className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-serif text-[1.35rem]">{String(r.title)}</span>
                  <span className="text-sm text-ink-soft">{formatMoney(Number(r.current || 0))} de {formatMoney(Number(r.target))}</span>
                </span>
                <Progress value={pct} label={`Avance de ${r.title}`} />
                <span className="mt-1 block text-xs text-ink-mute">
                  {Math.round(pct)}%{Number(r.target) > Number(r.current || 0) ? ` · faltan ${formatMoney(Number(r.target) - Number(r.current || 0))}` : ' · ¡Meta cumplida!'}
                </span>
              </button>
            </li>
          )
        }}
      />
    </SectionLayout>
  )
}
