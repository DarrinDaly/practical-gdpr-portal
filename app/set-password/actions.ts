'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export type PasswordState = { error?: string }

export async function setPassword(_prev: PasswordState, fd: FormData): Promise<PasswordState> {
  const password = String(fd.get('password') ?? '')
  const confirm = String(fd.get('confirm') ?? '')
  if (password.length < 12) return { error: 'Use at least 12 characters.' }
  if (password !== confirm) return { error: 'The two passwords don’t match.' }

  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  if (!data?.claims) redirect('/login')

  const { error } = await supabase.auth.updateUser({ password })
  if (error) {
    return {
      error: error.message.toLowerCase().includes('weak') || error.message.toLowerCase().includes('pwned')
        ? 'That password is too easy to guess. Please choose another.'
        : 'Couldn’t set the password. Please try again or ask your DPO for a new link.',
    }
  }
  redirect('/')
}
