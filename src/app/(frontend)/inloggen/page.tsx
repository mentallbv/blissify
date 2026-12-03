import React from 'react'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AuthView } from '@/components/site/AuthView'
import { getCurrentUser } from '@/lib/session'

export const metadata: Metadata = { title: 'Inloggen' }

export default async function InloggenPage({ searchParams }: { searchParams: Promise<{ herstel?: string }> }) {
  const user = await getCurrentUser()
  if (user) redirect(user.role === 'admin' ? '/admin' : '/dashboard')
  const reset = (await searchParams).herstel === 'ok'
  return <AuthView mode="inloggen" notice={reset ? 'Je wachtwoord is gewijzigd. Log in met je nieuwe wachtwoord.' : undefined} />
}
