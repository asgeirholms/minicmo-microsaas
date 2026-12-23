import { requireTool } from '@/lib/session'

export default async function ProductPhoto() {
  await requireTool('product-photo')
  return <h1>ProductPhoto is being built</h1>
}
