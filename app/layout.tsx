import type { Metadata } from 'next'
import { siteBrand, siteTitle } from '@/lib/brand'
import { lookOf } from '@/lib/look'
import './brand.css'
import './globals.css'

export async function generateMetadata(): Promise<Metadata> {
  const brand = await siteBrand()
  return { title: { default: siteTitle, template: `%s | ${siteTitle}` }, robots: { index: false, follow: false }, icons: brand ? { icon: brand.logo } : undefined }
}

export default async function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" style={lookOf(await siteBrand())}>
      <body>{children}</body>
    </html>
  )
}
