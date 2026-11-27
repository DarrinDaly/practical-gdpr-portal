import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { requireOrg } from '@/lib/session'
import { formatDate } from '@/lib/ropa'
import { REQUEST_STATUS_LABEL, REQUEST_TYPE_LABEL, requestDeadline, todayIE } from '@/lib/deadlines'
import { RequestForm } from '../request-form'
import { deleteRequest } from '../actions'

export default async function RequestPage({
  params, searchParams,
}: {
  params: Promise<{ orgId: string; requestId: string }>
  searchParams: Promise<{ saved?: string }>
}) {
  const { orgId, requestId } = await params
  const { saved } = await searchParams
  const { org, canEdit } = await requireOrg(orgId)
  const supabase = await createClient()

  const { data: r } = await supabase.from('dsar_requests').select('*').eq('id', requestId).eq('org_id', orgId).maybeSingle()
  if (!r) notFound()
  const dl = requestDeadline(r.due_on, r.status)

  const facts: [string, string | null][] = [
    ['Requester', r.requester_name],
    ['Contact', r.requester_contact],
    ['Type', REQUEST_TYPE_LABEL[r.request_type]],
    ['Received', formatDate(r.received_on)],
    ['Respond by', `${formatDate(r.due_on)}${r.extended ? ' (extended)' : ''}`],
    ['Identity verified', r.identity_verified ? 'Yes' : 'Not yet'],
    ['Status', REQUEST_STATUS_LABEL[r.status] + (r.closed_on ? ` on ${formatDate(r.closed_on)}` : '')],
    ['What they asked for', r.details],
    ['Extension reason', r.extended ? r.extension_reason : null],
    ['Outcome and notes', r.outcome_notes],
  ]

  return (
    <>
      <header className="page-head">
        <div>
          <div className="eyebrow">{org.name} · <Link href={`/o/${orgId}/requests`}>Subject access requests</Link></div>
          <h1>{[r.ref, r.requester_name].filter(Boolean).join(' · ')}</h1>
        </div>
        <span className={`pill pill-${dl.tone}`} style={{ fontSize: 15, padding: '8px 14px' }}>{dl.text}</span>
      </header>

      {saved && <p className="notice" role="status">Changes saved.</p>}

      <section className="card" aria-label="Request details">
        <div className="facts">
          {facts.filter(([, v]) => v).map(([k, v]) => (
            <div key={k}>
              <div className="fact-k">{k}</div>
              <div className="fact-v">{v}</div>
            </div>
          ))}
        </div>
      </section>

      {canEdit ? (
        <>
          <h2>Update this request</h2>
          <RequestForm orgId={orgId} today={todayIE()} request={r} />
          <details className="add card">
            <summary className="link-button danger">Delete this request…</summary>
            <form action={deleteRequest} className="inline-form" style={{ marginTop: 10 }}>
              <input type="hidden" name="org_id" value={orgId} />
              <input type="hidden" name="request_id" value={r.id} />
              <p className="small" style={{ flex: '1 1 260px' }}>
                Only delete a request logged by mistake. To keep a record, set the status to Withdrawn instead. This can’t be undone.
              </p>
              <button className="btn btn-danger btn-small" type="submit">Yes, delete</button>
            </form>
          </details>
        </>
      ) : (
        <p className="muted small">You have read-only access. Ask an editor or your DPO to update this request.</p>
      )}
    </>
  )
}
