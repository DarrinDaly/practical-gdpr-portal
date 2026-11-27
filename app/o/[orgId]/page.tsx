import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { requireOrg } from '@/lib/session'
import { STATUS_LABEL, formatDate, isOverdue } from '@/lib/ropa'
import {
  REQUEST_TYPE_LABEL, RISK_LABEL, RISK_TONE, formatDateTimeIE, hoursLeft, needsDpcAction, needsIndividualsTold, requestDeadline, daysUntil,
} from '@/lib/deadlines'

function greeting() {
  const h = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Dublin', hour: 'numeric', hourCycle: 'h23' }).format(new Date()))
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

export default async function Dashboard({ params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params
  const { org, viewer } = await requireOrg(orgId)
  const supabase = await createClient()

  const [acts, reqs, incs, actions] = await Promise.all([
    supabase.from('ropa_activities').select('id, last_reviewed').eq('org_id', orgId),
    supabase.from('dsar_requests').select('id, ref, requester_name, request_type, received_on, due_on, status')
      .eq('org_id', orgId).eq('status', 'open').order('due_on'),
    supabase.from('incidents').select('id, ref, title, discovered_at, risk_level, dpc_notified_at, individuals_notified_at, status')
      .eq('org_id', orgId).order('discovered_at', { ascending: false }).limit(20),
    supabase.from('actions').select('id, title, owner_name, due_date, status, risk_id, risks(activity_id)')
      .eq('org_id', orgId).neq('status', 'done').order('due_date', { nullsFirst: false }).limit(50),
  ])

  const activities = acts.data ?? []
  const openRequests = reqs.data ?? []
  const incidents = incs.data ?? []
  const openIncidents = incidents.filter((i) => i.status === 'open')
  const urgentIncident = openIncidents.find(needsDpcAction)
  const openActions = actions.data ?? []
  const overdueActions = openActions.filter((a) => isOverdue(a.due_date, a.status))
  const overdueRequests = openRequests.filter((r) => daysUntil(r.due_on) < 0)
  const dueSoon = openRequests.filter((r) => { const d = daysUntil(r.due_on); return d >= 0 && d <= 7 })
  const tellPeople = openIncidents.filter(needsIndividualsTold)
  const reviewedLast = activities.map((a) => a.last_reviewed).filter(Boolean).sort().at(-1) ?? null

  const firstName = viewer.fullName?.split(' ')[0]

  return (
    <>
      <header className="page-head">
        <div>
          <div className="eyebrow">{org.name}</div>
          <h1>{greeting()}{firstName ? `, ${firstName}` : ''}</h1>
          <p className="muted" style={{ marginTop: 6 }}>Here’s where your data protection stands today.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link href={`/o/${orgId}/requests/new`} className="btn btn-secondary">Log a request</Link>
          <Link href={`/o/${orgId}/incidents/new`} className="btn btn-danger">Report a breach</Link>
        </div>
      </header>

      {urgentIncident && (
        <Link href={`/o/${orgId}/incidents/${urgentIncident.id}`} className="alert-banner">
          <strong>Open incident: {urgentIncident.title}</strong>
          <span>
            {hoursLeft(urgentIncident.discovered_at) > 0
              ? `${hoursLeft(urgentIncident.discovered_at)} hours left of the 72-hour DPC notification window`
              : `The 72-hour DPC window has passed — record the notification or your reasons now`}
          </span>
        </Link>
      )}

      <section aria-label="Summary" className="stat-grid">
        <Link href={`/o/${orgId}/ropa`} className="stat">
          <span className="stat-label">Processing activities</span>
          <span className="stat-value">{activities.length}</span>
          <span className="stat-note ok">{reviewedLast ? `Last reviewed ${formatDate(reviewedLast)}` : 'Not yet reviewed'}</span>
        </Link>
        <Link href={`/o/${orgId}/requests`} className="stat">
          <span className="stat-label">Open access requests</span>
          <span className="stat-value">{openRequests.length}</span>
          <span className={`stat-note ${overdueRequests.length ? 'bad' : dueSoon.length ? 'warn' : 'ok'}`}>
            {overdueRequests.length
              ? `${overdueRequests.length} overdue${dueSoon.length ? `, ${dueSoon.length} due this week` : ''}`
              : dueSoon.length ? `${dueSoon.length} due within 7 days` : 'Nothing due this week'}
          </span>
        </Link>
        <Link href={`/o/${orgId}/incidents`} className="stat">
          <span className="stat-label">Open incidents</span>
          <span className="stat-value">{openIncidents.length}</span>
          <span className={`stat-note ${openIncidents.some(needsDpcAction) || tellPeople.length ? 'bad' : 'ok'}`}>
            {openIncidents.some(needsDpcAction)
              ? 'Needs a DPC decision'
              : tellPeople.length ? 'People affected not yet told' : 'None needing action'}
          </span>
        </Link>
        <Link href={`/o/${orgId}/ropa`} className="stat">
          <span className="stat-label">Open actions</span>
          <span className="stat-value">{openActions.length}</span>
          <span className={`stat-note ${overdueActions.length ? 'bad' : 'ok'}`}>
            {overdueActions.length ? `${overdueActions.length} overdue` : 'None overdue'}
          </span>
        </Link>
      </section>

      <div className="dash-grid">
        <section className="card stack" aria-labelledby="dash-requests">
          <div className="card-head">
            <h2 id="dash-requests">Subject access requests</h2>
            <Link href={`/o/${orgId}/requests`} className="small">View all</Link>
          </div>
          {openRequests.length === 0 && <p className="muted">No open requests.</p>}
          {openRequests.slice(0, 5).map((r) => {
            const dl = requestDeadline(r.due_on, r.status)
            return (
              <Link key={r.id} href={`/o/${orgId}/requests/${r.id}`} className="list-row">
                <span>
                  <span className="row-title">{[r.ref, REQUEST_TYPE_LABEL[r.request_type].replace(/ \(.*\)/, '')].filter(Boolean).join(' · ')}</span>
                  <span className="small muted">{r.requester_name} · received {formatDate(r.received_on)}</span>
                </span>
                <span className={`pill pill-${dl.tone}`}>{dl.text}</span>
              </Link>
            )
          })}
          <p className="small muted">One month to respond under Article 12(3). Deadlines are tracked automatically.</p>
        </section>

        <section className="card stack" aria-labelledby="dash-incidents">
          <div className="card-head">
            <h2 id="dash-incidents">Breach &amp; incident log</h2>
            <Link href={`/o/${orgId}/incidents`} className="small">View all</Link>
          </div>
          {incidents.length === 0 && <p className="muted">No incidents recorded.</p>}
          {incidents.slice(0, 5).map((i) => {
            const open = i.status === 'open'
            const h = hoursLeft(i.discovered_at)
            const urgent = needsDpcAction(i) || needsIndividualsTold(i)
            return (
              <Link key={i.id} href={`/o/${orgId}/incidents/${i.id}`} className={`list-row${urgent ? ' urgent' : ''}`}>
                <span>
                  <span className="row-title">{[i.ref, i.title].filter(Boolean).join(' · ')}</span>
                  <span className="small muted">
                    {open
                      ? needsDpcAction(i)
                        ? h > 0 ? `${h} of 72 hours left to notify the DPC` : '72-hour window passed'
                        : needsIndividualsTold(i) ? 'DPC notified · people affected not yet told'
                        : i.dpc_notified_at ? 'DPC notified' : RISK_LABEL[i.risk_level]
                      : `Aware ${formatDateTimeIE(i.discovered_at)}`}
                  </span>
                </span>
                <span className={`pill pill-${open ? (i.risk_level === 'not_assessed' ? 'overdue' : RISK_TONE[i.risk_level]) : 'done'}`}>
                  {open ? (i.risk_level === 'not_assessed' ? 'Assess now' : RISK_LABEL[i.risk_level].replace(' to individuals', '')) : 'Closed'}
                </span>
              </Link>
            )
          })}
        </section>

        <section className="card stack dash-wide" aria-labelledby="dash-actions">
          <div className="card-head">
            <h2 id="dash-actions">Open actions</h2>
            <Link href={`/o/${orgId}/ropa`} className="small">Go to ROPA</Link>
          </div>
          {openActions.length === 0 && <p className="muted">No open actions — nice work.</p>}
          {openActions.slice(0, 8).map((a) => {
            const overdue = isOverdue(a.due_date, a.status)
            const activityId = (a.risks as { activity_id: string } | null)?.activity_id
            return (
              <Link key={a.id} href={`/o/${orgId}/ropa${activityId ? `?a=${activityId}` : ''}`} className="list-row">
                <span>
                  <span className="row-title">{a.title}</span>
                  <span className="small muted">
                    {[a.owner_name, a.due_date && `due ${formatDate(a.due_date)}`].filter(Boolean).join(' · ') || 'No owner or due date'}
                  </span>
                </span>
                <span className={`pill pill-${overdue ? 'overdue' : a.status}`}>{overdue ? 'Overdue' : STATUS_LABEL[a.status]}</span>
              </Link>
            )
          })}
        </section>
      </div>
    </>
  )
}
