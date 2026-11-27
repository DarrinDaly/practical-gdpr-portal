'use server'

import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { requireDpo } from '@/lib/session'
import type { Database } from '@/lib/database.types'

type Role = Database['public']['Enums']['member_role']
const ROLES: Role[] = ['owner', 'editor', 'viewer']
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function uuid(v: FormDataEntryValue | null): string {
  const s = String(v ?? '')
  if (!UUID.test(s)) throw new Error('Invalid reference.')
  return s
}

function role(v: FormDataEntryValue | null): Role {
  const s = String(v ?? '') as Role
  if (!ROLES.includes(s)) throw new Error('Invalid role.')
  return s
}

/** Base address for links, e.g. https://practical-gdpr-portal.vercel.app */
async function siteUrl(): Promise<string> {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '')
  const h = await headers()
  const host = h.get('x-forwarded-host') ?? h.get('host')
  const proto = h.get('x-forwarded-proto') ?? 'https'
  return `${proto}://${host}`
}

function confirmLink(base: string, tokenHash: string, type: 'invite' | 'recovery') {
  const u = new URL('/auth/confirm', base)
  u.searchParams.set('token_hash', tokenHash)
  u.searchParams.set('type', type)
  return u.toString()
}

// ---- Organisations --------------------------------------------------------

export type OrgFormState = { error?: string }

export async function createOrganisation(_prev: OrgFormState, fd: FormData): Promise<OrgFormState> {
  await requireDpo()
  const name = String(fd.get('name') ?? '').trim().slice(0, 200)
  if (!name) return { error: 'Enter the organisation’s name.' }

  const supabase = await createClient()
  const { data, error } = await supabase.from('organisations').insert({ name }).select('id').single()
  if (error || !data) return { error: 'Couldn’t create the organisation.' }

  revalidatePath('/admin')
  revalidatePath('/')
  redirect(`/admin/o/${data.id}`)
}

export async function renameOrganisation(fd: FormData) {
  await requireDpo()
  const orgId = uuid(fd.get('org_id'))
  const name = String(fd.get('name') ?? '').trim().slice(0, 200)
  if (!name) return
  const supabase = await createClient()
  await supabase.from('organisations').update({ name }).eq('id', orgId)
  revalidatePath(`/admin/o/${orgId}`)
  revalidatePath('/admin')
}

// ---- Members --------------------------------------------------------------

export type InviteState = { error?: string; link?: string; email?: string; existing?: boolean }

export async function inviteMember(_prev: InviteState, fd: FormData): Promise<InviteState> {
  await requireDpo()
  const orgId = uuid(fd.get('org_id'))
  const email = String(fd.get('email') ?? '').trim().toLowerCase()
  const fullName = String(fd.get('full_name') ?? '').trim().slice(0, 120) || null
  const memberRole = role(fd.get('role'))
  if (!EMAIL.test(email)) return { error: 'Enter a valid email address.' }

  const admin = createAdminClient()

  // Already has a login (e.g. works with two clients)? Just add them here.
  const { data: existing } = await admin.from('profiles').select('id').eq('email', email).maybeSingle()
  if (existing) {
    const { error } = await admin
      .from('memberships')
      .upsert({ org_id: orgId, user_id: existing.id, role: memberRole }, { onConflict: 'org_id,user_id' })
    if (error) return { error: 'Couldn’t add that person.' }
    revalidatePath(`/admin/o/${orgId}`)
    return { email, existing: true }
  }

  // New person: create their login and an invitation link (valid for a limited time).
  const { data, error } = await admin.auth.admin.generateLink({
    type: 'invite',
    email,
    options: { data: { full_name: fullName } },
  })
  if (error || !data.user) return { error: 'Couldn’t create the invitation. Please try again.' }

  const { error: mErr } = await admin
    .from('memberships')
    .insert({ org_id: orgId, user_id: data.user.id, role: memberRole })
  if (mErr) return { error: 'The login was created but couldn’t be linked to this organisation.' }

  revalidatePath(`/admin/o/${orgId}`)
  return { email, link: confirmLink(await siteUrl(), data.properties.hashed_token, 'invite') }
}

export type LinkState = { error?: string; link?: string }

/** A fresh one-time link that lets the person set a (new) password. */
export async function newAccessLink(_prev: LinkState, fd: FormData): Promise<LinkState> {
  await requireDpo()
  const email = String(fd.get('email') ?? '').trim().toLowerCase()
  if (!EMAIL.test(email)) return { error: 'Invalid email.' }

  const admin = createAdminClient()
  const { data, error } = await admin.auth.admin.generateLink({ type: 'recovery', email })
  if (error) return { error: 'Couldn’t create a link. Please try again.' }
  return { link: confirmLink(await siteUrl(), data.properties.hashed_token, 'recovery') }
}

export async function changeRole(fd: FormData) {
  await requireDpo()
  const orgId = uuid(fd.get('org_id'))
  const userId = uuid(fd.get('user_id'))
  const supabase = await createClient()
  await supabase.from('memberships').update({ role: role(fd.get('role')) }).eq('org_id', orgId).eq('user_id', userId)
  revalidatePath(`/admin/o/${orgId}`)
}

export async function removeMember(fd: FormData) {
  await requireDpo()
  const orgId = uuid(fd.get('org_id'))
  const userId = uuid(fd.get('user_id'))
  const supabase = await createClient()
  await supabase.from('memberships').delete().eq('org_id', orgId).eq('user_id', userId)
  revalidatePath(`/admin/o/${orgId}`)
}
