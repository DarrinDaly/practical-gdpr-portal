// Shared labels and helpers for the ROPA, risks and actions.

export const LIKELIHOOD = ['Rare', 'Unlikely', 'Possible', 'Likely', 'Almost certain'] as const
export const IMPACT = ['Negligible', 'Minor', 'Moderate', 'Major', 'Severe'] as const

export type Rating = 'High' | 'Medium' | 'Low'

/** score = likelihood × impact (1–25) */
export function ratingFor(score: number): Rating {
  if (score >= 15) return 'High'
  if (score >= 8) return 'Medium'
  return 'Low'
}

export const RATING_ORDER: Record<Rating, number> = { High: 3, Medium: 2, Low: 1 }

export type ActionStatus = 'not_started' | 'in_progress' | 'done'

export const STATUS_LABEL: Record<ActionStatus, string> = {
  not_started: 'Not started',
  in_progress: 'In progress',
  done: 'Done',
}

export function isOverdue(due: string | null, status: ActionStatus): boolean {
  if (!due || status === 'done') return false
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Dublin' }).format(new Date())
  return due < today
}

export function formatDate(d: string | null): string {
  if (!d) return '—'
  return new Date(d.length === 10 ? d + 'T12:00:00Z' : d).toLocaleDateString('en-IE', {
    timeZone: 'Europe/Dublin',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

/** The Article 30 fields shown on each activity, in display order. */
export const ROPA_FIELDS = [
  { key: 'purpose', label: 'Purpose' },
  { key: 'lawful_basis', label: 'Lawful basis (Art. 6)' },
  { key: 'special_category_basis', label: 'Special category / criminal data basis' },
  { key: 'data_subjects', label: 'Data subjects' },
  { key: 'data_categories', label: 'Data categories' },
  { key: 'recipients', label: 'Recipients' },
  { key: 'processors', label: 'Processors' },
  { key: 'international_transfers', label: 'International transfers' },
  { key: 'retention', label: 'Retention' },
  { key: 'security_measures', label: 'Security measures' },
] as const

export type RopaFieldKey = (typeof ROPA_FIELDS)[number]['key']
