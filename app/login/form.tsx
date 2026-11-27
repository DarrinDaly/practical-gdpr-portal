'use client'

import { useActionState } from 'react'
import { signIn, type LoginState } from './actions'
import { BrandMark } from '@/app/brand'

export function LoginForm({ notice }: { notice?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(signIn, {})

  return (
    <main className="login-wrap">
      <form action={action} className="login-card" aria-labelledby="login-title">
        <div className="brand">
          <BrandMark />
          <div>
            <div className="brand-name">Practical GDPR</div>
            <div className="small muted">Compliance portal</div>
          </div>
        </div>
        <h1 id="login-title" style={{ fontSize: 24 }}>Sign in</h1>
        {notice && !state.error && <p className="error" role="status">{notice}</p>}
        {state.error && <p className="error" role="alert">{state.error}</p>}
        <label>
          Email
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Password
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        <button className="btn" type="submit" disabled={pending}>
          {pending ? 'Signing in…' : 'Sign in'}
        </button>
        <p className="small muted">Access is by invitation from your DPO.</p>
      </form>
    </main>
  )
}
