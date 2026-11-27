// Small shared helpers for reading and validating form input in server actions.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function text(fd: FormData, key: string, max = 4000): string | null {
  const v = String(fd.get(key) ?? '').trim()
  return v ? v.slice(0, max) : null
}

export function date(fd: FormData, key: string): string | null {
  const v = text(fd, key, 10)
  return v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null
}

export function uuid(fd: FormData, key: string): string {
  const v = String(fd.get(key) ?? '')
  if (!UUID.test(v)) throw new Error('Invalid reference.')
  return v
}

export function bool(fd: FormData, key: string): boolean {
  return fd.get(key) === 'on' || fd.get(key) === 'true'
}

export function oneOf<T extends string>(fd: FormData, key: string, allowed: readonly T[], fallback: T): T {
  const v = String(fd.get(key) ?? '') as T
  return allowed.includes(v) ? v : fallback
}

export function int(fd: FormData, key: string): number | null {
  const v = text(fd, key, 12)
  if (v === null) return null
  const n = Number(v)
  return Number.isInteger(n) && n >= 0 ? n : null
}

export type FormState = { error?: string }
