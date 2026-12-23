import type { Metadata } from 'next'
import { getBrand } from '@/lib/brand'
import { requireTool } from '@/lib/session'
import { Editor } from './editor'

export const metadata: Metadata = { title: 'Social post' }

export default async function SocialPostPage() {
  await requireTool('social-post')
  return (
    <>
      <h1>Social post</h1>
      <Editor brand={await getBrand()} />
    </>
  )
}
