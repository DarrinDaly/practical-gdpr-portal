import Link from 'next/link'
import { requireDpo } from '@/lib/session'
import { BrandMark } from '@/app/brand'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const viewer = await requireDpo()

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <BrandMark />
          <div>
            <div className="brand-name">Practical GDPR</div>
            <div className="brand-sub">DPO admin</div>
          </div>
        </div>
        <nav className="nav" aria-label="Admin">
          <Link href="/admin" className="active">Clients &amp; people</Link>
          <Link href="/">Open a client’s portal</Link>
        </nav>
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
