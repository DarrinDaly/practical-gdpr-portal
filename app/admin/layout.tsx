import Link from 'next/link'
import { requireDpo } from '@/lib/session'
import { Sidebar } from '@/app/sidebar'

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const viewer = await requireDpo()

  return (
    <div className="shell">
      <Sidebar subtitle="DPO admin">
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
      </Sidebar>
      <main className="main">{children}</main>
    </div>
  )
}
