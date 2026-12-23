import type { Metadata } from 'next'
import { aiStatus } from '@/lib/ai'
import { getBrand } from '@/lib/brand'
import { requireTool } from '@/lib/session'
import { PostTextForm } from './form'

export const metadata: Metadata = { title: 'Post text' }

export default async function PostText() {
  const person = await requireTool('post-text')
  const [brand, status] = await Promise.all([getBrand(), aiStatus(person.role)])
  return (
    <>
      <div className="flex flex-col gap-2.5">
        <h1>Post text</h1>
        <p className="lead">Say what is new. The AI writes it in the {brand.name} voice, and you make the last changes.</p>
      </div>
      <PostTextForm {...status} />
    </>
  )
}
