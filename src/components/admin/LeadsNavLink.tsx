'use client'

import React from 'react'
import { usePathname } from 'next/navigation'

/** Sidebar link to Admin → Aanvragen (custom view, not a collection). */
export function LeadsNavLink() {
  const active = usePathname()?.startsWith('/admin/aanvragen')
  return (
    <a href="/admin/aanvragen" className="nav__link" style={{ fontWeight: active ? 600 : undefined }}>
      <span className="nav__link-label">Aanvragen</span>
    </a>
  )
}
