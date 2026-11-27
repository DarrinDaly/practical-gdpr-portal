import Link from 'next/link'
import { requireOrg } from '@/lib/session'
import { todayIE } from '@/lib/deadlines'
import { RequestForm } from '../request-form'

export default async function NewRequestPage({ params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params
  const { org } = await requireOrg(orgId)

  return (
    <>
      <header className="page-head">
        <div>
          <div className="eyebrow">{org.name} · <Link href={`/o/${orgId}/requests`}>Subject access requests</Link></div>
          <h1>Log a request</h1>
          <p className="muted" style={{ marginTop: 6 }}>The response deadline is worked out for you: one month from the date received.</p>
        </div>
      </header>
      <RequestForm orgId={orgId} today={todayIE()} />
    </>
  )
}
