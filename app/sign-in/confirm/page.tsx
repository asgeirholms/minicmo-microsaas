import type { Metadata } from 'next'
import { SignInFrame } from '@/components/sign-in-frame'
import { siteBrand, siteName } from '@/lib/brand'
import { ConfirmForm } from './form'

export const metadata: Metadata = { title: 'Sign in' }

// Opening this page uses nothing up. Only the button does.
export default async function Confirm({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const { token } = await searchParams
  return <SignInFrame brand={await siteBrand()}><ConfirmForm siteName={siteName} token={typeof token === 'string' ? token : ''} /></SignInFrame>
}
