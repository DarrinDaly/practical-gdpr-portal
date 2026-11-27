'use client'

import { useActionState, useState } from 'react'
import Link from 'next/link'
import { RISK_GUIDANCE, RISK_LABEL, type IncidentRisk } from '@/lib/deadlines'
import type { FormState } from '@/lib/forms'
import { reportIncident, updateIncident } from './actions'

export type IncidentValues = {
  id: string
  ref: string | null
  title: string
  description: string | null
  discovered_at: string // datetime-local value, Irish time
  occurred_at: string
  data_affected: string | null
  people_affected: number | null
  containment: string | null
  risk_level: IncidentRisk
  assessment_notes: string | null
  dpc_notified_at: string
  dpc_reference: string | null
  individuals_notified_at: string
  status: 'open' | 'closed'
}

export function IncidentForm({ orgId, now, incident }: { orgId: string; now: string; incident?: IncidentValues }) {
  const [state, action, pending] = useActionState<FormState, FormData>(incident ? updateIncident : reportIncident, {})
  const [risk, setRisk] = useState<IncidentRisk>(incident?.risk_level ?? 'not_assessed')

  return (
    <form action={action} className="card stack">
      <input type="hidden" name="org_id" value={orgId} />
      {incident && <input type="hidden" name="incident_id" value={incident.id} />}
      {state.error && <p className="error" role="alert">{state.error}</p>}

      <h3>What happened</h3>
      <div className="form-grid">
        <label>Short title<input name="title" required maxLength={300} defaultValue={incident?.title} placeholder="e.g. Email sent to the wrong recipient list" /></label>
        <label>When you became aware <span className="hint">Irish time. The 72-hour clock starts here</span>
          <input name="discovered_at" type="datetime-local" required max={now} defaultValue={incident?.discovered_at ?? now} />
        </label>
        <label>When it happened <span className="hint">If known</span>
          <input name="occurred_at" type="datetime-local" max={now} defaultValue={incident?.occurred_at ?? ''} />
        </label>
        <label>Reference <span className="hint">Optional, e.g. INC-007</span><input name="ref" maxLength={40} defaultValue={incident?.ref ?? ''} /></label>
      </div>
      <label>Description <span className="hint">What happened, and how it was discovered</span>
        <textarea name="description" defaultValue={incident?.description ?? ''} />
      </label>
      <div className="form-grid">
        <label>Personal data involved <span className="hint">e.g. names and email addresses of donors</span>
          <textarea name="data_affected" defaultValue={incident?.data_affected ?? ''} />
        </label>
        <label>Approx. number of people affected
          <input name="people_affected" type="number" min={0} inputMode="numeric" defaultValue={incident?.people_affected ?? ''} />
        </label>
      </div>
      <label>Steps taken to contain it <span className="hint">e.g. recall requested, password reset, device wiped</span>
        <textarea name="containment" defaultValue={incident?.containment ?? ''} />
      </label>

      {incident && (
        <>
          <h3 style={{ marginTop: 8 }}>Assessment and notification</h3>
          <label>Risk to individuals
            <select name="risk_level" value={risk} onChange={(e) => setRisk(e.target.value as IncidentRisk)}>
              {Object.entries(RISK_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
            <span className="hint" style={{ fontSize: 13 }}>{RISK_GUIDANCE[risk]}</span>
          </label>
          <label>Assessment notes <span className="hint">Your reasoning — required if you decide not to notify</span>
            <textarea name="assessment_notes" defaultValue={incident.assessment_notes ?? ''} />
          </label>
          <div className="form-grid">
            <label>DPC notified at <span className="hint">Irish time</span>
              <input name="dpc_notified_at" type="datetime-local" max={now} defaultValue={incident.dpc_notified_at} />
            </label>
            <label>DPC reference<input name="dpc_reference" maxLength={100} defaultValue={incident.dpc_reference ?? ''} /></label>
            <label>People affected told at <span className="hint">Needed for high-risk breaches</span>
              <input name="individuals_notified_at" type="datetime-local" max={now} defaultValue={incident.individuals_notified_at} />
            </label>
            <label>Status
              <select name="status" defaultValue={incident.status}>
                <option value="open">Open</option>
                <option value="closed">Closed</option>
              </select>
            </label>
          </div>
        </>
      )}

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button className={incident ? 'btn' : 'btn btn-danger'} type="submit" disabled={pending}>
          {pending ? 'Saving…' : incident ? 'Save changes' : 'Report breach'}
        </button>
        <Link className="btn btn-secondary" href={`/o/${orgId}/incidents${incident ? `/${incident.id}` : ''}`}>Cancel</Link>
      </div>
    </form>
  )
}
