import type { Metadata } from 'next'
import { requireTool } from '@/lib/session'
import { Editor } from './editor'

export const metadata: Metadata = { title: 'Social post' }

export default async function SocialPostPage({ params }: { params: Promise<{ brand: string }> }) {
  const { brand } = await requireTool('social-post', (await params).brand)
  return (
    <>
      <h1>Social post</h1>
      <Editor key={brand.id} brand={brand} />
    </>
  )
}
