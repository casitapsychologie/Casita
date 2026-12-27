/** Normaliza texto para búsquedas sin tildes ni mayúsculas. */
export function normalize(s: unknown): string {
  return String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

export function matches(haystack: unknown, query: string): boolean {
  const q = normalize(query).trim()
  if (!q) return true
  return normalize(haystack).includes(q)
}

export function excerpt(s: unknown, max = 140): string {
  const t = String(s ?? '').replace(/\s+/g, ' ').trim()
  return t.length > max ? t.slice(0, max - 1).trimEnd() + '…' : t
}
