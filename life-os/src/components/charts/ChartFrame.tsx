import type { ReactNode } from 'react'

/** Colores de series validados (contraste y daltonismo) sobre el papel #FFFDF9. */
export const SERIES = { ingresos: '#5A67B5', gastos: '#C87060' }

export const axisProps = {
  tick: { fill: '#8f867d', fontSize: 11 },
  axisLine: false,
  tickLine: false,
} as const

export const tooltipStyle = {
  contentStyle: { borderRadius: 12, border: '1px solid #e9e1d6', background: '#fffdf9', fontSize: 12, boxShadow: '0 8px 24px -12px rgba(46,42,39,.18)' },
  labelStyle: { color: '#2e2a27', fontWeight: 500 },
  cursor: { fill: 'rgba(46,42,39,0.04)' },
}

/** Contenedor de gráfico con alternativa en tabla para accesibilidad. */
export function ChartFrame({ title, children, table, legend }: {
  title: string
  children: ReactNode
  table: { headers: string[]; rows: (string | number)[][] }
  legend?: { label: string; color: string }[]
}) {
  return (
    <figure className="card p-5 sm:p-6">
      <figcaption className="mb-4 flex flex-wrap items-baseline justify-between gap-3">
        <h3 className="font-serif text-[1.35rem]">{title}</h3>
        {legend && (
          <span className="flex gap-4 text-xs text-ink-soft">
            {legend.map((l) => (
              <span key={l.label} className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: l.color }} />
                {l.label}
              </span>
            ))}
          </span>
        )}
      </figcaption>
      <div className="h-56 w-full">{children}</div>
      <details className="mt-3 text-xs text-ink-mute">
        <summary className="cursor-pointer select-none hover:text-ink-soft">Ver como tabla</summary>
        <table className="mt-2 w-full text-left">
          <thead>
            <tr>{table.headers.map((h) => <th key={h} className="border-b border-line py-1 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {table.rows.map((r, i) => (
              <tr key={i}>{r.map((c, j) => <td key={j} className="border-b border-line/60 py-1">{c}</td>)}</tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  )
}
