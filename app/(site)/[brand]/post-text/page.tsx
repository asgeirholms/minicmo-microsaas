import type { Metadata } from 'next'
import { aiStatus } from '@/lib/ai'
import { requireTool } from '@/lib/session'
import { PostTextForm } from './form'

export const metadata: Metadata = { title: 'Post text' }

export default async function PostText({ params }: { params: Promise<{ brand: string }> }) {
  const { person, brand } = await requireTool('post-text', (await params).brand)
  const status = await aiStatus(person.role)
  return (
    <>
      <div className="flex flex-col gap-2.5">
        <h1>Post text</h1>
        <p className="lead">Say what is new. The AI writes it in the {brand.name} voice, and you make the last changes.</p>
      </div>
      <PostTextForm key={brand.id} brandId={brand.id} {...status} />
    </>
  )
}
