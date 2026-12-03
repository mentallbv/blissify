import React from 'react'
import type { Metadata } from 'next'
import { AuthView } from '@/components/site/AuthView'
import { ResetPasswordForm } from '@/components/site/PasswordForms'

export const metadata: Metadata = { title: 'Nieuw wachtwoord kiezen', robots: { index: false } }

export default async function WachtwoordHerstellenPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams
  return (
    <AuthView mode="wachtwoord" title="Nieuw wachtwoord kiezen" intro="Kies een nieuw wachtwoord voor je Blissify-account.">
      <ResetPasswordForm token={typeof token === 'string' ? token : ''} />
    </AuthView>
  )
}
