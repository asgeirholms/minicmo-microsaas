import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { SignInFrame } from '@/components/sign-in-frame'
import { getBrand } from '@/lib/brand'
import { usesDevInbox } from '@/lib/email'
import { getPerson } from '@/lib/session'
import { SignInForm } from './form'

export const metadata: Metadata = { title: 'Sign in' }

export default async function SignIn() {
  if (await getPerson()) redirect('/')
  const brand = await getBrand()
  return <SignInFrame brand={brand}><SignInForm brandName={brand.name} inbox={usesDevInbox()} /></SignInFrame>
}
