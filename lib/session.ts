import { redirect, notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export type Viewer = {
  id: string
  email: string | null
  fullName: string | null
  isDpo: boolean
}

/** The signed-in user, verified against Supabase (never trusts the cookie alone). */
export async function requireViewer(): Promise<Viewer> {
  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  const claims = data?.claims
  if (!claims?.sub) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, email, is_dpo')
    .eq('id', claims.sub)
    .maybeSingle()

  return {
    id: claims.sub,
    email: profile?.email ?? (claims.email as string | undefined) ?? null,
    fullName: profile?.full_name ?? null,
    isDpo: profile?.is_dpo ?? false,
  }
}

/** Only the platform DPO gets past this. */
export async function requireDpo(): Promise<Viewer> {
  const viewer = await requireViewer()
  if (!viewer.isDpo) redirect('/')
  return viewer
}

export type OrgAccess = {
  viewer: Viewer
  org: { id: string; name: string }
  canEdit: boolean
}

/** Loads an organisation the viewer may see; RLS returns nothing for any other. */
export async function requireOrg(orgId: string): Promise<OrgAccess> {
  const viewer = await requireViewer()
  const supabase = await createClient()

  const { data: org } = await supabase
    .from('organisations')
    .select('id, name')
    .eq('id', orgId)
    .maybeSingle()
  if (!org) notFound()

  let canEdit = viewer.isDpo
  if (!canEdit) {
    const { data: m } = await supabase
      .from('memberships')
      .select('role')
      .eq('org_id', orgId)
      .eq('user_id', viewer.id)
      .maybeSingle()
    canEdit = m?.role === 'owner' || m?.role === 'editor'
  }

  return { viewer, org, canEdit }
}
