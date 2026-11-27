'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const ITEMS: { label: string; path: string | null }[] = [
  { label: 'Records of processing', path: 'ropa' },
  { label: 'Dashboard', path: null },
  { label: 'Subject access requests', path: null },
  { label: 'Breaches & incidents', path: null },
  { label: 'DPIAs', path: null },
  { label: 'Processors & contracts', path: null },
  { label: 'Policies', path: null },
  { label: 'Staff training', path: null },
]

export function Nav({ orgId }: { orgId: string }) {
  const pathname = usePathname()
  return (
    <nav className="nav" aria-label="Portal">
      {ITEMS.map((item) =>
        item.path ? (
          <Link
            key={item.label}
            href={`/o/${orgId}/${item.path}`}
            className={pathname.startsWith(`/o/${orgId}/${item.path}`) ? 'active' : undefined}
            aria-current={pathname.startsWith(`/o/${orgId}/${item.path}`) ? 'page' : undefined}
          >
            {item.label}
          </Link>
        ) : (
          <span key={item.label} className="soon" title="Coming soon">
            {item.label}
          </span>
        )
      )}
    </nav>
  )
}
