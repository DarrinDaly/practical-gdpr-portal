'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const ITEMS: { label: string; path: string | null }[] = [
  { label: 'Dashboard', path: '' },
  { label: 'Records of processing', path: 'ropa' },
  { label: 'Subject access requests', path: 'requests' },
  { label: 'Breaches & incidents', path: 'incidents' },
  { label: 'DPIAs', path: null },
  { label: 'Processors & contracts', path: null },
  { label: 'Policies', path: null },
  { label: 'Staff training', path: null },
]

export function Nav({ orgId }: { orgId: string }) {
  const pathname = usePathname()
  const base = `/o/${orgId}`
  return (
    <nav className="nav" aria-label="Portal">
      {ITEMS.map((item) => {
        if (item.path === null) {
          return (
            <span key={item.label} className="soon" title="Coming soon">
              {item.label}
            </span>
          )
        }
        const href = item.path ? `${base}/${item.path}` : base
        const active = item.path ? pathname.startsWith(href) : pathname === base
        return (
          <Link key={item.label} href={href} className={active ? 'active' : undefined} aria-current={active ? 'page' : undefined}>
            {item.label}
          </Link>
        )
      })}
    </nav>
  )
}
