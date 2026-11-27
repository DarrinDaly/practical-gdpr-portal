import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { requireOrg } from '@/lib/session'
import { RISK_LABEL, RISK_TONE, formatDateTimeIE, hoursLeft, needsDpcAction, needsIndividualsTold } from '@/lib/deadlines'

export default async function IncidentsPage({
  params, searchParams,
}: {
  params: Promise<{ orgId: string }>
  searchParams: Promise<{ show?: string }>
}) {
  const { orgId } = await params
  const { show } = await searchParams
  const closed = show === 'closed'
  const { org } = await requireOrg(orgId)
  const supabase = await createClient()

  const { data: incidents } = await supabase
    .from('incidents')
    .select('id, ref, title, discovered_at, risk_level, dpc_notified_at, individuals_notified_at, status, closed_at, people_affected')
    .eq('org_id', orgId)
    .eq('status', closed ? 'closed' : 'open')
    .order('discovered_at', { ascending: false })

  return (
    <>
      <header className="page-head">
        <div>
          <div className="eyebrow">{org.name}</div>
          <h1>Breaches &amp; incidents</h1>
          <p className="muted" style={{ marginTop: 6 }}>Every personal data breach is recorded here, whether or not it’s reported to the DPC (Art. 33(5)).</p>
        </div>
        <Link href={`/o/${orgId}/incidents/new`} className="btn btn-danger">Report a breach</Link>
      </header>

      <nav className="tabs" aria-label="Filter incidents">
        <Link href={`/o/${orgId}/incidents`} aria-current={!closed ? 'page' : undefined}>Open</Link>
        <Link href={`/o/${orgId}/incidents?show=closed`} aria-current={closed ? 'page' : undefined}>Closed</Link>
      </nav>

      <section className="card stack" aria-label={closed ? 'Closed incidents' : 'Open incidents'}>
        {(incidents ?? []).length === 0 && (
          <p className="empty">{closed ? 'No closed incidents.' : 'No open incidents.'}</p>
        )}
        {(incidents ?? []).map((i) => {
          const urgent = needsDpcAction(i) || needsIndividualsTold(i)
          const h = hoursLeft(i.discovered_at)
          return (
            <Link key={i.id} href={`/o/${orgId}/incidents/${i.id}`} className={`list-row${urgent ? ' urgent' : ''}`}>
              <span>
                <span className="row-title">{[i.ref, i.title].filter(Boolean).join(' · ')}</span>
                <span className="small muted">
                  Aware {formatDateTimeIE(i.discovered_at)}
                  {i.people_affected != null ? ` · ${i.people_affected} people` : ''}
                  {closed
                    ? ` · closed ${formatDateTimeIE(i.closed_at)}`
                    : needsDpcAction(i)
                      ? h > 0 ? ` · ${h} of 72 hours left` : ' · 72-hour window passed'
                      : needsIndividualsTold(i) ? ' · DPC notified · people affected not yet told'
                      : i.dpc_notified_at ? ' · DPC notified' : ''}
                </span>
              </span>
              <span className={`pill pill-${closed ? 'done' : i.risk_level === 'not_assessed' ? 'overdue' : RISK_TONE[i.risk_level]}`}>
                {closed ? 'Closed' : i.risk_level === 'not_assessed' ? 'Assess now' : RISK_LABEL[i.risk_level].replace(' to individuals', '')}
              </span>
            </Link>
          )
        })}
      </section>
    </>
  )
}
