'use client'

import { useActionState } from 'react'
import Link from 'next/link'
import { ROPA_FIELDS } from '@/lib/ropa'
import { createActivity, updateActivity, type FormState } from './actions'

const HINTS: Partial<Record<(typeof ROPA_FIELDS)[number]['key'], string>> = {
  lawful_basis: 'e.g. Consent; Contract; Legal obligation; Legitimate interests',
  special_category_basis: 'Only if Article 9 or 10 data is involved',
  retention: 'How long, and what happens at the end',
}

export type ActivityValues = {
  id: string
  name: string
  ref: string | null
  department: string | null
  owner_name: string | null
  last_reviewed: string | null
} & Record<(typeof ROPA_FIELDS)[number]['key'], string | null>

export function ActivityForm({ orgId, activity }: { orgId: string; activity?: ActivityValues }) {
  const [state, action, pending] = useActionState<FormState, FormData>(
    activity ? updateActivity : createActivity,
    {}
  )
  const v = (k: keyof ActivityValues) => (activity?.[k] ?? '') as string

  return (
    <form action={action} className="card stack">
      <input type="hidden" name="org_id" value={orgId} />
      {activity && <input type="hidden" name="activity_id" value={activity.id} />}
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <div className="form-grid">
        <label>Activity name<input name="name" required maxLength={200} defaultValue={v('name')} placeholder="e.g. Donor database & email fundraising" /></label>
        <label>Reference <span className="hint">Optional, e.g. PA-01</span><input name="ref" maxLength={40} defaultValue={v('ref')} /></label>
        <label>Department<input name="department" maxLength={120} defaultValue={v('department')} /></label>
        <label>Business owner<input name="owner_name" maxLength={120} defaultValue={v('owner_name')} /></label>
        <label>Last reviewed<input name="last_reviewed" type="date" defaultValue={v('last_reviewed')} /></label>
      </div>
      <div className="form-grid">
        {ROPA_FIELDS.map((f) => (
          <label key={f.key}>
            {f.label}
            {HINTS[f.key] && <span className="hint">{HINTS[f.key]}</span>}
            <textarea name={f.key} defaultValue={v(f.key)} />
          </label>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button className="btn" type="submit" disabled={pending}>
          {pending ? 'Saving…' : activity ? 'Save changes' : 'Save activity'}
        </button>
        <Link className="btn btn-secondary" href={`/o/${orgId}/ropa${activity ? `?a=${activity.id}` : ''}`}>Cancel</Link>
      </div>
    </form>
  )
}
