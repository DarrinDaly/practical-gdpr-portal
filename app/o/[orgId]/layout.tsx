import Link from 'next/link'
import { requireOrg } from '@/lib/session'
import { BrandMark } from '@/app/brand'
import { Nav } from './nav'

export default async function OrgLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ orgId: string }>
}) {
  const { orgId } = await params
  const { viewer, org } = await requireOrg(orgId)

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <BrandMark />
          <div>
            <div className="brand-name">Practical GDPR</div>
            <div className="brand-sub">Compliance portal</div>
          </div>
        </div>
        <div>
          <div className="nav-label">Organisation</div>
          <div style={{ padding: '4px 12px', fontWeight: 600 }}>{org.name}</div>
          {viewer.isDpo && (
            <div style={{ display: 'flex', gap: 14, padding: '0 12px' }}>
              <Link href="/" className="small" style={{ color: 'var(--grey-on-dark)' }}>Switch client</Link>
              <Link href={`/admin/o/${orgId}`} className="small" style={{ color: 'var(--grey-on-dark)' }}>Manage people</Link>
            </div>
          )}
        </div>
        <Nav orgId={orgId} />
        <div className="sidebar-foot">
          <span>{viewer.fullName ?? viewer.email}</span>
          <form action="/auth/signout" method="post">
            <button type="submit" style={{ width: '100%' }}>Sign out</button>
          </form>
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>
  )
}
