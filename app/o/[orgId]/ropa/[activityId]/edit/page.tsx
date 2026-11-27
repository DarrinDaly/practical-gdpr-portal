import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { requireOrg } from '@/lib/session'
import { ActivityForm } from '../../activity-form'
import { deleteActivity } from '../../actions'

export default async function EditActivityPage({
  params,
}: {
  params: Promise<{ orgId: string; activityId: string }>
}) {
  const { orgId, activityId } = await params
  const { org, canEdit } = await requireOrg(orgId)
  if (!canEdit) redirect(`/o/${orgId}/ropa?a=${activityId}`)

  const supabase = await createClient()
  const { data: activity } = await supabase
    .from('ropa_activities')
    .select('*')
    .eq('id', activityId)
    .eq('org_id', orgId)
    .maybeSingle()
  if (!activity) notFound()

  const { count: riskCount } = await supabase
    .from('risks')
    .select('id', { count: 'exact', head: true })
    .eq('activity_id', activityId)

  return (
    <>
      <header className="page-head">
        <div>
          <div className="eyebrow">{org.name} · <Link href={`/o/${orgId}/ropa?a=${activityId}`}>Records of processing</Link></div>
          <h1>Edit activity</h1>
        </div>
      </header>

      <ActivityForm orgId={orgId} activity={activity} />

      <details className="add card">
        <summary className="btn btn-secondary">Delete this activity…</summary>
        <form action={deleteActivity} className="stack">
          <input type="hidden" name="org_id" value={orgId} />
          <input type="hidden" name="activity_id" value={activityId} />
          <p>
            This permanently deletes <strong>{activity.name}</strong>
            {riskCount ? ` and its ${riskCount} ${riskCount === 1 ? 'risk' : 'risks'}, with all their actions` : ''}. It can’t be undone.
          </p>
          <div><button className="btn btn-danger" type="submit">Yes, delete permanently</button></div>
        </form>
      </details>
    </>
  )
}
