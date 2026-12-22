'use client'

import React from 'react'

export type TrackType = 'website_click' | 'social_click' | 'register_click' | 'apply_click'

/**
 * An anchor that fires a fire-and-forget analytics click event before letting
 * the navigation proceed. Used for website / social / inschrijf links on the
 * public profile and course pages so the dashboard can report clicks and CTR.
 */
export function TrackedLink({
  kind,
  entityId,
  type,
  owner,
  children,
  ...rest
}: {
  kind: 'course' | 'trainer' | 'brand' | 'vacancy' | 'workspace'
  /** Vacatures / werkruimtes: the profile the click counts towards. */
  owner?: { kind: 'brand' | 'trainer'; id: number | string } | null
  entityId: number | string | null | undefined
  type: TrackType
  children: React.ReactNode
} & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  const onClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    sendClick({ kind, id: entityId, type, owner })
    rest.onClick?.(e)
  }
  return (
    <a {...rest} onClick={onClick}>
      {children}
    </a>
  )
}

export type ClickTarget = {
  kind: 'course' | 'trainer' | 'brand' | 'vacancy' | 'workspace'
  id: number | string | null | undefined
  type: TrackType
  owner?: { kind: 'brand' | 'trainer'; id: number | string } | null
}

/** Fire-and-forget click event; never blocks the navigation. */
export function sendClick({ kind, id, type, owner }: ClickTarget) {
  if (id == null) return
  try {
    const body = JSON.stringify({ kind, id, type, ...(owner ? { ownerKind: owner.kind, ownerId: owner.id } : {}) })
    // sendBeacon survives the page unload of an outbound navigation.
    if (navigator.sendBeacon) navigator.sendBeacon('/api/analytics-events', new Blob([body], { type: 'application/json' }))
    else fetch('/api/analytics-events', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {})
  } catch {
    /* never block the click */
  }
}
