'use client'

import { useActionState } from 'react'
import { createOrganisation, type OrgFormState } from './actions'

export function CreateOrgForm() {
  const [state, action, pending] = useActionState<OrgFormState, FormData>(createOrganisation, {})
  return (
    <form action={action} className="stack">
      {state.error && <p className="error" role="alert">{state.error}</p>}
      <label>
        Organisation name
        <input name="name" required maxLength={200} placeholder="e.g. Riverside Community Trust" />
      </label>
      <div><button className="btn" type="submit" disabled={pending}>{pending ? 'Creating…' : 'Create client'}</button></div>
    </form>
  )
}
