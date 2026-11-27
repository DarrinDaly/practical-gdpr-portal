import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { requireOrg } from '@/lib/session'
import { formatDate } from '@/lib/ropa'
import { REQUEST_TYPE_LABEL, requestDeadline } from '@/lib/deadlines'

export default async function RequestsPage({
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

  let q = supabase
    .from('dsar_requests')
    .select('id, ref, requester_name, request_type, received_on, due_on, status, extended, identity_verified, closed_on')
    .eq('org_id', orgId)
  q = closed ? q.neq('status', 'open').order('closed_on', { ascending: false }) : q.eq('status', 'open').order('due_on')
  const { data: requests } = await q

  return (
    <>
      <header className="page-head">
        <div>
          <div className="eyebrow">{org.name}</div>
          <h1>Subject access requests</h1>
          <p className="muted" style={{ marginTop: 6 }}>Requests from individuals about their personal data, with their response deadlines.</p>
        </div>
        <Link href={`/o/${orgId}/requests/new`} className="btn">Log a request</Link>
      </header>

      <nav className="tabs" aria-label="Filter requests">
        <Link href={`/o/${orgId}/requests`} aria-current={!closed ? 'page' : undefined}>Open</Link>
        <Link href={`/o/${orgId}/requests?show=closed`} aria-current={closed ? 'page' : undefined}>Closed</Link>
      </nav>

      <section className="card stack" aria-label={closed ? 'Closed requests' : 'Open requests'}>
        {(requests ?? []).length === 0 && (
          <p className="empty">{closed ? 'No closed requests yet.' : 'No open requests.'}</p>
        )}
        {(requests ?? []).map((r) => {
          const dl = requestDeadline(r.due_on, r.status)
          return (
            <Link key={r.id} href={`/o/${orgId}/requests/${r.id}`} className="list-row">
              <span>
                <span className="row-title">{[r.ref, r.requester_name].filter(Boolean).join(' · ')}</span>
                <span className="small muted">
                  {REQUEST_TYPE_LABEL[r.request_type]} · received {formatDate(r.received_on)}
                  {closed ? ` · closed ${formatDate(r.closed_on)}` : ` · due ${formatDate(r.due_on)}${r.extended ? ' (extended)' : ''}`}
                  {!closed && !r.identity_verified ? ' · ID not yet verified' : ''}
                </span>
              </span>
              <span className={`pill pill-${dl.tone}`}>{dl.text}</span>
            </Link>
          )
        })}
      </section>
    </>
  )
}
