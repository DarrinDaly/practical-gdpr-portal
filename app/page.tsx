import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { requireViewer } from '@/lib/session'
import { BrandMark } from '@/app/brand'

export default async function Home() {
  const viewer = await requireViewer()
  const supabase = await createClient()
  const { data: orgs } = await supabase.from('organisations').select('id, name').order('name')

  // Client users with one organisation go straight in.
  if (!viewer.isDpo && orgs?.length === 1) redirect(`/o/${orgs[0].id}/ropa`)

  return (
    <main className="login-wrap" style={{ alignItems: 'flex-start', paddingTop: 80 }}>
      <div className="login-card" style={{ maxWidth: 560 }}>
        <div className="brand">
          <BrandMark />
          <div>
            <div className="brand-name">Practical GDPR</div>
            <div className="small muted">Compliance portal</div>
          </div>
        </div>
        <h1 style={{ fontSize: 24 }}>{viewer.isDpo ? 'Your clients' : 'Your organisations'}</h1>
        {orgs && orgs.length > 0 ? (
          <div className="stack" style={{ gap: 4 }}>
            {orgs.map((o) => (
              <Link key={o.id} href={`/o/${o.id}/ropa`} className="activity-link">
                <span className="activity-name">{o.name}</span>
                <span aria-hidden="true">→</span>
              </Link>
            ))}
          </div>
        ) : (
          <p className="muted">
            {viewer.isDpo
              ? 'No client organisations yet.'
              : 'Your account isn’t linked to an organisation yet. Please contact your DPO.'}
          </p>
        )}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {viewer.isDpo && <Link href="/admin" className="btn">Manage clients &amp; people</Link>}
          <form action="/auth/signout" method="post">
            <button className="btn btn-secondary" type="submit">Sign out</button>
          </form>
        </div>
      </div>
    </main>
  )
}
