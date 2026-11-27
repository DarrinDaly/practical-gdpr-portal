'use client'

import { useActionState, useState } from 'react'
import Link from 'next/link'
import { REQUEST_STATUS_LABEL, REQUEST_TYPE_LABEL, type RequestStatus, type RequestType } from '@/lib/deadlines'
import type { FormState } from '@/lib/forms'
import { createRequest, updateRequest } from './actions'

export type RequestValues = {
  id: string
  ref: string | null
  requester_name: string
  requester_contact: string | null
  request_type: RequestType
  details: string | null
  received_on: string
  extended: boolean
  extension_reason: string | null
  identity_verified: boolean
  status: RequestStatus
  outcome_notes: string | null
}

export function RequestForm({ orgId, today, request }: { orgId: string; today: string; request?: RequestValues }) {
  const [state, action, pending] = useActionState<FormState, FormData>(request ? updateRequest : createRequest, {})
  const [extended, setExtended] = useState(request?.extended ?? false)

  return (
    <form action={action} className="card stack">
      <input type="hidden" name="org_id" value={orgId} />
      {request && <input type="hidden" name="request_id" value={request.id} />}
      {state.error && <p className="error" role="alert">{state.error}</p>}

      <div className="form-grid">
        <label>Requester’s name<input name="requester_name" required maxLength={200} defaultValue={request?.requester_name} /></label>
        <label>Contact details <span className="hint">Email, phone or address to reply to</span>
          <input name="requester_contact" maxLength={300} defaultValue={request?.requester_contact ?? ''} />
        </label>
        <label>Type of request
          <select name="request_type" defaultValue={request?.request_type ?? 'access'}>
            {Object.entries(REQUEST_TYPE_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label>Date received <span className="hint">The one-month clock starts from this date</span>
          <input name="received_on" type="date" required max={today} defaultValue={request?.received_on ?? today} />
        </label>
        <label>Reference <span className="hint">Optional, e.g. SAR-014</span>
          <input name="ref" maxLength={40} defaultValue={request?.ref ?? ''} />
        </label>
      </div>

      <label>What they asked for<textarea name="details" defaultValue={request?.details ?? ''} /></label>

      <label className="check">
        <input type="checkbox" name="identity_verified" defaultChecked={request?.identity_verified ?? false} />
        Identity verified
      </label>

      {request && (
        <>
          <div className="form-grid">
            <label>Status
              <select name="status" defaultValue={request.status}>
                {Object.entries(REQUEST_STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
          </div>

          <label className="check">
            <input type="checkbox" name="extended" checked={extended} onChange={(e) => setExtended(e.target.checked)} />
            Extend the deadline by two months (complex or numerous requests, Art. 12(3))
          </label>
          {extended && (
            <label>Reason for extension <span className="hint">You must tell the requester, with reasons, within the first month</span>
              <textarea name="extension_reason" required defaultValue={request.extension_reason ?? ''} />
            </label>
          )}

          <label>Outcome and notes <span className="hint">What was provided, refused or withheld, and why</span>
            <textarea name="outcome_notes" defaultValue={request.outcome_notes ?? ''} />
          </label>
        </>
      )}

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button className="btn" type="submit" disabled={pending}>
          {pending ? 'Saving…' : request ? 'Save changes' : 'Log request'}
        </button>
        <Link className="btn btn-secondary" href={`/o/${orgId}/requests${request ? `/${request.id}` : ''}`}>Cancel</Link>
      </div>
    </form>
  )
}
