import 'server-only'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { ImageResponse } from 'next/og'
import { getBrand, root } from './brand'
import type { PostDesign } from './design'
import { sizes, type SizeId } from './sizes'

let fonts: Promise<{ name: string; data: Buffer; weight: 400 | 600 | 700; style: 'normal' }[]> | undefined

function loadFonts() {
  fonts ??= Promise.all(
    ([400, 600, 700] as const).flatMap((weight) =>
      (['latin', 'latin-ext'] as const).map(async (subset) => ({
        name: subset === 'latin' ? 'Figtree' : 'Figtree Ext',
        data: await readFile(path.join(root, `brand/fonts/figtree-${subset}-${weight}-normal.woff`)),
        weight,
        style: 'normal' as const,
      })),
    ),
  )
  return fonts
}

export async function renderPost(design: PostDesign, size: SizeId, values: Record<string, string>) {
  const { width, height } = sizes[size]
  const [brand, fontList] = await Promise.all([getBrand(), loadFonts()])
  return new ImageResponse(<design.Look size={size} width={width} height={height} brand={brand} values={values} />, {
    width,
    height,
    fonts: fontList,
    headers: { 'Cache-Control': 'private, no-store' },
  })
}
