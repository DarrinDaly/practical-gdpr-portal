'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { int, oneOf, text, uuid, type FormState } from '@/lib/forms'
import { fromLocalInputIE, type IncidentRisk } from '@/lib/deadlines'

const RISKS: IncidentRisk[] = ['not_assessed', 'unlikely', 'risk', 'high_risk']

function facts(fd: FormData) {
  return {
    title: text(fd, 'title', 300),
    description: text(fd, 'description'),
    discovered_at: fromLocalInputIE(text(fd, 'discovered_at', 16)),
    occurred_at: fromLocalInputIE(text(fd, 'occurred_at', 16)),
    data_affected: text(fd, 'data_affected'),
    people_affected: int(fd, 'people_affected'),
    containment: text(fd, 'containment'),
  }
}

export async function reportIncident(_prev: FormState, fd: FormData): Promise<FormState> {
  const orgId = uuid(fd, 'org_id')
  const f = facts(fd)
  if (!f.title) return { error: 'Give the incident a short title.' }
  if (!f.discovered_at) return { error: 'Enter when you became aware of it.' }
  if (new Date(f.discovered_at).getTime() > Date.now() + 5 * 60_000) return { error: 'The time you became aware can’t be in the future.' }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('incidents')
    .insert({ org_id: orgId, ...f, title: f.title, discovered_at: f.discovered_at, ref: text(fd, 'ref', 40) })
    .select('id')
    .single()
  if (error || !data) return { error: 'Couldn’t save the report. Please try again, or contact your DPO directly.' }

  revalidatePath(`/o/${orgId}`, 'layout')
  redirect(`/o/${orgId}/incidents/${data.id}?reported=1`)
}

export async function updateIncident(_prev: FormState, fd: FormData): Promise<FormState> {
  const orgId = uuid(fd, 'org_id')
  const id = uuid(fd, 'incident_id')
  const f = facts(fd)
  if (!f.title) return { error: 'Give the incident a short title.' }
  if (!f.discovered_at) return { error: 'Enter when you became aware of it.' }

  const risk_level = oneOf(fd, 'risk_level', RISKS, 'not_assessed')
  const assessment_notes = text(fd, 'assessment_notes')
  const dpc_notified_at = fromLocalInputIE(text(fd, 'dpc_notified_at', 16))
  const individuals_notified_at = fromLocalInputIE(text(fd, 'individuals_notified_at', 16))
  const status = oneOf(fd, 'status', ['open', 'closed'] as const, 'open')

  // Don't let an incident be closed without the record the DPC would expect.
  if (status === 'closed') {
    if (risk_level === 'not_assessed') return { error: 'Assess the risk to individuals before closing.' }
    if (risk_level === 'unlikely' && !assessment_notes)
      return { error: 'Record why it is unlikely to result in a risk before closing (Art. 33(5)).' }
    if ((risk_level === 'risk' || risk_level === 'high_risk') && !dpc_notified_at)
      return { error: 'Record when the DPC was notified before closing.' }
    if (risk_level === 'high_risk' && !individuals_notified_at)
      return { error: 'Record when the people affected were told before closing (Art. 34).' }
  }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from('incidents')
    .update({
      ...f,
      title: f.title,
      discovered_at: f.discovered_at,
      ref: text(fd, 'ref', 40),
      risk_level,
      assessment_notes,
      dpc_notified_at,
      dpc_reference: text(fd, 'dpc_reference', 100),
      individuals_notified_at,
      status,
    })
    .eq('id', id)
    .eq('org_id', orgId)
    .select('id')
  if (error || !data?.length) return { error: 'Couldn’t save the changes. You may not have edit access.' }

  revalidatePath(`/o/${orgId}`, 'layout')
  redirect(`/o/${orgId}/incidents/${id}?saved=1`)
}

export async function deleteIncident(fd: FormData) {
  const orgId = uuid(fd, 'org_id')
  const id = uuid(fd, 'incident_id')
  const supabase = await createClient()
  await supabase.from('incidents').delete().eq('id', id).eq('org_id', orgId)
  revalidatePath(`/o/${orgId}`, 'layout')
  redirect(`/o/${orgId}/incidents`)
}
