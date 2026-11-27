import Link from 'next/link'
import { redirect } from 'next/navigation'
import { requireOrg } from '@/lib/session'
import { ActivityForm } from '../activity-form'

export default async function NewActivityPage({ params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params
  const { org, canEdit } = await requireOrg(orgId)
  if (!canEdit) redirect(`/o/${orgId}/ropa`)

  return (
    <>
      <header className="page-head">
        <div>
          <div className="eyebrow">{org.name} · <Link href={`/o/${orgId}/ropa`}>Records of processing</Link></div>
          <h1>Add processing activity</h1>
        </div>
      </header>
      <ActivityForm orgId={orgId} />
    </>
  )
}
