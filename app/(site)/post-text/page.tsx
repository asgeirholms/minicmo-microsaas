import { requireTool } from '@/lib/session'

export default async function PostText() {
  await requireTool('post-text')
  return <h1>PostText is being built</h1>
}
