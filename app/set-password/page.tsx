'use client'

import { useActionState } from 'react'
import { setPassword, type PasswordState } from './actions'
import { BrandMark } from '@/app/brand'

export default function SetPasswordPage() {
  const [state, action, pending] = useActionState<PasswordState, FormData>(setPassword, {})

  return (
    <main className="login-wrap">
      <form action={action} className="login-card" aria-labelledby="pw-title">
        <div className="brand">
          <BrandMark />
          <div>
            <div className="brand-name">Practical GDPR</div>
            <div className="small muted">Compliance portal</div>
          </div>
        </div>
        <h1 id="pw-title" style={{ fontSize: 24 }}>Choose your password</h1>
        <p className="small muted">At least 12 characters. A short phrase of a few words works well.</p>
        {state.error && <p className="error" role="alert">{state.error}</p>}
        <label>
          New password
          <input name="password" type="password" autoComplete="new-password" minLength={12} required />
        </label>
        <label>
          Confirm password
          <input name="confirm" type="password" autoComplete="new-password" minLength={12} required />
        </label>
        <button className="btn" type="submit" disabled={pending}>
          {pending ? 'Saving…' : 'Save password and continue'}
        </button>
      </form>
    </main>
  )
}
