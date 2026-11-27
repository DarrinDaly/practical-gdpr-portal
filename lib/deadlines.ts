// Dates, deadlines and labels for requests and incidents. All "today" logic
// uses Irish time so deadlines don't flip at midnight UTC.
import type { Database } from '@/lib/database.types'

type Enums = Database['public']['Enums']
export type RequestType = Enums['request_type']
export type RequestStatus = Enums['request_status']
export type IncidentRisk = Enums['incident_risk']

const TZ = 'Europe/Dublin'

/** Today's date in Ireland as YYYY-MM-DD. */
export function todayIE(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date())
}

/** Whole days from today (Ireland) until a YYYY-MM-DD date; negative if past. */
export function daysUntil(date: string): number {
  const toUtc = (s: string) => {
    const [y, m, d] = s.slice(0, 10).split('-').map(Number)
    return Date.UTC(y, m - 1, d)
  }
  return Math.round((toUtc(date) - toUtc(todayIE())) / 86_400_000)
}

export function formatDateTimeIE(iso: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('en-IE', {
    timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

/** Value for <input type="datetime-local"> in Irish time. */
export function toLocalInputIE(iso: string | null): string {
  if (!iso) return ''
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date(iso))
  const g = (t: string) => parts.find((p) => p.type === t)?.value ?? '00'
  return `${g('year')}-${g('month')}-${g('day')}T${g('hour')}:${g('minute')}`
}

/** Convert a datetime-local value entered in Irish time to an ISO timestamp. */
export function fromLocalInputIE(v: string | null): string | null {
  if (!v || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return null
  const [date, time] = v.split('T')
  const [y, mo, d] = date.split('-').map(Number)
  const [h, mi] = time.split(':').map(Number)
  // Find Ireland's UTC offset at that moment (0 in winter, +1 in summer).
  const guess = new Date(Date.UTC(y, mo - 1, d, h, mi))
  const inIE = new Date(guess.toLocaleString('en-US', { timeZone: TZ }))
  const inUTC = new Date(guess.toLocaleString('en-US', { timeZone: 'UTC' }))
  const offsetMs = inIE.getTime() - inUTC.getTime()
  return new Date(guess.getTime() - offsetMs).toISOString()
}

// ---- Requests --------------------------------------------------------------

export const REQUEST_TYPE_LABEL: Record<RequestType, string> = {
  access: 'Access (Art. 15)',
  erasure: 'Erasure (Art. 17)',
  rectification: 'Rectification (Art. 16)',
  restriction: 'Restriction (Art. 18)',
  portability: 'Portability (Art. 20)',
  objection: 'Objection (Art. 21)',
  other: 'Other',
}

export const REQUEST_STATUS_LABEL: Record<RequestStatus, string> = {
  open: 'Open',
  completed: 'Completed',
  refused: 'Refused',
  withdrawn: 'Withdrawn',
}

/** Pill text and style class for an open request's deadline. */
export function requestDeadline(due: string, status: RequestStatus): { text: string; tone: string } {
  if (status !== 'open') return { text: REQUEST_STATUS_LABEL[status], tone: 'done' }
  const d = daysUntil(due)
  if (d < 0) return { text: `${-d} ${-d === 1 ? 'day' : 'days'} overdue`, tone: 'overdue' }
  if (d === 0) return { text: 'Due today', tone: 'overdue' }
  if (d <= 7) return { text: `Due in ${d} ${d === 1 ? 'day' : 'days'}`, tone: 'medium' }
  return { text: `Due in ${d} days`, tone: 'low' }
}

// ---- Incidents -------------------------------------------------------------

export const RISK_LABEL: Record<IncidentRisk, string> = {
  not_assessed: 'Not yet assessed',
  unlikely: 'Unlikely to result in a risk',
  risk: 'Risk to individuals',
  high_risk: 'High risk to individuals',
}

export const RISK_GUIDANCE: Record<IncidentRisk, string> = {
  not_assessed: 'Assess the risk to individuals now — the 72-hour clock is running.',
  unlikely: 'No need to notify the DPC, but record your reasoning (Art. 33(5)).',
  risk: 'Notify the DPC within 72 hours of becoming aware (Art. 33).',
  high_risk: 'Notify the DPC within 72 hours, and tell the people affected without undue delay (Art. 34).',
}

export const RISK_TONE: Record<IncidentRisk, string> = {
  not_assessed: 'not_started',
  unlikely: 'low',
  risk: 'medium',
  high_risk: 'high',
}

/** Hours remaining of the 72 from awareness (negative once passed). */
export function hoursLeft(discoveredAt: string): number {
  return Math.floor(72 - (Date.now() - new Date(discoveredAt).getTime()) / 3_600_000)
}

/** Does this open incident still need a DPC decision or notification? */
export function needsDpcAction(i: { risk_level: IncidentRisk; dpc_notified_at: string | null; status: string }) {
  return i.status === 'open' && !i.dpc_notified_at && i.risk_level !== 'unlikely'
}

/** High-risk incident where the people affected haven't been told yet (Art. 34). */
export function needsIndividualsTold(i: { risk_level: IncidentRisk; individuals_notified_at?: string | null; status: string }) {
  return i.status === 'open' && i.risk_level === 'high_risk' && !i.individuals_notified_at
}
