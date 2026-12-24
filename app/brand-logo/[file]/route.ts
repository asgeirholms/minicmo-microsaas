import { ImageResponse } from 'next/og'
import { createElement } from 'react'
import { getBrand } from '@/lib/brand'
import { logoSize } from '@/lib/signature'

// Open to everyone on purpose: email programs load the signature's logo from here without signing in.
export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params
  const brand = file.endsWith('.png') ? await getBrand(file.slice(0, -4)) : null
  if (!brand) return new Response('Not found', { status: 404 })
  const size = logoSize(brand.logo)
  const [width, height] = [size.width * 2, size.height * 2] // sharp on high-resolution screens
  return new ImageResponse(createElement('img', { src: brand.logo, width, height }), { width, height, headers: { 'Cache-Control': 'public, max-age=86400' } })
}
