import React from 'react'
import type { Metadata } from 'next'
import { AuthView } from '@/components/site/AuthView'
import { ForgotPasswordForm } from '@/components/site/PasswordForms'

export const metadata: Metadata = { title: 'Wachtwoord vergeten', robots: { index: false } }

export default async function WachtwoordVergetenPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams
  return (
    <AuthView mode="wachtwoord" title="Wachtwoord vergeten" intro="Vul het e-mailadres van je account in. We sturen je een link om een nieuw wachtwoord te kiezen.">
      <ForgotPasswordForm initialEmail={typeof email === 'string' ? email.slice(0, 200) : ''} />
    </AuthView>
  )
}
