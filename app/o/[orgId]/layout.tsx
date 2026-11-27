import Link from 'next/link'
import { requireOrg } from '@/lib/session'
import { Sidebar } from '@/app/sidebar'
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
      <Sidebar subtitle="Compliance portal">
        <div>
          <div className="nav-label">Organisation</div>
          <div style={{ padding: '4px 12px', fontWeight: 600 }}>{org.name}</div>
          {viewer.isDpo && (
            <div className="sidebar-links">
              <Link href="/">Switch client</Link>
              <Link href={`/admin/o/${orgId}`}>Manage people</Link>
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
      </Sidebar>
      <main className="main">{children}</main>
    </div>
  )
}
