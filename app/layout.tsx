import type { Metadata } from 'next'
import type { CSSProperties } from 'react'
import { getBrand } from '@/lib/brand'
import { readableOn, tint } from '@/lib/colors'
import './brand.css'
import './globals.css'

export async function generateMetadata(): Promise<Metadata> {
  const brand = await getBrand()
  return { title: { default: `${brand.name} toolbox`, template: `%s | ${brand.name} toolbox` }, robots: { index: false, follow: false }, icons: { icon: brand.logo } }
}

export default async function Layout({ children }: { children: React.ReactNode }) {
  const { colors, font } = await getBrand()
  const tinted = tint(colors.primary, 0.11) // the darkest background that --brand-strong and --brand-ink are used on
  const style = {
    '--brand-font': `"${font}"`,
    '--brand-primary': colors.primary,
    '--brand-on-primary': readableOn(colors.primary, ['#ffffff', colors.ink, '#000000']),
    '--brand-accent': colors.accent,
    '--brand-soft': colors.soft,
    '--brand-ink': readableOn(tinted, [colors.ink, '#000000']),
    '--brand-paper': colors.paper,
    '--brand-strong': readableOn(tinted, [colors.primary, colors.ink, '#000000']),
    '--brand-tint': tinted,
    '--brand-panel': tint(colors.primary, 0.06),
  } as CSSProperties
  return (
    <html lang="en" style={style}>
      <body>{children}</body>
    </html>
  )
}
