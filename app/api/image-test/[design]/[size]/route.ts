import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { postDesigns } from '@/designs/posts'
import { brandIds, getBrand, root } from '@/lib/brand'
import { renderPost } from '@/lib/render-post'
import { sampleValues, texts, type TextId } from '@/lib/samples'
import { sizes, type SizeId } from '@/lib/sizes'

// For testing designs. Draws the sample texts, never anything a visitor sends, and only when IMAGE_TEST is on.
export async function GET(request: Request, { params }: { params: Promise<{ design: string; size: string }> }) {
  if (process.env.IMAGE_TEST !== 'on') return new Response('Not found', { status: 404 })
  const { design: designId, size } = await params
  const design = postDesigns.find((d) => d.id === designId)
  const query = new URL(request.url).searchParams
  const text = query.get('text') ?? 'short'
  const brand = await getBrand(query.get('brand') ?? brandIds[0])
  if (!brand || !design || !Object.hasOwn(sizes, size) || !Object.hasOwn(texts, text)) return new Response('Not found', { status: 404 })
  const photo = await readFile(path.join(root, 'public/sample/photo.jpg'))
  const values = sampleValues(design, text as TextId)
  for (const field of design.fields) if (field.type === 'photo') values[field.id] = `data:image/jpeg;base64,${photo.toString('base64')}`
  return renderPost(brand, design, size as SizeId, values)
}
