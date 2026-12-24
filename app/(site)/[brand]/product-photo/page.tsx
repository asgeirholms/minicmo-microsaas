import type { Metadata } from 'next'
import { aiStatus } from '@/lib/ai'
import { requireTool } from '@/lib/session'
import { scenes } from '@/scenes'
import { ProductPhotoForm } from './form'

export const metadata: Metadata = { title: 'Product photos' }

export default async function ProductPhoto({ params }: { params: Promise<{ brand: string }> }) {
  const { person } = await requireTool('product-photo', (await params).brand)
  const status = await aiStatus(person.role)
  return (
    <>
      <div className="flex flex-col gap-2.5">
        <h1>Product photos</h1>
        <p className="lead">Take a clear photo of your product. The AI puts it in a new scene.</p>
      </div>
      <ProductPhotoForm {...status} scenes={scenes.map(({ id, name, about, preview }) => ({ id, name, about, preview }))} />
    </>
  )
}
