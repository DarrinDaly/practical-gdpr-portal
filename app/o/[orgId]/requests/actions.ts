'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { bool, date, oneOf, text, uuid, type FormState } from '@/lib/forms'
import type { RequestStatus, RequestType } from '@/lib/deadlines'

const TYPES: RequestType[] = ['access', 'erasure', 'rectification', 'restriction', 'portability', 'objection', 'other']
const STATUSES: RequestStatus[] = ['open', 'completed', 'refused', 'withdrawn']

function core(fd: FormData) {
  return {
    ref: text(fd, 'ref', 40),
    requester_name: text(fd, 'requester_name', 200),
    requester_contact: text(fd, 'requester_contact', 300),
    request_type: oneOf(fd, 'request_type', TYPES, 'access'),
    details: text(fd, 'details'),
    received_on: date(fd, 'received_on'),
    identity_verified: bool(fd, 'identity_verified'),
  }
}

export async function createRequest(_prev: FormState, fd: FormData): Promise<FormState> {
  const orgId = uuid(fd, 'org_id')
  const c = core(fd)
  if (!c.requester_name) return { error: 'Enter who made the request.' }
  if (!c.received_on) return { error: 'Enter the date the request was received.' }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('dsar_requests')
    .insert({ org_id: orgId, ...c, requester_name: c.requester_name, received_on: c.received_on })
    .select('id')
    .single()
  if (error || !data) return { error: 'Couldn’t save the request. Please try again.' }

  revalidatePath(`/o/${orgId}`, 'layout')
  redirect(`/o/${orgId}/requests/${data.id}`)
}

export async function updateRequest(_prev: FormState, fd: FormData): Promise<FormState> {
  const orgId = uuid(fd, 'org_id')
  const id = uuid(fd, 'request_id')
  const c = core(fd)
  if (!c.requester_name) return { error: 'Enter who made the request.' }
  if (!c.received_on) return { error: 'Enter the date the request was received.' }
  const extended = bool(fd, 'extended')
  const extension_reason = text(fd, 'extension_reason')
  if (extended && !extension_reason) return { error: 'Record why the deadline is being extended.' }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('dsar_requests')
    .update({
      ...c,
      requester_name: c.requester_name,
      received_on: c.received_on,
      extended,
      extension_reason,
      status: oneOf(fd, 'status', STATUSES, 'open'),
      outcome_notes: text(fd, 'outcome_notes'),
    })
    .eq('id', id)
    .eq('org_id', orgId)
    .select('id')
  if (error || !data?.length) return { error: 'Couldn’t save the changes. You may not have edit access.' }

  revalidatePath(`/o/${orgId}`, 'layout')
  redirect(`/o/${orgId}/requests/${id}?saved=1`)
}

export async function deleteRequest(fd: FormData) {
  const orgId = uuid(fd, 'org_id')
  const id = uuid(fd, 'request_id')
  const supabase = await createClient()
  await supabase.from('dsar_requests').delete().eq('id', id).eq('org_id', orgId)
  revalidatePath(`/o/${orgId}`, 'layout')
  redirect(`/o/${orgId}/requests`)
}
