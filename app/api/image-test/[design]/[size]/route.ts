import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { postDesigns } from '@/designs/posts'
import { root } from '@/lib/brand'
import { renderPost } from '@/lib/render-post'
import { texts } from '@/lib/samples'
import { sizes, type SizeId } from '@/lib/sizes'

// Step 1 only: draws the sample texts, never anything a visitor sends.
export async function GET(request: Request, { params }: { params: Promise<{ design: string; size: string }> }) {
  const { design: designId, size } = await params
  const design = postDesigns.find((d) => d.id === designId)
  const text = new URL(request.url).searchParams.get('text') ?? 'short'
  if (!design || !Object.hasOwn(sizes, size) || !Object.hasOwn(texts, text)) return new Response('Not found', { status: 404 })
  const photo = await readFile(path.join(root, 'public/sample/photo.jpg'))
  const values = { ...texts[text as keyof typeof texts], photo: `data:image/jpeg;base64,${photo.toString('base64')}` }
  return renderPost(design, size as SizeId, values)
}
