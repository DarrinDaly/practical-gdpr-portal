import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { CreateOrgForm } from './create-org-form'

export default async function AdminHome() {
  const supabase = await createClient()
  const [{ data: orgs }, { data: members }] = await Promise.all([
    supabase.from('organisations').select('id, name, created_at').order('name'),
    supabase.from('memberships').select('org_id'),
  ])
  const count = (id: string) => (members ?? []).filter((m) => m.org_id === id).length

  return (
    <>
      <header className="page-head">
        <div>
          <div className="eyebrow">DPO admin</div>
          <h1>Clients &amp; people</h1>
          <p className="muted" style={{ marginTop: 6 }}>Create client organisations and manage who can sign in to each.</p>
        </div>
      </header>

      <div className="row">
        <section className="card tight col-list" aria-label="Client organisations" style={{ flex: '999 1 420px' }}>
          {(orgs ?? []).length === 0 && <p className="empty">No clients yet.</p>}
          {(orgs ?? []).map((o) => (
            <Link key={o.id} href={`/admin/o/${o.id}`} className="activity-link">
              <span>
                <span className="activity-name">{o.name}</span><br />
                <span className="small muted">{count(o.id)} {count(o.id) === 1 ? 'person' : 'people'}</span>
              </span>
              <span aria-hidden="true">→</span>
            </Link>
          ))}
        </section>

        <section className="card stack" style={{ flex: '1 1 300px' }} aria-labelledby="new-org">
          <h2 id="new-org">Add a client</h2>
          <CreateOrgForm />
        </section>
      </div>
    </>
  )
}
