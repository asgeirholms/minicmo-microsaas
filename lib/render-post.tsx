import 'server-only'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { ImageResponse } from 'next/og'
import { fontList, type Weight } from '@/brand/schema'
import { brandFile, getBrand, root } from './brand'
import type { PostDesign } from './design'
import { sizes, type SizeId } from './sizes'

let fonts: Promise<{ name: string; data: Buffer; weight: Weight; style: 'normal' }[]> | undefined

function loadFonts() {
  fonts ??= Promise.all(
    fontList(brandFile).map(async ({ name, weight, file }) => ({ name, weight, style: 'normal' as const, data: await readFile(path.join(root, 'brand', file)) })),
  )
  return fonts
}

export async function renderPost(design: PostDesign, size: SizeId, values: Record<string, string>) {
  const { width, height } = sizes[size]
  const [brand, fontFiles] = await Promise.all([getBrand(), loadFonts()])
  return new ImageResponse(<design.Look size={size} width={width} height={height} brand={brand} values={values} />, {
    width,
    height,
    fonts: fontFiles,
    headers: { 'Cache-Control': 'private, no-store' },
  })
}
