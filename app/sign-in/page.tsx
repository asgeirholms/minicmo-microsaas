import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { SignInFrame } from '@/components/sign-in-frame'
import { siteBrand, siteName } from '@/lib/brand'
import { usesDevInbox } from '@/lib/email'
import { getPerson } from '@/lib/session'
import { SignInForm } from './form'

export const metadata: Metadata = { title: 'Sign in' }

export default async function SignIn() {
  if (await getPerson()) redirect('/')
  return <SignInFrame brand={await siteBrand()}><SignInForm siteName={siteName} inbox={usesDevInbox()} /></SignInFrame>
}
