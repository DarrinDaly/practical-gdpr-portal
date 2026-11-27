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
            <Link href="/" className="small" style={{ padding: '0 12px', color: 'var(--grey-on-dark)' }}>
              Switch client
            </Link>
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
