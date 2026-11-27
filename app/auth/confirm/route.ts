import { NextResponse, type NextRequest } from 'next/server'
import type { EmailOtpType } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/server'

// Landing point for invitation and password-reset links.
// Verifies the one-time token, which signs the user in, then sends them on.
const ALLOWED: EmailOtpType[] = ['invite', 'recovery']

export async function GET(request: NextRequest) {
  const url = request.nextUrl
  const token_hash = url.searchParams.get('token_hash')
  const type = url.searchParams.get('type') as EmailOtpType | null

  if (token_hash && type && ALLOWED.includes(type)) {
    const supabase = await createClient()
    const { error } = await supabase.auth.verifyOtp({ type, token_hash })
    if (!error) return NextResponse.redirect(new URL('/set-password', request.url))
  }

  const fail = new URL('/login', request.url)
  fail.searchParams.set('link', 'expired')
  return NextResponse.redirect(fail)
}
