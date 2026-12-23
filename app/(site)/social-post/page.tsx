import { requireTool } from '@/lib/session'

export default async function SocialPost() {
  await requireTool('social-post')
  return <h1>SocialPost is being built</h1>
}
