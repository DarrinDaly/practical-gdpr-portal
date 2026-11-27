'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { ROPA_FIELDS } from '@/lib/ropa'
import type { Database } from '@/lib/database.types'

type ActivityInsert = Database['public']['Tables']['ropa_activities']['Insert']
type ActionStatus = Database['public']['Enums']['action_status']

// Row-level security in the database decides who may write; these actions only
// shape the input. A user without edit rights gets an error back, not a write.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const STATUSES: ActionStatus[] = ['not_started', 'in_progress', 'done']

function text(fd: FormData, key: string, max = 4000): string | null {
  const v = String(fd.get(key) ?? '').trim()
  return v ? v.slice(0, max) : null
}

function date(fd: FormData, key: string): string | null {
  const v = text(fd, key, 10)
  return v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null
}

function uuid(fd: FormData, key: string): string {
  const v = String(fd.get(key) ?? '')
  if (!UUID.test(v)) throw new Error('Invalid reference.')
  return v
}

function score(fd: FormData, key: string): number {
  const n = Number(fd.get(key))
  if (!Number.isInteger(n) || n < 1 || n > 5) throw new Error('Choose a value from 1 to 5.')
  return n
}

export type FormState = { error?: string }

function activityFields(fd: FormData): Omit<ActivityInsert, 'org_id' | 'name'> {
  const row: Omit<ActivityInsert, 'org_id' | 'name'> = {
    ref: text(fd, 'ref', 40),
    department: text(fd, 'department', 120),
    owner_name: text(fd, 'owner_name', 120),
    last_reviewed: date(fd, 'last_reviewed'),
  }
  for (const f of ROPA_FIELDS) row[f.key] = text(fd, f.key)
  return row
}

// ---- Activities -----------------------------------------------------------

export async function createActivity(_prev: FormState, fd: FormData): Promise<FormState> {
  const orgId = uuid(fd, 'org_id')
  const name = text(fd, 'name', 200)
  if (!name) return { error: 'Give the activity a name.' }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('ropa_activities')
    .insert({ org_id: orgId, name, ...activityFields(fd) })
    .select('id')
    .single()
  if (error || !data) return { error: 'Couldn’t save the activity. You may not have edit access.' }

  revalidatePath(`/o/${orgId}/ropa`)
  redirect(`/o/${orgId}/ropa?a=${data.id}`)
}

export async function updateActivity(_prev: FormState, fd: FormData): Promise<FormState> {
  const orgId = uuid(fd, 'org_id')
  const id = uuid(fd, 'activity_id')
  const name = text(fd, 'name', 200)
  if (!name) return { error: 'Give the activity a name.' }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('ropa_activities')
    .update({ name, ...activityFields(fd) })
    .eq('id', id)
    .eq('org_id', orgId)
    .select('id')
  if (error || !data?.length) return { error: 'Couldn’t save the changes. You may not have edit access.' }

  revalidatePath(`/o/${orgId}/ropa`)
  redirect(`/o/${orgId}/ropa?a=${id}`)
}

export async function deleteActivity(fd: FormData) {
  const orgId = uuid(fd, 'org_id')
  const id = uuid(fd, 'activity_id')
  const supabase = await createClient()
  await supabase.from('ropa_activities').delete().eq('id', id).eq('org_id', orgId)
  revalidatePath(`/o/${orgId}/ropa`)
  redirect(`/o/${orgId}/ropa`)
}

// ---- Risks ----------------------------------------------------------------

export async function createRisk(fd: FormData) {
  const orgId = uuid(fd, 'org_id')
  const activityId = uuid(fd, 'activity_id')
  const title = text(fd, 'title', 300)
  if (!title) return

  const supabase = await createClient()
  await supabase.from('risks').insert({
    org_id: orgId,
    activity_id: activityId,
    title,
    description: text(fd, 'description'),
    likelihood: score(fd, 'likelihood'),
    impact: score(fd, 'impact'),
  })
  revalidatePath(`/o/${orgId}/ropa`)
}

export async function updateRisk(fd: FormData) {
  const orgId = uuid(fd, 'org_id')
  const id = uuid(fd, 'risk_id')
  const title = text(fd, 'title', 300)
  if (!title) return

  const supabase = await createClient()
  await supabase
    .from('risks')
    .update({
      title,
      description: text(fd, 'description'),
      likelihood: score(fd, 'likelihood'),
      impact: score(fd, 'impact'),
    })
    .eq('id', id)
    .eq('org_id', orgId)
  revalidatePath(`/o/${orgId}/ropa`)
}

export async function deleteRisk(fd: FormData) {
  const orgId = uuid(fd, 'org_id')
  const id = uuid(fd, 'risk_id')
  const supabase = await createClient()
  await supabase.from('risks').delete().eq('id', id).eq('org_id', orgId)
  revalidatePath(`/o/${orgId}/ropa`)
}

// ---- Actions --------------------------------------------------------------

export async function createAction(fd: FormData) {
  const orgId = uuid(fd, 'org_id')
  const riskId = uuid(fd, 'risk_id')
  const title = text(fd, 'title', 300)
  if (!title) return

  const supabase = await createClient()
  await supabase.from('actions').insert({
    org_id: orgId,
    risk_id: riskId,
    title,
    owner_name: text(fd, 'owner_name', 120),
    due_date: date(fd, 'due_date'),
  })
  revalidatePath(`/o/${orgId}/ropa`)
}

export async function updateAction(fd: FormData) {
  const orgId = uuid(fd, 'org_id')
  const id = uuid(fd, 'action_id')
  const title = text(fd, 'title', 300)
  const raw = String(fd.get('status'))
  if (!title || !STATUSES.includes(raw as ActionStatus)) return

  const supabase = await createClient()
  await supabase
    .from('actions')
    .update({
      title,
      owner_name: text(fd, 'owner_name', 120),
      due_date: date(fd, 'due_date'),
      status: raw as ActionStatus,
    })
    .eq('id', id)
    .eq('org_id', orgId)
  revalidatePath(`/o/${orgId}/ropa`)
}

export async function setActionStatus(fd: FormData) {
  const orgId = uuid(fd, 'org_id')
  const id = uuid(fd, 'action_id')
  const raw = String(fd.get('status'))
  if (!STATUSES.includes(raw as ActionStatus)) return

  const supabase = await createClient()
  await supabase.from('actions').update({ status: raw as ActionStatus }).eq('id', id).eq('org_id', orgId)
  revalidatePath(`/o/${orgId}/ropa`)
}

export async function deleteAction(fd: FormData) {
  const orgId = uuid(fd, 'org_id')
  const id = uuid(fd, 'action_id')
  const supabase = await createClient()
  await supabase.from('actions').delete().eq('id', id).eq('org_id', orgId)
  revalidatePath(`/o/${orgId}/ropa`)
}
