import { useMemo, useState } from 'react'
import { AlertTriangle, ExternalLink, Minus, Plus, ShoppingBag, Undo2 } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { Section, Universe } from '@/config/universes'
import { TOTAL_BUDGET } from '@/config/collections'
import { ChartFrame, SERIES, axisProps, tooltipStyle } from '@/components/charts/ChartFrame'
import { SectionLayout } from '@/components/layout/SectionLayout'
import { openEditor } from '@/components/records/editor'
import { openSavingMove, openWishPurchase } from '@/components/records/flows'
import { CollectionBrowser } from '@/components/records/RecordViews'
import { Button } from '@/components/ui/Button'
import { confirmAction } from '@/components/ui/Confirm'
import { EmptyState, Progress, SectionTitle, Stat } from '@/components/ui/Primitives'
import { PeriodNav, Tabs, monthLabel, shiftMonth } from '@/components/ui/Tabs'
import { monthFinance, savingProgress } from '@/data/selectors'
import { store, useData } from '@/data/store'
import type { AnyRecord, DataState, Saving } from '@/data/types'
import { cn } from '@/lib/cn'
import { formatShortDate, monthKey, todayISO } from '@/lib/dates'
import { formatMoney, plural } from '@/lib/format'
import { toast } from '@/lib/toast'

type PageProps = { universe: Universe; section: Section }
const shortMoney = (n: number) => (Math.abs(n) >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)} M` : Math.abs(n) >= 1000 ? `${Math.round(n / 1000)} mil` : String(n))
const LEVEL_TEXT = { ok: 'text-ink-mute', near: 'text-nor-ink', over: 'text-danger' } as const
const LEVEL_BAR = { ok: '', near: '[&>div]:!bg-nor-ink', over: '[&>div]:!bg-danger' } as const

/** Vínculos de un movimiento con otros módulos (es el mismo registro, no una copia). */
function txLinks(t: AnyRecord, data: DataState): string[] {
  const out: string[] = []
  if (t.tripId) out.push(`Viaje: ${data.trips.find((x) => x.id === t.tripId)?.title ?? '—'}`)
  if (t.savingId) out.push(`Ahorro: ${data.savings.find((x) => x.id === t.savingId)?.title ?? '—'}`)
  if (t.wishlistId) out.push('Compra de la lista de deseos')
  return out
}

export function TransactionRow({ r, data }: { r: AnyRecord; data: DataState }) {
  const links = txLinks(r, data)
  return (
    <li className="flex items-center gap-3 py-3">
      <button type="button" onClick={() => openEditor({ collection: 'transactions', id: r.id })} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: r.kind === 'ingreso' ? SERIES.ingresos : SERIES.gastos }} />
        <span className="min-w-0 flex-1">
          <span className="block truncate">{String(r.title)}</span>
          <span className="text-xs text-ink-mute">
            {[formatShortDate(String(r.date)), r.category, r.kind === 'gasto' ? r.nature : undefined, r.method].filter(Boolean).join(' · ')}
          </span>
          {links.length > 0 && <span className="block text-xs text-fray-ink">{links.join(' · ')}</span>}
        </span>
        <span className={cn('font-serif text-lg', r.kind === 'ingreso' ? 'text-soi-ink' : 'text-ink')}>
          {r.kind === 'ingreso' ? '+' : '−'}{formatMoney(Number(r.amount))}
        </span>
      </button>
    </li>
  )
}

export function FinancePage({ universe, section }: PageProps) {
  const data = useData()
  const today = todayISO()
  const [mode, setMode] = useState<'mes' | 'año'>('mes')
  const [period, setPeriod] = useState(monthKey(today))
  const f = useMemo(() => monthFinance(data, period), [data, period])
  const changeMode = (m: 'mes' | 'año') => {
    setMode(m)
    setPeriod(m === 'año' ? period.slice(0, 4) : period.slice(0, 4) === today.slice(0, 4) ? monthKey(today) : `${period.slice(0, 4)}-12`)
  }
  const trend = useMemo(() => {
    const months = mode === 'año' ? Array.from({ length: 12 }, (_, i) => `${period}-${String(i + 1).padStart(2, '0')}`) : Array.from({ length: 6 }, (_, i) => shiftMonth(period, i - 5))
    return months.map((m) => {
      const x = monthFinance(data, m)
      return { month: m, label: monthLabel(m).slice(0, 3), ingresos: x.income, gastos: x.expense }
    })
  }, [data, period, mode])
  const categories = [...f.byCategory.entries()].sort((a, b) => b[1] - a[1])
  const hasTrend = trend.some((t) => t.ingresos || t.gastos)
  const alerts = [...(f.global && f.global.level !== 'ok' ? [{ name: 'tu presupuesto global', ...f.global }] : []), ...f.budgets.filter((b) => b.level !== 'ok').map((b) => ({ name: b.category, ...b }))]
  const periodName = mode === 'año' ? `el año ${period}` : monthLabel(period)
  const newDate = period === monthKey(today) || period === today.slice(0, 4) ? today : mode === 'año' ? `${period}-01-01` : `${period}-01`

  return (
    <SectionLayout
      universe={universe}
      section={section}
      actions={
        <>
          <Button variant="secondary" icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'transactions', initial: { kind: 'ingreso', date: newDate } })}>Ingreso</Button>
          <Button icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'transactions', initial: { kind: 'gasto', date: newDate } })}>Gasto</Button>
        </>
      }
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <PeriodNav value={period} onChange={setPeriod} />
        <Tabs label="Periodo" value={mode} onChange={changeMode} options={[['mes', 'Mes'], ['año', 'Año']] as const} />
      </div>

      {alerts.length > 0 && (
        <div role="status" className="mb-6 flex flex-col gap-1 rounded-2xl border border-danger/30 bg-danger/5 px-4 py-3 text-sm">
          {alerts.map((a) => (
            <p key={a.name} className={cn('flex items-start gap-2', a.level === 'over' ? 'text-danger' : 'text-nor-ink')}>
              <AlertTriangle size={16} className="mt-0.5 shrink-0" />
              {a.level === 'over' ? `Superaste ${a.name} por ${formatMoney(-a.remaining)} (${a.pct}%).` : `Vas en el ${a.pct}% de ${a.name}: te quedan ${formatMoney(a.remaining)}.`}
            </p>
          ))}
        </div>
      )}

      <section className="card mb-6 grid grid-cols-2 gap-6 p-6 lg:grid-cols-4">
        <Stat label="Ingresos" value={formatMoney(f.income)} />
        <Stat label="Gastos" value={formatMoney(f.expense)} hint={f.expense ? `Fijos ${formatMoney(f.fixed)} · variables ${formatMoney(f.variable)}` : undefined} />
        <Stat label="Balance" value={<span className={cn(f.balance < 0 && 'text-danger')}>{formatMoney(f.balance)}</span>} />
        <Stat
          label="Presupuesto usado"
          value={f.budgetTotal ? `${Math.round((f.budgetSpent / f.budgetTotal) * 100)}%` : '—'}
          hint={f.budgetTotal ? `${formatMoney(f.budgetSpent)} de ${formatMoney(f.budgetTotal)}${f.budgetTotal - f.budgetSpent >= 0 ? ` · quedan ${formatMoney(f.budgetTotal - f.budgetSpent)}` : ''}` : 'Sin presupuesto definido'}
        />
      </section>

      <div className="mb-8 grid gap-5 lg:grid-cols-2">
        {hasTrend ? (
          <ChartFrame
            title={mode === 'año' ? `Mes a mes en ${period}` : 'Últimos seis meses'}
            legend={[{ label: 'Ingresos', color: SERIES.ingresos }, { label: 'Gastos', color: SERIES.gastos }]}
            table={{ headers: ['Mes', 'Ingresos', 'Gastos'], rows: trend.map((t) => [monthLabel(t.month), formatMoney(t.ingresos), formatMoney(t.gastos)]) }}
          >
            <ResponsiveContainer>
              <BarChart data={trend} barGap={2} margin={{ left: -8, right: 4, top: 4 }}>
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
            title={mode === 'año' ? 'Presupuesto del año' : 'Presupuesto del mes'}
            className="!mb-3"
            action={
              <span className="flex gap-1">
                {!f.global && <Button size="sm" variant="ghost" icon={<Plus size={14} />} onClick={() => openEditor({ collection: 'budgets', initial: { category: TOTAL_BUDGET } })}>Global</Button>}
                <Button size="sm" variant="ghost" icon={<Plus size={14} />} onClick={() => openEditor({ collection: 'budgets' })}>Categoría</Button>
              </span>
            }
          />
          {mode === 'año' && (f.global || f.budgets.length > 0) && <p className="mb-3 text-xs text-ink-mute">Los topes son mensuales; para el año se multiplican por 12.</p>}
          {f.global && (
            <button type="button" className="mb-5 w-full rounded-2xl bg-[var(--u-bg)] p-4 text-left" onClick={() => openEditor({ collection: 'budgets', id: f.global!.id })}>
              <span className="mb-1.5 flex items-baseline justify-between gap-2">
                <span className="font-serif text-lg">Presupuesto global</span>
                <span className={cn('text-xs', LEVEL_TEXT[f.global.level])}>{formatMoney(f.global.spent)} de {formatMoney(f.global.amount)}</span>
              </span>
              <Progress value={f.global.pct} label="Presupuesto global" className={LEVEL_BAR[f.global.level]} />
              <span className={cn('mt-1 block text-xs', LEVEL_TEXT[f.global.level])}>
                {f.global.remaining >= 0 ? `Te quedan ${formatMoney(f.global.remaining)}` : `Te pasaste por ${formatMoney(-f.global.remaining)}`}
              </span>
            </button>
          )}
          {f.budgets.length ? (
            <ul className="flex flex-col gap-4">
              {f.budgets.map((b) => (
                <li key={b.id}>
                  <button type="button" className="w-full text-left" onClick={() => openEditor({ collection: 'budgets', id: b.id })}>
                    <span className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
                      <span>{b.title || b.category}</span>
                      <span className={cn('text-xs', LEVEL_TEXT[b.level])}>{formatMoney(b.spent)} de {formatMoney(b.amount)}</span>
                    </span>
                    <Progress value={b.pct} label={`Presupuesto de ${b.category}`} className={LEVEL_BAR[b.level]} />
                    <span className={cn('mt-1 block text-xs', LEVEL_TEXT[b.level])}>
                      {b.remaining >= 0 ? `Quedan ${formatMoney(b.remaining)}` : `Te pasaste por ${formatMoney(-b.remaining)}`}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            !f.global && <EmptyState compact title="Sin presupuesto definido" text="Define un tope global o por categoría; cada gasto lo irá descontando solo." />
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

      <SectionTitle eyebrow={periodName} title="Movimientos" />
      <CollectionBrowser
        key={period}
        collection="transactions"
        items={f.tx as AnyRecord[]}
        newInitial={{ kind: 'gasto', date: newDate }}
        renderItem={(r) => <TransactionRow key={r.id} r={r} data={data} />}
      />
    </SectionLayout>
  )
}

/* ───────── Ahorros ───────── */

export function SavingsPage({ universe, section }: PageProps) {
  const data = useData()
  const goals = useMemo(() => data.savings.map((s) => ({ s, p: savingProgress(data, s) })), [data])
  const total = goals.reduce((x, g) => x + g.p.saved, 0)
  const target = goals.reduce((x, g) => x + g.p.target, 0)
  const [openId, setOpenId] = useState<string>()

  return (
    <SectionLayout
      universe={universe}
      section={section}
      actions={<Button icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'savings' })}>Meta de ahorro</Button>}
    >
      {goals.length > 0 && (
        <section className="card mb-6 grid grid-cols-2 gap-6 p-6 sm:grid-cols-3">
          <Stat label="Ahorrado" value={formatMoney(total)} />
          <Stat label="Meta total" value={formatMoney(target)} />
          <Stat label="Avance" value={target ? `${Math.round((total / target) * 100)}%` : '—'} />
        </section>
      )}
      <CollectionBrowser
        collection="savings"
        renderItem={(r) => {
          const g = goals.find((x) => x.s.id === r.id)
          if (!g) return null
          const open = openId === r.id
          return (
            <li key={r.id} className="py-4">
              <button type="button" className="w-full text-left" onClick={() => openEditor({ collection: 'savings', id: r.id })}>
                <span className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-serif text-[1.35rem]">{String(r.title)}</span>
                  <span className="text-sm text-ink-soft">{formatMoney(g.p.saved)} de {formatMoney(g.p.target)}</span>
                </span>
                <Progress value={g.p.pct} label={`Avance de ${r.title}`} />
                <span className="mt-1 block text-xs text-ink-mute">
                  {Math.round(g.p.pct)}%{g.p.missing > 0 ? ` · faltan ${formatMoney(g.p.missing)}` : ' · ¡Meta cumplida!'}
                  {r.deadline ? ` · para el ${formatShortDate(String(r.deadline))}` : ''}
                </span>
              </button>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button size="sm" variant="soft" icon={<Plus size={14} />} onClick={() => openSavingMove(r, 'aporte')}>Aporte</Button>
                <Button size="sm" variant="ghost" icon={<Minus size={14} />} onClick={() => openSavingMove(r, 'retiro')} disabled={g.p.saved <= 0}>Retiro</Button>
                {g.p.moves.length > 0 && (
                  <Button size="sm" variant="ghost" aria-expanded={open} onClick={() => setOpenId(open ? undefined : r.id)}>
                    {open ? 'Ocultar historial' : `Ver historial (${g.p.moves.length})`}
                  </Button>
                )}
              </div>
              {open && <SavingDetail saving={g.s} data={data} />}
            </li>
          )
        }}
      />
    </SectionLayout>
  )
}

function SavingDetail({ saving, data }: { saving: Saving; data: DataState }) {
  const p = savingProgress(data, saving)
  const chronological = [...p.moves].sort((a, b) => a.date.localeCompare(b.date))
  let acc = Number(saving.current || 0)
  const series = [{ label: 'Inicio', ahorrado: acc }, ...chronological.map((t) => ({ label: formatShortDate(t.date), ahorrado: (acc += t.kind === 'gasto' ? Number(t.amount) : -Number(t.amount)) }))]
  return (
    <div className="mt-4 grid gap-4 lg:grid-cols-2">
      <ChartFrame title="Evolución del ahorro" table={{ headers: ['Fecha', 'Ahorrado'], rows: series.map((s) => [s.label, formatMoney(s.ahorrado)]) }}>
        <ResponsiveContainer>
          <LineChart data={series} margin={{ left: -8, right: 8, top: 8 }}>
            <CartesianGrid vertical={false} stroke="#e9e1d6" strokeDasharray="2 4" />
            <XAxis dataKey="label" {...axisProps} />
            <YAxis {...axisProps} tickFormatter={shortMoney} width={56} />
            <Tooltip {...tooltipStyle} formatter={(v) => formatMoney(Number(v))} />
            <Line type="stepAfter" dataKey="ahorrado" name="Ahorrado" stroke={SERIES.ingresos} strokeWidth={2} dot={{ r: 3 }} animationDuration={450} />
          </LineChart>
        </ResponsiveContainer>
      </ChartFrame>
      <ul className="divide-y divide-line self-start border-y border-line">
        {p.moves.map((t) => (
          <li key={t.id} className="flex items-center gap-3 py-2.5 text-sm">
            <button type="button" className="flex-1 text-left" onClick={() => openEditor({ collection: 'transactions', id: t.id })}>
              <span className="block">{t.kind === 'gasto' ? 'Aporte' : 'Retiro'}{t.notes ? ` · ${t.notes}` : ''}</span>
              <span className="text-xs text-ink-mute">{formatShortDate(t.date)}</span>
            </button>
            <span className={cn('font-serif', t.kind === 'gasto' ? 'text-soi-ink' : 'text-danger')}>{t.kind === 'gasto' ? '+' : '−'}{formatMoney(Number(t.amount))}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ───────── Deseos y compras ───────── */

export function WishlistPage({ universe, section }: PageProps) {
  const data = useData()
  const [tab, setTab] = useState<'pendiente' | 'comprado' | 'descartado'>('pendiente')
  const wishes = data.wishlist as AnyRecord[]
  const items = wishes.filter((w) => (w.status ?? 'pendiente') === tab)
  const txFor = (id: string) => data.transactions.find((t) => t.wishlistId === id)
  const pending = wishes.filter((w) => (w.status ?? 'pendiente') === 'pendiente')
  const year = todayISO().slice(0, 4)
  const boughtThisYear = data.transactions.filter((t) => t.wishlistId && t.date.startsWith(year))
  const count = (s: string) => wishes.filter((w) => (w.status ?? 'pendiente') === s).length

  const setStatus = async (w: AnyRecord, status: string) => {
    if (status === 'descartado' && !(await confirmAction({ title: '¿Descartar este deseo?', message: `«${w.title}» pasará a descartados. Puedes recuperarlo cuando quieras.`, confirmLabel: 'Descartar' }))) return
    if (status === 'pendiente' && txFor(w.id)) {
      const ok = await confirmAction({ title: '¿Volver a pendiente?', message: 'El gasto que registraste de esta compra se eliminará de tus finanzas.', confirmLabel: 'Sí, volver a pendiente', danger: true })
      if (!ok) return
      await store.remove('transactions', txFor(w.id)!.id)
    }
    await store.update('wishlist', w.id, { status } as never)
    toast(status === 'descartado' ? 'Deseo descartado.' : 'De nuevo en pendientes.', 'success')
  }

  return (
    <SectionLayout universe={universe} section={section} actions={<Button icon={<Plus size={16} />} onClick={() => openEditor({ collection: 'wishlist' })}>Deseo</Button>}>
      {wishes.length > 0 && (
        <section className="card mb-6 grid grid-cols-2 gap-6 p-6 sm:grid-cols-3">
          <Stat label="Pendientes" value={pending.length} hint={pending.length ? `Valor estimado ${formatMoney(pending.reduce((s, w) => s + Number(w.price || 0), 0))}` : undefined} />
          <Stat label={`Comprado en ${year}`} value={formatMoney(boughtThisYear.reduce((s, t) => s + Number(t.amount || 0), 0))} hint={plural(boughtThisYear.length, 'compra registrada', 'compras registradas')} />
          <Stat label="Descartados" value={count('descartado')} />
        </section>
      )}
      <Tabs
        className="mb-5"
        label="Estado"
        value={tab}
        onChange={setTab}
        options={[['pendiente', `Pendientes (${count('pendiente')})`], ['comprado', `Historial de compras (${count('comprado')})`], ['descartado', `Descartados (${count('descartado')})`]] as const}
      />
      <CollectionBrowser
        key={tab}
        collection="wishlist"
        items={items}
        newInitial={{ status: 'pendiente' }}
        renderItem={(w) => {
          const tx = txFor(w.id)
          return (
            <li key={w.id} className="flex flex-wrap items-center gap-3 py-3.5">
              <button type="button" className="min-w-0 flex-1 text-left" onClick={() => openEditor({ collection: 'wishlist', id: w.id })}>
                <span className="block truncate font-serif text-lg">{String(w.title)}</span>
                <span className="text-xs text-ink-mute">
                  {[w.price ? `Estimado ${formatMoney(Number(w.price))}` : undefined, w.priority, w.category].filter(Boolean).join(' · ')}
                  {tab === 'comprado' && (tx ? ` · Pagado ${formatMoney(Number(tx.amount))} el ${formatShortDate(tx.date)}` : w.purchasedOn ? ` · Comprado el ${formatShortDate(String(w.purchasedOn))}` : '')}
                </span>
              </button>
              {typeof w.url === 'string' && w.url && (
                <a href={w.url} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-ink-soft hover:bg-ink/5" aria-label={`Abrir enlace de ${w.title}`}>
                  <ExternalLink size={13} /> Enlace
                </a>
              )}
              {tab === 'pendiente' && (
                <>
                  <Button size="sm" variant="soft" icon={<ShoppingBag size={14} />} onClick={() => openWishPurchase(w)}>Lo compré</Button>
                  <Button size="sm" variant="ghost" onClick={() => void setStatus(w, 'descartado')}>Descartar</Button>
                </>
              )}
              {tab === 'comprado' && (
                <>
                  {tx ? (
                    <Button size="sm" variant="ghost" onClick={() => openEditor({ collection: 'transactions', id: tx.id })}>Ver gasto</Button>
                  ) : (
                    <Button size="sm" variant="soft" onClick={() => openWishPurchase(w)}>Registrar gasto</Button>
                  )}
                  <Button size="sm" variant="ghost" icon={<Undo2 size={14} />} onClick={() => void setStatus(w, 'pendiente')}>Pendiente</Button>
                </>
              )}
              {tab === 'descartado' && <Button size="sm" variant="ghost" icon={<Undo2 size={14} />} onClick={() => void setStatus(w, 'pendiente')}>Recuperar</Button>}
            </li>
          )
        }}
      />
    </SectionLayout>
  )
}
