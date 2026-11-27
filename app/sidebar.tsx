'use client'

import { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { BrandMark } from '@/app/brand'

/** Dark sidebar on wide screens; a compact top bar with a Menu button on phones. */
export function Sidebar({ subtitle, children }: { subtitle: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const pathname = usePathname()
  useEffect(() => setOpen(false), [pathname])

  return (
    <aside className={`sidebar${open ? ' menu-open' : ''}`}>
      <div className="sidebar-top">
        <div className="brand">
          <BrandMark />
          <div>
            <div className="brand-name">Practical GDPR</div>
            <div className="brand-sub">{subtitle}</div>
          </div>
        </div>
        <button
          type="button"
          className="menu-toggle"
          aria-expanded={open}
          aria-controls="sidebar-body"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? 'Close' : 'Menu'}
        </button>
      </div>
      <div id="sidebar-body" className="sidebar-body">{children}</div>
    </aside>
  )
}
