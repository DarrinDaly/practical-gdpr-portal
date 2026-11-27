'use client'

import { useActionState } from 'react'
import { ROPA_FIELDS } from '@/lib/ropa'
import { createActivity, type FormState } from '../actions'

const HINTS: Partial<Record<(typeof ROPA_FIELDS)[number]['key'], string>> = {
  lawful_basis: 'e.g. Consent; Contract; Legal obligation; Legitimate interests',
  special_category_basis: 'Only if Article 9 or 10 data is involved',
  retention: 'How long, and what happens at the end',
}

export function NewActivityForm({ orgId }: { orgId: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createActivity, {})

  return (
    <form action={action} className="card stack">
      <input type="hidden" name="org_id" value={orgId} />
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <div className="form-grid">
        <label>Activity name<input name="name" required maxLength={200} placeholder="e.g. Donor database & email fundraising" /></label>
        <label>Reference <span className="hint">Optional, e.g. PA-01</span><input name="ref" maxLength={40} /></label>
        <label>Department<input name="department" maxLength={120} /></label>
        <label>Business owner<input name="owner_name" maxLength={120} /></label>
        <label>Last reviewed<input name="last_reviewed" type="date" /></label>
      </div>
      <div className="form-grid">
        {ROPA_FIELDS.map((f) => (
          <label key={f.key}>
            {f.label}
            {HINTS[f.key] && <span className="hint">{HINTS[f.key]}</span>}
            <textarea name={f.key} />
          </label>
        ))}
      </div>
      <div>
        <button className="btn" type="submit" disabled={pending}>{pending ? 'Saving…' : 'Save activity'}</button>
      </div>
    </form>
  )
}
