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

function text(fd: FormData, key: string, max = 4000): string | null {
  const v = String(fd.get(key) ?? '').trim()
  return v ? v.slice(0, max) : null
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

export async function createActivity(_prev: FormState, fd: FormData): Promise<FormState> {
  const orgId = uuid(fd, 'org_id')
  const name = text(fd, 'name', 200)
  if (!name) return { error: 'Give the activity a name.' }

  const row: ActivityInsert = {
    org_id: orgId,
    name,
    ref: text(fd, 'ref', 40),
    department: text(fd, 'department', 120),
    owner_name: text(fd, 'owner_name', 120),
    last_reviewed: text(fd, 'last_reviewed', 10),
  }
  for (const f of ROPA_FIELDS) row[f.key] = text(fd, f.key)

  const supabase = await createClient()
  const { data, error } = await supabase.from('ropa_activities').insert(row).select('id').single()
  if (error || !data) return { error: 'Couldn’t save the activity. You may not have edit access.' }

  revalidatePath(`/o/${orgId}/ropa`)
  redirect(`/o/${orgId}/ropa?a=${data.id}`)
}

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
    due_date: text(fd, 'due_date', 10),
  })
  revalidatePath(`/o/${orgId}/ropa`)
}

export async function setActionStatus(fd: FormData) {
  const orgId = uuid(fd, 'org_id')
  const actionId = uuid(fd, 'action_id')
  const raw = String(fd.get('status'))
  if (!['not_started', 'in_progress', 'done'].includes(raw)) return
  const status = raw as ActionStatus

  const supabase = await createClient()
  await supabase.from('actions').update({ status }).eq('id', actionId).eq('org_id', orgId)
  revalidatePath(`/o/${orgId}/ropa`)
}
