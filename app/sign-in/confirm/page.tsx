import type { Metadata } from 'next'
import { SignInFrame } from '@/components/sign-in-frame'
import { getBrand } from '@/lib/brand'
import { ConfirmForm } from './form'

export const metadata: Metadata = { title: 'Sign in' }

// Opening this page uses nothing up. Only the button does.
export default async function Confirm({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const { token } = await searchParams
  const brand = await getBrand()
  return <SignInFrame brand={brand}><ConfirmForm brandName={brand.name} token={typeof token === 'string' ? token : ''} /></SignInFrame>
}
