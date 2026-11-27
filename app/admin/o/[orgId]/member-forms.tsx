'use client'

import { useActionState, useState } from 'react'
import { inviteMember, newAccessLink, type InviteState, type LinkState } from '../../actions'

function CopyLink({ link }: { link: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <div className="link-box">
      <input readOnly value={link} aria-label="Sign-in link" onFocus={(e) => e.currentTarget.select()} />
      <button
        type="button"
        className="btn btn-small"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(link)
            setCopied(true)
          } catch {
            setCopied(false)
          }
        }}
      >
        {copied ? 'Copied' : 'Copy link'}
      </button>
    </div>
  )
}

export function InviteForm({ orgId }: { orgId: string }) {
  const [state, action, pending] = useActionState<InviteState, FormData>(inviteMember, {})

  return (
    <div className="stack">
      {state.error && <p className="error" role="alert">{state.error}</p>}

      {state.link && (
        <div className="notice" role="status">
          <p><strong>Invitation created for {state.email}.</strong></p>
          <p className="small">
            Copy this link and send it to them from your own email. It works once, and expires — if it does, use
            “New sign-in link” next to their name.
          </p>
          <CopyLink link={state.link} />
        </div>
      )}
      {state.existing && (
        <div className="notice" role="status">
          <p><strong>{state.email} already had a login</strong> and now has access to this organisation too. They can sign in as usual.</p>
        </div>
      )}

      <form action={action} className="stack">
        <input type="hidden" name="org_id" value={orgId} />
        <label>Name<input name="full_name" maxLength={120} autoComplete="off" /></label>
        <label>Email<input name="email" type="email" required autoComplete="off" /></label>
        <label>
          Role
          <select name="role" defaultValue="editor">
            <option value="owner">Owner – can edit everything</option>
            <option value="editor">Editor – can add and edit records</option>
            <option value="viewer">Viewer – read only</option>
          </select>
        </label>
        <div><button className="btn" type="submit" disabled={pending}>{pending ? 'Creating…' : 'Create invitation'}</button></div>
      </form>
    </div>
  )
}

export function AccessLinkButton({ email }: { email: string }) {
  const [state, action, pending] = useActionState<LinkState, FormData>(newAccessLink, {})
  return (
    <div>
      {!state.link && (
        <form action={action}>
          <input type="hidden" name="email" value={email} />
          <button className="link-button" type="submit" disabled={pending}>
            {pending ? 'Creating…' : 'New sign-in link'}
          </button>
        </form>
      )}
      {state.error && <p className="error small">{state.error}</p>}
      {state.link && (
        <div className="notice" style={{ marginTop: 8 }}>
          <p className="small">Send this to {email}. It lets them set a new password, and works once.</p>
          <CopyLink link={state.link} />
        </div>
      )}
    </div>
  )
}
