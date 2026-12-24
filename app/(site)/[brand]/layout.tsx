import type { Metadata } from 'next'
import { Frame } from '@/components/frame'
import { requireBrand } from '@/lib/session'

type Props = { children: React.ReactNode; params: Promise<{ brand: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { brand } = await requireBrand((await params).brand)
  return { title: { absolute: `${brand.name} toolbox`, template: `%s | ${brand.name} toolbox` }, icons: { icon: brand.logo } }
}

// Draws the frame. It does not protect the pages in it: every page checks sign-in and the brand itself.
export default async function BrandLayout({ children, params }: Props) {
  return <Frame {...await requireBrand((await params).brand)}>{children}</Frame>
}
