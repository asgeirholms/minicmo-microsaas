import { ImageResponse } from 'next/og'
import { createElement } from 'react'
import { getBrand } from '@/lib/brand'
import { logoSize } from '@/lib/signature'

// Open to everyone on purpose: email programs load the signature's logo from here without signing in.
export async function GET() {
  const { logo } = await getBrand()
  const size = logoSize(logo)
  const [width, height] = [size.width * 2, size.height * 2] // sharp on high-resolution screens
  return new ImageResponse(createElement('img', { src: logo, width, height }), { width, height, headers: { 'Cache-Control': 'public, max-age=86400' } })
}
