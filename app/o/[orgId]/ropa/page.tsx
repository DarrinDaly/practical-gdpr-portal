import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { requireOrg } from '@/lib/session'
import {
  IMPACT, LIKELIHOOD, RATING_ORDER, ROPA_FIELDS, STATUS_LABEL,
  formatDate, isOverdue, ratingFor, type ActionStatus, type Rating,
} from '@/lib/ropa'
import { createAction, createRisk, deleteAction, deleteRisk, updateAction, updateRisk } from './actions'

type Activity = {
  id: string; ref: string | null; name: string; department: string | null; owner_name: string | null
  last_reviewed: string | null
} & Record<(typeof ROPA_FIELDS)[number]['key'], string | null>
type Risk = { id: string; activity_id: string; title: string; description: string | null; likelihood: number; impact: number; score: number | null }
type Action = { id: string; risk_id: string; title: string; owner_name: string | null; due_date: string | null; status: ActionStatus }

export default async function RopaPage({
  params, searchParams,
}: {
  params: Promise<{ orgId: string }>
  searchParams: Promise<{ a?: string }>
}) {
  const { orgId } = await params
  const { a } = await searchParams
  const { org, canEdit } = await requireOrg(orgId)
  const supabase = await createClient()

  const [{ data: activities }, { data: risks }, { data: actions }] = await Promise.all([
    supabase.from('ropa_activities').select('*').eq('org_id', orgId).order('ref', { nullsFirst: false }).order('name'),
    supabase.from('risks').select('id, activity_id, title, description, likelihood, impact, score').eq('org_id', orgId).order('score', { ascending: false }),
    supabase.from('actions').select('id, risk_id, title, owner_name, due_date, status').eq('org_id', orgId).order('due_date', { nullsFirst: false }),
  ])

  const acts: Activity[] = activities ?? []
  const allRisks: Risk[] = risks ?? []
  const allActions: Action[] = actions ?? []

  const risksFor = (id: string) => allRisks.filter((r) => r.activity_id === id)
  const actionsFor = (id: string) => allActions.filter((x) => x.risk_id === id)
  const topRating = (id: string): Rating | null =>
    risksFor(id).reduce<Rating | null>((top, r) => {
      const rt = ratingFor(r.score ?? r.likelihood * r.impact)
      return !top || RATING_ORDER[rt] > RATING_ORDER[top] ? rt : top
    }, null)

  const selected = acts.find((x) => x.id === a) ?? acts[0]

  return (
    <>
      <header className="page-head">
        <div>
          <div className="eyebrow">{org.name}</div>
          <h1>Records of processing</h1>
          <p className="muted" style={{ marginTop: 6 }}>Each activity carries its own risks, and each risk its own actions.</p>
        </div>
        {canEdit && <Link href={`/o/${orgId}/ropa/new`} className="btn">Add activity</Link>}
      </header>

      {acts.length === 0 ? (
        <div className="card empty">
          <p style={{ marginBottom: 16 }}>No processing activities recorded yet.</p>
          {canEdit && <Link href={`/o/${orgId}/ropa/new`} className="btn">Add the first activity</Link>}
        </div>
      ) : (
        <div className="row">
          <section aria-label="Processing activities" className="card tight col-list">
            {acts.map((x) => {
              const n = risksFor(x.id).length
              const top = topRating(x.id)
              return (
                <Link
                  key={x.id}
                  href={`/o/${orgId}/ropa?a=${x.id}`}
                  className={`activity-link${x.id === selected?.id ? ' selected' : ''}`}
                  aria-current={x.id === selected?.id ? 'true' : undefined}
                >
                  <span>
                    <span className="activity-name">{x.name}</span><br />
                    <span className="small muted">
                      {[x.department, `${n} ${n === 1 ? 'risk' : 'risks'}`].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                  {top && <span className={`pill pill-${top.toLowerCase()}`}>{top}</span>}
                </Link>
              )
            })}
          </section>

          {selected && (
            <section aria-label="Activity detail" className="col-detail">
              <div className="card stack">
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 }}>
                  <div>
                    <div className="small muted">
                      {[selected.ref, selected.owner_name && `Owner: ${selected.owner_name}`].filter(Boolean).join(' · ')}
                    </div>
                    <h2>{selected.name}</h2>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                    <span className="small muted">Last reviewed {formatDate(selected.last_reviewed)}</span>
                    {canEdit && (
                      <Link href={`/o/${orgId}/ropa/${selected.id}/edit`} className="btn btn-secondary btn-small">Edit activity</Link>
                    )}
                  </div>
                </div>
                <div className="facts">
                  {ROPA_FIELDS.filter((f) => selected[f.key]).map((f) => (
                    <div key={f.key}>
                      <div className="fact-k">{f.label}</div>
                      <div className="fact-v">{selected[f.key]}</div>
                    </div>
                  ))}
                </div>
              </div>

              <h3>Risks &amp; actions</h3>

              {risksFor(selected.id).length === 0 && (
                <p className="muted">No risks recorded for this activity yet.</p>
              )}

              {risksFor(selected.id).map((r) => {
                const sc = r.score ?? r.likelihood * r.impact
                const rating = ratingFor(sc)
                return (
                  <div key={r.id} className="card stack" style={{ padding: '20px 24px', gap: 12 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 }}>
                      <div style={{ flex: '1 1 320px' }}>
                        <div style={{ fontWeight: 600, fontSize: 16 }}>{r.title}</div>
                        <div className="small muted">
                          Likelihood: {LIKELIHOOD[r.likelihood - 1]} · Impact: {IMPACT[r.impact - 1]} · Score {sc}/25
                        </div>
                        {r.description && <p className="small" style={{ marginTop: 6 }}>{r.description}</p>}
                      </div>
                      <span className={`pill pill-${rating.toLowerCase()}`}>{rating} risk</span>
                    </div>

                    {canEdit && (
                      <details className="add edit-panel">
                        <summary className="link-button">Edit risk</summary>
                        <form action={updateRisk} className="stack">
                          <input type="hidden" name="org_id" value={orgId} />
                          <input type="hidden" name="risk_id" value={r.id} />
                          <label>Risk<input name="title" required maxLength={300} defaultValue={r.title} /></label>
                          <label>Description <span className="hint">Optional</span><textarea name="description" defaultValue={r.description ?? ''} /></label>
                          <div className="form-grid">
                            <label>Likelihood
                              <select name="likelihood" defaultValue={String(r.likelihood)}>
                                {LIKELIHOOD.map((l, i) => <option key={l} value={i + 1}>{i + 1} – {l}</option>)}
                              </select>
                            </label>
                            <label>Impact
                              <select name="impact" defaultValue={String(r.impact)}>
                                {IMPACT.map((l, i) => <option key={l} value={i + 1}>{i + 1} – {l}</option>)}
                              </select>
                            </label>
                          </div>
                          <div><button className="btn" type="submit">Save risk</button></div>
                        </form>
                        <details className="add" style={{ marginTop: 12 }}>
                          <summary className="link-button danger">Delete this risk…</summary>
                          <form action={deleteRisk} className="inline-form">
                            <input type="hidden" name="org_id" value={orgId} />
                            <input type="hidden" name="risk_id" value={r.id} />
                            <p className="small" style={{ flex: '1 1 260px' }}>
                              Deletes this risk{actionsFor(r.id).length ? ` and its ${actionsFor(r.id).length} ${actionsFor(r.id).length === 1 ? 'action' : 'actions'}` : ''}. It can’t be undone.
                            </p>
                            <button className="btn btn-danger btn-small" type="submit">Yes, delete</button>
                          </form>
                        </details>
                      </details>
                    )}

                    <div>
                      {actionsFor(r.id).map((x) => {
                        const overdue = isOverdue(x.due_date, x.status)
                        return (
                          <div key={x.id} className="action-row">
                            <div className="divider-row">
                              <span style={{ flex: '1 1 260px', fontSize: 15 }}>{x.title}</span>
                              <span className="small muted">
                                {[x.owner_name, x.due_date && `due ${formatDate(x.due_date)}`].filter(Boolean).join(' · ')}
                              </span>
                              <span className={`pill pill-${overdue ? 'overdue' : x.status}`}>
                                {overdue ? 'Overdue' : STATUS_LABEL[x.status]}
                              </span>
                            </div>
                            {canEdit && (
                              <details className="add edit-panel">
                                <summary className="link-button">Edit action</summary>
                                <form action={updateAction} className="inline-form">
                                  <input type="hidden" name="org_id" value={orgId} />
                                  <input type="hidden" name="action_id" value={x.id} />
                                  <label style={{ flex: '2 1 260px' }}>Action<input name="title" required maxLength={300} defaultValue={x.title} /></label>
                                  <label>Owner<input name="owner_name" maxLength={120} defaultValue={x.owner_name ?? ''} /></label>
                                  <label style={{ flex: '0 1 170px' }}>Due date<input name="due_date" type="date" defaultValue={x.due_date ?? ''} /></label>
                                  <label style={{ flex: '0 1 170px' }}>Status
                                    <select name="status" defaultValue={x.status}>
                                      {Object.entries(STATUS_LABEL).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                                    </select>
                                  </label>
                                  <button className="btn" type="submit">Save</button>
                                </form>
                                <form action={deleteAction} style={{ marginTop: 10 }}>
                                  <input type="hidden" name="org_id" value={orgId} />
                                  <input type="hidden" name="action_id" value={x.id} />
                                  <button className="link-button danger" type="submit">Delete this action</button>
                                </form>
                              </details>
                            )}
                          </div>
                        )
                      })}
                    </div>

                    {canEdit && (
                      <details className="add">
                        <summary className="btn btn-secondary btn-small">Add action</summary>
                        <form action={createAction} className="inline-form">
                          <input type="hidden" name="org_id" value={orgId} />
                          <input type="hidden" name="risk_id" value={r.id} />
                          <label style={{ flex: '2 1 260px' }}>Action<input name="title" required maxLength={300} /></label>
                          <label>Owner<input name="owner_name" maxLength={120} /></label>
                          <label style={{ flex: '0 1 170px' }}>Due date<input name="due_date" type="date" /></label>
                          <button className="btn" type="submit">Save action</button>
                        </form>
                      </details>
                    )}
                  </div>
                )
              })}

              {canEdit && (
                <details className="add card">
                  <summary className="btn btn-secondary">Add risk</summary>
                  <form action={createRisk} className="stack">
                    <input type="hidden" name="org_id" value={orgId} />
                    <input type="hidden" name="activity_id" value={selected.id} />
                    <label>Risk<input name="title" required maxLength={300} placeholder="e.g. Emails sent without valid consent" /></label>
                    <label>Description <span className="hint">Optional</span><textarea name="description" /></label>
                    <div className="form-grid">
                      <label>Likelihood
                        <select name="likelihood" defaultValue="3">
                          {LIKELIHOOD.map((l, i) => <option key={l} value={i + 1}>{i + 1} – {l}</option>)}
                        </select>
                      </label>
                      <label>Impact
                        <select name="impact" defaultValue="3">
                          {IMPACT.map((l, i) => <option key={l} value={i + 1}>{i + 1} – {l}</option>)}
                        </select>
                      </label>
                    </div>
                    <div><button className="btn" type="submit">Save risk</button></div>
                  </form>
                </details>
              )}
            </section>
          )}
        </div>
      )}
    </>
  )
}
