import Link from 'next/link'
import { requireOrg } from '@/lib/session'
import { toLocalInputIE } from '@/lib/deadlines'
import { IncidentForm } from '../incident-form'

export default async function ReportIncidentPage({ params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params
  const { org } = await requireOrg(orgId)

  return (
    <>
      <header className="page-head">
        <div>
          <div className="eyebrow">{org.name} · <Link href={`/o/${orgId}/incidents`}>Breaches &amp; incidents</Link></div>
          <h1>Report a breach</h1>
          <p className="muted" style={{ marginTop: 6 }}>
            Report it now, even if you don’t have all the details. Your DPO will be able to see it straight away, and you can add more later.
          </p>
        </div>
      </header>
      <IncidentForm orgId={orgId} now={toLocalInputIE(new Date().toISOString())} />
    </>
  )
}
