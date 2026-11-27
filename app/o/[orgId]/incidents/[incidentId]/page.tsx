import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { requireOrg } from '@/lib/session'
import {
  RISK_GUIDANCE, RISK_LABEL, RISK_TONE, formatDateTimeIE, hoursLeft, needsDpcAction, needsIndividualsTold, toLocalInputIE,
} from '@/lib/deadlines'
import { IncidentForm } from '../incident-form'
import { deleteIncident } from '../actions'

export default async function IncidentPage({
  params, searchParams,
}: {
  params: Promise<{ orgId: string; incidentId: string }>
  searchParams: Promise<{ saved?: string; reported?: string }>
}) {
  const { orgId, incidentId } = await params
  const { saved, reported } = await searchParams
  const { org, canEdit } = await requireOrg(orgId)
  const supabase = await createClient()

  const { data: i } = await supabase.from('incidents').select('*').eq('id', incidentId).eq('org_id', orgId).maybeSingle()
  if (!i) notFound()

  const urgent = needsDpcAction(i)
  const h = hoursLeft(i.discovered_at)
  const deadline = new Date(new Date(i.discovered_at).getTime() + 72 * 3_600_000).toISOString()
  const pct = Math.min(100, Math.max(0, Math.round(((72 - h) / 72) * 100)))

  const facts: [string, string | null][] = [
    ['Became aware', formatDateTimeIE(i.discovered_at)],
    ['Happened', i.occurred_at ? formatDateTimeIE(i.occurred_at) : null],
    ['People affected', i.people_affected != null ? String(i.people_affected) : null],
    ['Personal data involved', i.data_affected],
    ['Description', i.description],
    ['Containment', i.containment],
    ['Risk to individuals', RISK_LABEL[i.risk_level]],
    ['Assessment notes', i.assessment_notes],
    ['DPC notified', i.dpc_notified_at ? `${formatDateTimeIE(i.dpc_notified_at)}${i.dpc_reference ? ` · ref ${i.dpc_reference}` : ''}` : null],
    ['People affected told', i.individuals_notified_at ? formatDateTimeIE(i.individuals_notified_at) : null],
    ['Closed', i.closed_at ? formatDateTimeIE(i.closed_at) : null],
  ]

  return (
    <>
      <header className="page-head">
        <div>
          <div className="eyebrow">{org.name} · <Link href={`/o/${orgId}/incidents`}>Breaches &amp; incidents</Link></div>
          <h1>{[i.ref, i.title].filter(Boolean).join(' · ')}</h1>
        </div>
        <span className={`pill pill-${i.status === 'closed' ? 'done' : RISK_TONE[i.risk_level]}`} style={{ fontSize: 15, padding: '8px 14px' }}>
          {i.status === 'closed' ? 'Closed' : RISK_LABEL[i.risk_level]}
        </span>
      </header>

      {reported && (
        <p className="notice" role="status">
          <strong>Breach reported.</strong> Your DPO can see it now. If you’re not the person handling it, let them know as well.
        </p>
      )}
      {saved && <p className="notice" role="status">Changes saved.</p>}

      {urgent && (
        <section className="alert-banner" aria-label="DPC notification deadline" style={{ gap: 10 }}>
          <strong>
            {h > 0 ? `${h} hours left to notify the DPC` : 'The 72-hour window has passed'}
          </strong>
          <span>Deadline: {formatDateTimeIE(deadline)} (72 hours from becoming aware). {RISK_GUIDANCE[i.risk_level]}</span>
          <div className="meter" role="img" aria-label={`${pct}% of the 72 hours used`}>
            <div style={{ width: `${pct}%` }} />
          </div>
          {h <= 0 && <span className="small">Late notifications must include the reasons for the delay (Art. 33(1)).</span>}
        </section>
      )}

      {!urgent && needsIndividualsTold(i) && (
        <section className="alert-banner" aria-label="People affected not yet told">
          <strong>The people affected haven’t been told yet</strong>
          <span>This is a high-risk breach, so they must be told without undue delay (Art. 34). Record the date once done.</span>
        </section>
      )}

      <section className="card" aria-label="Incident details">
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
          <h2>Update this incident</h2>
          <IncidentForm
            orgId={orgId}
            now={toLocalInputIE(new Date().toISOString())}
            incident={{
              ...i,
              discovered_at: toLocalInputIE(i.discovered_at),
              occurred_at: toLocalInputIE(i.occurred_at),
              dpc_notified_at: toLocalInputIE(i.dpc_notified_at),
              individuals_notified_at: toLocalInputIE(i.individuals_notified_at),
            }}
          />
          <details className="add card">
            <summary className="link-button danger">Delete this incident…</summary>
            <form action={deleteIncident} className="inline-form" style={{ marginTop: 10 }}>
              <input type="hidden" name="org_id" value={orgId} />
              <input type="hidden" name="incident_id" value={i.id} />
              <p className="small" style={{ flex: '1 1 260px' }}>
                Only delete an entry made by mistake. Real breaches must stay on record, even if not reported (Art. 33(5)). This can’t be undone.
              </p>
              <button className="btn btn-danger btn-small" type="submit">Yes, delete</button>
            </form>
          </details>
        </>
      ) : (
        <p className="muted small">You have read-only access. Your DPO or an editor will assess and update this incident.</p>
      )}
    </>
  )
}
