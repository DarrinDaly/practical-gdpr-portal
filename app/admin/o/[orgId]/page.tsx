import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient, hasAdminKey } from '@/lib/supabase/admin'
import { formatDate } from '@/lib/ropa'
import { changeRole, removeMember, renameOrganisation } from '../../actions'
import { InviteForm, AccessLinkButton } from './member-forms'

const ROLE_HELP = {
  owner: 'Owner – can edit everything',
  editor: 'Editor – can add and edit records',
  viewer: 'Viewer – read only',
} as const

export default async function AdminOrgPage({ params }: { params: Promise<{ orgId: string }> }) {
  const { orgId } = await params
  const supabase = await createClient()

  const { data: org } = await supabase.from('organisations').select('id, name').eq('id', orgId).maybeSingle()
  if (!org) notFound()

  const { data: memberships } = await supabase
    .from('memberships')
    .select('user_id, role, created_at')
    .eq('org_id', orgId)
    .order('created_at')
  const ids = (memberships ?? []).map((m) => m.user_id)
  const { data: profiles } = ids.length
    ? await supabase.from('profiles').select('id, full_name, email').in('id', ids)
    : { data: [] as { id: string; full_name: string | null; email: string | null }[] }

  // Sign-in status comes from Supabase Auth (needs the server's secret key).
  const keyOk = hasAdminKey()
  const lastSignIn = new Map<string, string | null>()
  if (keyOk && ids.length) {
    const admin = createAdminClient()
    await Promise.all(
      ids.map(async (id) => {
        const { data } = await admin.auth.admin.getUserById(id)
        lastSignIn.set(id, data.user?.last_sign_in_at ?? null)
      })
    )
  }

  const people = (memberships ?? []).map((m) => ({
    ...m,
    profile: profiles?.find((p) => p.id === m.user_id),
  }))

  return (
    <>
      <header className="page-head">
        <div>
          <div className="eyebrow"><Link href="/admin">Clients &amp; people</Link></div>
          <h1>{org.name}</h1>
        </div>
        <Link href={`/o/${orgId}/ropa`} className="btn btn-secondary">Open this client’s portal</Link>
      </header>

      {!keyOk && (
        <p className="error" role="status">
          Inviting people needs the Supabase secret key adding to the server settings (SUPABASE_SECRET_KEY). Until then you can
          create clients and manage existing people, but not invite new ones.
        </p>
      )}

      <div className="row">
        <section className="card stack" style={{ flex: '999 1 520px' }} aria-labelledby="people">
          <h2 id="people">People</h2>
          {people.length === 0 && <p className="muted">Nobody has access yet. Invite the first person.</p>}
          {people.map((p) => {
            const email = p.profile?.email ?? ''
            const signed = lastSignIn.get(p.user_id)
            return (
              <div key={p.user_id} className="member-row">
                <div style={{ flex: '1 1 220px', minWidth: 0 }}>
                  <div style={{ fontWeight: 600 }}>{p.profile?.full_name || email}</div>
                  <div className="small muted" style={{ overflowWrap: 'anywhere' }}>{email}</div>
                  {keyOk && (
                    <div className="small muted">
                      {signed ? `Last signed in ${formatDate(signed.slice(0, 10))}` : 'Invited – not signed in yet'}
                    </div>
                  )}
                </div>
                <form action={changeRole} className="inline-form" style={{ flex: '0 1 auto' }}>
                  <input type="hidden" name="org_id" value={orgId} />
                  <input type="hidden" name="user_id" value={p.user_id} />
                  <select name="role" defaultValue={p.role} aria-label={`Role for ${email}`} style={{ minHeight: 36, fontSize: 14 }}>
                    {Object.entries(ROLE_HELP).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                  <button className="btn btn-secondary btn-small" type="submit">Save role</button>
                </form>
                <div className="member-actions">
                  {keyOk && email && <AccessLinkButton email={email} />}
                  <details className="add">
                    <summary className="link-button danger">Remove…</summary>
                    <form action={removeMember} className="inline-form" style={{ marginTop: 8 }}>
                      <input type="hidden" name="org_id" value={orgId} />
                      <input type="hidden" name="user_id" value={p.user_id} />
                      <span className="small">Remove their access to {org.name}?</span>
                      <button className="btn btn-danger btn-small" type="submit">Yes, remove</button>
                    </form>
                  </details>
                </div>
              </div>
            )
          })}
        </section>

        <div className="stack" style={{ flex: '1 1 320px' }}>
          <section className="card stack" aria-labelledby="invite">
            <h2 id="invite">Invite someone</h2>
            {keyOk ? <InviteForm orgId={orgId} /> : <p className="muted small">Available once the secret key is set.</p>}
          </section>

          <section className="card stack" aria-labelledby="rename">
            <h3 id="rename">Organisation name</h3>
            <form action={renameOrganisation} className="stack">
              <input type="hidden" name="org_id" value={orgId} />
              <label className="sr-only" htmlFor="org-name">Organisation name</label>
              <input id="org-name" name="name" defaultValue={org.name} required maxLength={200} />
              <div><button className="btn btn-secondary" type="submit">Rename</button></div>
            </form>
          </section>
        </div>
      </div>
    </>
  )
}
