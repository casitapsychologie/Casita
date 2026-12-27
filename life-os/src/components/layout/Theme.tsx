import type { CSSProperties, ReactNode } from 'react'
import { CASITAS, type CasitaKey } from '@/config/universes'

export function themeVars(casita: CasitaKey): CSSProperties {
  const c = CASITAS[casita]
  return { ['--u-bg' as string]: c.color, ['--u-ink' as string]: c.ink }
}

export function UniverseTheme({ casita, children }: { casita: CasitaKey; children: ReactNode }) {
  return <div style={themeVars(casita)}>{children}</div>
}
