const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isUuid(v: unknown): v is string {
  return typeof v === 'string' && UUID_RE.test(v)
}

/** Hash FNV-1a de 64 bits (con semilla) usando BigInt. */
function fnv64(str: string, seed: bigint): bigint {
  let h = 0xcbf29ce484222325n ^ seed
  const prime = 0x100000001b3n
  for (let i = 0; i < str.length; i++) {
    h ^= BigInt(str.charCodeAt(i))
    h = (h * prime) & 0xffffffffffffffffn
  }
  return h
}

/**
 * UUID determinista a partir de un texto (formato v8). Sirve para:
 * - convertir IDs antiguos que no eran UUID sin romper sus relaciones;
 * - dar el mismo ID en todos los dispositivos a registros derivados
 *   (por ejemplo, «hábito X cumplido el día Y»), evitando duplicados.
 */
export function stableUuid(input: string): string {
  const hex = (fnv64(input, 0n).toString(16).padStart(16, '0') + fnv64(input, 0x9e3779b97f4a7c15n).toString(16).padStart(16, '0')).split('')
  hex[12] = '8' // versión 8
  hex[16] = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16) // variante RFC 4122
  const s = hex.join('')
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20, 32)}`
}

/** Devuelve el mismo valor si ya es UUID; si no, su UUID determinista. */
export function asUuid(v: string): string {
  return isUuid(v) ? v.toLowerCase() : stableUuid(v)
}
