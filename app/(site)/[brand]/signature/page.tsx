import type { Metadata } from 'next'
import { siteUrl } from '@/lib/env'
import { getDetails } from '@/lib/profile'
import { requireTool } from '@/lib/session'
import { SignatureForm } from './signature-form'

export const metadata: Metadata = { title: 'Email signature' }

export default async function Signature({ params }: { params: Promise<{ brand: string }> }) {
  const { person, brand } = await requireTool('signature', (await params).brand)
  const site = siteUrl()
  return (
    <>
      <div className="flex flex-col gap-2.5">
        <h1>Email signature</h1>
        <p className="lead">Fill in your details, copy the signature and paste it into your email program.</p>
      </div>
      <SignatureForm
        key={brand.id}
        saved={await getDetails(person, brand.id)}
        signInEmail={person.email}
        brand={brand}
        logoUrl={brand.logoUrl ?? `${site}/brand-logo/${brand.id}.png`}
        onThisComputer={['localhost', '127.0.0.1', '[::1]'].includes(new URL(site).hostname)}
      />
    </>
  )
}
